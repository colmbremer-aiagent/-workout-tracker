import React, { useMemo, useState } from "react";
import { MUSCLE_GROUPS } from "../lib/data.js";
import { parseLog, guessGroup } from "../lib/parse.js";
import * as S from "../lib/stats.js";
import { addDays, ago, dayName, fmt, weekOf } from "../lib/dates.js";
import { color, describe, describeCardio, Field, num, Num, Seg, Sheet, uid } from "../ui.jsx";

const lb = (v) => num(v) + " lb";
const QUICK = [["Back and biceps", ["Back", "Biceps"]], ["Chest and triceps", ["Chest", "Triceps"]], ["Legs", ["Legs"]], ["Shoulders", ["Shoulders"]], ["Core", ["Core"]], ["Full body", ["Legs", "Chest", "Back"]]];

function WeekStrip({ workouts, cardio, date, setDate, today }) {
  const days = weekOf(date);
  const nextOk = addDays(days[0], 7) <= today;
  return (
    <div className="week">
      <button className="quiet arrow" aria-label="Week before" onClick={() => setDate(addDays(date, -7))}>‹</button>
      {days.map((d) => {
        const gs = S.mainGroups(S.doneOn(workouts, d));
        const c = (cardio[d] || []).length > 0;
        return (
          <button key={d} className={"day" + (d === today ? " now" : "")} aria-pressed={d === date} disabled={d > today} onClick={() => setDate(d)}
            aria-label={fmt(d, { weekday: "long", month: "long", day: "numeric" }) + ", " + (gs.length ? S.groupsLabel(gs) : c ? "cardio" : "nothing logged")}>
            <span>{fmt(d, { weekday: "narrow" })}</span>
            <span className="stack">{gs.slice(0, 4).reverse().map((g) => <i key={g} style={{ background: color(g) }} />)}{c && <i style={{ background: color("Cardio") }} />}</span>
            <b>{+d.slice(8)}</b>
          </button>
        );
      })}
      <button className="quiet arrow" aria-label="Week after" disabled={!nextOk} onClick={() => { const n = addDays(date, 7); setDate(n > today ? today : n); }}>›</button>
    </div>
  );
}

function LogBox({ workouts, date, today, onAdd }) {
  const [text, setText] = useState("");
  const r = useMemo(() => (text.trim() ? parseLog(text, { workouts, today, date }) : null), [text, workouts, today, date]);
  const good = r ? r.items.filter((i) => i.kind !== "unknown") : [];
  const save = () => { onAdd(r.date, good); setText(""); };
  return (
    <section className="logbox">
      <label htmlFor="say">What did you do?</label>
      <textarea id="say" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Leg day. Or: incline db bench 3x10x45, cable flies 4x10x27.5, ran 2 miles in 19 min" />
      {r && (
        <div aria-live="polite">
          {r.session && <p className="dim">{r.session.from ? "Your usual, from " + fmt(r.session.from) + ", at your latest weights." : "A starter session. Fix any weights after you add it."}</p>}
          <ul className="plain">
            {r.items.map((i, n) => i.kind === "unknown"
              ? <li key={n} className="warn">Couldn't read "{i.text}". Try a name with sets and reps.</li>
              : <li key={n} className="parsed" style={{ "--c": i.kind === "lift" ? color(i.ex.group) : i.entry.color }}>
                <b>{i.kind === "lift" ? i.ex.name : i.entry.label}</b><span>{i.kind === "lift" ? describe(i.ex) : describeCardio(i.entry)}</span>
                {!r.session && i.flags.map((f) => <small key={f}>{f}</small>)}
              </li>)}
          </ul>
          {good.length > 0 && <button className="main" onClick={save}>Log {good.length === 1 ? "it" : "all " + good.length}{r.date !== today ? " for " + dayName(r.date, today) : ""}</button>}
        </div>
      )}
    </section>
  );
}

