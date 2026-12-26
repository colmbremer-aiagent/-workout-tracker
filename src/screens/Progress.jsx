import React, { useMemo, useState } from "react";
import BodyMap from "./BodyMap.jsx";
import * as S from "../lib/stats.js";
import { addDays, ago, fmt } from "../lib/dates.js";
import { Chart, color, describe, Field, num, Num, Seg, Sheet, uid } from "../ui.jsx";

const GROUPS = ["Back", "Chest", "Legs", "Shoulders", "Biceps", "Triceps", "Core"];
const short = (d) => fmt(d, { month: "short", day: "numeric" });

function LiftDetail({ lift, onClose }) {
  const [m, setM] = useState(lift.entries.some((e) => e.weight) ? "e1rm" : "reps");
  const byDay = {};
  lift.entries.forEach((e) => { const v = m === "volume" ? (byDay[e.date] || 0) + e.volume : Math.max(byDay[e.date] || 0, e[m]); byDay[e.date] = v; });
  const pts = Object.keys(byDay).sort().filter((d) => byDay[d] > 0).map((d) => ({ label: short(d), y: byDay[d] }));
  const best = lift.entries.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a));
  return (
    <Sheet title={lift.name} onClose={onClose}>
      <p>{best.weight ? <>Best: <b>{best.weight} lb</b> for {best.reps}, {short(best.date)}. Estimated one-rep max {num(Math.max(...lift.entries.map((e) => e.e1rm)))} lb.</> : <>Best: <b>{best.reps} reps</b>, {short(best.date)}.</>}</p>
      <Seg label="Chart" value={m} onChange={setM} options={[["e1rm", "Strength"], ["weight", "Weight"], ["volume", "Volume"], ["reps", "Reps"]]} />
      <Chart points={pts} tint={color(lift.group)} unit={m === "reps" ? "reps" : "lb"} />
      <ul className="plain rows">{lift.entries.slice().reverse().map((e, i) => <li key={i}><span>{fmt(e.date)}</span><b>{describe(e.ex)}</b></li>)}</ul>
    </Sheet>
  );
}

function Lifts({ workouts, today }) {
  const [open, setOpen] = useState(null);
  const all = useMemo(() => S.lifts(workouts), [workouts]);
  const list = Object.values(all).filter((l) => !["Cardio", "Warmup"].includes(l.group)).sort((a, b) => b.entries[b.entries.length - 1].date.localeCompare(a.entries[a.entries.length - 1].date) || b.entries.length - a.entries.length);
  const wk = S.setsByGroup(workouts, [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(today, -i)));
  const max = Math.max(10, ...Object.values(wk));
  return (
    <>
      <section><h2>Sets in the last 7 days</h2>
        <div className="bars">{GROUPS.map((g) => <div key={g}><span>{g}</span><i><i style={{ width: ((wk[g] || 0) / max) * 100 + "%", background: color(g) }} /></i><b>{wk[g] || 0}</b></div>)}</div>
        <p className="dim">About 10 sets a week per muscle is a common target for growth.</p>
      </section>
      <section><h2>Your lifts</h2>
        {!list.length && <p className="dim">Log a lift to start tracking it.</p>}
        <ul className="plain">{list.map((l) => {
          const w = l.entries.filter((e) => e.weight);
          const best = w.length ? Math.max(...w.map((e) => e.weight)) : null;
          const n = new Set(l.entries.map((e) => e.date)).size;
          return <li key={l.key}><button className="session" style={{ "--c": color(l.group) }} onClick={() => setOpen(l.key)}><b>{l.name}</b><time>{best ? best + " lb" : Math.max(...l.entries.map((e) => e.reps)) + " reps"}</time><span>{n} {n === 1 ? "day" : "days"}, last {ago(l.entries[l.entries.length - 1].date, today)}</span></button></li>;
        })}</ul>
      </section>
      {open && all[open] && <LiftDetail lift={all[open]} onClose={() => setOpen(null)} />}
    </>
  );
}

