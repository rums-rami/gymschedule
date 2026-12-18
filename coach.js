const list = value => Array.isArray(value) ? value : [];
const number = value => typeof value === 'number' && Number.isFinite(value);
const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

// Readiness is a prompt for human review, never a change to the stored load.
export function evaluateProgression(machineId, data = {}) {
  const machine = list(data?.machines).find(item => item?.id === machineId);
  if (!machine || !number(machine.weight) || machine.weight <= 0) {
    return { ready: false, message: 'Not ready for review: a positive current machine load is missing.' };
  }
  const sessions = list(data?.workouts).filter(workout =>
    workout?.status === 'finished' &&
    list(workout.exercises).some(exercise => exercise?.exerciseId === machineId)
  );
  if (sessions.length < 2) {
    return { ready: false, message: 'Not ready for review: two finished sessions containing this exercise are required.' };
  }
  if (sessions.some(session => !validDate(session.date) ||
      typeof session.finishedAt !== 'string' || !Number.isFinite(Date.parse(session.finishedAt)))) {
    return { ready: false, message: 'Not ready for review: session dates or finish times are missing or invalid, so the latest sessions cannot be established.' };
  }
  const ordered = sessions.slice().sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
  if (ordered.some((session, index) => index > 0 &&
      Date.parse(session.finishedAt) === Date.parse(ordered[index - 1].finishedAt))) {
    return { ready: false, message: 'Not ready for review: session finish times do not establish a clear order.' };
  }
  if (ordered[0].date === ordered[1].date) {
    return { ready: false, message: 'Not ready for review: the two latest finished sessions must be on distinct training dates.' };
  }
  for (const session of ordered.slice(0, 2)) {
    const matches = list(session.exercises).filter(exercise => exercise?.exerciseId === machineId);
    if (matches.length !== 1 || (matches[0].machineId != null && matches[0].machineId !== machineId)) {
      return { ready: false, message: 'Not ready for review: the exercise or machine identity is missing or ambiguous in a recent session.' };
    }
    const exercise = matches[0];
    const hasSnapshot = ['targetSets', 'targetRepsMin', 'targetRepsMax'].some(key =>
      Object.prototype.hasOwnProperty.call(exercise, key)
    );
    let targetSets;
    let targetRepsMax;
    if (hasSnapshot) {
      targetSets = exercise.targetSets;
      targetRepsMax = exercise.targetRepsMax;
      if (!Number.isInteger(exercise.targetRepsMin) || exercise.targetRepsMin <= 0 ||
          !Number.isInteger(targetRepsMax) || targetRepsMax < exercise.targetRepsMin) {
        return { ready: false, message: 'Not ready for review: the saved rep range is missing or invalid in a recent session.' };
      }
    } else {
      const plan = list(data?.plans).find(item => item?.id === session.planId);
      const targets = list(plan?.items).filter(item => item?.exerciseId === machineId);
      if (targets.length !== 1) {
        return { ready: false, message: 'Not ready for review: the saved targets are missing and the session plan target is missing or ambiguous.' };
      }
      targetSets = targets[0].sets;
      targetRepsMax = targets[0].repsMax;
    }
    if (!Number.isInteger(targetSets) || targetSets <= 0 ||
        !Number.isInteger(targetRepsMax) || targetRepsMax <= 0) {
      return { ready: false, message: 'Not ready for review: the prescribed set count or upper rep target is missing or invalid in a recent session.' };
    }
    const sets = list(exercise.sets);
    if (exercise.completed !== true || exercise.form !== 'good' ||
        !['easy', 'moderate'].includes(exercise.effort) ||
        sets.length < targetSets ||
        sets.some(set => !set || set.completed !== true ||
          !number(set.weight) || set.weight !== machine.weight ||
          !Number.isInteger(set.reps) || set.reps < targetRepsMax)) {
      return { ready: false, message: 'Not ready for review: both latest sessions need every prescribed and logged set completed at the current load and upper rep target, with good form and easy or moderate effort.' };
    }
  }
  return { ready: true, message: 'Ready for manual review: the two latest finished sessions met their prescribed targets at the current load with good form and easy or moderate effort. Consider the smallest available increment with a trainer; do not increase automatically.' };
}

function describePlan(data) {
  let plan = data?.todayPlan;
  if (!plan && validDate(data?.today)) {
    const weekday = new Date(`${data.today}T00:00:00Z`).getUTCDay();
    plan = list(data?.plans).find(item => item?.weekday === weekday);
  }
  if (!plan) return 'No plan is supplied or scheduled for today in the available data; this does not establish whether you trained.';
  const items = list(plan.items).map(item => {
    const name = typeof item?.exerciseId === 'string' ? item.exerciseId.replace(/-/g, ' ') : 'unnamed exercise';
    if (number(item?.repsMin) && item.repsMin > 0 && number(item?.repsMax) && item.repsMax > 0) {
      return `${name}: ${item.sets} sets of ${item.repsMin}-${item.repsMax} reps`;
    }
    return number(item?.minutes) ? `${name}: ${item.minutes} minutes` : name;
  });
  const details = items.length ? items.join('; ') : 'No exercises are listed';
  return `${plan.name || 'Today’s plan'}${plan.time ? ` at ${plan.time}` : ''}${number(plan.minutes) ? ` (${plan.minutes} minutes)` : ''}: ${details}.${plan.cooldown ? ` Cooldown: ${plan.cooldown}` : ''}`;
}

