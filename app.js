import { db } from "./db.js";
import { exercises, initialPlans } from "./exercises.js";
import { answerCoach, evaluateProgression } from "./coach.js";
import { mountNutrition } from "./nutrition.js";
import { mountBody } from "./body.js";
import { uid, escape as esc, localDate, dateOf, validDate, prettyDate, number, weekDates, weekday, chart } from "./utils.js";

const routes = [
  ["dashboard", "Dashboard", "grid"], ["workout", "Today's Workout", "lift"],
  ["planner", "Workout Planner", "calendar"], ["library", "Exercise Library", "book"],
  ["machines", "Machine Tracker", "trend"], ["nutrition", "Nutrition", "food"],
  ["body", "Body Progress", "body"], ["history", "Workout History", "clock"],
  ["coach", "AI Fitness Coach", "chat"], ["settings", "Settings", "settings"]
];
const paths = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  lift: "M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12",
  calendar: "M7 3v4M17 3v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2",
  book: "M12 5v16M3 3l9 2 9-2v16l-9 2-9-2z",
  trend: "M3 17l6-6 4 3 8-10M15 4h6v6",
  food: "M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 3c-5 4-5 10 0 10V3v18",
  body: "M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4M5 9h14M12 7v8M12 15l-5 7M12 15l5 7",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",
  chat: "M21 4H3v13h5v4l5-4h8zM7 9h10M7 12h6",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  sun: "M12 3v2M12 19v2M3 12h2M19 12h2M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  menu: "M4 6h16M4 12h16M4 18h16"
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.lift}"/></svg>`;
const exerciseById = id => exercises.find(exercise => exercise.id === id);
const machineById = id => data.machines.find(machine => machine.id === id);
let data;
let cleanup = () => {};
let renderVersion = 0;
let toastTimeout;
let timerDeadline = 0;
let timerInterval;
const sessionMessages = [];
let currentDay = localDate();
const app = document.querySelector("#app");
const route = () => location.hash.slice(1).split("?")[0] || "dashboard";
const todayPlan = () => data.plans.find(plan => plan.weekday === weekday(localDate())) || null;
const finished = () => data.workouts.filter(workout => workout.status === "finished");
const activeWorkout = () => data.workouts.find(workout => workout.status === "active");
const coachData = () => ({ ...data, today: localDate(), todayPlan: todayPlan() });

function toast(message, type = "success") {
  const element = document.querySelector("#toast");
  clearTimeout(toastTimeout);
  element.textContent = message;
  element.className = `visible ${type === "error" ? "error" : ""}`;
  element.setAttribute("role", type === "error" ? "alert" : "status");
  toastTimeout = setTimeout(() => { element.className = ""; }, type === "error" ? 14000 : 5000);
}
const head = (title, subtitle, action = "") => `<div class="page-head"><div><div class="kicker">My Fitness Journey</div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${action}</div>`;
const progress = (value, label) => `<div class="progress" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><span style="width:${value}%"></span></div>`;
const stat = (title, value, note, type) => `<article class="card stat"><div class="stat-label">${title}<span class="stat-icon">${icon(type)}</span></div><div class="metric">${value}</div><p>${note}</p></article>`;
const empty = text => `<div class="empty">${esc(text)}</div>`;
const checkSafe = (value, min, max, label) => {
  const numeric = Number(value);
  if (value === "" || !Number.isFinite(numeric) || numeric < min || numeric > max) throw new Error(`${label} must be between ${min} and ${max}.`);
  return numeric;
};
function events(root) {
  const controller = new AbortController();
  const on = (name, selector, handler) => root.addEventListener(name, async event => {
    const target = event.target.closest(selector);
    if (!target || !root.contains(target)) return;
    if (name === "submit") event.preventDefault();
    try { await handler(event, target); } catch (error) { console.error(error); toast(error.message, "error"); }
  }, { signal: controller.signal });
  return { on, stop: () => controller.abort() };
}
async function refresh() {
  data = await db.load();
  await render();
}
function context() {
  return { data, db, today: localDate(), refresh, toast, escape: esc, chart, uid };
}
function shell() {
  const page = routes.find(item => item[0] === route()) || routes[0];
  document.documentElement.dataset.theme = data.profile.theme;
  document.title = `${page[1]} | My Fitness Journey`;
  app.innerHTML = `<div class="layout"><aside class="sidebar" id="sidebar"><div class="brand"><img src="./icon.svg" alt=""><div>My Fitness Journey<small>Stronger, day by day</small></div></div><div class="nav-caption">Your training space</div><nav aria-label="Main navigation">${routes.map(([id, label, glyph]) => `<a href="#${id}" ${id === page[0] ? 'aria-current="page"' : ""}>${icon(glyph)}${label}</a>`).join("")}</nav><div class="sidebar-bottom"><strong>Built around you.</strong>Beginner · 3 days / week<br>Local storage. Your data stays here.</div></aside>
    <div class="workspace"><header class="topbar"><div class="row"><button id="menu-button" class="btn icon mobile-menu" aria-label="Toggle navigation" aria-expanded="false">${icon("menu")}</button><span class="topbar-title">Your personal training space <span aria-hidden="true">/</span> <strong>${page[1]}</strong></span></div><div class="topbar-right"><span class="topbar-title top-date">${prettyDate(localDate())}</span><button class="btn icon" id="theme-button" aria-label="Switch to ${data.profile.theme === "light" ? "dark" : "light"} theme">${icon("sun")}</button><span class="avatar" aria-label="${esc(data.profile.name)}">${esc(data.profile.name[0].toUpperCase())}</span></div></header><main id="content" tabindex="-1"></main></div></div>`;
  document.querySelector("#menu-button").onclick = event => {
    const open = document.querySelector("#sidebar").classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
  };
  document.querySelector("#theme-button").onclick = async () => {
    try {
      await db.put("profiles", { ...data.profile, theme: data.profile.theme === "light" ? "dark" : "light" });
      await refresh();
    } catch (error) { toast(error.message, "error"); }
  };
}
async function render() {
  const version = ++renderVersion;
  cleanup();
  cleanup = () => {};
  shell();
  const root = document.querySelector("#content");
  const mounts = { dashboard: mountDashboard, workout: mountWorkout, planner: mountPlanner, library: mountLibrary,
    machines: mountMachines, nutrition: mountNutrition, body: mountBody, history: mountHistory, coach: mountCoach, settings: mountSettings };
  try {
    const dispose = await (mounts[route()] || mountDashboard)(root, context());
    if (version === renderVersion) cleanup = typeof dispose === "function" ? dispose : () => {};
    else if (typeof dispose === "function") dispose();
    root.insertAdjacentHTML("beforeend", '<footer class="footer">My Fitness Journey · Private by design · Fitness guidance is not medical advice.</footer>');
  } catch (error) {
    console.error(error);
    root.innerHTML = `${head("Something needs attention", "Your saved database has not been reset.")}<div class="notice warning" role="alert">${esc(error.message)}</div><p><a class="btn" href="#settings">Open settings &amp; backup</a> <button class="btn" onclick="location.reload()">Reload app</button></p>`;
  }
}

