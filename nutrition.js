const PRESETS = [
  { name: 'Egg, cooked', protein: 13, carbs: 1.1, fat: 11 },
  { name: 'Chicken breast, cooked', protein: 31, carbs: 0, fat: 3.6 },
  { name: 'White fish, cooked', protein: 23, carbs: 0, fat: 1 },
  { name: 'Rice, cooked', protein: 2.7, carbs: 28, fat: 0.3 },
  { name: 'Mixed vegetables, cooked', protein: 2.5, carbs: 7, fat: 0.3 },
  { name: 'Lentils, cooked', protein: 9, carbs: 20, fat: 0.4 },
  { name: 'Plain Greek-style yogurt', protein: 9, carbs: 4, fat: 2 },
  { name: 'Oats, dry', protein: 13, carbs: 60, fat: 7 },
  { name: 'Chickpeas, cooked', protein: 8.9, carbs: 27, fat: 2.6 }
];

const MEALS = [
  { label: 'Breakfast', parts: [[0, 100], [5, 120]], description: '100 g cooked egg and 120 g cooked lentils' },
  { label: 'Lunch', parts: [[1, 120], [3, 180], [4, 150]], description: '120 g chicken, 180 g cooked rice and 150 g vegetables' },
  { label: 'Pre-workout', parts: [[7, 40], [6, 150]], description: '40 g dry oats with 150 g plain yogurt' },
  { label: 'Post-workout', parts: [[2, 120], [3, 150]], description: '120 g fish and 150 g cooked rice' },
  { label: 'Dinner', parts: [[5, 200], [3, 150], [4, 150]], description: '200 g lentil dal, 150 g cooked rice and 150 g vegetables' }
];

const round = value => Math.round(value * 10) / 10;
const energy = ({ protein, carbs, fat }) => protein * 4 + carbs * 4 + fat * 9;
let selectedDate = null;
const validDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return year >= 1 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

