import { EXERCISE_LIBRARY, WORKOUT_TEMPLATES } from "./data.js";
import { daysBetween, addDays, weekOf } from "./dates.js";

const ALIAS = {
  db: "dumbbell", dbs: "dumbbell", bb: "barbell", tri: "tricep", tris: "tricep", bi: "bicep", bis: "bicep",
  pushup: "push up", pullup: "pull up", chinup: "chin up", situp: "sit up", stepup: "step up", rdl: "romanian deadlift", rdls: "romanian deadlift",
  calves: "calf", concentrated: "concentration", ohp: "overhead press", delts: "delt", abs: "ab", flys: "fly", flyes: "fly", flye: "fly",
};
const DROP = new Set(["the", "a", "an", "of", "with", "my", "some", "on", "for", "i", "did", "do", "then", "and", "also"]);
function singular(t) {
  if (t.length < 4 || /ss$/.test(t)) return t;
  if (/ies$/.test(t)) return t.slice(0, -3) + "y";
  if (/(ch|ss|sh)es$/.test(t)) return t.slice(0, -2);
  return t.replace(/s$/, "");
}
export function tokens(name) {
  const out = [];
  String(name).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).forEach((w) => {
    if (!w || DROP.has(w)) return;
    const s = ALIAS[w] || ALIAS[singular(w)] || singular(w);
    s.split(" ").forEach((x) => out.push(x));
  });
  return out;
}
// Same lift, spelled differently ("Cable flies" / "Cable fly") gets one key.
export const exKey = (name) => [...new Set(tokens(name))].sort().join(" ");

export function repList(ex) {
  const reps = ex.reps;
  let list;
  if (typeof reps === "string" && reps.includes("/")) list = reps.split("/").map((r) => parseInt(r, 10) || 0);
  else list = Array(Math.max(0, parseInt(ex.sets, 10) || 0)).fill(parseInt(reps, 10) || 0);
  return ex.done == null ? list : list.slice(0, ex.done);
}
export const setCount = (ex) => repList(ex).length;
// `done` only exists on lifts added as a plan; anything else was logged as finished.
export const isDone = (ex) => ex.done == null || ex.done > 0;
export const isOpen = (ex) => ex.done != null && ex.done < planned(ex);
export const planned = (ex) => repList({ ...ex, done: null }).length;
export const load = (ex) => (parseFloat(ex.weight) || 0) * (ex.weightMode === "pair" ? 2 : 1);
export const volume = (exs) => (exs || []).reduce((a, e) => a + load(e) * repList(e).reduce((x, y) => x + y, 0), 0);
export function e1rm(ex) {
  const w = parseFloat(ex.weight) || 0;
  const best = Math.max(0, ...repList(ex));
  if (!w || !best) return 0;
  return best === 1 ? w : w * (1 + Math.min(best, 15) / 30);
}

export const doneOn = (workouts, d) => (workouts[d] || []).filter(isDone);
export const trainedDates = (workouts) => Object.keys(workouts).filter((d) => doneOn(workouts, d).length).sort();

export function daysSince(workouts, group, today) {
  const ds = trainedDates(workouts);
  for (let i = ds.length - 1; i >= 0; i--) {
    if (ds[i] <= today && doneOn(workouts, ds[i]).some((e) => e.group === group)) return daysBetween(ds[i], today);
  }
  return null;
}
export function recovery(days) {
  if (days === null) return "fresh";
  return days <= 0 ? "worked" : days === 1 ? "sore" : days === 2 ? "recovering" : "fresh";
}

// Every lift, one entry per appearance, oldest first.
export function lifts(workouts) {
  const out = {};
  trainedDates(workouts).forEach((date) => doneOn(workouts, date).forEach((ex) => {
    if (!ex.name) return;
    const k = exKey(ex.name);
    if (!out[k]) out[k] = { key: k, name: ex.name, group: ex.group, entries: [] };
    out[k].name = ex.name;
    out[k].entries.push({ date, ex, weight: parseFloat(ex.weight) || 0, e1rm: e1rm(ex), volume: volume([ex]), reps: Math.max(0, ...repList(ex)) });
  }));
  return out;
}
export function lastTime(workouts, name, before) {
  const k = exKey(name);
  const ds = trainedDates(workouts).filter((d) => !before || d < before);
  for (let i = ds.length - 1; i >= 0; i--) {
    const hits = doneOn(workouts, ds[i]).filter((e) => exKey(e.name) === k);
    if (hits.length) return { date: ds[i], ex: hits.reduce((a, b) => ((parseFloat(b.weight) || 0) > (parseFloat(a.weight) || 0) ? b : a)) };
  }
  return null;
}
// Same weight, all reps, two sessions running: time to add a little.
export function nextWeight(workouts, name, before) {
  const l = lifts(workouts)[exKey(name)];
  if (!l) return null;
  const byDay = {};
  l.entries.filter((e) => e.date < before && e.weight > 0).forEach((e) => { if (!byDay[e.date] || e.weight > byDay[e.date].weight) byDay[e.date] = e; });
  const ds = Object.keys(byDay).sort().slice(-2);
  if (ds.length < 2) return null;
  const [a, b] = ds.map((d) => byDay[d]);
  if (a.weight !== b.weight || b.reps < a.reps || setCount(b.ex) < setCount(a.ex) || b.reps < 5) return null;
  return b.weight + (b.weight >= 50 ? 5 : 2.5);
}
export function isBest(workouts, ex, date) {
  const w = parseFloat(ex.weight) || 0;
  if (!w || !isDone(ex)) return false;
  const l = lifts(workouts)[exKey(ex.name)];
  const prev = l ? l.entries.filter((e) => e.date < date && e.weight > 0) : [];
  return prev.length > 0 && w > Math.max(...prev.map((e) => e.weight));
}