const LEVEL = { worked: "Worked today", sore: "Trained yesterday", recovering: "Two days' rest", fresh: "Ready" };
function Recovery({ workouts, today }) {
  const [pick, setPick] = useState(null);
  const days = {}, level = {};
  GROUPS.forEach((g) => { days[g] = S.daysSince(workouts, g, today); level[g] = S.recovery(days[g]); });
  return (
    <section>
      <BodyMap level={level} picked={pick} onPick={setPick} />
      <ul className="plain rows">{GROUPS.slice().sort((a, b) => (days[b] ?? 999) - (days[a] ?? 999)).map((g) => (
        <li key={g} className={pick === g ? "on" : ""}><span className={"dot " + level[g]}>{g}</span><b>{days[g] === null ? "Not logged yet" : days[g] < 3 ? LEVEL[level[g]] : days[g] + " days' rest"}</b></li>))}</ul>
      <p className="dim">Based only on days since you trained each muscle, not on how you feel.</p>
    </section>
  );
}

const MEASURES = [["weight", "Weight", "lb"], ["bodyfat", "Body fat", "%"], ["waist", "Waist", "in"], ["chest", "Chest", "in"], ["shoulder", "Shoulders", "in"], ["bicep", "Bicep", "in"], ["hips", "Hips", "in"], ["thigh", "Thigh", "in"], ["calf", "Calf", "in"], ["neck", "Neck", "in"]];
function Measurements({ body, setBody, today, toast }) {
  const [sel, setSel] = useState("weight");
  const [date, setDate] = useState(today);
  const [v, setV] = useState({});
  const [more, setMore] = useState(false);
  const [, label, unit] = MEASURES.find((m) => m[0] === sel);
  const pts = body.filter((e) => parseFloat(e[sel])).sort((a, b) => a.date.localeCompare(b.date)).map((e) => ({ label: short(e.date), y: parseFloat(e[sel]) }));
  const save = () => {
    const clean = Object.fromEntries(Object.entries(v).filter(([, x]) => parseFloat(x)));
    const old = body.find((e) => e.date === date) || {};
    const before = body;
    setBody(body.filter((e) => e.date !== date).concat([{ ...old, ...clean, date, id: old.id || uid() }]).sort((a, b) => b.date.localeCompare(a.date)));
    setV({}); toast("Measurements saved", () => setBody(before));
  };
  const has = Object.values(v).some((x) => parseFloat(x));
  return (
    <>
      <section>
        <div className="grid2">
          <Field label="Date"><input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} /></Field>
          {MEASURES.slice(0, more ? 10 : 1).map(([k, l, u]) => <Field key={k} label={l + " (" + u + ")"}><Num value={v[k] || ""} onChange={(x) => setV({ ...v, [k]: x })} /></Field>)}
        </div>
        {!more && <button className="quiet" onClick={() => setMore(true)}>Add waist, chest and others</button>}
        <button className="main" disabled={!has} onClick={save}>Save measurements</button>
      </section>
      <section>
        <div className="row"><h2>{label}</h2>{pts.length > 0 && <span className="dim">{pts[pts.length - 1].y} {unit}{pts.length > 1 ? ", " + (pts[pts.length - 1].y - pts[0].y >= 0 ? "+" : "−") + Math.abs(pts[pts.length - 1].y - pts[0].y).toFixed(1) + " since " + pts[0].label : ""}</span>}</div>
        <Chart points={pts} unit={unit} />
        <div className="chips">{MEASURES.map(([k, l]) => <button key={k} aria-pressed={sel === k} onClick={() => setSel(k)}>{l}</button>)}</div>
        <ul className="plain rows">{body.map((e) => <li key={e.id || e.date}><span>{fmt(e.date)}</span><b>{MEASURES.filter(([k]) => parseFloat(e[k])).map(([k, l, u]) => l + " " + e[k] + (u === "%" ? "%" : " " + u)).join(", ")}</b>
          <button className="quiet" onClick={() => { const b = body; setBody(body.filter((x) => x !== e)); toast("Deleted", () => setBody(b)); }}>Delete</button></li>)}</ul>
      </section>
    </>
  );
}

export default function Progress(p) {
  const [view, setView] = useState("lifts");
  return (
    <>
      <h1>Progress</h1>
      <Seg label="View" value={view} onChange={setView} options={[["lifts", "Lifts"], ["recovery", "Recovery"], ["body", "Body"]]} />
      {view === "lifts" && <Lifts {...p} />}
      {view === "recovery" && <Recovery {...p} />}
      {view === "body" && <Measurements {...p} />}
    </>
  );
}