function mountDashboard(root) {
  const { profile } = data;
  const logs = finished();
  const week = weekDates();
  const weekly = logs.filter(workout => week.includes(workout.date));
  const completedDays = new Set(weekly.map(workout => workout.date));
  const scheduledDays = week.filter(date => data.plans.some(plan => plan.weekday === weekday(date)));
  const goal = Math.max(scheduledDays.length, 1);
  const weeklyPercent = Math.min(100, Math.round(completedDays.size / goal * 100));
  const bodyWeight = [...data.measurements].reverse().find(item => item.weight !== null)?.weight ?? profile.weight;
  const bmi = bodyWeight / (profile.height / 100) ** 2;
  const plan = todayPlan();
  const active = activeWorkout();
  const todayDone = logs.some(workout => workout.date === localDate());
  const nextPlan = [...data.plans].sort((a, b) => ((a.weekday - weekday(localDate()) + 6) % 7) - ((b.weekday - weekday(localDate()) + 6) % 7))[0];
  let streak = 0;
  const plannedPast = Array.from({ length: 84 }, (_, index) => {
    const date = dateOf(localDate()); date.setDate(date.getDate() - index); return localDate(date);
  }).filter(date => data.plans.some(item => item.weekday === weekday(date)) && date >= profile.membershipStart);
  for (const date of plannedPast) {
    if (date === localDate() && !logs.some(workout => workout.date === date)) continue;
    if (!logs.some(workout => workout.date === date)) break;
    streak++;
  }
  const weeklyPoints = Array.from({ length: 8 }, (_, index) => {
    const date = dateOf(week[0]); date.setDate(date.getDate() - (7 - index) * 7);
    const start = localDate(date); date.setDate(date.getDate() + 6); const end = localDate(date);
    return { label: start.slice(5), value: logs.filter(workout => workout.date >= start && workout.date <= end).length };
  });
  const weightPoints = data.measurements.filter(item => item.weight !== null).map(item => ({ label: item.date, value: item.weight }));
  root.innerHTML = `${head(`Let's keep moving, ${profile.name}.`, "Small steps. Consistent effort. A stronger you.", '<a href="#workout" class="btn primary">Open today\'s plan ↗</a>')}
    <div class="stack"><div class="grid four">
      ${stat("Current weight", `${number(bodyWeight)} <small>kg</small>`, `${profile.height} cm tall · BMI ${number(bmi)}`, "body")}
      ${stat("Workouts completed", logs.length, "Real sessions, never sample history", "lift")}
      ${stat("This week's training", `${completedDays.size} <small>/ ${scheduledDays.length} days</small>`, `${weeklyPercent}% of scheduled days complete`, "calendar")}
      ${stat("Workout streak", `${streak} <small>sessions</small>`, "Consecutive scheduled training days", "trend")}
    </div><div class="grid dashboard-grid">
      <article class="card hero"><div class="hero-art">${icon("lift")}</div><div class="kicker">${active ? "Session in progress" : todayDone ? "You showed up today" : plan ? "Your evening training" : "Recovery is training, too"}</div><h2>${esc(active?.planName || (plan ? plan.name : "Rest, recover, come back stronger."))}</h2><p class="muted">${plan ? "A beginner-friendly session, built around your current working weights. Your previous performance is waiting inside." : `No session scheduled today.${nextPlan ? ` Next: ${nextPlan.name}.` : " Add training days in your planner."} Gentle walking is optional; rest is productive.`}</p><div class="hero-stats"><span><strong>${plan ? plan.minutes : "Rest"}</strong>${plan ? "minutes planned" : "no pressure"}</span><span><strong>${plan ? plan.time : "3 days"}</strong>${plan ? "evening start" : "weekly routine"}</span><span><strong>${plan ? plan.items.filter(item => !item.minutes).length : "You"}</strong>${plan ? "machine exercises" : "set the pace"}</span></div><a class="btn primary" href="#workout">${active ? "Resume workout" : plan ? "View workout & start" : "View weekly plan"} →</a></article>
      <article class="card"><div class="section-head"><h2>This week</h2><span class="badge">${weeklyPercent}%</span></div>${progress(weeklyPercent, "Weekly training days complete")}<p class="muted"><small>${completedDays.size} training days completed. Aim for ${scheduledDays.length}, with recovery between sessions.</small></p><div class="activity">${week.map(date => `<div class="activity-day">${dateOf(date).toLocaleDateString("en-GB", { weekday: "narrow" })}<div class="activity-cell ${completedDays.has(date) ? "done" : scheduledDays.includes(date) ? "planned" : ""}" title="${date}: ${completedDays.has(date) ? "completed" : scheduledDays.includes(date) ? "planned" : "rest"}">${completedDays.has(date) ? "✓" : dateOf(date).getDate()}</div></div>`).join("")}</div><small class="muted">Dashed = planned · green = completed</small></article>
    </div><div class="grid two"><article class="card"><div class="section-head"><h2>Body weight over time</h2><a href="#body">Log measurement</a></div>${chart(weightPoints, { label: "Body weight", unit: "kg" })}</article><article class="card"><div class="section-head"><h2>Weekly consistency</h2><span class="badge neutral">8 weeks</span></div>${chart(weeklyPoints, { label: "Finished workouts", unit: "sessions" })}</article></div>
    <div class="grid two"><article class="card"><div class="section-head"><h2>Current strength</h2><a href="#machines">All machines →</a></div>${data.machines.filter(machine => machine.weight !== null).slice(0, 5).map(machine => `<div class="list-row"><span>${esc(machine.name)}<small>Editable working load</small></span><strong>${number(machine.weight)} ${esc(machine.unit)}</strong></div>`).join("")}</article><article class="card"><div class="section-head"><h2>Your milestones</h2><span class="badge neutral">Earned, not estimated</span></div>${[[1,"First workout in the books"],[5,"Five sessions of showing up"],[12,"Twelve workouts stronger"]].map(([count, label]) => `<div class="list-row"><span>${logs.length >= count ? "✓" : "○"} ${label}</span><small>${Math.min(logs.length, count)} / ${count}</small></div>`).join("")}<div class="notice" style="margin-top:16px">BMI ${number(bmi)} is a screening measure, not a body-fat measurement. At your current size, prioritise strength, adequate food and gradual body recomposition. Belly and side-waist fat cannot be selectively reduced.</div></article></div>
    <div class="grid two"><article class="card"><h2>Workout duration</h2>${chart([...logs].reverse().map(log => ({ label: log.date, value: log.durationMinutes })), { label: "Workout duration", unit: "min" })}</article><article class="card"><h2>Overall routine progress</h2><p class="muted"><small>Percentage of this week's scheduled days with a finished workout. This measures consistency, not a medical fitness score or fat loss.</small></p><div class="metric">${weeklyPercent}%</div>${progress(weeklyPercent, "Overall weekly routine progress")}<p class="muted"><small>Protein today: ${number(data.foods.filter(food => food.date === localDate()).reduce((sum, food) => sum + food.protein, 0))} / ${number(profile.weight * profile.proteinFactor)} g</small></p><a class="btn" href="#nutrition">Open nutrition diary</a></article></div></div>`;
}

