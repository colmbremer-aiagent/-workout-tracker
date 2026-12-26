import React, { useRef, useState } from "react";
import { CARDIO, cardioEntry } from "../lib/parse.js";
import { addDays, dayName, fmt, toDate } from "../lib/dates.js";
import * as Store from "../lib/store.js";
import { describe, describeCardio, Field, num, Num, Seg, uid } from "../ui.jsx";

const FEEL = [["1", "Rough"], ["2", "Hard"], ["3", "OK"], ["4", "Good"], ["5", "Great"]];
const STYLES = ["Hot Vinyasa", "Hot Power", "Bikram", "Yin", "Restorative", "Other"];
function Cardio({ cardio, setCardio, today, toast }) {
  const blank = { distance: "", duration: "", pace: "", temp: "", style: "Hot Vinyasa", feel: "3", notes: "" };
  const [type, setType] = useState("run");
  const [date, setDate] = useState(today);
  const [f, setF] = useState(blank);
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const far = ["run", "walk", "cycle", "swim"].includes(type);
  const save = () => {
    const e = { ...cardioEntry(type, date, { ...f, feel: +f.feel }), id: uid() };
    const b = cardio;
    setCardio({ ...cardio, [date]: (cardio[date] || []).concat([e]) });
    setF(blank); toast(e.label + " logged", () => setCardio(b));
  };
  const all = Object.keys(cardio).sort().reverse().flatMap((d) => (cardio[d] || []).map((e) => ({ ...e, d })));
  const recent = all.filter((e) => e.d > addDays(today, -30));
  const miles = (t) => recent.filter((e) => e.type === t).reduce((a, e) => a + (e.distance || 0), 0).toFixed(1);
  return (
    <>
      <p className="dim">Last 30 days: {miles("run")} miles run, {miles("walk")} walked, {recent.filter((e) => e.type === "yoga").length} yoga classes.</p>
      <div className="chips">{Object.keys(CARDIO).map((k) => <button key={k} aria-pressed={type === k} onClick={() => setType(k)}>{CARDIO[k].icon} {CARDIO[k].label}</button>)}</div>
      <div className="grid2">
        <Field label="Date"><input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} /></Field>
        <Field label="Minutes"><Num value={f.duration} onChange={set("duration")} /></Field>
        {far && <Field label="Miles"><Num value={f.distance} onChange={set("distance")} /></Field>}
        {type === "yoga" && <><Field label="Style"><select value={f.style} onChange={(e) => set("style")(e.target.value)}>{STYLES.map((s) => <option key={s}>{s}</option>)}</select></Field><Field label="Room (°F)"><Num value={f.temp} onChange={set("temp")} /></Field></>}
      </div>
      <Seg label="How it felt" value={f.feel} onChange={set("feel")} options={FEEL} />
      <Field label="Note" wide><input value={f.notes} onChange={(e) => set("notes")(e.target.value)} /></Field>
      <button className="main" disabled={!parseFloat(f.duration) && !parseFloat(f.distance)} onClick={save}>Log {CARDIO[type].label.toLowerCase()}</button>
      <ul className="plain rows">{all.slice(0, 60).map((e) => <li key={e.d + e.id}><span>{fmt(e.d)}</span><b>{e.label}: {describeCardio(e)}{e.notes ? ". " + e.notes : ""}</b>
        <button className="quiet" onClick={() => { const b = cardio; setCardio({ ...cardio, [e.d]: cardio[e.d].filter((x) => x.id !== e.id) }); toast(e.label + " deleted", () => setCardio(b)); }}>Delete</button></li>)}</ul>
    </>
  );
}

