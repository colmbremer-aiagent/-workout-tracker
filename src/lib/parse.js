// Turns "incline db bench 3x10x45, cable flies 4x10 at 27.5, ran 2 miles in 19 min"
// into log entries. Runs on the phone: no server, no key, works offline.
import { tokens, exKey, allNames, lastTime, usualSession, planned } from "./stats.js";
import { addDays, toDate } from "./dates.js";

export const CARDIO = {
  run: { label: "Run", icon: "🏃", color: "#F5A0A0", re: /\b(ran|run|runs|running|jog|jogged|jogging)\b/ },
  walk: { label: "Walk", icon: "🚶", color: "#A0F5D4", re: /\b(walk|walked|hike|hiked)\b/ },
  yoga: { label: "Hot Yoga", icon: "🧘", color: "#F5C8A0", re: /\byoga\b/ },
  cycle: { label: "Cycle", icon: "🚴", color: "#A0D4F5", re: /\b(bike|biked|biking|cycle|cycled|cycling|spin|peloton)\b/ },
  swim: { label: "Swim", icon: "🏊", color: "#D4A0F5", re: /\b(swim|swam|swimming)\b/ },
  other: { label: "Other", icon: "⚡", color: "#F5F0A0", re: /\b(elliptical|stair climber|stairmaster|rowing machine|jump rope)\b/ },
};
export function cardioEntry(type, date, f) {
  const c = CARDIO[type];
  const distance = parseFloat(f.distance) || 0;
  let duration = parseFloat(f.duration) || 0;
  let pace = f.pace || "";
  const pm = /^(\d+)(?::(\d\d))?$/.exec(pace);
  if (pm && distance && !duration) duration = Math.round((+pm[1] + (+pm[2] || 0) / 60) * distance * 10) / 10;
  if (!pace && distance && duration && (type === "run" || type === "walk")) {
    const s = Math.round((duration * 60) / distance);
    pace = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  } else if (pm && !pm[2]) pace = pm[1] + ":00";
  return { type, label: c.label, icon: c.icon, color: c.color, date, duration, distance, pace, temp: f.temp || "", style: type === "yoga" ? f.style || "" : "", notes: f.notes || "", feel: f.feel || 0 };
}

const ONES = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const O = Object.keys(ONES).join("|"), T = Object.keys(TENS).join("|");
function digits(s) {
  return s
    .replace(new RegExp("\\b(?:one|a) (?:hundred)(?: and)?(?: (" + T + "))?(?:[ -]?(" + O + "))?\\b", "g"), (_, t, o) => 100 + (TENS[t] || 0) + (ONES[o] || 0))
    .replace(new RegExp("\\b(" + T + ")(?:[ -](" + O + "))?\\b", "g"), (_, t, o) => TENS[t] + (ONES[o] || 0))
    // "single arm" / "one arm" is part of a name, not a number
    .replace(new RegExp("\\b(" + O + ")\\b(?! (?:arm|leg|hand))", "g"), (_, o) => ONES[o]);
}

const WORDS = {
  chest: ["Chest"], tricep: ["Triceps"], back: ["Back"], bicep: ["Biceps"], shoulder: ["Shoulders"], delt: ["Shoulders"], leg: ["Legs"], lower: ["Legs"], quad: ["Legs"], glute: ["Legs"],
  core: ["Core"], ab: ["Core"], arm: ["Biceps", "Triceps"], push: ["Chest", "Shoulders", "Triceps"], pull: ["Back", "Biceps"], upper: ["Chest", "Back", "Shoulders"], full: ["Legs", "Chest", "Back"],
};
const FILLER = new Set("day workout session gym lift lifting today it was did do usual standard regular body just had went to hit normal same training trained worked out work".split(" "));
export function sessionGroups(text) {
  const out = [];
  for (const t of tokens(text)) {
    if (WORDS[t]) WORDS[t].forEach((g) => { if (!out.includes(g)) out.push(g); });
    else if (!FILLER.has(t)) return null;
  }
  return out.length ? out : null;
}