function instructions(exercise) {
  return `<details><summary>Setup, movement &amp; beginner guidance</summary><div class="grid two" style="margin-top:14px"><div><div class="exercise-illustration">${exercise.illustration}</div><small class="muted">Schematic illustration. Exact machines vary; ask leisure-centre staff for an induction.</small></div><div><h3>Machine setup</h3><ul>${exercise.setup.map(step => `<li>${esc(step)}</li>`).join("")}</ul><p><strong>Start:</strong> ${esc(exercise.position)}</p><p><strong>Posture:</strong> ${esc(exercise.posture)}</p></div></div><h3>How to move</h3><ol>${exercise.steps.map(step => `<li>${esc(step)}</li>`).join("")}</ol><p><strong>Breathing:</strong> ${esc(exercise.breathing)}</p><h3>Common mistakes</h3><ul>${exercise.mistakes.map(step => `<li>${esc(step)}</li>`).join("")}</ul><div class="notice">${esc(exercise.beginner)}</div></details>`;
}
function mountLibrary(root) {
  root.innerHTML = `${head("Learn the movement.", "Simple, machine-specific guidance for a safe beginner routine.")}<label class="field" style="max-width:400px;margin-bottom:20px">Find an exercise<input id="exercise-search" type="search" placeholder="Search machines or muscles"></label><div class="grid three" id="library-list"></div>`;
  const list = root.querySelector("#library-list");
  const draw = query => {
    const matches = exercises.filter(exercise => `${exercise.name} ${exercise.muscles.join(" ")}`.toLowerCase().includes(query.toLowerCase()));
    list.innerHTML = matches.map(exercise => `<article class="card"><div class="exercise-illustration">${exercise.illustration}</div><h2>${esc(exercise.name)}</h2><p class="muted"><small>${esc(exercise.muscles.join(" · "))}</small></p>${instructions(exercise)}</article>`).join("") || empty("No matching exercise. Try a machine name or muscle group.");
  };
  draw("");
  const ev = events(root);
  ev.on("input", "#exercise-search", (_, input) => draw(input.value));
  return ev.stop;
}