export function LiftSheet({ start, workouts, date, isNew, onSave, onDelete, onClose, canPair }) {
  const [f, setF] = useState({ name: "", group: "Back", sets: 3, reps: 10, weight: "", weightMode: "barbell", note: "", ...start });
  const [touched, setTouched] = useState(!isNew);
  const names = useMemo(() => S.allNames(workouts), [workouts]);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const last = S.lastTime(workouts, f.name, date);
  const next = S.nextWeight(workouts, f.name, date);
  const pickName = (name) => {
    const hit = names[S.exKey(name)];
    const g = hit ? hit.group : guessGroup(name);
    setF((x) => {
      const n = { ...x, name, group: touched || g === "Other" ? x.group : g };
      const l = isNew && hit && S.lastTime(workouts, name, date);
      return l ? { ...n, sets: S.planned(l.ex), reps: l.ex.reps, weight: l.ex.weight, weightMode: l.ex.weightMode || "barbell" } : n;
    });
  };
  const save = () => {
    const slash = String(f.reps).includes("/");
    const sets = slash ? String(f.reps).split("/").filter(Boolean).length : parseInt(f.sets, 10) || 1;
    const ex = { ...f, name: f.name.trim(), sets, reps: slash ? f.reps : parseInt(f.reps, 10) || 1, weight: parseFloat(f.weight) || "", note: (f.note || "").trim() || undefined };
    if (ex.done != null) ex.done = Math.min(ex.done, sets);
    onSave(ex);
  };
  return (
    <Sheet title={isNew ? "Add a lift" : "Edit lift"} onClose={onClose}>
      <Field label="Lift" wide><input list="lifts" value={f.name} onChange={(e) => pickName(e.target.value)} placeholder="Lat pulldown" /></Field>
      <datalist id="lifts">{Object.values(names).map((n) => <option key={n.name} value={n.name} />)}</datalist>
      {last && <p className="dim">Last time, {ago(last.date, date)}: {describe(last.ex)}</p>}
      <div className="grid2">
        <Field label="Sets"><Num step={1} value={f.sets} onChange={set("sets")} /></Field>
        <Field label="Reps"><Num step={1} value={f.reps} onChange={set("reps")} /></Field>
        <Field label={f.weightMode === "pair" ? "Pounds in each hand" : "Pounds"}><Num step={f.weight >= 50 ? 5 : 2.5} value={f.weight} onChange={set("weight")} placeholder="None" /></Field>
        <Field label="Muscle"><select value={f.group} onChange={(e) => { setTouched(true); set("group")(e.target.value); }}>{MUSCLE_GROUPS.map((g) => <option key={g}>{g}</option>)}</select></Field>
      </div>
      {next && next !== parseFloat(f.weight) && <button className="nudge" onClick={() => set("weight")(String(next))}>Two solid sessions in a row. Try {next} lb</button>}
      <Seg label="How it's loaded" value={f.weightMode || "barbell"} onChange={set("weightMode")} options={[["barbell", "Bar or machine"], ["pair", "Two dumbbells"], ["single", "One side"]]} />
      <Field label="Note" wide><input value={f.note || ""} onChange={(e) => set("note")(e.target.value)} placeholder="Seat 4, felt easy" /></Field>
      {canPair && <label className="check"><input type="checkbox" checked={!!f.supersetWithPrev} onChange={(e) => set("supersetWithPrev")(e.target.checked)} /> Superset with the lift above</label>}
      <button className="main" disabled={!f.name.trim()} onClick={save}>{isNew ? "Add lift" : "Save changes"}</button>
      {onDelete && <button className="danger" onClick={onDelete}>Delete lift</button>}
    </Sheet>
  );
}

function Lift({ ex, prev, workouts, date, onOpen, onTick }) {
  const last = S.lastTime(workouts, ex.name, date);
  const best = S.isBest(workouts, ex, date);
  const plan = ex.done != null;
  const next = plan && ex.done === 0 ? S.nextWeight(workouts, ex.name, date) : null;
  const reps = String(ex.reps).split("/");
  const linked = ex.supersetId && prev && prev.supersetId === ex.supersetId;
  return (
    <li className={"lift" + (linked ? " linked" : "")} style={{ "--c": color(ex.group) }}>
      <button className="lift-main" onClick={onOpen}>
        <b>{ex.name}</b>
        <span>{describe(ex)}</span>
        <small>{best ? "New best. " : ""}{next && next > ex.weight ? "Ready for " + next + " lb. " : ""}{last ? "Last: " + describe(last.ex) + ", " + ago(last.date, date) : "First time logged"}</small>
        {ex.note && !/^(x2 dumbbells|single dumbbell)/.test(ex.note) && <small>{ex.note}</small>}
      </button>
      {plan && (
        <div className="ticks" role="group" aria-label={"Sets of " + ex.name}>
          {Array.from({ length: S.planned(ex) }, (_, i) => (
            <button key={i} aria-pressed={i < ex.done} aria-label={"Set " + (i + 1)} onClick={() => onTick(i < ex.done ? i : i + 1)}>{reps[i] || reps[0]}</button>
          ))}
        </div>
      )}
    </li>
  );
}