const SIDE = new Set(["Warmup", "Cardio", "Other"]);
export function mainGroups(exs) {
  const n = {};
  (exs || []).forEach((e) => { if (!SIDE.has(e.group)) n[e.group] = (n[e.group] || 0) + Math.max(1, planned(e)); });
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
}
export function groupsLabel(gs) {
  const l = gs.slice(0, 3).map((g, i) => (i ? g.toLowerCase() : g));
  if (!l.length) return "Workout";
  return l.length === 1 ? l[0] : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
}

const strip = ({ name, group, sets, reps, weight, weightMode }) => ({ name, group, sets, reps, weight: weight === undefined ? "" : weight, weightMode });
function withLast(workouts, ex, before) {
  const last = lastTime(workouts, ex.name, before);
  if (!last) return strip(ex);
  const own = strip({ ...last.ex, group: ex.group });
  return { ...own, sets: planned(last.ex) || ex.sets };
}
// "Leg day" means the way *you* do legs: your fullest recent session, at your latest weights.
export function usualSession(workouts, groups, before) {
  const want = new Set(groups);
  const ds = trainedDates(workouts).filter((d) => d < before).reverse();
  const hits = [];
  for (const d of ds) {
    if (hits.length && daysBetween(d, hits[0].d) > 45) break; // an old routine isn't your usual any more
    const exs = doneOn(workouts, d).filter((e) => !SIDE.has(e.group));
    if (!exs.length) continue;
    const mg = new Set(mainGroups(exs));
    const inside = exs.filter((e) => want.has(e.group)).length / exs.length;
    if (inside >= 0.6 && groups.every((g) => mg.has(g))) hits.push({ d, exs });
    if (hits.length === 4) break;
  }
  if (hits.length) {
    const pick = hits.reduce((a, b) => (b.exs.length > a.exs.length ? b : a));
    if (pick.exs.length >= 3) {
      const seen = new Set();
      const exs = pick.exs.filter((e) => !seen.has(exKey(e.name)) && seen.add(exKey(e.name)));
      return { from: pick.d, exercises: exs.map((e) => withLast(workouts, e, before)) };
    }
  }
  // Not enough history: most-used lifts for those muscles, topped up from the templates.
  const all = lifts(workouts);
  const per = groups.length === 1 ? 6 : groups.length === 2 ? 3 : 2;
  const exs = [];
  groups.forEach((g) => {
    const mine = Object.values(all).filter((l) => l.group === g).sort((a, b) => b.entries.length - a.entries.length).map((l) => ({ name: l.name, group: g, sets: 3, reps: 10, weight: "" }));
    const stock = WORKOUT_TEMPLATES.flatMap((t) => t.exercises).filter((e) => e.group === g);
    const seen = new Set();
    mine.concat(stock).filter((e) => !seen.has(exKey(e.name)) && seen.add(exKey(e.name))).slice(0, per).forEach((e) => exs.push(withLast(workouts, e, before)));
  });
  return { from: null, exercises: exs };
}

const SPLITS = [["Back", "Biceps"], ["Chest", "Triceps"], ["Legs"], ["Shoulders"]];
export function coach(workouts, today) {
  const scored = SPLITS.map((groups) => {
    const lead = daysSince(workouts, groups[0], today);
    const all = groups.map((g) => daysSince(workouts, g, today)).map((d) => (d === null ? 99 : d));
    return { groups, lead, rest: Math.min(...all), score: lead === null ? 98 : lead };
  });
  const ready = scored.filter((s) => s.rest >= 2).sort((a, b) => b.score - a.score);
  if (!ready.length) return null;
  const p = ready[0];
  return {
    groups: p.groups, label: groupsLabel(p.groups),
    why: p.lead === null ? p.groups[0] + " isn't in your log yet." : "Longest rested. Last trained " + p.lead + " days ago.",
    ...usualSession(workouts, p.groups, today),
  };
}

export function weekStats(workouts, today) {
  const days = weekOf(today);
  const count = (ds) => ds.filter((d) => doneOn(workouts, d).length).length;
  return { days, sessions: count(days), last: count(days.map((d) => addDays(d, -7))) };
}
export function weekStreak(workouts, today) {
  let n = 0;
  let d = today;
  const hit = (x) => weekOf(x).some((y) => y <= today && doneOn(workouts, y).length);
  if (!hit(d)) d = addDays(d, -7);
  while (hit(d)) { n++; d = addDays(d, -7); }
  return n;
}
export function setsByGroup(workouts, dates) {
  const n = {};
  dates.forEach((d) => doneOn(workouts, d).forEach((e) => { if (!SIDE.has(e.group)) n[e.group] = (n[e.group] || 0) + setCount(e); }));
  return n;
}
export function allNames(workouts) {
  const seen = {};
  Object.values(lifts(workouts)).sort((a, b) => b.entries.length - a.entries.length).forEach((l) => { seen[l.key] = { name: l.name, group: l.group, mine: true }; });
  Object.keys(EXERCISE_LIBRARY).forEach((g) => EXERCISE_LIBRARY[g].forEach((name) => { const k = exKey(name); if (!seen[k]) seen[k] = { name, group: g, mine: false }; }));
  return seen;
}