function previousExercise(id, excludeId) {
  for (const workout of finished()) {
    if (workout.id === excludeId) continue;
    const exercise = workout.exercises.find(item => item.exerciseId === id && item.sets.some(set => set.completed));
    if (exercise) return { workout, exercise };
  }
  return null;
}
function workoutCard(exercise, index, editable = true, workoutId = "") {
  const previous = previousExercise(exercise.exerciseId, workoutId);
  const definition = exerciseById(exercise.exerciseId);
  const machine = machineById(exercise.exerciseId);
  const assessment = evaluateProgression(exercise.exerciseId, coachData());
  return `<article class="card workout-exercise ${exercise.completed ? "done" : ""}" data-exercise="${index}">
    <div class="exercise-header"><div><div class="kicker">${exercise.minutes ? "Warm-up / cardio" : `Machine ${index}`}</div><h2>${esc(exercise.name)}</h2><span class="muted"><small>${exercise.minutes ? `${exercise.minutes} min at an easy conversational pace` : `${exercise.targetSets} sets × ${exercise.targetRepsMin}–${exercise.targetRepsMax} reps · ${exercise.rest} sec rest`}</small></span></div>${editable ? `<label class="check"><input type="checkbox" data-field="exercise-complete" ${exercise.completed ? "checked" : ""}>Done</label>` : `<span class="badge">${exercise.completed ? "Completed" : "Not completed"}</span>`}</div>
    <p class="muted" style="margin-top:12px"><small>Starting load: ${exercise.minutes ? "Comfortable speed / resistance" : machine?.weight === null || !machine ? "Not assessed — ask staff to help select a light trial load" : `${number(machine.weight)} ${esc(machine.unit)}`} ${machine?.notes ? `· ${esc(machine.notes)}` : ""}</small></p>
    ${previous ? `<div class="notice"><strong>Previous · ${previous.workout.date}:</strong> ${previous.exercise.sets.filter(set => set.completed).map(set => `${set.weight === null ? "Cardio" : `${number(set.weight)} kg`} ${set.reps === null ? "" : `× ${set.reps}`}`).join(" / ")} · ${esc(previous.exercise.effort)} effort · ${esc(previous.exercise.form)} form.</div>` : '<div class="notice">First recorded session for this exercise. Learn the setup, move slowly, and stop if there is pain.</div>'}
    ${editable ? `<div class="set-grid" style="margin-top:16px"><span>Set</span><span>${exercise.minutes ? "Load (optional)" : "Actual kg"}</span><span>${exercise.minutes ? "Reps (optional)" : "Actual reps"}</span><span>Done</span></div>${exercise.sets.map((set, setIndex) => `<div class="set-grid set-row" data-set="${setIndex}"><span>${setIndex + 1}</span><input aria-label="${esc(exercise.name)} set ${setIndex + 1} actual weight kg" type="number" min="0" max="500" step=".5" data-field="weight" value="${set.weight ?? ""}" ${exercise.minutes ? "disabled" : ""}><input aria-label="${esc(exercise.name)} set ${setIndex + 1} actual repetitions" type="number" min="0" max="100" step="1" data-field="reps" value="${set.reps ?? ""}" ${exercise.minutes ? "disabled" : ""}><input aria-label="${esc(exercise.name)} set ${setIndex + 1} complete" type="checkbox" data-field="set-complete" ${set.completed ? "checked" : ""}></div>`).join("")}<div class="form-grid" style="margin-top:16px"><label class="field">How did it feel?<select data-field="effort">${["unknown", "easy", "moderate", "difficult"].map(value => `<option value="${value}" ${exercise.effort === value ? "selected" : ""}>${value === "unknown" ? "Not assessed yet" : value}</option>`).join("")}</select></label><label class="field">Movement quality<select data-field="form">${["unknown", "good", "needs-work"].map(value => `<option value="${value}" ${exercise.form === value ? "selected" : ""}>${value === "unknown" ? "Not assessed yet" : value === "good" ? "Good, controlled and pain-free" : "Needs work / discomfort"}</option>`).join("")}</select></label></div><div class="row">${exercise.rest ? `<button class="btn small" data-rest="${exercise.rest}" type="button">Rest ${exercise.rest}s</button>` : ""}<small class="muted" data-save-state>Saved locally</small></div>` : `<p><small>${exercise.sets.map((set, i) => `Set ${i + 1}: ${set.completed ? "✓" : "○"} ${set.weight ?? "—"} kg × ${set.reps ?? "—"}`).join(" · ")}</small></p>`}
    ${!exercise.minutes ? `<p class="muted" style="margin-top:12px"><small><strong>Next target:</strong> ${esc(assessment.message)}</small></p>` : ""}
    ${instructions(definition)}</article>`;
}
function snapshotPlan(plan) {
  return plan.items.map(item => ({
    exerciseId: item.exerciseId, machineId: item.exerciseId, name: exerciseById(item.exerciseId).name,
    targetSets: item.sets, targetRepsMin: item.repsMin, targetRepsMax: item.repsMax, rest: item.rest, minutes: item.minutes,
    completed: false, form: "unknown", effort: "unknown",
    sets: Array.from({ length: item.sets }, () => ({ weight: item.minutes ? null : machineById(item.exerciseId)?.weight ?? null, reps: null, completed: false }))
  }));
}
function mountWorkout(root) {
  const active = activeWorkout();
  const plan = todayPlan();
  if (!active) {
    let starting = false;
    root.innerHTML = `${head(plan ? "Your workout, ready when you are." : "Today's plan: recover.", "Your schedule automatically follows the training days in your planner.")}
      <div class="stack"><div class="card"><div class="section-head"><h2>${esc(plan?.name || "Rest & recovery day")}</h2><span class="badge">${plan ? `${plan.time} · ${plan.minutes} min` : "Recovery"}</span></div>
      ${plan ? `<p class="muted">Warm up first. Keep 2–3 comfortable repetitions in reserve; good form matters more than a heavier stack.</p><button class="btn primary" data-start="${esc(plan.id)}">Start workout</button>` : '<p class="muted">No workout is scheduled today. Recover, eat well and take an easy walk if you feel like it. You do not need to compensate for a rest day.</p>'}
      <details><summary>Train a different planned session</summary><div class="row" style="margin-top:12px">${data.plans.map(item => `<button class="btn" data-start="${esc(item.id)}">${esc(item.name)}</button>`).join("") || '<a href="#planner">Create a workout plan</a>'}</div></details></div>
      ${plan ? plan.items.map(item => `<article class="card"><div class="section-head"><h2>${esc(exerciseById(item.exerciseId).name)}</h2><span class="badge">${item.minutes ? `${item.minutes} min` : `${item.sets} × ${item.repsMin}–${item.repsMax}`}</span></div><p class="muted">Recommended: ${item.minutes ? "easy conversational pace" : machineById(item.exerciseId)?.weight != null ? `${number(machineById(item.exerciseId).weight)} kg` : "light trial with staff; load not assessed"} · Rest ${item.rest}s</p>${instructions(exerciseById(item.exerciseId))}</article>`).join("") : ""}
      <div class="notice"><strong>Cool-down:</strong> ${esc(plan?.cooldown || "Gentle movement and relaxed breathing. Do not force stretches.")}</div></div>`;
    const ev = events(root);
    ev.on("click", "[data-start]", async (_, button) => {
      if (starting) return;
      if (activeWorkout()) throw new Error("Finish or resume the active workout first.");
      const selected = data.plans.find(item => item.id === button.dataset.start);
      if (finished().some(workout => workout.date === localDate()) && !confirm("You have already finished a workout today. Start another session? Recovery is important.")) return;
      const record = { id: uid(), date: localDate(), planId: selected.id, planName: selected.name, status: "active",
        startedAt: new Date().toISOString(), finishedAt: null, durationMinutes: 0, cooldown: selected.cooldown, notes: "", exercises: snapshotPlan(selected) };
      button.disabled = true;
      starting = true;
      try { await db.put("workouts", record); await refresh(); } finally { button.disabled = false; starting = false; }
    });
    return ev.stop;
  }
  let workout = structuredClone(active);
  let saving = Promise.resolve();
  let saveError = null;
  let closing = false;
  const renderSummary = () => {
    const complete = workout.exercises.filter(item => item.completed).length;
    const percent = Math.round(complete / workout.exercises.length * 100);
    root.querySelector("#workout-summary").innerHTML = `<div class="row between"><strong>${percent}% complete</strong><small>${complete} / ${workout.exercises.length} tasks · ${workout.exercises.length - complete} remaining</small></div>${progress(percent, "Today's workout completion")}<p class="muted"><small>${percent === 100 ? "All tasks complete. Cool down, finish your workout, and enjoy a well-earned break." : "Tick completed sets and exercises as you go. Breaks and recovery are part of the plan."}</small></p>`;
  };
  root.innerHTML = `${head(workout.planName, `Started ${prettyDate(workout.date)} · Actual values save as you leave each field.`, '<button class="btn primary" id="finish-workout">Finish workout</button>')}<div class="stack"><div class="card" id="workout-summary" role="status" aria-live="polite"></div><div class="notice">Warm up at an easy pace. Use controlled movement, never push through pain, and rest between sets. If a load is unassessed, ask gym staff before starting.</div>${workout.exercises.map((exercise, index) => workoutCard(exercise, index, true, workout.id)).join("")}<div class="card"><h2>Cool-down & recovery</h2><p>${esc(workout.cooldown)}</p><div class="form-grid"><label class="field">Actual session minutes (optional correction)<input id="duration-correction" type="number" min="1" max="360" step="1" placeholder="Automatic elapsed time"></label><p class="muted"><small>Leave blank to use elapsed time. If you left the workout open during a long break, enter the time you actually trained (including normal rests).</small></p></div><label class="field">Session notes<textarea id="workout-notes" maxlength="2000" placeholder="Energy, machine setup, anything to remember...">${esc(workout.notes)}</textarea></label><div class="row" style="margin-top:16px"><button class="btn primary" id="finish-bottom">Finish workout</button><button class="btn danger" id="discard-workout">Discard this session</button></div></div><div class="timer row between" id="rest-timer" role="region" aria-label="Rest timer"><div><small class="muted">REST TIMER</small><br><strong id="timer-value">Ready</strong><span id="timer-status" role="status" style="margin-left:10px">Choose Rest on an exercise</span></div><button class="btn small" id="timer-stop">Stop timer</button></div></div>`;
  renderSummary();
  function updateTimer() {
    const seconds = Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000));
    root.querySelector("#timer-value").textContent = timerDeadline ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "Ready";
    if (timerDeadline && !seconds) {
      root.querySelector("#timer-status").textContent = "Rest finished. Continue when you feel ready.";
      timerDeadline = 0;
    }
  }
  clearInterval(timerInterval);
  timerInterval = setInterval(updateTimer, 500);
  updateTimer();
  const ev = events(root);
  function save() {
    const snapshot = structuredClone(workout);
    saving = saving.then(async () => {
      try {
        await db.put("workouts", snapshot);
        saveError = null;
        const index = data.workouts.findIndex(item => item.id === snapshot.id);
        data.workouts[index] = snapshot;
        root.querySelectorAll("[data-save-state]").forEach(element => { element.textContent = "Saved locally"; });
      } catch (error) {
        saveError = error;
        root.querySelectorAll("[data-save-state]").forEach(element => { element.textContent = "Not saved — try the field again"; });
        toast(`Workout change not saved: ${error.message}`, "error");
      }
    });
  }
  ev.on("change", "[data-field]", (event, input) => {
    const card = input.closest("[data-exercise]");
    const index = Number(card.dataset.exercise);
    const exercise = workout.exercises[index];
    const field = input.dataset.field;
    if (field === "form" || field === "effort") exercise[field] = input.value;
    else if (field === "exercise-complete") {
      if (input.checked && !exercise.minutes && exercise.sets.some(set => set.weight === null || !set.reps)) {
        input.checked = false;
        throw new Error("Enter actual kg and repetitions for every set before marking this exercise complete.");
      }
      exercise.sets.forEach(set => { set.completed = input.checked; });
      card.querySelectorAll('[data-field="set-complete"]').forEach(checkbox => { checkbox.checked = input.checked; });
    } else {
      const set = exercise.sets[Number(input.closest("[data-set]").dataset.set)];
      if (field === "set-complete") {
        if (input.checked && !exercise.minutes && (set.weight === null || !set.reps)) {
          input.checked = false;
          throw new Error("Log the actual load and repetitions before completing this set.");
        }
        set.completed = input.checked;
      } else {
        if (!input.checkValidity()) { input.reportValidity(); return; }
        set[field] = input.value === "" ? null : checkSafe(input.value, 0, field === "weight" ? 500 : 100, field);
        if (set.completed && (set.weight === null || !set.reps)) {
          set.completed = false;
          input.closest("[data-set]").querySelector('[data-field="set-complete"]').checked = false;
        }
      }
    }
    exercise.completed = exercise.sets.every(set => set.completed);
    card.querySelector('[data-field="exercise-complete"]').checked = exercise.completed;
    card.classList.toggle("done", exercise.completed);
    card.querySelector("[data-save-state]").textContent = "Saving...";
    save();
    renderSummary();
  });
  ev.on("change", "#workout-notes", (_, input) => { workout.notes = input.value; save(); });
  ev.on("click", "[data-rest]", (_, button) => {
    timerDeadline = Date.now() + Number(button.dataset.rest) * 1000;
    root.querySelector("#timer-status").textContent = "Relax and breathe. Longer rest is okay.";
    updateTimer();
  });
  ev.on("click", "#timer-stop", () => { timerDeadline = 0; updateTimer(); root.querySelector("#timer-status").textContent = "Timer stopped"; });
  ev.on("click", "#finish-workout, #finish-bottom", async () => {
    if (closing) return;
    closing = true;
    try {
    await saving;
    if (saveError) throw new Error("The latest changes are not saved. Retry saving the changed fields before finishing.");
    if (!workout.exercises.some(exercise => exercise.sets.some(set => set.completed))) throw new Error("Complete at least one set before finishing, or discard the empty session.");
    if (workout.exercises.some(exercise => !exercise.completed) && !confirm("Some exercises are unfinished. Save this as a partial workout?")) return;
    const finishTime = new Date();
    const correction = root.querySelector("#duration-correction");
    const durationMinutes = correction.value === "" ? Math.max(1, Math.round((finishTime - new Date(workout.startedAt)) / 60000))
      : checkSafe(correction.value, 1, 360, "Actual duration");
    if (durationMinutes > 360) throw new Error("This session has been open for over 6 hours. Enter your actual training minutes in the cool-down section before finishing.");
    const result = { ...workout, status: "finished", finishedAt: finishTime.toISOString(),
      durationMinutes };
    const logs = result.exercises.flatMap(exercise => {
      const sets = exercise.sets.filter(set => set.completed && set.weight !== null);
      return sets.length && !exercise.minutes ? [{ store: "machineLogs", value: { id: uid(), machineId: exercise.exerciseId,
        workoutId: result.id, date: result.date, weight: sets.at(-1).weight, source: "workout" } }] : [];
    });
    await db.batch([{ store: "workouts", value: result }, ...logs]);
    timerDeadline = 0;
    data = await db.load();
    toast("Workout saved. Well done — cool down and take time to recover.");
    location.hash = "history";
    } finally { closing = false; }
  });
  ev.on("click", "#discard-workout", async () => {
    if (!confirm("Discard this active workout and all its sets?")) return;
    await saving;
    await db.remove("workouts", workout.id);
    timerDeadline = 0;
    await refresh();
  });
  return () => { ev.stop(); clearInterval(timerInterval); };
}