export function mountNutrition(root, ctx) {
  const { escape: esc } = ctx;
  const controller = new AbortController();
  const signal = controller.signal;
  let date = selectedDate && selectedDate <= ctx.today ? selectedDate : ctx.today;
  let editing = null;
  let presetIndex = '';
  let presetName = null;

  const number = (value, label, max, allowZero = true) => {
    if (String(value).trim() === '') throw new Error(`${label} is required.`);
    const result = Number(value);
    if (!Number.isFinite(result) || result < 0 || (!allowZero && result === 0) || result > max) {
      throw new Error(`${label} must be ${allowZero ? 'between 0 and' : 'greater than 0 and at most'} ${max}.`);
    }
    return result;
  };
  const field = (name, label, value, max, min = 0) => `<label class="field">${label}
    <input name="${name}" type="number" min="${min}" max="${max}" step="any" required value="${esc(String(value))}"></label>`;
  const foodForDate = () => ctx.data.foods.filter(food => food.date === date);

  function render() {
    presetName = null;
    const profile = ctx.data.profile || {};
    const weight = Number(profile.weight);
    const factor = Number(profile.proteinFactor);
    const proteinFactor = Number.isFinite(factor) && factor > 0 ? factor : 1.6;
    const target = Number.isFinite(weight) && weight > 0 ? weight * proteinFactor : null;
    const calorieTarget = Number.isFinite(Number(profile.calorieTarget)) && Number(profile.calorieTarget) > 0 ? Number(profile.calorieTarget) : 2400;
    const foods = foodForDate();
    const totals = foods.reduce((sum, food) => {
      for (const key of ['protein', 'carbs', 'fat', 'calories']) {
        const value = Number(food[key]);
        if (Number.isFinite(value) && value >= 0) sum[key] += value;
      }
      return sum;
    }, { protein: 0, carbs: 0, fat: 0, calories: 0 });
    const food = editing === null ? null : ctx.data.foods.find(item => String(item.id) === editing);
    const suggestions = MEALS.map(meal => {
      const macros = meal.parts.reduce((sum, [index, grams]) => {
        for (const key of ['protein', 'carbs', 'fat']) sum[key] += PRESETS[index][key] * grams / 100;
        return sum;
      }, { protein: 0, carbs: 0, fat: 0 });
      return `<li><strong>${meal.label}:</strong> ${meal.description} &mdash; approx. ${round(macros.protein)} g protein, ${round(macros.carbs)} g carbs, ${round(macros.fat)} g fat, ${Math.round(energy(macros))} kcal.</li>`;
    }).join('');

    root.innerHTML = `<div class="page-head"><div><div class="kicker">My Fitness Journey</div><h1>Nutrition</h1><p>Track meals and explore practical food ideas.</p></div></div>
    <section class="stack nutrition-module">
      <div class="section-head"><div><p class="kicker">Food and fuel</p><h2>Nutrition</h2></div></div>
      <div class="notice">These are estimates, not a prescription. At a BMI around 20.8, avoid aggressive fat loss or restrictive eating. No diet guarantees weight loss or spot reduction; seek individual advice from a qualified clinician or dietitian when needed.</div>
      <div class="card">
        <label class="field">Log date <input type="date" name="nutrition-date" max="${esc(ctx.today)}" value="${esc(date)}" required></label>
        <div class="grid three">
          <div class="stat"><strong>${round(totals.protein)} g</strong><span> protein${target === null ? '' : ` / about ${Math.round(target)} g`}</span></div>
          <div class="stat"><strong>${Math.round(totals.calories)} kcal</strong><span> / ${esc(String(calorieTarget))} kcal estimated target</span></div>
          <div class="stat"><strong>${round(totals.carbs)} g carbs</strong><span> &middot; ${round(totals.fat)} g fat</span></div>
        </div>
        ${target === null ? '<p class="muted">Add a valid profile weight to calculate your protein target.</p>' : `<div class="progress" role="progressbar" aria-label="Protein progress" aria-valuemin="0" aria-valuemax="${Math.round(target)}" aria-valuenow="${Math.min(Math.round(totals.protein), Math.round(target))}"><span style="width:${Math.min(100, Math.max(0, totals.protein / target * 100))}%"></span></div>`}
        <p class="muted">Target: body weight &times; ${esc(String(proteinFactor))} g/kg (the default 1.6 g/kg is about 110 g at 69 kg). General guidance: 1.4&ndash;2 g/kg; individual needs vary.</p>
      </div>
      <form class="card stack" data-form="calorie-target">
        <h3>Calorie settings</h3>
        <p class="muted">An editable daily estimate, not a required intake or a recommendation for aggressive fat loss.</p>
        ${field('calorieTarget', 'Estimated calorie target (kcal/day)', calorieTarget, 5000, 1400)}
        <button class="btn" type="submit">Save calorie target</button>
      </form>
      <form class="card stack" data-form="food">
        <h3>${food ? 'Edit food log' : 'Log a meal or food'}</h3>
        <label class="field">Food preset (optional; per 100 g)
          <select name="preset"><option value="">Manual entry</option>${PRESETS.map((item, index) => `<option value="${index}"${String(index) === presetIndex ? ' selected' : ''}>${esc(item.name)}</option>`).join('')}</select>
        </label>
        <p class="muted">Preset values are approximate. Changing the portion recalculates the preset's macros and calories; you can adjust the fields manually.</p>
        <div class="form-grid">
          <label class="field">Date <input name="date" type="date" required max="${esc(ctx.today)}" value="${esc(food ? food.date : date)}"></label>
          <label class="field">Food or meal name <input name="name" maxlength="120" required value="${esc(food ? food.name : '')}"></label>
          ${field('grams', 'Portion (g)', food ? food.grams : '', 5000, 0.1)}
          ${field('protein', 'Protein (g)', food ? food.protein : '', 1500)}
          ${field('carbs', 'Carbohydrates (g)', food ? food.carbs : '', 1500)}
          ${field('fat', 'Fat (g)', food ? food.fat : '', 1500)}
          ${field('calories', 'Calories (kcal)', food ? food.calories : '', 15000)}
        </div>
        <p class="muted" data-preset-preview aria-live="polite">Select a preset and enter a portion for an estimate.</p>
        <div class="row"><button class="btn primary" type="submit">${food ? 'Save changes' : 'Add food'}</button>${food ? '<button class="btn" type="button" data-action="cancel">Cancel edit</button>' : ''}</div>
      </form>
      <div class="card"><h3>Food log &mdash; ${esc(date)}</h3>
        ${foods.length ? `<div class="table-wrap"><table><thead><tr><th>Food</th><th>Portion</th><th>Protein</th><th>Carbs</th><th>Fat</th><th>Calories</th><th>Actions</th></tr></thead><tbody>${foods.map(item => `<tr><td>${esc(item.name)}</td><td>${esc(String(item.grams))} g</td><td>${esc(String(item.protein))} g</td><td>${esc(String(item.carbs))} g</td><td>${esc(String(item.fat))} g</td><td>${esc(String(item.calories))} kcal</td><td><button class="btn" type="button" data-action="edit" data-id="${esc(String(item.id))}" aria-label="Edit ${esc(item.name)}">Edit</button> <button class="btn danger" type="button" data-action="delete" data-id="${esc(String(item.id))}" aria-label="Delete ${esc(item.name)}">Delete</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No food logged for this date. Add a food above to see your totals.</p>'}
      </div>
      <div class="card"><h3>Affordable meal ideas</h3><p class="muted">Illustrative UK supermarket ingredients, including Indian/Tamil-style dal; use fresh, frozen or canned foods as convenient. Estimates exclude cooking oil, sauces and additions. No whey needed.</p><ul>${suggestions}</ul><p class="muted">These are alternatives and ideas, not a fixed daily meal plan. Choose portions to suit your appetite, needs and preferences.</p></div>
    </section>`;
  }

  function updatePreset(form) {
    presetIndex = form.elements.preset.value;
    const preset = PRESETS[Number(presetIndex)];
    const grams = Number(form.elements.grams.value);
    const preview = form.querySelector('[data-preset-preview]');
    if (presetIndex === '' || !preset) {
      preview.textContent = 'Select a preset and enter a portion for an estimate.';
      return;
    }
    if (!form.elements.grams.value || !Number.isFinite(grams) || grams < 0.1 || grams > 5000) {
      preview.textContent = 'Enter a portion between 0.1 and 5000 g for an estimate.';
      return;
    }
    const macros = {};
    for (const key of ['protein', 'carbs', 'fat']) {
      macros[key] = preset[key] * grams / 100;
      form.elements[key].value = round(macros[key]);
    }
    form.elements.calories.value = round(energy(macros));
    preview.textContent = `Approximate preset for ${grams} g: ${round(macros.protein)} g protein, ${round(macros.carbs)} g carbs, ${round(macros.fat)} g fat, ${round(energy(macros))} kcal.`;
  }

  root.addEventListener('change', event => {
    if (event.target.name === 'nutrition-date') {
      if (!validDate(event.target.value) || event.target.value > ctx.today) {
        ctx.toast('Enter a valid log date no later than today.', 'error');
        event.target.value = date;
        return;
      }
      date = event.target.value;
      selectedDate = date;
      editing = null;
      presetIndex = '';
      render();
    } else if (event.target.name === 'preset') {
      const form = event.target.form;
      const preset = event.target.value === '' ? null : PRESETS[Number(event.target.value)];
      if (preset) {
        const name = form.elements.name;
        if (!name.value.trim() || name.value === presetName) {
          name.value = preset.name;
          presetName = preset.name;
        } else {
          presetName = null;
        }
      }
      updatePreset(event.target.form);
    }
  }, { signal });
  root.addEventListener('input', event => {
    if (event.target.name === 'grams' && event.target.form && event.target.form.dataset.form === 'food') updatePreset(event.target.form);
  }, { signal });
  root.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]');
    if (!button || !root.contains(button)) return;
    const action = button.dataset.action;
    if (action === 'cancel') {
      editing = null;
      presetIndex = '';
      render();
    } else if (action === 'edit') {
      editing = button.dataset.id;
      presetIndex = '';
      render();
      root.querySelector('[data-form="food"] input[name="name"]').focus();
    } else if (action === 'delete') {
      button.disabled = true;
      try {
        const item = ctx.data.foods.find(food => String(food.id) === button.dataset.id);
        if (!item) throw new Error('Food entry no longer exists.');
        await ctx.db.remove('foods', item.id);
        if (editing === String(item.id)) editing = null;
        await ctx.refresh();
        if (!signal.aborted) render();
        ctx.toast('Food deleted.');
      } catch (error) {
        ctx.toast(error.message, 'error');
      } finally {
        button.disabled = false;
      }
    }
  }, { signal });
  root.addEventListener('submit', async event => {
    const form = event.target;
    if (!form.matches('form[data-form]')) return;
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const values = new FormData(form);
      if (form.dataset.form === 'calorie-target') {
        const calorieTarget = number(values.get('calorieTarget'), 'Calorie target', 5000, false);
        if (calorieTarget < 1400) throw new Error('Calorie target must be at least 1400 kcal.');
        await ctx.db.put('profiles', { ...ctx.data.profile, calorieTarget });
      } else {
        const name = String(values.get('name')).trim();
        const foodDate = String(values.get('date'));
        if (!name || name.length > 120) throw new Error('Enter a food name of up to 120 characters.');
        if (!validDate(foodDate)) throw new Error('Enter a valid food date.');
        if (foodDate > ctx.today) throw new Error('Food date cannot be in the future.');
        const original = editing === null ? null : ctx.data.foods.find(item => String(item.id) === editing);
        if (editing !== null && !original) throw new Error('Food entry no longer exists.');
        const entry = {
          ...(original || {}), id: original ? original.id : ctx.uid(), date: foodDate, name,
          grams: number(values.get('grams'), 'Portion', 5000, false),
          protein: number(values.get('protein'), 'Protein', 1500),
          carbs: number(values.get('carbs'), 'Carbohydrates', 1500),
          fat: number(values.get('fat'), 'Fat', 1500),
          calories: number(values.get('calories'), 'Calories', 15000)
        };
        if (entry.grams < 0.1) throw new Error('Portion must be at least 0.1 g.');
        await ctx.db.put('foods', entry);
        date = foodDate;
        selectedDate = date;
        editing = null;
        presetIndex = '';
      }
      await ctx.refresh();
      if (!signal.aborted) render();
      ctx.toast('Nutrition saved.');
    } catch (error) {
      ctx.toast(error.message, 'error');
    } finally {
      submit.disabled = false;
    }
  }, { signal });

  render();
  return () => controller.abort();
}