export default function Today({ workouts, setWorkouts, cardio, setCardio, templates, setTemplates, date, setDate, today, toast, startRest }) {
  const [edit, setEdit] = useState(null);
  const [other, setOther] = useState(null);
  const exs = workouts[date] || [];
  const runs = cardio[date] || [];
  const plan = useMemo(() => S.coach(workouts, date), [workouts, date]);
  const week = S.weekStats(workouts, today);
  const streak = S.weekStreak(workouts, today);
  const open = exs.some(S.isOpen);
  const shown = other || plan;

  const change = (next, msg) => { const before = workouts; setWorkouts(next); if (msg) toast(msg, () => setWorkouts(before)); };
  const setDay = (d, list, msg) => change({ ...workouts, [d]: list }, msg);
  const append = (list, planned) => {
    setDay(date, exs.concat(list.map((e) => ({ ...e, id: uid(), ...(planned ? { done: 0 } : {}) }))), planned ? "Ready. Tap each set as you finish it." : list.length + " lifts logged");
    setOther(null);
  };
  const addParsed = (d, items) => {
    const beforeW = workouts, beforeC = cardio;
    const ls = items.filter((i) => i.kind === "lift").map((i) => ({ ...i.ex, id: uid() }));
    const cs = items.filter((i) => i.kind === "cardio").map((i) => ({ ...i.entry, id: uid() }));
    if (ls.length) setWorkouts({ ...workouts, [d]: (workouts[d] || []).concat(ls) });
    if (cs.length) setCardio({ ...cardio, [d]: (cardio[d] || []).concat(cs) });
    setDate(d);
    const bests = ls.filter((e) => S.isBest(beforeW, e, d));
    toast(bests.length ? "Logged. New best on " + bests[0].name.toLowerCase() : "Logged", () => { setWorkouts(beforeW); setCardio(beforeC); });
  };
  const saveLift = (f) => {
    const { supersetWithPrev, ...ex } = f;
    const i = edit.id ? exs.findIndex((e) => e.id === edit.id) : exs.length;
    const list = exs.slice();
    if (i > 0) {
      const p = list[i - 1];
      if (supersetWithPrev) { const sid = p.supersetId || "ss-" + uid(); list[i - 1] = { ...p, supersetId: sid }; ex.supersetId = sid; } else if (p.supersetId && ex.supersetId === p.supersetId) delete ex.supersetId;
    }
    list[i] = { ...ex, id: edit.id || uid() };
    setDay(date, list, edit.id ? "Saved" : "Lift added");
    setEdit(null);
  };
  const tick = (ex, done) => {
    setDay(date, exs.map((e) => (e.id === ex.id ? { ...e, done } : e)));
    if (done > ex.done && date === today) startRest(ex.name);
  };
  const finish = () => {
    // Drop what wasn't done, and store finished plans the same way as anything else.
    const list = exs.filter(S.isDone).map((e) => {
      if (e.done == null) return e;
      const { done, ...x } = e;
      return String(x.reps).includes("/") ? { ...x, reps: String(x.reps).split("/").slice(0, done).join("/"), sets: done } : { ...x, sets: done };
    });
    setDay(date, list, list.length ? "Workout finished. " + lb(S.volume(list)) + " moved" : "Plan cleared");
  };
  const editing = edit && exs.find((e) => e.id === edit.id);
  const at = editing ? exs.indexOf(editing) : exs.length;

  return (
    <>
      <div className="row head">
        <h1>{dayName(date, today)}</h1>
        <label className="datepick">Pick a date<input type="date" aria-label="Pick a date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value > today ? today : e.target.value)} /></label>
      </div>
      <WeekStrip {...{ workouts, cardio, date, setDate, today }} />
      <p className="dim tally">{week.sessions} {week.sessions === 1 ? "workout" : "workouts"} this week, {week.last} last week.{streak > 1 ? " " + streak + " weeks in a row." : ""}</p>

      <LogBox {...{ workouts, date, today }} onAdd={addParsed} />

      {exs.length > 0 && (
        <section>
          <div className="row"><h2>{S.groupsLabel(S.mainGroups(exs))}</h2>{S.volume(exs) > 0 && <span className="dim">{lb(S.volume(exs))}</span>}</div>
          <ul className="plain">{exs.map((ex, i) => <Lift key={ex.id} {...{ ex, workouts, date }} prev={exs[i - 1]} onOpen={() => setEdit({ id: ex.id })} onTick={(n) => tick(ex, n)} />)}</ul>
          {exs.some((e) => e.done != null) && <button className="main" onClick={finish}>{open ? "Finish here" : "Finish workout"}</button>}
          {open && <p className="dim">Sets you didn't tap won't be counted.</p>}
        </section>
      )}
      {runs.length > 0 && (
        <section><h2>Cardio</h2><ul className="plain">{runs.map((c) => (
          <li key={c.id} className="lift" style={{ "--c": c.color }}><div className="lift-main"><b>{c.label}</b><span>{describeCardio(c)}</span></div>
            <button className="quiet" onClick={() => { const b = cardio; setCardio({ ...cardio, [date]: runs.filter((x) => x.id !== c.id) }); toast(c.label + " deleted", () => setCardio(b)); }}>Delete</button></li>))}</ul></section>
      )}

      {exs.length === 0 && shown && (
        <section className="next">
          <h2>{other ? other.label : "Up next: " + shown.label.toLowerCase()}</h2>
          <p className="dim">{other ? (other.from ? "From " + fmt(other.from) + ", at your latest weights." : "") : shown.why}</p>
          <ul className="plain">{shown.exercises.map((e, i) => <li key={i} className="parsed" style={{ "--c": color(e.group) }}><b>{e.name}</b><span>{describe(e)}</span></li>)}</ul>
          <div className="pair">
            {date === today && <button className="main" onClick={() => append(shown.exercises, true)}>Start this workout</button>}
            <button className={date === today ? "line" : "main"} onClick={() => append(shown.exercises, false)}>I already did it</button>
          </div>
        </section>
      )}
      {exs.length === 0 && !shown && <section><h2>Rest day</h2><p className="dim">You've worked every main muscle in the last two days.</p></section>}

      <section>
        <h2>{exs.length ? "Add more" : "Something else"}</h2>
        <div className="chips">
          <button onClick={() => setEdit({})}>Add a lift by hand</button>
          {QUICK.map(([label, gs]) => <button key={label} onClick={() => { const u = S.usualSession(workouts, gs, date); exs.length ? append(u.exercises, date === today) : setOther({ label, ...u }); }}>{label}</button>)}
          {Object.keys(templates).map((t) => <button key={t} onClick={() => { const u = { from: null, exercises: templates[t] }; exs.length ? append(u.exercises, date === today) : setOther({ label: t, ...u }); }}>{t}</button>)}
        </div>
        {exs.length > 0 && <button className="quiet" onClick={() => { const n = window.prompt("Name this workout so you can reuse it"); if (n && n.trim()) { setTemplates({ ...templates, [n.trim()]: exs.map(({ name, group, sets, reps, weight, weightMode }) => ({ name, group, sets, reps, weight, weightMode })) }); toast("Saved as " + n.trim()); } }}>Save this workout to reuse</button>}
      </section>

      {edit && <LiftSheet key={edit.id || "new"} isNew={!edit.id} start={editing ? { ...editing, supersetWithPrev: !!(editing.supersetId && at > 0 && exs[at - 1].supersetId === editing.supersetId) } : {}} canPair={at > 0}
        {...{ workouts, date }} onClose={() => setEdit(null)} onSave={saveLift}
        onDelete={editing && (() => { setDay(date, exs.filter((e) => e.id !== edit.id), editing.name + " deleted"); setEdit(null); })} />}
    </>
  );
}