function planRow(item = { exerciseId: "leg-press", sets: 2, repsMin: 10, repsMax: 12, rest: 90, minutes: 0 }) {
  return `<tr class="plan-item"><td><select aria-label="Exercise" data-plan-field="exerciseId">${exercises.map(exercise => `<option value="${exercise.id}" ${exercise.id === item.exerciseId ? "selected" : ""}>${esc(exercise.name)}</option>`).join("")}</select></td>${[["sets",1,6],["repsMin",0,50],["repsMax",0,50],["rest",0,300],["minutes",0,60]].map(([key,min,max]) => `<td><input aria-label="${key}" data-plan-field="${key}" type="number" min="${min}" max="${max}" step="1" value="${item[key]}" required></td>`).join("")}<td><button type="button" class="btn danger small" data-remove-row>Remove</button></td></tr>`;
}
function mountPlanner(root) {
  root.innerHTML = `${head("Your week, already planned.", "Monday, Wednesday and Friday by default. Choose training days that leave time for recovery.", '<button class="btn primary" id="new-plan">Create plan</button>')}<div class="stack"><div class="notice">Aim for three 60-minute evening sessions. Start with two controlled sets per exercise. Warm up for 7 minutes and reserve 5 minutes to cool down. Ask gym staff to check your setup. Avoid training the same muscles hard on consecutive days.</div><div class="grid three" id="plan-list">${data.plans.sort((a,b) => (a.weekday+6)%7 - (b.weekday+6)%7).map(plan => `<article class="card"><span class="badge">${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][plan.weekday]} · ${esc(plan.time)}</span><h2 style="margin-top:15px">${esc(plan.name)}</h2><p class="muted"><small>${plan.minutes} minutes including rests and transitions</small></p>${plan.items.map(item => `<div class="list-row"><span>${esc(exerciseById(item.exerciseId).name)}</span><small>${item.minutes ? `${item.minutes} min` : `${item.sets} × ${item.repsMin}–${item.repsMax}`}</small></div>`).join("")}<p class="muted"><small>Cool-down: ${esc(plan.cooldown)}</small></p><div class="row"><button class="btn small" data-edit-plan="${esc(plan.id)}">Edit plan</button><button class="btn danger small" data-delete-plan="${esc(plan.id)}">Delete</button></div></article>`).join("") || empty("No plans. Create one, or restore a default below.")}</div><section class="card" id="plan-editor" hidden></section><details class="card"><summary>Restore a missing default plan</summary><p class="muted">Adds only a default plan that is not already present. Existing edits and logs remain unchanged.</p><div class="row">${initialPlans.map(plan => `<button class="btn small" data-restore-plan="${esc(plan.id)}">${esc(plan.name)}</button>`).join("")}</div></details></div>`;
  const editor = root.querySelector("#plan-editor");
  let editId;
  function edit(plan) {
    editId = plan?.id || uid();
    editor.hidden = false;
    editor.innerHTML = `<h2>${plan ? "Edit" : "Create"} workout plan</h2><form id="plan-form"><div class="form-grid"><label class="field">Plan name<input name="name" maxlength="100" value="${esc(plan?.name || "")}" required></label><label class="field">Training day<select name="weekday">${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((day,index) => `<option value="${index}" ${index === (plan?.weekday ?? 1) ? "selected" : ""}>${day}</option>`).join("")}</select></label><label class="field">Evening start time<input type="time" name="time" value="${plan?.time || "18:30"}" required></label><label class="field">Planned minutes<input type="number" min="10" max="180" name="minutes" value="${plan?.minutes || 60}" required></label></div><p class="muted"><small>For timed cardio: use 1 set, 0 reps and enter minutes. For strength: enter sets, rep range, rest seconds and 0 minutes. Cool-down time is additional within the overall session budget.</small></p><div class="table-wrap"><table><thead><tr><th>Exercise</th><th>Sets</th><th>Min reps</th><th>Max reps</th><th>Rest sec</th><th>Cardio min</th><th></th></tr></thead><tbody id="plan-rows">${(plan?.items || []).map(planRow).join("")}</tbody></table></div><button type="button" class="btn small" id="add-plan-row" style="margin:12px 0">Add exercise</button><label class="field">Cool-down &amp; stretches<textarea name="cooldown" maxlength="2000" required>${esc(plan?.cooldown || "5 minutes: walk slowly, then gently stretch the muscles used. Breathe comfortably and do not bounce or force a stretch.")}</textarea></label><div class="row" style="margin-top:16px"><button class="btn primary" type="submit">Save plan</button><button class="btn" type="button" id="cancel-plan">Cancel</button></div></form>`;
    editor.scrollIntoView({ behavior: "smooth", block: "start" });
    editor.querySelector('[name="name"]').focus();
  }
  const ev = events(root);
  ev.on("click", "#new-plan", () => edit(null));
  ev.on("click", "[data-edit-plan]", (_, button) => edit(data.plans.find(plan => plan.id === button.dataset.editPlan)));
  ev.on("click", "#cancel-plan", () => { editor.hidden = true; });
  ev.on("click", "#add-plan-row", () => root.querySelector("#plan-rows").insertAdjacentHTML("beforeend", planRow()));
  ev.on("click", "[data-remove-row]", (_, button) => button.closest("tr").remove());
  ev.on("click", "[data-delete-plan]", async (_, button) => {
    if (!confirm("Delete this plan? Past workouts and machine history are preserved.")) return;
    await db.remove("plans", button.dataset.deletePlan);
    await refresh();
  });
  ev.on("click", "[data-restore-plan]", async (_, button) => {
    if (data.plans.some(plan => plan.id === button.dataset.restorePlan)) throw new Error("This default already exists. Edit it above instead.");
    await db.put("plans", initialPlans.find(plan => plan.id === button.dataset.restorePlan));
    await refresh();
  });
  ev.on("submit", "#plan-form", async (_, form) => {
    const fields = new FormData(form);
    const day = Number(fields.get("weekday"));
    if (data.plans.some(plan => plan.id !== editId && plan.weekday === day)) throw new Error("A plan already uses this day. Choose another day so today's workout is unambiguous.");
    const items = [...form.querySelectorAll(".plan-item")].map(row => Object.fromEntries([...row.querySelectorAll("[data-plan-field]")].map(input => [input.dataset.planField, input.dataset.planField === "exerciseId" ? input.value : Number(input.value)])));
    if (items.some(item => ["treadmill","cycling"].includes(item.exerciseId) ? !item.minutes || item.sets !== 1 : item.minutes !== 0 || item.repsMin < 1)) throw new Error("Use one timed set for cardio, and 0 cardio minutes with positive reps for machine exercises.");
    const result = { id: editId, name: fields.get("name").trim(), weekday: day, time: fields.get("time"), minutes: Number(fields.get("minutes")), cooldown: fields.get("cooldown").trim(), items };
    const minimumMinutes = items.reduce((sum,item) => sum + (item.minutes || item.sets * .75 + Math.max(0,item.sets-1)*item.rest/60) + 1, 0) + 5;
    if (minimumMinutes > result.minutes) throw new Error(`This plan needs roughly ${Math.ceil(minimumMinutes)} minutes with rests, transitions and cool-down. Remove exercises or increase the duration.`);
    await db.put("plans", result);
    toast("Plan saved. Today's workout follows this schedule.");
    await refresh();
  });
  return ev.stop;
}