export function guessGroup(name) {
  const n = " " + tokens(name).join(" ") + " ";
  const has = (...w) => w.some((x) => n.includes(" " + x + " "));
  if (has("tricep", "skull", "pushdown", "dip")) return "Triceps";
  if (has("squat", "lunge", "leg", "calf", "hip", "glute", "hamstring", "adductor", "abductor", "quad") && !has("raise") ) return "Legs";
  if (has("calf")) return "Legs";
  if (has("crunch", "plank", "ab", "deadbug", "twist", "core", "sit") || (has("leg", "knee") && has("raise"))) return "Core";
  if (has("curl", "bicep")) return "Biceps";
  if (has("shoulder", "lateral", "raise", "shrug", "upright", "overhead", "military", "arnold", "delt", "rear")) return "Shoulders";
  if (has("row", "pull", "pulldown", "lat", "deadlift", "chin", "back")) return "Back";
  if (has("bench", "chest", "fly", "pec", "push", "press")) return "Chest";
  return "Other";
}
export function matchName(typed, names) {
  const k = exKey(typed);
  if (names[k]) return names[k];
  const a = new Set(k.split(" "));
  let best = null, bestScore = 0;
  Object.keys(names).forEach((nk) => {
    const b = nk.split(" ");
    const both = b.filter((x) => a.has(x)).length;
    const s = both / (a.size + b.length - both) + (names[nk].mine ? 0.05 : 0);
    if (s > bestScore) { bestScore = s; best = names[nk]; }
  });
  // Strict on purpose: "bench press" must never quietly become "incline bench press".
  return bestScore >= 0.75 ? best : null;
}

