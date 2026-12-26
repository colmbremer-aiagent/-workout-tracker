import React, { useCallback, useEffect, useRef, useState } from "react";
import * as Store from "./lib/store.js";
import { todayIso } from "./lib/dates.js";
import Today from "./screens/Today.jsx";
import History from "./screens/History.jsx";
import Progress from "./screens/Progress.jsx";
import More from "./screens/More.jsx";

Store.migrate();
const first = Store.loadUsers();
Store.dailySnapshot(first.users);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const PART_NAMES = Object.keys(Store.PARTS);
const loadAll = (id) => Object.fromEntries(PART_NAMES.map((p) => [p, Store.loadPart(p, id)]));

let audio;
function beep() {
  try {
    [0, 0.25, 0.5].forEach((t) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.18);
      o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.2);
    });
  } catch (e) { /* no sound available */ }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}
function RestBar({ rest, setRest }) {
  const [now, setNow] = useState(Date.now());
  const rang = useRef(false);
  const left = Math.ceil((rest.end - now) / 1000);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  useEffect(() => { rang.current = false; }, [rest.end]);
  useEffect(() => {
    if (left > 0) return;
    if (!rang.current) { rang.current = true; if (left > -3) beep(); }
    if (left < -8) setRest(null);
  }, [left]);
  useEffect(() => { let lock; if (navigator.wakeLock) navigator.wakeLock.request("screen").then((l) => { lock = l; }, () => {}); return () => { if (lock) lock.release().catch(() => {}); }; }, []);
  const shift = (d) => { const total = Math.max(15, rest.total + d); setRest({ ...rest, end: Math.max(Date.now(), rest.end) + d * 1000, total }); try { localStorage.setItem("wk-rest", String(total)); } catch (e) { /* storage blocked */ } };
  return (
    <div className={"rest" + (left <= 0 ? " done" : "")} role="timer" style={{ "--p": Math.max(0, Math.min(1, left / rest.total)) }}>
      <b>{left > 0 ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") : "Go"}</b>
      <span>{rest.name ? "Rest, " + rest.name.toLowerCase() : "Rest"}</span>
      <button onClick={() => shift(-15)} aria-label="15 seconds less">−15</button><button onClick={() => shift(15)} aria-label="15 seconds more">+15</button><button onClick={() => setRest(null)}>Skip</button>
    </div>
  );
}

const TABS = [["today", "Today"], ["history", "History"], ["progress", "Progress"], ["more", "More"]];
export default function App() {
  const [users, setUsers] = useState(first.users);
  const [active, setActive] = useState(first.active);
  const [data, setData] = useState(() => loadAll(first.active.id));
  const [tab, setTab] = useState("today");
  const [page, setPage] = useState(null);
  const [today, setToday] = useState(todayIso());
  const [date, setDate] = useState(today);
  const [note, setNote] = useState(null);
  const [failed, setFailed] = useState(false);
  const [rest, setRest] = useState(null);

  // The app can sit open overnight. Roll over to the new day when it does.
  useEffect(() => {
    const check = () => { const t = todayIso(); setToday((old) => { if (t !== old) { setDate((d) => (d === old ? t : d)); Store.dailySnapshot(Store.loadUsers().users); } return t; }); };
    const i = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(i); document.removeEventListener("visibilitychange", check); };
  }, []);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), note.undo ? 7000 : 3000); return () => clearTimeout(t); }, [note]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, page]);

  const save = (part) => (v) => { setData((d) => ({ ...d, [part]: v })); setFailed(!Store.savePart(part, active.id, v)); };
  const toast = useCallback((msg, undo) => setNote({ msg, undo, id: Date.now() }), []);
  const setPeople = (list, who) => { Store.saveUsers(list, who); setUsers(list); setActive(who); if (who.id !== active.id) { setData(loadAll(who.id)); setDate(today); setRest(null); setNote(null); } };
  const reload = () => { const u = Store.loadUsers(); setUsers(u.users); setActive(u.active); setData(loadAll(u.active.id)); };
  const startRest = (name, secs) => {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) { /* no sound available */ }
    let total = secs;
    if (!total) { try { total = +localStorage.getItem("wk-rest") || 90; } catch (e) { total = 90; } }
    setRest({ name, total, end: Date.now() + total * 1000 });
  };
  const go = (t) => { setTab(t); setPage(null); if (t === "today") setDate(today); };
  const setters = Object.fromEntries(PART_NAMES.map((p) => ["set" + p[0].toUpperCase() + p.slice(1), save(p)]));
  const props = { ...data, ...setters, today, date, setDate, toast, startRest, users, active, setPeople, reload, page, setPage, openDay: (d) => { setDate(d); setTab("today"); window.scrollTo(0, 0); } };

  return (
    <>
      <main key={active.id}>
        {users.length > 1 && <button className="who" style={{ "--c": active.color }} onClick={() => { setTab("more"); setPage("people"); }}>Logging as {active.name}</button>}
        {failed && <p className="warn" role="alert">That didn't save. This phone's browser storage is full or blocked. Save a backup from More, then free up space.</p>}
        {tab === "today" && <Today {...props} />}
        {tab === "history" && <History {...props} />}
        {tab === "progress" && <Progress {...props} />}
        {tab === "more" && <More {...props} />}
      </main>
      <div className="dock">
        {note && <div className="toast" role="status" key={note.id}><span>{note.msg}</span>{note.undo && <button onClick={() => { note.undo(); setNote(null); }}>Undo</button>}</div>}
        {rest && <RestBar rest={rest} setRest={setRest} />}
        <nav aria-label="Main">{TABS.map(([k, l]) => <button key={k} aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}>{l}</button>)}</nav>
      </div>
    </>
  );
}