function mountMachines(root) {
  const options = data.machines.map(machine => `<option value="${esc(machine.id)}">${esc(machine.name)}</option>`).join("");
  root.innerHTML = `${head("Progress, one good rep at a time.", "Your working loads are editable data. No weight is increased automatically.")}<div class="stack"><article class="card"><div class="section-head"><h2>Strength progression</h2><label class="field">Machine<select id="machine-chart">${options}</select></label></div><div id="machine-chart-area"></div><p class="muted"><small>Recorded load (last completed set per session); starting and manually selected working weights are labelled in chart data. This is not a one-rep-max estimate.</small></p></article><div class="grid two">${data.machines.map(machine => {
    const assessment = evaluateProgression(machine.id, coachData());
    const previous = previousExercise(machine.id);
    return `<article class="card"><div class="section-head"><h2>${esc(machine.name)}</h2><span class="badge ${assessment.ready ? "" : "neutral"}">${assessment.ready ? "Review a small increase" : "Build consistency"}</span></div><form data-machine="${esc(machine.id)}"><div class="form-grid"><label class="field">Working load (${esc(machine.unit)})<input type="number" name="weight" min="0" max="500" step=".5" placeholder="Unassessed" value="${machine.weight ?? ""}"></label><div class="field">Update manually<button type="submit" class="btn">Save working load</button></div></div></form><p class="muted"><small>${esc(machine.notes || "Use a trainer-assisted light trial for a machine you have not used before.")}</small></p>${previous ? `<p><small>Last session ${previous.workout.date}: ${previous.exercise.sets.filter(set => set.completed).map(set => `${set.weight} kg × ${set.reps}`).join(" · ")}. ${esc(previous.exercise.effort)}, ${esc(previous.exercise.form)} form.</small></p>` : '<p class="muted"><small>No logged workout for this machine yet.</small></p>'}<div class="notice">${esc(assessment.message)}</div></article>`;
  }).join("")}</div></div>`;
  function draw(id) {
    const points = data.machineLogs.filter(log => log.machineId === id).sort((a,b) => a.date.localeCompare(b.date)).map(log => ({ label: `${log.date} (${log.source})`, value: log.weight }));
    root.querySelector("#machine-chart-area").innerHTML = chart(points, { label: machineById(id)?.name || "Machine load", unit: "kg" });
  }
  if (data.machines.length) draw(data.machines[0].id);
  const ev = events(root);
  ev.on("change", "#machine-chart", (_, input) => draw(input.value));
  ev.on("submit", "[data-machine]", async (_, form) => {
    const machine = machineById(form.dataset.machine);
    const input = form.elements.weight;
    const weight = input.value === "" ? null : checkSafe(input.value, 0, 500, "Working load");
    if (weight !== null && machine.weight !== null && weight > machine.weight && !confirm("Only increase if your form is controlled and pain-free, effort is manageable, and the smallest available increment feels appropriate. Save this manually chosen load?")) return;
    await db.batch([{ store: "machines", value: { ...machine, weight } }, ...(weight === null ? [] : [{ store: "machineLogs", value: { id: uid(), machineId: machine.id, date: localDate(), weight, source: "manual" } }])]);
    toast("Working load saved. Existing workout logs are unchanged.");
    await refresh();
  });
  return ev.stop;
}

