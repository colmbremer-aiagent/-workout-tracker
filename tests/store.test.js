import test from "node:test";
import assert from "node:assert/strict";
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
const S = await import("../src/lib/store.js");
const set = (k, v) => mem.set(k, JSON.stringify(v));
const W1 = { "2026-06-17": [{ id: 1, name: "Squat", group: "Legs", sets: 3, reps: 10, weight: 100 }] };

test("a first-time visitor starts empty", () => { mem.clear(); S.migrate(); assert.equal(mem.has("cardio-log-v1-user-1"), false); });
test("upgrade keeps every session and refiles the yoga class", () => {
  mem.clear();
  set("workout-log-v5-user-1", W1);
  set("cardio-log-v1-user-1", { "2026-05-14": [{ id: 1002, type: "run" }, { id: 1003, type: "yoga" }], "2026-06-01": [{ id: 9, type: "run" }] });
  S.migrate(); S.migrate();
  assert.deepEqual(S.loadPart("workouts", "user-1"), W1);
  const c = S.loadPart("cardio", "user-1");
  assert.deepEqual(c["2026-05-14"].map((x) => x.id), [1002]);
  assert.equal(c["2026-05-28"].length, 1);
  assert.equal(c["2026-06-01"].length, 1);
});
test("deleted cardio stays deleted", () => { S.savePart("cardio", "user-1", {}); S.migrate(); assert.deepEqual(S.loadPart("cardio", "user-1"), {}); });
test("old and new backups both restore, and people not in the file survive", () => {
  mem.clear();
  const mike = { id: "user-2", name: "Mike", color: "#fff" };
  S.saveUsers([S.DEFAULT_USER, mike], S.DEFAULT_USER);
  S.savePart("workouts", "user-2", W1);
  const v1 = { exported: "2026-06-07T19:50:00Z", version: 1, users: [{ id: "user-1", name: "User 1", color: "#D4FF6E" }], data: { "user-1": { workouts: W1, cardio: null } } };
  assert.equal(S.checkBackup(v1).sessions, 1);
  assert.ok(S.restore(v1));
  assert.deepEqual(S.loadPart("workouts", "user-1"), W1);
  assert.deepEqual(S.loadUsers().users.map((u) => u.name), ["User 1", "Mike"]);
  const v2 = S.collect(S.loadUsers().users);
  mem.clear(); assert.ok(S.restore(v2));
  assert.deepEqual(S.loadPart("workouts", "user-2"), W1);
  assert.equal(S.checkBackup({ users: [] }), null);
  assert.equal(S.checkBackup([]), null);
});
test("daily copy is taken once and is not overwritten by later edits", () => {
  mem.clear();
  S.savePart("workouts", "user-1", W1);
  const u = S.loadUsers().users;
  S.dailySnapshot(u); S.savePart("workouts", "user-1", {}); S.dailySnapshot(u);
  assert.deepEqual(S.readSnapshot(S.snapshots()[0].day).data["user-1"].workouts, W1);
});
