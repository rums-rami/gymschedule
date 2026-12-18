import { exercises, initialMachines, initialPlans } from "./exercises.js";
import { localDate, validDate, uid } from "./utils.js";

export const stores = ["profiles", "machines", "plans", "workouts", "foods", "measurements", "photos", "machineLogs"];
const exerciseIds = new Set(exercises.map(exercise => exercise.id));
const numeric = (value, min, max) => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const text = (value, max = 500) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
const nullable = (value, min, max) => value === null || numeric(value, min, max);
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const day = value => validDate(value) && value <= localDate();

export function validateRecord(store, value) {
  assert(value && typeof value === "object" && text(value.id, 200), `Invalid record in ${store}.`);
  if (store === "profiles") {
    assert(value.id === "personal" && text(value.name, 80) && Number.isInteger(value.age) && numeric(value.age, 18, 100) &&
      numeric(value.height, 100, 250) && numeric(value.weight, 30, 350) &&
      ["Male", "Female", "Other"].includes(value.gender) && numeric(value.proteinFactor, 1.2, 2.2) &&
      numeric(value.calorieTarget, 1400, 5000) && validDate(value.membershipStart) &&
      text(value.gym, 200) && ["light", "dark"].includes(value.theme), "Invalid personal profile.");
  } else if (store === "machines") {
    assert(exerciseIds.has(value.id) && text(value.name) && nullable(value.weight, 0, 500) &&
      ["kg", "level"].includes(value.unit), "Invalid machine weight or unit.");
  } else if (store === "plans") {
    assert(text(value.name, 100) && Number.isInteger(value.weekday) && numeric(value.weekday, 0, 6) &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(value.time) && numeric(value.minutes, 10, 180) &&
      text(value.cooldown, 2000) && Array.isArray(value.items) && value.items.length > 0 && value.items.length <= 20,
    "Invalid workout plan.");
    assert(new Set(value.items.map(item => item.exerciseId)).size === value.items.length, "An exercise can appear only once per plan.");
    for (const item of value.items) {
      assert(exerciseIds.has(item.exerciseId) && Number.isInteger(item.sets) && numeric(item.sets, 1, 6) &&
        Number.isInteger(item.repsMin) && numeric(item.repsMin, 0, 50) && Number.isInteger(item.repsMax) &&
        numeric(item.repsMax, item.repsMin, 50) && numeric(item.rest, 0, 300) && numeric(item.minutes, 0, 60),
      "Invalid exercise sets, repetitions, rest or duration.");
    }
  } else if (store === "workouts") {
    assert(day(value.date) && text(value.planId) && text(value.planName) &&
      ["active", "finished"].includes(value.status) && Number.isFinite(Date.parse(value.startedAt)) &&
      numeric(value.durationMinutes, 0, 1440) && Array.isArray(value.exercises) && value.exercises.length > 0 &&
      value.exercises.length <= 20, "Invalid workout record.");
    if (value.status === "finished") assert(Number.isFinite(Date.parse(value.finishedAt)), "A finished workout needs an end time.");
    for (const exercise of value.exercises) {
      assert(exerciseIds.has(exercise.exerciseId) && text(exercise.name) &&
        ["good", "needs-work", "unknown"].includes(exercise.form) &&
        ["easy", "moderate", "difficult", "unknown"].includes(exercise.effort) &&
        typeof exercise.completed === "boolean" && Array.isArray(exercise.sets) &&
        exercise.sets.length > 0 && exercise.sets.length <= 6 &&
        numeric(exercise.targetRepsMin, 0, 50) && numeric(exercise.targetRepsMax, exercise.targetRepsMin, 50) &&
        Number.isInteger(exercise.targetSets) && numeric(exercise.targetSets, 1, 6) &&
        numeric(exercise.rest, 0, 300) && numeric(exercise.minutes, 0, 60), "Invalid workout exercise.");
      for (const set of exercise.sets) assert(nullable(set.weight, 0, 500) && nullable(set.reps, 0, 100) &&
        (set.reps === null || Number.isInteger(set.reps)) && typeof set.completed === "boolean", "Invalid set values.");
      assert(!exercise.completed || exercise.sets.every(set => set.completed), "Completed exercises require completed sets.");
      assert(exercise.sets.every(set => !set.completed || (exercise.minutes > 0 || (set.weight !== null && set.reps > 0))),
        "Completed strength sets need actual load and repetitions.");
    }
  } else if (store === "foods") {
    assert(day(value.date) && text(value.name, 200) && numeric(value.grams, 0.1, 5000) &&
      ["protein", "carbs", "fat"].every(key => numeric(value[key], 0, 1500)) && numeric(value.calories, 0, 15000),
    "Invalid food date, portion or nutrients.");
  } else if (store === "measurements") {
    const keys = ["weight", "waist", "chest", "arm", "hip", "thigh"];
    assert(day(value.date) && keys.every(key => nullable(value[key], 1, key === "weight" ? 350 : 300)) &&
      keys.some(key => value[key] !== null), "Enter at least one valid body measurement and a date no later than today.");
  } else if (store === "photos") {
    assert(day(value.date) && text(value.name, 200) && typeof value.dataUrl === "string" &&
      value.dataUrl.length <= 3000000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value.dataUrl),
    "Invalid photo. Use a JPEG, PNG or WebP under 2 MB.");
  } else if (store === "machineLogs") {
    assert(exerciseIds.has(value.machineId) && day(value.date) && numeric(value.weight, 0, 500) &&
      ["starting", "manual", "workout"].includes(value.source), "Invalid machine history record.");
  } else throw new Error("Unknown database store.");
}