function mountHistory(root) {
  const logs = finished();
  root.innerHTML = `${head("Every session tells a story.", "Review your actual sets, loads, effort and training time.")}<div class="stack">${logs.map(workout => `<article class="card"><div class="section-head"><div><span class="kicker">${prettyDate(workout.date)}</span><h2>${esc(workout.planName)}</h2></div><span class="badge">${workout.durationMinutes} min · ${workout.exercises.filter(item => item.completed).length}/${workout.exercises.length} tasks</span></div><details><summary>View actual performance &amp; edit session details</summary><div class="table-wrap"><table><thead><tr><th>Exercise</th><th>Completed sets (kg × reps)</th><th>Effort / form</th></tr></thead><tbody>${workout.exercises.map(exercise => `<tr><td>${esc(exercise.name)}</td><td>${exercise.minutes ? `${exercise.completed ? "✓" : "○"} ${exercise.minutes} min planned` : exercise.sets.map((set, index) => `${index + 1}: ${set.completed ? "✓" : "○"} ${set.weight ?? "—"} × ${set.reps ?? "—"}`).join("<br>")}</td><td>${esc(exercise.effort)} / ${esc(exercise.form)}</td></tr>`).join("")}</tbody></table></div><form data-history="${esc(workout.id)}" style="margin-top:16px"><div class="form-grid"><label class="field">Session date<input type="date" name="date" value="${workout.date}" max="${localDate()}" required></label><label class="field">Actual duration (minutes)<input type="number" name="durationMinutes" min="1" max="360" value="${workout.durationMinutes}" required></label><label class="field wide">Notes<textarea name="notes" maxlength="2000">${esc(workout.notes)}</textarea></label></div><div class="row"><button class="btn" type="submit">Save details</button><button class="btn" type="button" data-edit-workout="${esc(workout.id)}">Edit sets &amp; effort</button><button class="btn danger" type="button" data-delete-workout="${esc(workout.id)}">Delete workout</button></div></form></details></article>`).join("") || `<article class="card">${empty("No completed workouts yet. Start your first session in Today's Workout. Your history and charts will grow from real logs.")}<a class="btn primary" href="#workout">Open today's workout</a></article>`}<section id="history-editor" class="card" hidden></section></div>`;
  const ev = events(root);
  ev.on("submit", "[data-history]", async (_, form) => {
    const workout = logs.find(log => log.id === form.dataset.history);
    const values = new FormData(form);
    const date = values.get("date");
    if (!validDate(date) || date > localDate()) throw new Error("Choose a valid date no later than today.");
    const durationMinutes = checkSafe(values.get("durationMinutes"), 1, 360, "Duration");
    await db.batch([{ store: "workouts", value: { ...workout, date, durationMinutes, notes: values.get("notes") } },
      ...data.machineLogs.filter(log => log.workoutId === workout.id).map(log => ({ store: "machineLogs", value: { ...log, date } }))]);
    toast("Session details updated.");
    await refresh();
  });
  ev.on("click", "[data-delete-workout]", async (_, button) => {
    if (!confirm("Permanently delete this workout and its strength chart entries?")) return;
    await db.deleteWorkout(button.dataset.deleteWorkout);
    toast("Workout deleted.");
    await refresh();
  });
  let editWorkout;
  ev.on("click", "[data-edit-workout]", (_, button) => {
    editWorkout = structuredClone(logs.find(log => log.id === button.dataset.editWorkout));
    const editor = root.querySelector("#history-editor");
    editor.hidden = false;
    editor.innerHTML = `<h2>Edit recorded sets</h2><p class="muted">Correct actual values without changing your current machine working weights. Uncheck unfinished sets. Changes save only when you submit.</p><form id="history-sets">${editWorkout.exercises.map((exercise,index) => `<fieldset style="border:1px solid var(--line);border-radius:10px;margin-bottom:14px"><legend>${esc(exercise.name)}</legend>${exercise.sets.map((set,setIndex) => `<div class="set-grid set-row" data-edit-ex="${index}" data-edit-set="${setIndex}"><span>${setIndex+1}</span><label class="field">kg<input type="number" min="0" max="500" step=".5" data-value="weight" value="${set.weight ?? ""}" ${exercise.minutes ? "disabled" : ""}></label><label class="field">Reps<input type="number" min="0" max="100" step="1" data-value="reps" value="${set.reps ?? ""}" ${exercise.minutes ? "disabled" : ""}></label><label class="field">Done<input type="checkbox" data-value="completed" ${set.completed ? "checked" : ""}></label></div>`).join("")}<div class="form-grid" style="margin-top:12px"><label class="field">Effort<select data-edit-effort="${index}">${["unknown","easy","moderate","difficult"].map(value=>`<option ${value===exercise.effort?"selected":""}>${value}</option>`).join("")}</select></label><label class="field">Form<select data-edit-form="${index}">${["unknown","good","needs-work"].map(value=>`<option ${value===exercise.form?"selected":""}>${value}</option>`).join("")}</select></label></div></fieldset>`).join("")}<button class="btn primary">Save corrected sets</button></form>`;
    editor.scrollIntoView({ behavior: "smooth" });
  });
  ev.on("submit", "#history-sets", async (_, form) => {
    for (const row of form.querySelectorAll("[data-edit-set]")) {
      const exercise = editWorkout.exercises[Number(row.dataset.editEx)];
      const set = exercise.sets[Number(row.dataset.editSet)];
      for (const field of ["weight","reps"]) {
        const input = row.querySelector(`[data-value="${field}"]`);
        set[field] = input.value === "" ? null : checkSafe(input.value,0,field==="weight"?500:100,field);
      }
      set.completed = row.querySelector('[data-value="completed"]').checked;
    }
    editWorkout.exercises.forEach((exercise,index) => {
      exercise.completed = exercise.sets.every(set => set.completed);
      exercise.effort = form.querySelector(`[data-edit-effort="${index}"]`).value;
      exercise.form = form.querySelector(`[data-edit-form="${index}"]`).value;
    });
    await db.updateWorkout(editWorkout);
    toast("Set history updated. Working weights were not changed.");
    await refresh();
  });
  return ev.stop;
}

function mountCoach(root) {
  const questions = ["What should I do at the gym today?", "Which weight should I use for leg press?", "Can I increase my chest press weight?", "How many repetitions should I complete?", "Is my current workout balanced?", "What should I eat after the gym?", "How much protein have I consumed today?", "Am I progressing compared with last month?"];
  root.innerHTML = `${head("A little guidance. Grounded in your data.", "Your private, on-device fitness coach.")}<div class="stack"><div class="notice"><strong>Rule-based coach, not a language-model service.</strong> Answers use your saved profile, plans, workouts and food logs. Nothing is sent to an AI provider. It cannot assess your technique, diagnose symptoms or replace a qualified trainer. Stop exercising if you feel unwell.</div><div class="card"><div class="row">${questions.map((question,index) => `<button class="btn small" data-question="${index}">${esc(question)}</button>`).join("")}</div><div class="coach-log stack" role="log" aria-live="polite" aria-label="Coach conversation" id="coach-log" style="margin:22px 0"></div><form id="coach-form" class="row"><label class="field" style="flex:1">Ask about your plan or progress<input name="question" maxlength="500" placeholder="Can I increase my leg press?" required></label><button class="btn primary" type="submit">Ask coach</button></form></div></div>`;
  const log = root.querySelector("#coach-log");
  function draw() {
    log.innerHTML = sessionMessages.map(message => `<div class="coach-message ${message.role === "user" ? "user" : ""}"><strong>${message.role === "user" ? "You" : "On-device coach"}</strong><br>${esc(message.text)}</div>`).join("") || '<div class="coach-message"><strong>On-device coach</strong><br>Let\'s work with what you\'ve actually logged. Ask about today\'s workout, a machine load, your protein or recent progress.</div>';
    log.scrollTop = log.scrollHeight;
  }
  function ask(question) {
    sessionMessages.push({ role: "user", text: question }, { role: "coach", text: answerCoach(question, coachData()) });
    draw();
  }
  draw();
  const ev = events(root);
  ev.on("click", "[data-question]", (_, button) => ask(questions[Number(button.dataset.question)]));
  ev.on("submit", "#coach-form", (_, form) => {
    const input = form.elements.question;
    if (!input.value.trim()) throw new Error("Enter a question.");
    ask(input.value.trim());
    input.value = "";
  });
  return ev.stop;
}