const NUM = "(\\d+(?:\\.\\d+)?)";
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function readNumbers(seg) {
  let s = " " + seg + " ";
  const r = { flags: [] };
  if (/\b(each hand|each arm|each side|per hand|per side|per arm|in each|each|a pair|pair|a hand)\b/.test(s)) r.mode = "pair";
  s = s.replace(/\b(in )?(each hand|each arm|each side|per hand|per side|per arm|each|a pair|pair|a hand)\b/g, " ");
  const take = (re, fn) => { const m = re.exec(s); if (m) { fn(m); s = s.replace(m[0], " "); return true; } return false; };
  const x = "\\s*(?:x|by)\\s*";
  const reps = "(\\d+(?:\\/\\d+)+|\\d+)";
  const triple = take(new RegExp("\\b(\\d+)" + x + reps + x + NUM), (m) => { r.sets = +m[1]; r.reps = m[2]; r.weight = +m[3]; });
  if (!triple) {
    take(new RegExp("(?:@|\\bat)\\s*" + NUM + "\\s*(?:lbs?|pounds?|#)?(?![\\d:]|\\s*(?:x|sets?|reps?)\\b)"), (m) => { r.weight = +m[1]; });
    if (r.weight === undefined) take(new RegExp("\\b" + NUM + "\\s*(?:lbs?|pounds?|#)(?=\\s|$)"), (m) => { r.weight = +m[1]; });
    take(new RegExp("\\b(\\d+)\\s*sets?\\s*(?:of|x)?\\s*" + reps + "(?:\\s*reps?)?"), (m) => { r.sets = +m[1]; r.reps = m[2]; }) ||
    take(new RegExp("\\b(\\d+)" + x + reps + "(?:\\s*reps?)?"), (m) => {
      const a = +m[1], b = +m[2];
      if (r.weight === undefined && b > 30) {
        if (a <= 6) { r.sets = a; r.weight = b; r.flags.push("Read " + b + " as the weight. Check the reps."); }
        else { r.sets = 1; r.reps = String(a); r.weight = b; }
      } else { r.sets = a; r.reps = m[2]; }
    });
    if (r.reps === undefined) take(new RegExp("\\b" + reps + "\\s*reps?\\b"), (m) => { r.reps = m[1]; });
    if (r.sets === undefined) take(/\b(\d+)\s*sets?\b/, (m) => { r.sets = +m[1]; });
    if (r.reps === undefined) take(/\b(\d+(?:\/\d+)+)\b/, (m) => { r.reps = m[1]; });
    if (r.weight === undefined) take(new RegExp("\\b" + NUM + "\\b"), (m) => { if (r.sets === undefined && r.reps === undefined && +m[1] <= 30) { r.sets = 1; r.reps = m[1]; } else r.weight = +m[1]; });
  }
  if (r.reps && r.reps.includes("/")) r.sets = r.reps.split("/").length;
  r.any = r.sets !== undefined || r.reps !== undefined || r.weight !== undefined;
  r.name = s.replace(/\b(lbs?|pounds?|reps?|sets?|at|for)\b/g, " ").replace(/[@:]/g, " ").replace(/\s+/g, " ").trim();
  return r;
}
function readCardio(s) {
  const f = {};
  let t = s;
  const pace = /(\d+)(?::(\d\d))?\s*(?:min(?:ute)?s?\s*)?(?:per |a |\/ ?)?(?:mile pace|mile|mi|pace)\b/.exec(t);
  if (pace && (/pace|per|\/|min/.test(pace[0]) || pace[2])) { f.pace = pace[1] + (pace[2] ? ":" + pace[2] : ""); t = t.replace(pace[0], " "); }
  const dist = /(\d+(?:\.\d+)?)\s*(miles?|mi|k|km)\b/.exec(t);
  if (dist) { f.distance = Math.round(+dist[1] * (/^k/.test(dist[2]) ? 0.6214 : 1) * 100) / 100; t = t.replace(dist[0], " "); }
  const hr = /(\d+(?:\.\d+)?|an?)\s*(?:hours?|hrs?|hr)\b/.exec(t);
  const min = /(\d+(?:\.\d+)?)\s*-?(?:minutes?|mins?|min|m)\b/.exec(t);
  if (hr || min) f.duration = (hr ? (parseFloat(hr[1]) || 1) * 60 : 0) + (min ? +min[1] : 0);
  const clock = !f.duration && /\b(\d+):(\d\d)\b/.exec(t);
  if (clock) f.duration = Math.round((+clock[1] + +clock[2] / 60) * 10) / 10;
  if (/hot power|power yoga/.test(t)) f.style = "Hot Power"; else if (/vinyasa/.test(t)) f.style = "Hot Vinyasa"; else if (/bikram/.test(t)) f.style = "Bikram"; else if (/\byin\b/.test(t)) f.style = "Yin";
  return f;
}
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function readDate(s, base, today) {
  let date = base;
  const cut = (re, d) => { if (re.test(s)) { s = s.replace(re, " "); date = d; } };
  cut(/\b(day before yesterday|2 days ago)\b/, addDays(today, -2));
  cut(/\b(yesterday|last night)('?s)?\b/, addDays(today, -1));
  cut(/\b(today|this morning|tonight)\b/, today);
  const m = new RegExp("\\b(?:on |last )?(" + DAYS.join("|") + ")\\b").exec(s);
  if (m) { const back = (toDate(today).getDay() - DAYS.indexOf(m[1]) + 7) % 7 || 7; date = addDays(today, -back); s = s.replace(m[0], " "); }
  return { s, date };
}

export function parseLog(text, { workouts, today, date: base }) {
  const names = allNames(workouts);
  let s = digits(String(text).toLowerCase().replace(/[×✕*]/g, "x").replace(/[’]/g, "'"));
  const dated = readDate(s, base || today, today);
  const date = dated.date;
  s = dated.s;
  const segs = [];
  s.split(/[\n,;:](?!\d\d)|\.(?=\s|$)|\b(?:and )?then\b/).forEach((p) => {
    let rest = p;
    // "… 3x10 at 45 and cable flies 4x10" is two lifts; "back and bis" is one phrase.
    for (let m; (m = /^(.*?\d.*?) (?:and|plus) (?=.*[a-z].*\d)(.*)$/.exec(rest)); rest = m[2]) segs.push(m[1]);
    segs.push(rest);
  });
  const items = [];
  const headers = [];
  let prev = null;
  segs.map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).forEach((seg) => {
    const type = Object.keys(CARDIO).find((k) => CARDIO[k].re.test(seg));
    if (type && !/\blunge/.test(seg) && !/\d+\s*x\s*\d+|\bsets?\b/.test(seg)) {
      prev = { kind: "cardio", type, f: readCardio(seg), flags: [] };
      items.push(prev);
      return;
    }
    const only = readCardio(seg);
    if (prev && prev.kind === "cardio" && (only.duration || only.distance || only.pace) && !/\d\s*x\s*\d/.test(seg)) { prev.f = { ...prev.f, ...only }; return; }
    const groups = /\d/.test(seg) ? null : sessionGroups(seg);
    if (groups) { headers.push(groups); return; }
    if (!/\d/.test(seg) && tokens(seg).every((t) => FILLER.has(t))) return;
    const n = readNumbers(seg);
    const typed = tokens(n.name).filter((t) => !["it", "was", "today"].includes(t)).length ? n.name.replace(/^(?:(?:i|we|then|and|also|just|did|do|some|today) )+/, "") : "";
    if (!typed) {
      // "10x135, 8x145, 6x155": once the sets are singles, 6x155 is six reps, not six sets.
      if (n.flags.length && prev && prev.kind === "lift" && prev.ex.sets === 1) { n.reps = String(n.sets); n.sets = 1; n.flags = []; }
      if (n.any && prev && prev.kind === "lift") items.push((prev = lift(prev.ex.name, prev.ex.group, n, prev.ex)));
      return;
    }
    const hit = matchName(typed, names);
    if (!n.any && !hit) { items.push({ kind: "unknown", text: typed }); return; }
    const name = hit ? hit.name : cap(typed);
    const last = lastTime(workouts, name, date);
    items.push((prev = lift(name, hit ? hit.group : guessGroup(typed), n, last && last.ex)));
  });
  let session = null;
  if (!items.length && headers.length) {
    const groups = [...new Set(headers.flat())];
    session = { groups, ...usualSession(workouts, groups, date) };
    session.exercises.forEach((ex) => items.push({ kind: "lift", ex, flags: [] }));
  }
  items.forEach((i) => {
    if (i.kind !== "cardio") return;
    i.entry = cardioEntry(i.type, date, i.f);
    if (!i.entry.duration) i.flags.push("No time given. Add minutes.");
  });
  return { date, items, session };
}
function lift(name, group, n, last) {
  const flags = n.flags.slice();
  const ex = {
    name, group,
    sets: n.sets !== undefined ? n.sets : last ? planned(last) : n.reps !== undefined ? 1 : 3,
    reps: n.reps !== undefined ? (n.reps.includes("/") ? n.reps : +n.reps) : last ? last.reps : 10,
    weight: n.weight !== undefined ? n.weight : last && last.weight ? last.weight : "",
  };
  if (typeof ex.reps === "string" && n.sets !== undefined && n.reps === undefined) ex.reps = parseInt(ex.reps, 10);
  const one = /single|one arm|\b1 arm/.test(name.toLowerCase());
  ex.weightMode = n.mode === "pair" && !one ? "pair" : one ? "single" : last && last.weightMode ? last.weightMode : /dumbbell/i.test(name) ? "pair" : "barbell";
  if (n.weight === undefined && ex.weight) flags.push("Weight from last time.");
  if (n.reps === undefined && !flags.some((f) => /reps/.test(f))) flags.push(last ? "Reps from last time." : "No reps given. Check them.");
  return { kind: "lift", ex, flags };
}
