import test from "node:test";
import assert from "node:assert/strict";
import { parseLog, matchName } from "../src/lib/parse.js";
import { volume, lifts, exKey, coach, nextWeight, isBest, usualSession, allNames, weekStreak, repList } from "../src/lib/stats.js";
import { iso, weekOf, addDays } from "../src/lib/dates.js";

const today = "2026-12-25"; // a Friday
const L = (name, group, sets, reps, weight, weightMode) => ({ id: name + sets, name, group, sets, reps, weight, weightMode });
const W = {
  "2026-12-18": [L("Seated cable row", "Back", 3, 10, 88), L("Lat pulldown", "Back", 3, 10, 99), L("Dumbbell bicep curl", "Biceps", 3, 10, 25, "pair")],
  "2026-12-21": [L("Hip thrust", "Legs", 3, 10, 120), L("Prone leg curl", "Legs", 3, 10, 50), L("Bulgarian split squat", "Legs", 3, 10, 50)],
  "2026-12-23": [L("Shoulder press", "Shoulders", 3, 10, 40), L("Lateral raise", "Shoulders", 3, 10, 15, "pair")],
  "2026-12-14": [L("Dumbbell incline bench", "Chest", 3, 10, 45, "pair"), L("Cable fly", "Chest", 4, 10, 27.5), L("Tricep pushdown", "Triceps", 3, 10, 40)],
};
const p = (t, w = W) => parseLog(t, { workouts: w, today });
const row = (i) => [i.ex.name, i.ex.group, i.ex.sets, i.ex.reps, i.ex.weight, i.ex.weightMode];

test("a day is the local day, even at 11pm", () => assert.equal(iso(new Date(2026, 4, 12, 23, 10)), "2026-05-12"));
test("weeks start Monday", () => { assert.equal(weekOf("2026-12-27")[0], "2026-12-21"); assert.equal(weekOf("2026-12-21")[6], "2026-12-27"); });

