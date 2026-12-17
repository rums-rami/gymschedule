import { validateRecord } from "./db.js";
import { exercises, initialMachines, initialPlans } from "./exercises.js";
import { evaluateProgression, answerCoach } from "./coach.js";
import { validDate, escape, chart } from "./utils.js";

const results = [];
let failures = 0;
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const test = (name, action) => {
  try { action(); results.push(`PASS  ${name}`); }
  catch (error) { failures++; results.push(`FAIL  ${name}: ${error.message}`); console.error(name, error); }
};
const rejects = action => {
  let rejected = false;
  try { action(); } catch { rejected = true; }
  assert(rejected, "Invalid data was accepted");
};
const profile = { id: "personal", name: "Ramesh", age: 26, gender: "Male", height: 182, weight: 69,
  gym: "Platinum Jubilee Leisure Centre", membershipStart: "2026-10-12", proteinFactor: 1.6, calorieTarget: 2400, theme: "light" };
const base = { profile, machines: structuredClone(initialMachines), plans: structuredClone(initialPlans), workouts: [],
  foods: [], measurements: [], today: "2026-12-16", todayPlan: initialPlans.find(plan => plan.id === "day-2") };

test("13 complete exercise definitions", () => {
  assert(exercises.length === 13 && new Set(exercises.map(exercise => exercise.id)).size === 13, "Missing or duplicate exercise");
  exercises.forEach(exercise => {
    assert(exercise.illustration.startsWith("<svg") && exercise.illustration.includes("</svg>"), "Missing illustration");
    ["position", "breathing", "posture", "beginner"].forEach(key => assert(exercise[key].length > 15, key));
    ["steps", "setup", "mistakes", "muscles"].forEach(key => assert(exercise[key].length > 0, key));
  });
});
test("Personal profile seed validates", () => validateRecord("profiles", profile));
for (const machine of initialMachines) test(`Machine seed: ${machine.name}`, () => validateRecord("machines", machine));
for (const plan of initialPlans) test(`Plan seed: ${plan.name}`, () => {
  validateRecord("plans", plan);
  assert(plan.minutes === 60, "Session duration must be 60 minutes");
  assert(plan.items[0].exerciseId === "treadmill" && plan.items[0].minutes === 7, "Missing warm-up");
  assert(plan.items.filter(item => item.exerciseId !== "treadmill").every(item => item.minutes === 0 && item.rest > 0), "Strength/cardio mismatch");
});
test("Actual starting loads are maintained", () => {
  const expected = { "leg-press": 50, "leg-curl": 32.5, adductor: 25, abductor: 35, "vertical-traction": 27.5, "chest-press": 20, "lat-pulldown": 30, "abdominal-crunch": 20 };
  Object.entries(expected).forEach(([id, weight]) => assert(initialMachines.find(machine => machine.id === id)?.weight === weight, id));
});
test("No history cannot authorise an increase", () => assert(!evaluateProgression("chest-press", base).ready));
function session(id, date) {
  return { id, date, planId: "day-2", planName: "Upper body", status: "finished",
    startedAt: `${date}T18:30:00Z`, finishedAt: `${date}T19:30:00Z`, durationMinutes: 60, cooldown: "Easy walking",
    exercises: [{ exerciseId: "chest-press", machineId: "chest-press", name: "Chest Press", targetSets: 2,
      targetRepsMin: 8, targetRepsMax: 12, rest: 90, minutes: 0, completed: true, form: "good", effort: "moderate",
      sets: [{ weight: 20, reps: 12, completed: true }, { weight: 20, reps: 12, completed: true }] }] };
}
const qualified = { ...base, workouts: [session("two", "2026-12-16"), session("one", "2026-12-09")] };
test("Two controlled upper-range sessions allow a manual review", () => assert(evaluateProgression("chest-press", qualified).ready));
for (const [label, change] of [
  ["one session only", data => { data.workouts.pop(); }],
  ["two workouts on the same day", data => { data.workouts[1].date = data.workouts[0].date; }],
  ["difficult effort", data => { data.workouts[0].exercises[0].effort = "difficult"; }],
  ["unassessed form", data => { data.workouts[0].exercises[0].form = "unknown"; }],
  ["needs-work form", data => { data.workouts[0].exercises[0].form = "needs-work"; }],
  ["incomplete sets", data => { data.workouts[0].exercises[0].sets[1].completed = false; }],
  ["below upper rep range", data => { data.workouts[0].exercises[0].sets[1].reps = 10; }],
  ["different loads", data => { data.workouts[0].exercises[0].sets[1].weight = 17.5; }],
  ["missing actual load", data => { data.workouts[0].exercises[0].sets[1].weight = null; }]
]) test(`Progression blocked: ${label}`, () => {
  const data = structuredClone(qualified); change(data);
  assert(!evaluateProgression("chest-press", data).ready);
});
test("Finished workout snapshot validates", () => validateRecord("workouts", qualified.workouts[0]));
test("Fractional repetitions rejected", () => {
  const workout = structuredClone(qualified.workouts[0]); workout.exercises[0].sets[0].reps = 8.5;
  rejects(() => validateRecord("workouts", workout));
});
test("Completed strength set without kg rejected", () => {
  const workout = structuredClone(qualified.workouts[0]); workout.exercises[0].sets[0].weight = null;
  rejects(() => validateRecord("workouts", workout));
});
test("Negative machine load rejected", () => rejects(() => validateRecord("machines", { ...initialMachines[0], weight: -1 })));
test("Invalid measurement date rejected", () => rejects(() => validateRecord("measurements", { id: "a", date: "2026-02-31", weight: 69, waist: null, chest: null, arm: null, hip: null, thigh: null })));
test("Empty measurement rejected", () => rejects(() => validateRecord("measurements", { id: "a", date: "2026-01-01", weight: null, waist: null, chest: null, arm: null, hip: null, thigh: null })));
test("Valid leap day and invalid dates handled", () => assert(validDate("2028-02-29") && !validDate("2027-02-29") && !validDate("not-a-date")));
test("User-controlled text is escaped", () => assert(escape('<img src=x onerror="bad">').includes("&lt;img")));
test("Empty chart does not invent progress", () => assert(chart([], { label: "Body weight" }).includes("No data yet")));
test("Chart has accessible numeric data table", () => assert(chart([{ label: "2026-12-01", value: 69 }], { label: "Body weight", unit: "kg" }).includes("<table>")));
test("Coach uses actual protein log", () => {
  const answer = answerCoach("How much protein have I consumed today?", { ...base, foods: [{ id: "meal", date: base.today, name: "Chicken", protein: 46.5, carbs: 0, fat: 5.4, calories: 235, grams: 150 }] });
  assert(answer.includes("46.5"), "Coach ignored recorded protein");
});
test("Coach uses editable working weight", () => {
  const data = structuredClone(base);
  data.machines.find(machine => machine.id === "leg-press").weight = 55;
  assert(answerCoach("Which weight should I use for leg press?", data).includes("55"), "Coach used stale seed load");
});
document.querySelector("#results").textContent = `${results.join("\n")}\n\n${results.length - failures}/${results.length} passed.`;
document.documentElement.dataset.tests = failures ? "failed" : "passed";