const MACROS = [["calories", "Calories", ""], ["protein", "Protein", " g"], ["carbs", "Carbs", " g"], ["fat", "Fat", " g"], ["water", "Water", " oz"]];
const MEALS = ["breakfast", "lunch", "dinner", "snack", "pre-workout", "post-workout"];
function Food({ nutrition, setNutrition, goals, setGoals, today, toast }) {
  const [date, setDate] = useState(today);
  const [meal, setMeal] = useState("breakfast");
  const [f, setF] = useState({});
  const [eg, setEg] = useState(false);
  const g = { calories: 2000, protein: 150, carbs: 200, fat: 65, water: 64, ...goals };
  const list = nutrition[date] || [];
  const tot = (k) => list.reduce((a, e) => a + (e[k] || 0), 0);
  const add = (e) => { const b = nutrition; setNutrition({ ...nutrition, [date]: list.concat([{ calories: 0, protein: 0, carbs: 0, fat: 0, water: 0, notes: "", ...e, date, id: uid() }]) }); toast("Logged", () => setNutrition(b)); };
  const save = () => { add({ meal, notes: f.notes || "", ...Object.fromEntries(MACROS.map(([k]) => [k, parseFloat(f[k]) || 0])) }); setF({}); };
  // Things you eat often, one tap to log again.
  const seen = {};
  Object.keys(nutrition).sort().reverse().slice(0, 60).forEach((d) => (nutrition[d] || []).forEach((e) => { if (e.notes) { const k = e.notes.toLowerCase(); seen[k] = seen[k] || { e, n: 0 }; seen[k].n++; } }));
  const often = Object.values(seen).sort((a, b) => b.n - a.n).slice(0, 5);
  return (
    <>
      <Field label="Date"><input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} /></Field>
      <div className="bars food">{MACROS.map(([k, l, u]) => <div key={k}><span>{l}</span><i><i style={{ width: Math.min(100, (tot(k) / (g[k] || 1)) * 100) + "%" }} /></i><b>{num(tot(k))} / {g[k]}{u}</b></div>)}</div>
      <button className="quiet" onClick={() => setEg(!eg)}>{eg ? "Done with goals" : "Change goals"}</button>
      {eg && <div className="grid2">{MACROS.map(([k, l, u]) => <Field key={k} label={l + (u ? " (" + u.trim() + ")" : "")}><Num value={g[k]} onChange={(v) => setGoals({ ...g, [k]: parseFloat(v) || 0 })} /></Field>)}</div>}
      <div className="chips"><button onClick={() => add({ meal: "snack", water: 16 })}>+ 16 oz water</button>{often.map(({ e }) => <button key={e.id} onClick={() => add({ ...e, meal })}>{e.notes}</button>)}</div>
      <div className="grid2">
        <Field label="What" wide><input value={f.notes || ""} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Chicken and rice" /></Field>
        <Field label="Meal"><select value={meal} onChange={(e) => setMeal(e.target.value)}>{MEALS.map((m) => <option key={m} value={m}>{m[0].toUpperCase() + m.slice(1)}</option>)}</select></Field>
        {MACROS.map(([k, l, u]) => <Field key={k} label={l + (u ? " (" + u.trim() + ")" : "")}><Num value={f[k] || ""} onChange={(v) => setF({ ...f, [k]: v })} /></Field>)}
      </div>
      <button className="main" disabled={!MACROS.some(([k]) => parseFloat(f[k]))} onClick={save}>Log food</button>
      <ul className="plain rows">{list.map((e) => <li key={e.id}><span>{e.notes || e.meal}</span><b>{MACROS.filter(([k]) => e[k]).map(([k, l, u]) => e[k] + (u || " cal") + (k === "calories" ? "" : " " + l.toLowerCase())).join(", ")}</b>
        <button className="quiet" onClick={() => { const b = nutrition; setNutrition({ ...nutrition, [date]: list.filter((x) => x.id !== e.id) }); toast("Deleted", () => setNutrition(b)); }}>Delete</button></li>)}</ul>
    </>
  );
}