test("the message that started it all", () => {
  const r = p("it was a chest and tricep day. dumbbell incline bench 3x10x45, cabe flies 4x10x27.5, cable tricep bar 3x40, single arm cable tricep extension 3x10x15, dumbbell tricep extension 3x10x25 (in each hand)");
  assert.equal(r.items.length, 5);
  assert.deepEqual(row(r.items[0]), ["Dumbbell incline bench", "Chest", 3, 10, 45, "pair"]);
  assert.deepEqual(row(r.items[1]).slice(1, 5), ["Chest", 4, 10, 27.5]);
  assert.deepEqual(row(r.items[2]).slice(1, 5), ["Triceps", 3, 10, 40]);
  assert.ok(r.items[2].flags.length, "3x40 is ambiguous and must be flagged");
  assert.equal(r.items[3].ex.weightMode, "single");
  assert.equal(r.items[4].ex.weightMode, "pair");
});
test("spoken style", () => {
  assert.deepEqual(row(p("three sets of ten squats at one hundred and thirty five").items[0]).slice(1, 5), ["Legs", 3, 10, 135]);
  assert.deepEqual(row(p("bench press 3 sets of 8 at 185 pounds").items[0]).slice(0, 5), ["Bench press", "Chest", 3, 8, 185]);
  assert.deepEqual(row(p("squat 185 3x5").items[0]).slice(0, 5), ["Squat", "Legs", 3, 5, 185]);
  assert.deepEqual(row(p("pull ups 8/5").items[0]).slice(0, 4), ["Pull-ups", "Back", 2, "8/5"]);
  const two = p("hip thrust 3x10 at 125 and prone leg curls 3x12 at 55").items;
  assert.deepEqual(two.map((i) => i.ex.weight), [125, 55]);
});
test("numbers alone continue the last lift", () => {
  const r = p("bench press 10x135, 8x145, 6x155").items;
  assert.deepEqual(r.map((i) => [i.ex.name, i.ex.sets, i.ex.reps, i.ex.weight]), [["Bench press", 1, 10, 135], ["Bench press", 1, 8, 145], ["Bench press", 1, 6, 155]]);
});
test("a bare lift reuses last time", () => {
  const r = p("hip thrusts").items[0];
  assert.deepEqual([r.ex.sets, r.ex.reps, r.ex.weight], [3, 10, 120]);
});
test("lazy sessions use your own workout", () => {
  for (const t of ["leg day", "I did a leg workout", "did legs yesterday"]) {
    const r = p(t);
    assert.ok(r.session, t);
    assert.deepEqual(r.items.map((i) => i.ex.name), ["Hip thrust", "Prone leg curl", "Bulgarian split squat"]);
  }
  assert.equal(p("did legs yesterday").date, "2026-12-24");
  assert.deepEqual(p("back and bis").items.map((i) => i.ex.weight), [88, 99, 25]);
  assert.ok(p("leg day", {}).items.length >= 3, "works with no history");
});
test("cardio", () => {
  const run = p("ran 3.7 miles at 10 minute mile pace").items[0].entry;
  assert.deepEqual([run.type, run.distance, run.duration, run.pace], ["run", 3.7, 37, "10:00"]);
  const b = p("ran 3 miles, 27 minutes").items;
  assert.equal(b.length, 1); assert.equal(b[0].entry.pace, "9:00");
  const y = p("hot power yoga 60 min").items[0].entry;
  assert.deepEqual([y.type, y.duration, y.style], ["yoga", 60, "Hot Power"]);
  assert.equal(p("walking lunges 3x10").items[0].kind, "lift");
  assert.equal(p("biked an hour").items[0].entry.duration, 60);
});
test("dates in the sentence", () => {
  assert.equal(p("bench press 3x10x135 on monday").date, "2026-12-21");
  assert.equal(p("leg day friday").date, "2026-12-18");
});
test("nonsense is not logged", () => {
  assert.equal(p("hello there friend").items.filter((i) => i.kind !== "unknown").length, 0);
  assert.equal(p("").items.length, 0);
});
test("different lifts are not merged", () => {
  assert.equal(matchName("bench press", allNames(W)).name, "Bench press");
  assert.notEqual(exKey("Leg curl"), exKey("Prone leg curl"));
  assert.equal(exKey("Cable flies"), exKey("cable fly"));
  assert.equal(exKey("Barbell bicep curls"), exKey("Barbell bicep curl"));
});
test("volume counts both dumbbells, and only finished sets", () => {
  assert.equal(volume([L("x", "Chest", 3, 10, 45, "pair")]), 2700);
  assert.equal(volume([L("x", "Back", 2, "8/5", 10)]), 130);
  assert.equal(volume([{ ...L("x", "Back", 3, 10, 100), done: 1 }]), 1000);
  assert.deepEqual(repList({ sets: 3, reps: 10, done: 0 }), []);
});
test("coach picks the longest rested and never something from yesterday", () => {
  const c = coach(W, today);
  assert.deepEqual(c.groups, ["Chest", "Triceps"]);
  assert.equal(c.exercises[0].weight, 45);
  const all = { "2026-12-24": ["Back", "Chest", "Legs", "Shoulders", "Biceps", "Triceps"].map((g) => L(g + " x", g, 3, 10, 10)) };
  assert.equal(coach(all, today), null);
  assert.ok(coach({}, today).exercises.length);
});
test("an unfinished plan is not history", () => {
  const w = { ...W, [today]: [{ ...L("Hip thrust", "Legs", 3, 10, 500), done: 0 }] };
  assert.equal(lifts(w)[exKey("Hip thrust")].entries.length, 1);
});
test("suggests more weight only after two solid sessions", () => {
  const w = { "2026-12-01": [L("Hip thrust", "Legs", 3, 10, 120)], "2026-12-08": [L("Hip thrusts", "Legs", 3, 10, 120)] };
  assert.equal(nextWeight(w, "Hip thrust", today), 125);
  assert.equal(nextWeight(W, "Hip thrust", today), null);
  assert.ok(isBest(w, L("Hip thrust", "Legs", 3, 10, 125), today));
  assert.ok(!isBest(w, L("Hip thrust", "Legs", 3, 10, 120), today));
});
test("streak counts weeks and forgives an unfinished one", () => {
  assert.equal(weekStreak(W, today), 2);
  assert.equal(weekStreak(W, addDays(today, 3)), 2);
  assert.equal(weekStreak({}, today), 0);
});
test("usual session takes the latest weight, not the one from that day", () => {
  const w = { ...W, "2026-12-24": [L("Hip thrust", "Legs", 3, 8, 140)] };
  assert.equal(usualSession(w, ["Legs"], today).exercises[0].weight, 140);
});
test("an old, bigger routine does not outrank the current one", () => {
  const w = { ...W, "2026-05-13": ["Squat", "Lunge", "Leg press", "Calf raise", "Leg extension"].map((n) => L(n, "Legs", 3, 10, 50)) };
  assert.equal(usualSession(w, ["Legs"], today).exercises.length, 3);
});
