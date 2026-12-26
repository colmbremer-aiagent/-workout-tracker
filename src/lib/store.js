// Everything lives in this browser's localStorage. The key names below are the ones the
// first version of the app used: changing them would orphan people's history.
import { todayIso } from "./dates.js";
import { CARDIO } from "./parse.js";

export const USERS = "wk-users-v1";
export const PARTS = {
  workouts: (id) => "workout-log-v5-" + id,
  cardio: (id) => "cardio-log-v1-" + id,
  nutrition: (id) => "nutrition-log-v1-" + id,
  body: (id) => "body-measurements-v1-" + id,
  goals: (id) => "nutr-goals-" + id,
  templates: (id) => "wk-templates-v2-" + id,
};
const SNAP = "wk-snap-";
const KEEP = 7;
export const DEFAULT_USER = { id: "user-1", name: "Me", color: "#D4FF6E" };

export function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}
export function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) {
    // Full? The daily copies are the expendable part.
    snapshots().forEach((s) => { try { localStorage.removeItem(SNAP + s.day); } catch (x) { /* nothing left to do */ } });
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (x) { return false; }
  }
}
export function loadUsers() {
  const u = read(USERS, null);
  const users = u && u.users && u.users.length ? u.users : [DEFAULT_USER];
  const active = (u && u.active && users.find((x) => x.id === u.active.id)) || users[0];
  return { users, active };
}
export const saveUsers = (users, active) => write(USERS, { users, active });
export function loadPart(part, id) {
  const isMap = part !== "body";
  const v = read(PARTS[part](id), null);
  if (!v || typeof v !== "object") return isMap ? {} : [];
  return v;
}
export const savePart = (part, id, v) => write(PARTS[part](id), v);

// One-time repairs for data written by the first version. Only ever adds or moves; never drops.
export function migrate() {
  if (read("wk-migrated-v2", false)) return;
  const wk = PARTS.workouts("user-1");
  const legacy = read("workout-log-v5", null);
  if (!read(wk, null) && legacy) write(wk, legacy);
  const returning = !!read(wk, null);
  if (returning) {
    // v1 showed these three without saving them, so they would vanish on upgrade.
    // It also filed the yoga class under May 14; it was May 28.
    const c = read(PARTS.cardio("user-1"), {});
    const e = (type, id, date, f) => ({ id, type, label: CARDIO[type].label, icon: CARDIO[type].icon, color: CARDIO[type].color, date, duration: 0, distance: 0, pace: "", temp: "", style: "", notes: "", feel: 4, ...f });
    const moved = (c["2026-05-14"] || []).some((x) => x.id === 1003);
    const none = (d) => !(c[d] || []).length;
    const addYoga = moved || none("2026-05-14");
    if (!c["2026-05-09"]) c["2026-05-09"] = [e("walk", 1001, "2026-05-09", { duration: 30, distance: 2, notes: "Outdoor" })];
    if (!c["2026-05-14"]) c["2026-05-14"] = [e("run", 1002, "2026-05-14", { duration: 37, distance: 3.7, pace: "10:00" })];
    if (addYoga) {
      c["2026-05-14"] = c["2026-05-14"].filter((x) => x.id !== 1003);
      if (!(c["2026-05-28"] || []).some((x) => x.type === "yoga")) c["2026-05-28"] = (c["2026-05-28"] || []).concat([e("yoga", 1003, "2026-05-28", { duration: 60, style: "Hot Power" })]);
    }
    write(PARTS.cardio("user-1"), c);
  }
  write("wk-migrated-v2", true);
}

export function collect(users) {
  const out = { exported: new Date().toISOString(), version: 2, users, data: {} };
  users.forEach((u) => {
    out.data[u.id] = {};
    Object.keys(PARTS).forEach((p) => { const v = read(PARTS[p](u.id), null); if (v) out.data[u.id][p] = v; });
  });
  return out;
}
// Accepts files from the first version too (version 1 has no templates).
export function checkBackup(b) {
  if (!b || !Array.isArray(b.users) || !b.users.length || !b.data || typeof b.data !== "object") return null;
  if (!b.users.every((u) => u && typeof u.id === "string" && typeof u.name === "string")) return null;
  const sessions = b.users.reduce((n, u) => n + Object.values((b.data[u.id] || {}).workouts || {}).filter((x) => x && x.length).length, 0);
  return { sessions, people: b.users.map((u) => u.name), when: b.exported || b.savedAt || null };
}
export function restore(b) {
  const now = loadUsers();
  let ok = true;
  b.users.forEach((u) => Object.keys(PARTS).forEach((p) => {
    const v = (b.data[u.id] || {})[p];
    if (v) ok = write(PARTS[p](u.id), v) && ok;
  }));
  const extra = now.users.filter((u) => !b.users.some((x) => x.id === u.id));
  const users = b.users.concat(extra);
  return saveUsers(users, users.find((u) => u.id === now.active.id) || users[0]) && ok;
}

export function snapshots() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(SNAP)) out.push({ day: k.slice(SNAP.length) }); }
  } catch (e) { /* storage blocked */ }
  return out.sort((a, b) => b.day.localeCompare(a.day));
}
export const readSnapshot = (day) => read(SNAP + day, null);
// First open of each day keeps a copy of how things stood, so a bad delete can be undone later.
export function dailySnapshot(users) {
  const day = todayIso();
  if (read(SNAP + day, null)) return;
  const c = collect(users);
  if (!Object.values(c.data).some((d) => Object.keys(d).length)) return;
  try { localStorage.setItem(SNAP + day, JSON.stringify(c)); } catch (e) { return; }
  snapshots().slice(KEEP).forEach((s) => localStorage.removeItem(SNAP + s.day));
}
export function backupAge() {
  let last = null;
  try { last = localStorage.getItem("wk-last-backup"); } catch (e) { /* storage blocked */ }
  return last ? Math.max(0, Math.floor((Date.now() - new Date(last)) / 86400000)) : null;
}
export async function backupNow(users) {
  const name = "workout-backup-" + todayIso() + ".json";
  const file = new File([JSON.stringify(collect(users), null, 1)], name, { type: "application/json" });
  const done = () => { try { localStorage.setItem("wk-last-backup", new Date().toISOString()); } catch (e) { /* storage blocked */ } return true; };
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file] }); return done(); } catch (e) { if (e && e.name === "AbortError") return false; }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return done();
}