function mountSettings(root) {
  const profile = data.profile;
  root.innerHTML = `${head("Make this space yours.", "Your profile, preferences and local data controls.")}<div class="grid two"><article class="card"><h2>Personal profile</h2><form id="profile-form"><div class="form-grid">${[["name","Name","text",profile.name],["age","Age","number",profile.age],["height","Height (cm)","number",profile.height],["weight","Current weight for nutrition target (kg)","number",profile.weight]].map(([key,label,type,value]) => `<label class="field">${label}<input name="${key}" type="${type}" value="${esc(value)}" ${type==="number"?'step=".1"':"maxlength=\"80\""} required></label>`).join("")}<label class="field">Gender<select name="gender">${["Male","Female","Other"].map(value => `<option ${value===profile.gender?"selected":""}>${value}</option>`).join("")}</select></label><label class="field">Membership start date<input type="date" name="membershipStart" value="${profile.membershipStart}" required></label><label class="field wide">Gym<input name="gym" value="${esc(profile.gym)}" maxlength="200" required></label><label class="field">Protein target (g per kg)<input type="number" min="1.2" max="2.2" step=".1" name="proteinFactor" value="${profile.proteinFactor}" required></label><label class="field">Daily calorie reference (kcal)<input type="number" min="1400" max="5000" step="1" name="calorieTarget" value="${profile.calorieTarget}" required></label></div><div class="notice">Protein starts at 1.6 g/kg: ${number(profile.weight*profile.proteinFactor)} g/day with your current setting. Calories are an editable planning estimate, not a prescribed deficit. At 69 kg and 182 cm, focus on lean muscle and consistent training rather than aggressive weight loss.</div><button class="btn primary" style="margin-top:16px">Save profile</button></form></article>
    <div class="stack"><article class="card"><h2>Backup & restore</h2><p class="muted">Your database lives in this browser on this website address. Clearing browser/site data, switching browsers, or uninstalling may remove access. There is no cloud sync or account. Export a backup regularly and keep it somewhere private.</p><div class="row"><button class="btn primary" id="export-backup">Download JSON backup</button><button class="btn" id="export-logs">Backup without photos</button></div><p class="muted"><small>Maximum restorable file: 25 MB. For a large photo collection, use the smaller backup without photos and save your original images separately.</small></p><hr style="border:0;border-top:1px solid var(--line);margin:20px 0"><form id="restore-form"><label class="field">Restore a Fitness Journey backup (max 25 MB)<input type="file" id="restore-file" accept=".json,application/json" required></label><p class="muted"><small>Restoring replaces this browser's profile and all app records, including photos. A backup without photos replaces the photo collection with an empty collection. Invalid files are rejected before anything is replaced.</small></p><button class="btn danger">Replace data from backup</button></form></article><article class="card"><h2>Privacy & offline use</h2><p class="muted">No analytics, ads, third-party fonts, AI API or photo uploads. Once loaded over HTTPS or localhost, the app caches its files for offline visits. Browser storage is not encrypted by this app: use a device lock and keep backups private.</p><button class="btn" id="persistent-storage">Request persistent browser storage</button><p class="muted" id="storage-result" role="status"></p></article><article class="card"><h2>Your goals</h2><p class="muted">Build lean muscle, improve strength and stamina, and establish a three-day routine. Overall fat loss cannot be directed specifically at belly fat or love handles. Track strength, waist and wellbeing over time instead of expecting spot reduction.</p></article></div></div>`;
  const ev = events(root);
  ev.on("submit", "#profile-form", async (_, form) => {
    const values = Object.fromEntries(new FormData(form));
    for (const key of ["age","height","weight","proteinFactor","calorieTarget"]) values[key] = Number(values[key]);
    values.name = values.name.trim();
    values.gym = values.gym.trim();
    await db.put("profiles", { ...profile, ...values });
    toast("Profile saved. Protein target and coach use your updated values.");
    await refresh();
  });
  ev.on("click", "#export-backup, #export-logs", async (_, button) => {
    const backup = await db.backup();
    const omitPhotos = button.id === "export-logs";
    if (omitPhotos) backup.data.photos = [];
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    if (blob.size > 25 * 1024 * 1024) throw new Error("This backup exceeds the 25 MB restore limit. Use Backup without photos, or save your images separately and remove older photos.");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = `fitness-journey-${localDate()}${omitPhotos ? "-without-photos" : ""}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(omitPhotos ? "Backup created without photos. It still includes private fitness records; keep it safe." : "Backup created. Keep it private; it includes your measurements and optional photos.");
  });
  ev.on("submit", "#restore-form", async () => {
    if (activeWorkout()) throw new Error("Finish or discard the active workout before restoring a backup.");
    const file = root.querySelector("#restore-file").files[0];
    if (!file || file.size > 25 * 1024 * 1024) throw new Error("Choose a JSON backup no larger than 25 MB.");
    let backup;
    try { backup = JSON.parse(await file.text()); } catch { throw new Error("The selected file is not valid JSON. Nothing was changed."); }
    if (!confirm("Replace all app data in this browser with this backup? Download a current backup first if needed.")) return;
    await db.restore(backup);
    toast("Backup restored successfully.");
    await refresh();
  });
  ev.on("click", "#persistent-storage", async () => {
    if (!navigator.storage?.persist) throw new Error("This browser does not support persistent-storage requests. Export backups regularly.");
    const granted = await navigator.storage.persist();
    root.querySelector("#storage-result").textContent = granted ? "Persistent storage granted. Backups are still strongly recommended." : "The browser did not grant persistent storage. Your logs still save locally, but keep regular backups.";
  });
  return ev.stop;
}

window.addEventListener("hashchange", () => {
  render().catch(error => toast(error.message, "error"));
});
window.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    document.querySelector("#sidebar")?.classList.remove("open");
    document.querySelector("#menu-button")?.setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && currentDay !== localDate()) {
    currentDay = localDate();
    refresh().catch(error => toast(`Could not update today's plan: ${error.message}`, "error"));
  }
});
window.addEventListener("error", event => { if (event.message) toast(`Application error: ${event.message}`, "error"); });
window.addEventListener("unhandledrejection", event => { toast(event.reason?.message || "An unexpected operation failed.", "error"); });

try {
  await db.seed();
  data = await db.load();
  await render();
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(error => toast(`Offline setup failed: ${error.message}. The app still works online.`, "error"));
  }
} catch (error) {
  console.error(error);
  app.innerHTML = `<main class="boot"><h1>Your training space could not open</h1><p role="alert">${esc(error.message)}</p><p>This app must be served from a website or localhost, with browser database storage enabled. Your old data has not been cleared.</p><button class="btn" onclick="location.reload()">Try again</button></main>`;
}