function proteinToday(data) {
  if (!validDate(data?.today)) return 'Today’s date is missing or invalid, so today’s protein cannot be calculated.';
  if (!Array.isArray(data?.foods)) return 'Food history is missing, so today’s protein is unknown.';
  const foods = data.foods.filter(food => food?.date === data.today);
  if (!foods.length) return 'No foods are logged today; actual protein intake is unknown, not necessarily zero.';
  const known = foods.filter(food => number(food.protein) && food.protein >= 0);
  if (!known.length) return 'Today’s logged foods have no usable protein values, so the total is unknown.';
  const total = known.reduce((sum, food) => sum + food.protein, 0);
  const rounded = Math.round(total * 10) / 10;
  return known.length === foods.length
    ? `Today’s logged protein is ${rounded} g from ${foods.length} food entries. Unlogged food is not included.`
    : `Today’s known logged protein is ${rounded} g; ${foods.length - known.length} food entries lack usable protein values, so the total is incomplete.`;
}

function lastMonth(data) {
  if (!validDate(data?.today)) return 'Today’s date is missing or invalid, so a last-month comparison is unavailable.';
  const currentMonth = data.today.slice(0, 7);
  const [year, month] = currentMonth.split('-').map(Number);
  const previousMonth = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
  const parts = [];
  if (!Array.isArray(data?.workouts)) {
    parts.push('Workout history is missing.');
  } else {
    const finished = data.workouts.filter(workout => workout?.status === 'finished' && validDate(workout.date) && workout.date <= data.today);
    const previous = finished.filter(workout => workout.date.startsWith(previousMonth)).length;
    const current = finished.filter(workout => workout.date.startsWith(currentMonth)).length;
    parts.push(`Finished workouts: ${previous} logged in ${previousMonth}, ${current} logged in ${currentMonth} through ${data.today}${previous === 0 || current === 0 ? '; a zero means none logged, not proof of no training' : ''}.`);
    if (data.workouts.some(workout => workout?.status === 'finished' && !validDate(workout.date))) {
      parts.push('Some finished workouts have invalid dates and were excluded.');
    }
  }
  if (!Array.isArray(data?.measurements)) {
    parts.push('Measurement history is missing.');
  } else {
    const measurements = data.measurements.filter(item => validDate(item?.date) && item.date <= data.today && number(item.weight) && item.weight > 0);
    const latest = prefix => measurements.filter(item => item.date.startsWith(prefix)).sort((a, b) => b.date.localeCompare(a.date))[0];
    const before = latest(previousMonth);
    const now = latest(currentMonth);
    if (before && now) {
      const change = Math.round((now.weight - before.weight) * 10) / 10;
      parts.push(`Latest logged weight: ${before.weight} kg on ${before.date}, ${now.weight} kg on ${now.date}; change ${change > 0 ? '+' : ''}${change} kg.`);
    } else {
      parts.push('Weight comparison unavailable: a valid weight measurement is needed in each month.');
    }
  }
  return parts.join(' ');
}

export function answerCoach(question, data = {}) {
  const text = typeof question === 'string' ? question.toLowerCase().trim() : '';
  let answer;
  if (/\b(spot reduc|belly fat|reduce (?:belly|thigh|hip) fat|target(?:ed)? fat)\b/.test(text)) {
    answer = 'Fat loss cannot be targeted to one body area by exercising it. Focus on sustainable overall activity, balanced meals, sleep and realistic goals.';
  } else if (/\b(last|previous)\s+month\b/.test(text)) {
    answer = lastMonth(data);
  } else if (/\b(chest|chest[\s-]*press)\b/.test(text) && /\b(increas\w*|progress\w*|heavier|more weight|ready|raise|up)\b/.test(text)) {
    answer = evaluateProgression('chest-press', data).message;
  } else if (/\bleg[\s-]*press\b/.test(text) && /\b(weight|load|kg|setting)\b/.test(text)) {
    const machine = list(data?.machines).find(item => item?.id === 'leg-press');
    answer = machine && number(machine.weight) && machine.weight >= 0
      ? `Your recorded leg press load is ${machine.weight} ${machine.unit || 'kg'}.${machine.notes ? ` ${machine.notes}` : ''} Confirm form and machine settings; this is not an automatic progression.`
      : 'Your leg press load is not recorded. Try a light setting with a trainer rather than guessing a weight.';
  } else if (/\bprotein\b/.test(text) && /\b(today|todays|today's|so far|ate|eaten|consumed|intake|how much)\b/.test(text)) {
    answer = proteinToday(data);
  } else if (/\b(post[\s-]*(gym|workout)|after (?:the )?(?:gym|workout|training)|tamil)\b/.test(text)) {
    answer = 'For a Tamil-style post-gym meal without whey, try rice with sambar and a serving of dal, plus curd and vegetables; eggs, fish or chicken are optional alternatives. Choose portions to suit your appetite and needs, drink water, and avoid ingredients you cannot tolerate.';
  } else if (/\b(today|todays|today's)\b/.test(text) && /\b(plan|workout|training|exercise|gym|schedule)\b/.test(text)) {
    answer = describePlan(data);
  } else if (/\b(balanced|meal|food|nutrition|diet|protein)\b/.test(text)) {
    answer = 'Build meals around a protein source, vegetables or fruit, a carbohydrate such as rice or roti, and some healthy fat. Include dal, beans, eggs, dairy, fish or meat as suitable; drink water and adjust portions to your needs. A dietitian can personalize the plan.';
  } else {
    answer = 'Ask about today’s workout, leg press load, chest press progression, today’s logged protein, balanced meals, Tamil post-gym food, or last month’s history.';
  }
  return `Rule-based coach (not an AI service): ${answer}`;
}