function platesFor(target, bar) {
  let side = (target - bar) / 2;
  const out = [];
  [45, 35, 25, 10, 5, 2.5].forEach((p) => { while (side >= p - 1e-9) { out.push(p); side -= p; } });
  return { out, left: Math.round(side * 200) / 100 };
}
function Calculators({ startRest }) {
  const [w, setW] = useState("135");
  const [r, setR] = useState("5");
  const [bar, setBar] = useState("45");
  const W = parseFloat(w) || 0, B = parseFloat(bar) || 0, R = Math.min(15, parseInt(r, 10) || 1);
  const max = R === 1 ? W : W * (1 + R / 30);
  const pl = (x) => { const p = platesFor(x, B); return p.out.length ? p.out.join(" + ") : "just the bar"; };
  const round = (x) => Math.max(B, Math.round(x / 5) * 5);
  const p = platesFor(W, B);
  return (
    <>
      <div className="grid2">
        <Field label="Weight (lb)"><Num step={5} value={w} onChange={setW} /></Field>
        <Field label="Reps"><Num step={1} value={r} onChange={setR} /></Field>
        <Field label="Bar"><select value={bar} onChange={(e) => setBar(e.target.value)}><option value="45">45 lb</option><option value="35">35 lb</option><option value="25">25 lb</option><option value="0">No bar</option></select></Field>
      </div>
      {W < B ? <p>That's lighter than the bar.</p> : <>
        <section><h2>Plates on each side</h2>
          <div className="plates" aria-hidden="true">{p.out.map((x, i) => <i key={i} style={{ height: 34 + x * 1.3 }}>{x}</i>)}</div>
          <p>{pl(W)}{p.left > 0 ? ". " + p.left + " lb short of your target." : ""}</p></section>
        <section><h2>Warm-up</h2><ul className="plain rows">{[[0, 10], [0.5, 5], [0.7, 3], [0.85, 2]].map(([k, n]) => { const x = k ? round(W * k) : B; return (x < W && x > 0) ? <li key={k}><span>{x} lb × {n}</span><b>{pl(x)}</b></li> : null; })}<li><span>{W} lb × {R}</span><b>Working set</b></li></ul></section>
      </>}
      <section><h2>Estimated one-rep max: {num(max)} lb</h2><ul className="plain rows">{[90, 80, 70, 60].map((k) => <li key={k}><span>{k}%</span><b>{num((max * k) / 100)} lb</b></li>)}</ul></section>
      <section><h2>Rest timer</h2><div className="chips">{[45, 60, 90, 120, 180].map((s) => <button key={s} onClick={() => startRest("", s)}>{s < 60 ? s + " sec" : s / 60 + " min"}</button>)}</div><p className="dim">It also starts by itself when you tap a set. Keep the app open to hear it.</p></section>
    </>
  );
}

function Templates({ templates, setTemplates, toast }) {
  const names = Object.keys(templates);
  return names.length ? <ul className="plain">{names.map((n) => <li key={n} className="session"><b>{n}</b><button className="quiet" onClick={() => { const b = templates; const { [n]: _, ...rest } = templates; setTemplates(rest); toast(n + " deleted", () => setTemplates(b)); }}>Delete</button><span>{templates[n].map((e) => e.name + " " + describe(e)).join(", ")}</span></li>)}</ul>
    : <p className="dim">Log a workout on Today, then choose "Save this workout to reuse". It will show up as a button there.</p>;
}

function Backup({ users, reload, toast }) {
  const file = useRef(null);
  const [age, setAge] = useState(Store.backupAge());
  const [err, setErr] = useState("");
  const load = (b, label) => {
    const c = Store.checkBackup(b);
    if (!c) { setErr("That file isn't a workout backup. Pick one named workout-backup, ending in .json."); return; }
    setErr("");
    if (!window.confirm("Replace what's on this phone with " + label + "?\n\n" + c.sessions + " workouts for " + c.people.join(", ") + ".")) return;
    const undo = Store.collect(users);
    if (!Store.restore(b)) { setErr("There wasn't enough space to restore everything. Free up storage and try again."); reload(); return; }
    reload(); toast("Restored " + c.sessions + " workouts", () => { Store.restore(undo); reload(); });
  };
  return (
    <>
      <p>{age === null ? "You haven't saved a backup from this phone yet." : "Last backup: " + (age === 0 ? "today" : age === 1 ? "yesterday" : age + " days ago") + "."} Your log lives only on this phone, so a copy in iCloud Drive protects it.</p>
      <button className="main" onClick={async () => { if (await Store.backupNow(users)) { setAge(0); toast("Backup saved"); } }}>Save a backup</button>
      <button className="line" onClick={() => file.current.click()}>Restore from a file</button>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; let b = null; try { b = JSON.parse(await f.text()); } catch (x) { /* handled by the check below */ } load(b, "this backup"); }} />
      {err && <p className="warn" role="alert">{err}</p>}
      <section><h2>Go back to an earlier day</h2>
        <p className="dim">The first time you open the app each day, it keeps a copy of your log. The last 7 are here.</p>
        <ul className="plain rows">{Store.snapshots().map(({ day }) => { const c = Store.checkBackup(Store.readSnapshot(day)); return c && <li key={day}><span>{fmt(day)}</span><b>{c.sessions} workouts</b><button className="quiet" onClick={() => load(Store.readSnapshot(day), "the copy from " + fmt(day))}>Restore</button></li>; })}</ul></section>
    </>
  );
}

