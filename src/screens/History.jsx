import React, { useState } from "react";
import * as S from "../lib/stats.js";
import { addDays, fmt } from "../lib/dates.js";
import { color, num } from "../ui.jsx";

export default function History({ workouts, cardio, today, openDay }) {
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(30);
  const want = S.tokens(q);
  const days = [...new Set(S.trainedDates(workouts).concat(Object.keys(cardio).filter((d) => (cardio[d] || []).length)))].sort().reverse()
    .filter((d) => !want.length || S.doneOn(workouts, d).some((e) => want.every((t) => (" " + S.exKey(e.name) + " " + e.group.toLowerCase()).includes(t))) || (cardio[d] || []).some((c) => want.every((t) => c.label.toLowerCase().includes(t))));
  const months = {};
  days.slice(0, limit).forEach((d) => (months[d.slice(0, 7)] = months[d.slice(0, 7)] || []).push(d));
  return (
    <>
      <h1>History</h1>
      <input type="search" aria-label="Find a lift" placeholder="Find a lift or muscle" value={q} onChange={(e) => setQ(e.target.value)} />
      {!days.length && <p className="dim">{q ? "Nothing matches that." : "Your workouts show up here once you log one."}</p>}
      {Object.keys(months).map((m) => {
        const all = S.trainedDates(workouts).filter((d) => d.startsWith(m));
        const first = m + "-01";
        const lead = (new Date(first + "T12:00:00").getDay() + 6) % 7;
        const n = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
        return (
          <section key={m}>
            <div className="row"><h2>{fmt(first, { month: "long", year: "numeric" })}</h2><span className="dim">{all.length} {all.length === 1 ? "workout" : "workouts"}, {num(all.reduce((a, d) => a + S.volume(workouts[d]), 0))} lb</span></div>
            {!q && <div className="month">
              {Array.from({ length: lead }, (_, i) => <span key={"x" + i} />)}
              {Array.from({ length: n }, (_, i) => {
                const d = addDays(first, i);
                const gs = S.mainGroups(S.doneOn(workouts, d)).slice(0, 3);
                if ((cardio[d] || []).length) gs.push("Cardio");
                return <button key={d} disabled={d > today} className={gs.length ? "hit" : ""} onClick={() => openDay(d)} aria-label={fmt(d, { month: "long", day: "numeric" }) + (gs.length ? ", " + S.groupsLabel(gs) : ", add a workout")}>
                  <span>{i + 1}</span><span className="bar">{gs.map((g) => <i key={g} style={{ background: color(g) }} />)}</span></button>;
              })}
            </div>}
            <ul className="plain">{months[m].map((d) => {
              const exs = S.doneOn(workouts, d);
              const gs = S.mainGroups(exs);
              const cs = (cardio[d] || []).map((c) => c.label);
              return <li key={d}><button className="session" onClick={() => openDay(d)}>
                <b>{gs.length ? S.groupsLabel(gs) : cs.length ? cs.join(", ") : "Workout"}</b><time>{fmt(d)}</time>
                <span>{exs.map((e) => e.name).concat(gs.length ? cs : []).join(", ")}</span></button></li>;
            })}</ul>
          </section>
        );
      })}
      {days.length > limit && <button className="line" onClick={() => setLimit(limit + 60)}>Show older</button>}
    </>
  );
}