let connection;
export function openDB() {
  if (connection) return connection;
  connection = new Promise((resolve, reject) => {
    const request = indexedDB.open("my-fitness-journey", 1);
    request.onupgradeneeded = () => {
      for (const name of stores) request.result.createObjectStore(name, { keyPath: "id" });
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(new Error(`Unable to open the local database: ${request.error?.message}. Check browser storage permissions.`));
    request.onblocked = () => reject(new Error("Database upgrade blocked. Close other tabs of this app and reload."));
  });
  return connection;
}

async function transaction(names, mode, action) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(names, mode);
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(new Error(`Database operation failed: ${tx.error?.message || "storage unavailable"}`));
    tx.onabort = () => reject(new Error(`Database operation was cancelled: ${tx.error?.message || "no changes saved"}`));
    try { result = action(tx); } catch (error) { tx.abort(); reject(error); }
  });
}

export const db = {
  async all(store) {
    const database = await openDB();
    return new Promise((resolve, reject) => {
      const request = database.transaction(store).objectStore(store).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error(`Could not read ${store}: ${request.error?.message}`));
    });
  },
  async put(store, value) {
    validateRecord(store, value);
    await transaction([store], "readwrite", tx => tx.objectStore(store).put(value));
    return value.id;
  },
  async remove(store, id) {
    assert(stores.includes(store) && store !== "profiles", "Cannot delete this store.");
    await transaction([store], "readwrite", tx => tx.objectStore(store).delete(id));
  },
  async deleteWorkout(id) {
    const logs = (await db.all("machineLogs")).filter(log => log.workoutId === id);
    await transaction(["workouts", "machineLogs"], "readwrite", tx => {
      tx.objectStore("workouts").delete(id);
      for (const log of logs) tx.objectStore("machineLogs").delete(log.id);
    });
  },
  async updateWorkout(workout) {
    validateRecord("workouts", workout);
    const previous = (await db.all("machineLogs")).filter(log => log.workoutId === workout.id);
    const logs = workout.exercises.flatMap(exercise => {
      const sets = exercise.sets.filter(set => set.completed && set.weight !== null);
      return sets.length && !exercise.minutes ? [{
        id: uid(), machineId: exercise.exerciseId, workoutId: workout.id, date: workout.date,
        weight: sets.at(-1).weight, source: "workout"
      }] : [];
    });
    for (const log of logs) validateRecord("machineLogs", log);
    await transaction(["workouts", "machineLogs"], "readwrite", tx => {
      tx.objectStore("workouts").put(workout);
      for (const log of previous) tx.objectStore("machineLogs").delete(log.id);
      for (const log of logs) tx.objectStore("machineLogs").put(log);
    });
  },
  async batch(records) {
    for (const { store, value } of records) validateRecord(store, value);
    const names = [...new Set(records.map(record => record.store))];
    if (!names.length) return;
    await transaction(names, "readwrite", tx => {
      for (const { store, value } of records) tx.objectStore(store).put(value);
    });
  },
  async load() {
    const values = await Promise.all(stores.map(store => db.all(store)));
    const data = Object.fromEntries(stores.map((store, index) => [store, values[index]]));
    data.profile = data.profiles[0];
    data.measurements.sort((a, b) => a.date.localeCompare(b.date));
    data.workouts.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    return data;
  },
  async seed() {
    if ((await db.all("profiles")).length) return;
    const today = localDate();
    const profile = { id: "personal", name: "Ramesh", age: 26, gender: "Male", height: 182, weight: 69,
      gym: "Platinum Jubilee Leisure Centre, West Drayton, UK", membershipStart: "2026-10-12",
      experience: "Beginner", proteinFactor: 1.6, calorieTarget: 2400, theme: "light" };
    await db.batch([
      { store: "profiles", value: profile },
      ...initialMachines.map(machine => ({ store: "machines", value: machine })),
      ...initialPlans.map(plan => ({ store: "plans", value: plan })),
      ...initialMachines.filter(machine => machine.weight !== null).map(machine => ({
        store: "machineLogs", value: { id: uid(), machineId: machine.id, date: today, weight: machine.weight, source: "starting" }
      })),
      { store: "measurements", value: { id: uid(), date: today, weight: 69, waist: null, chest: null, arm: null, hip: null, thigh: null } }
    ]);
  },
  async backup() {
    return { format: "my-fitness-journey", version: 1, exportedAt: new Date().toISOString(),
      data: Object.fromEntries(await Promise.all(stores.map(async store => [store, await db.all(store)]))) };
  },
  async restore(backup) {
    assert(backup?.format === "my-fitness-journey" && backup.version === 1 && backup.data, "This is not a supported Fitness Journey backup.");
    for (const store of stores) {
      const records = backup.data[store];
      assert(Array.isArray(records) && records.length <= 50000, `Invalid backup store: ${store}.`);
      assert(new Set(records.map(record => record?.id)).size === records.length, `Duplicate records in ${store}.`);
      for (const record of records) validateRecord(store, record);
    }
    assert(backup.data.profiles.length === 1, "Backup must contain one personal profile.");
    assert(new Set(backup.data.plans.map(plan => plan.weekday)).size === backup.data.plans.length,
      "Backup contains conflicting plans for the same weekday.");
    assert(backup.data.workouts.filter(workout => workout.status === "active").length <= 1, "Backup contains multiple active workouts.");
    await transaction(stores, "readwrite", tx => {
      for (const store of stores) {
        const table = tx.objectStore(store);
        table.clear();
        for (const record of backup.data[store]) table.put(record);
      }
    });
  }
};