const TINTS = ["#D4FF6E", "#A0D4F5", "#F5A0A0", "#F5C8A0", "#D4A0F5", "#A0F5D4"];
function People({ users, active, setPeople, toast }) {
  const [name, setName] = useState("");
  const edit = (u, patch) => { const n = users.map((x) => (x.id === u.id ? { ...x, ...patch } : x)); setPeople(n, n.find((x) => x.id === active.id)); };
  return (
    <>
      <ul className="plain">{users.map((u) => (
        <li key={u.id} className="person">
          <Field label={u.id === active.id ? "Logging as" : "Name"}><input value={u.name} onChange={(e) => edit(u, { name: e.target.value })} onBlur={() => !u.name.trim() && edit(u, { name: "Me" })} /></Field>
          <div className="swatches" role="group" aria-label={"Color for " + u.name}>{TINTS.map((c, i) => <button key={c} aria-label={"Color " + (i + 1)} aria-pressed={u.color === c} style={{ background: c }} onClick={() => edit(u, { color: c })} />)}</div>
          {u.id !== active.id && <div className="pair"><button className="line" onClick={() => { setPeople(users, u); toast("Logging as " + u.name); }}>Switch to {u.name}</button>
            <button className="danger" onClick={() => { if (!window.confirm("Delete " + u.name + " and all their workouts?")) return; const undo = Store.collect(users); Object.values(Store.PARTS).forEach((k) => localStorage.removeItem(k(u.id))); setPeople(users.filter((x) => x.id !== u.id), active); toast(u.name + " deleted", () => { Store.restore(undo); setPeople(users, active); }); }}>Delete</button></div>}
        </li>))}</ul>
      {users.length < 6 && <><Field label="Add someone" wide><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" /></Field>
        <button className="main" disabled={!name.trim()} onClick={() => { const u = { id: "user-" + uid(), name: name.trim(), color: TINTS[users.length % TINTS.length] }; setPeople(users.concat([u]), u); setName(""); toast("Logging as " + u.name); }}>Add and switch to them</button></>}
    </>
  );
}

const PAGES = {
  cardio: ["Cardio", "Runs, walks, yoga, rides", Cardio],
  food: ["Food and water", "Meals, protein and daily goals", Food],
  calc: ["Plates and max", "Plate, warm-up and one-rep max calculators, rest timer", Calculators],
  templates: ["Saved workouts", "Your own reusable sessions", Templates],
  backup: ["Backup", "Save, restore, or undo a bad day", Backup],
  people: ["People", "Names and separate logs", People],
};
export default function More(props) {
  const { page, setPage } = props;
  const age = Store.backupAge();
  if (page && PAGES[page]) {
    const [title, , Page] = PAGES[page];
    return <><button className="quiet back" onClick={() => setPage(null)}>‹ More</button><h1>{title}</h1><Page {...props} /></>;
  }
  return <><h1>More</h1><ul className="plain">{Object.keys(PAGES).map((k) => <li key={k}><button className="session" onClick={() => setPage(k)}><b>{PAGES[k][0]}</b><span>{k === "backup" && (age === null || age > 7) ? <em>{age === null ? "No backup yet" : "Last backup was " + age + " days ago"}</em> : PAGES[k][1]}</span></button></li>)}</ul></>;
}
