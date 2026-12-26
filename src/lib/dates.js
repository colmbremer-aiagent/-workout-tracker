// All dates are local "YYYY-MM-DD" strings. Never use toISOString() for a day:
// it is UTC, so evenings in the US would count as tomorrow.
export function iso(d) {
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
export const todayIso = () => iso(new Date());
export const toDate = (s) => new Date(s + "T12:00:00");
export function addDays(s, n) {
  const d = toDate(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
export function weekOf(s) {
  const back = (toDate(s).getDay() + 6) % 7; // Monday first
  const mon = addDays(s, -back);
  return [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(mon, i));
}
export function fmt(s, opts) {
  return toDate(s).toLocaleDateString("en-US", opts || { weekday: "short", month: "short", day: "numeric" });
}
export function ago(s, today) {
  const n = daysBetween(s, today);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : n + " days ago";
}
export function dayName(s, today) {
  const n = daysBetween(s, today);
  return n === 0 ? "Today" : n === 1 ? "Yesterday" : fmt(s, { weekday: "long", month: "short", day: "numeric" });
}
