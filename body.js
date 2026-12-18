const METRICS = [
  { key: 'weight', label: 'Weight', unit: 'kg', max: 350 },
  { key: 'waist', label: 'Waist', unit: 'cm', max: 300 },
  { key: 'chest', label: 'Chest', unit: 'cm', max: 300 },
  { key: 'arm', label: 'Arm', unit: 'cm', max: 300 },
  { key: 'hip', label: 'Hip', unit: 'cm', max: 300 },
  { key: 'thigh', label: 'Thigh', unit: 'cm', max: 300 }
];
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const round = value => Math.round(value * 10) / 10;
let chartMetric = 'weight';

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return year >= 1 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function previousMonthTarget(value) {
  const [year, month, day] = value.split('-').map(Number);
  const target = new Date(0);
  target.setUTCFullYear(year, month - 2, 1);
  const last = new Date(0);
  last.setUTCFullYear(year, month - 1, 0);
  target.setUTCDate(Math.min(day, last.getUTCDate()));
  return target.toISOString().slice(0, 10);
}

function readDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the photo.'));
    reader.onerror = () => reject(reader.error || new Error('Could not read the photo.'));
    reader.onabort = () => reject(new Error('Reading the photo was cancelled.'));
    reader.readAsDataURL(file);
  });
}

async function validatePhoto(file) {
  if (!file || !file.size) throw new Error('Choose a non-empty JPEG, PNG or WebP photo.');
  if (file.size > MAX_PHOTO_BYTES) throw new Error('Photo must be no larger than 2 MB.');
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte);
  const webp = bytes.length >= 12 && [82, 73, 70, 70].every((byte, i) => bytes[i] === byte) && [87, 69, 66, 80].every((byte, i) => bytes[i + 8] === byte);
  if (!((file.type === 'image/jpeg' && jpeg) || (file.type === 'image/png' && png) || (file.type === 'image/webp' && webp))) {
    throw new Error('The photo must be a genuine JPEG, PNG or WebP image with a matching file type.');
  }
  try {
    const bitmap = await createImageBitmap(file);
    bitmap.close();
  } catch (error) {
    throw new Error(`Could not decode the photo: ${error.message}`);
  }
}

export function mountBody(root, ctx) {
  const { escape: esc } = ctx;
  const controller = new AbortController();
  const signal = controller.signal;
  let editing = null;
  let selectedMetric = chartMetric;

  function recordsFor(key) {
    return ctx.data.measurements
      .filter(item => validDate(item.date) && item.date <= ctx.today && item[key] !== null && item[key] !== undefined && item[key] !== '' && Number.isFinite(Number(item[key])) && Number(item[key]) >= 0)
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  function comparison(metric) {
    const records = recordsFor(metric.key);
    if (!records.length) return `<div class="stat"><strong>${metric.label}</strong><p class="muted">No measurements yet.</p></div>`;
    const current = records[records.length - 1];
    const target = previousMonthTarget(current.date);
    const previous = records.filter(item => item.date.slice(0, 7) === target.slice(0, 7))
      .sort((a, b) => {
        const distance = item => Math.abs(Date.parse(`${item.date}T00:00:00Z`) - Date.parse(`${target}T00:00:00Z`));
        return distance(a) - distance(b) || b.date.localeCompare(a.date);
      })[0];
    const difference = previous ? round(Number(current[metric.key]) - Number(previous[metric.key])) : null;
    return `<div class="stat"><strong>${metric.label}: ${esc(String(current[metric.key]))} ${metric.unit}</strong><p class="muted">Latest: ${esc(current.date)}${previous ? `<br>Compared with ${esc(previous.date)}: ${difference > 0 ? '+' : ''}${difference} ${metric.unit}` : '<br>No entry in the prior calendar month to compare.'}</p></div>`;
  }

  function render() {
    const item = editing === null ? null : ctx.data.measurements.find(entry => String(entry.id) === editing);
    const metric = METRICS.find(entry => entry.key === selectedMetric);
    const records = recordsFor(selectedMetric);
    const points = records.map(entry => ({ label: entry.date, value: Number(entry[selectedMetric]) }));
    const measurements = ctx.data.measurements.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const photos = ctx.data.photos.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    root.innerHTML = `<div class="page-head"><div><div class="kicker">My Fitness Journey</div><h1>Body Progress</h1><p>Record measurements and optionally keep private progress photos.</p></div></div>
    <section class="stack body-module">
      <div class="section-head"><div><p class="kicker">Your records</p><h2>Body measurements</h2></div></div>
      <p class="notice">Measurements naturally fluctuate. They do not measure health or determine where fat is lost; there is no spot reduction. Use these optional records in a way that feels supportive.</p>
      <form class="card stack" data-form="measurement">
        <h3>${item ? 'Edit measurement' : 'Add measurement'}</h3>
        <p class="muted">Enter at least one measurement. Leave other fields blank if not measured.</p>
        <div class="form-grid">
          <label class="field">Date <input name="date" type="date" required max="${esc(ctx.today)}" value="${esc(item ? item.date : ctx.today)}"></label>
          ${METRICS.map(field => `<label class="field">${field.label} (${field.unit}) <input name="${field.key}" type="number" min="1" max="${field.max}" step="any" value="${esc(item && item[field.key] != null ? String(item[field.key]) : '')}"></label>`).join('')}
        </div>
        <div class="row"><button class="btn primary" type="submit">${item ? 'Save changes' : 'Add measurement'}</button>${item ? '<button class="btn" type="button" data-action="cancel">Cancel edit</button>' : ''}</div>
      </form>
      <div class="card"><h3>Progress chart</h3>
        <label class="field">Measurement <select name="chart-metric">${METRICS.map(option => `<option value="${option.key}"${option.key === selectedMetric ? ' selected' : ''}>${option.label} (${option.unit})</option>`).join('')}</select></label>
        ${points.length ? ctx.chart(points, { label: metric.label, unit: metric.unit, color: '#2563eb' }) : `<p class="empty">No ${metric.label.toLowerCase()} measurements yet. Add one to start a chart.</p>`}
      </div>
      <div class="card"><h3>Monthly comparisons</h3><p class="muted">Each latest value is compared with the closest dated entry in the preceding calendar month, if available. Dates and units are shown for each metric.</p><div class="grid three">${METRICS.map(comparison).join('')}</div></div>
      <div class="card"><h3>Measurement history</h3>
        ${measurements.length ? `<div class="table-wrap"><table><thead><tr><th>Date</th>${METRICS.map(field => `<th>${field.label} (${field.unit})</th>`).join('')}<th>Actions</th></tr></thead><tbody>${measurements.map(entry => `<tr><td>${esc(String(entry.date))}</td>${METRICS.map(field => `<td>${entry[field.key] == null ? '&mdash;' : esc(String(entry[field.key]))}</td>`).join('')}<td><button class="btn" type="button" data-action="edit-measurement" data-id="${esc(String(entry.id))}" aria-label="Edit measurement for ${esc(String(entry.date))}">Edit</button> <button class="btn danger" type="button" data-action="delete-measurement" data-id="${esc(String(entry.id))}" aria-label="Delete measurement for ${esc(String(entry.date))}">Delete</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No measurements saved. Add your first entry above; there is no assumed starting point.</p>'}
      </div>
      <div class="card stack"><h3>Private progress photos (optional)</h3>
        <p class="notice">Photos stay in this browser's local database; this feature does not upload them. Browser backups or exports can include your photos, so keep backups private. Clearing browser data may delete them.</p>
        <form class="stack" data-form="photo">
          <label class="field">Photo date <input name="date" type="date" required max="${esc(ctx.today)}" value="${esc(ctx.today)}"></label>
          <label class="field">JPEG, PNG or WebP photo (maximum 2 MB) <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></label>
          <button class="btn primary" type="submit">Save photo locally</button>
        </form>
        ${photos.length ? `<div class="grid two">${photos.map(photo => {
          const safeUrl = typeof photo.dataUrl === 'string' && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo.dataUrl);
          return `<div class="card stack"><p><strong>${esc(String(photo.date))}</strong> &middot; ${esc(String(photo.name))}</p>${safeUrl ? `<img src="${esc(photo.dataUrl)}" alt="Progress photo from ${esc(String(photo.date))}" loading="lazy" style="max-width:100%;max-height:24rem;object-fit:contain">` : '<p class="notice">This stored photo cannot be displayed because its data is invalid.</p>'}<div><button class="btn danger" type="button" data-action="delete-photo" data-id="${esc(String(photo.id))}" aria-label="Delete photo ${esc(String(photo.name))} from ${esc(String(photo.date))}">Delete photo</button></div></div>`;
        }).join('')}</div>` : '<p class="empty">No photos saved. Adding photos is entirely optional.</p>'}
      </div>
    </section>`;
  }

  function checkDate(value) {
    if (!validDate(value)) throw new Error('Enter a valid date in YYYY-MM-DD format.');
    if (value > ctx.today) throw new Error('Date cannot be in the future.');
  }

  root.addEventListener('change', event => {
    if (event.target.name === 'chart-metric' && METRICS.some(metric => metric.key === event.target.value)) {
      selectedMetric = event.target.value;
      chartMetric = selectedMetric;
      render();
      root.querySelector('[name="chart-metric"]').focus();
    }
  }, { signal });
  root.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]');
    if (!button || !root.contains(button)) return;
    const action = button.dataset.action;
    if (action === 'cancel') {
      editing = null;
      render();
    } else if (action === 'edit-measurement') {
      editing = button.dataset.id;
      render();
      root.querySelector('[data-form="measurement"] [name="date"]').focus();
    } else if (action === 'delete-measurement' || action === 'delete-photo') {
      button.disabled = true;
      try {
        const store = action === 'delete-photo' ? 'photos' : 'measurements';
        const entry = ctx.data[store].find(record => String(record.id) === button.dataset.id);
        if (!entry) throw new Error('This entry no longer exists.');
        await ctx.db.remove(store, entry.id);
        if (store === 'measurements' && editing === String(entry.id)) editing = null;
        await ctx.refresh();
        if (!signal.aborted) render();
        ctx.toast(store === 'photos' ? 'Photo deleted.' : 'Measurement deleted.');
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
      const date = String(values.get('date'));
      checkDate(date);
      if (form.dataset.form === 'photo') {
        const file = values.get('photo');
        await validatePhoto(file);
        if (!file.name.trim() || file.name.length > 200) throw new Error('Photo filename must be between 1 and 200 characters.');
        const dataUrl = await readDataUrl(file);
        if (signal.aborted) return;
        await ctx.db.put('photos', { id: ctx.uid(), date, name: file.name, dataUrl });
      } else {
        const original = editing === null ? null : ctx.data.measurements.find(entry => String(entry.id) === editing);
        if (editing !== null && !original) throw new Error('Measurement no longer exists.');
        const entry = { ...(original || {}), id: original ? original.id : ctx.uid(), date };
        for (const field of METRICS) {
          const raw = String(values.get(field.key)).trim();
          const value = raw === '' ? null : Number(raw);
          if (value !== null && (!Number.isFinite(value) || value < 1 || value > field.max)) {
            throw new Error(`${field.label} must be between 1 and ${field.max} ${field.unit}.`);
          }
          entry[field.key] = value;
        }
        if (!METRICS.some(field => entry[field.key] > 0)) throw new Error('Enter at least one measurement greater than zero.');
        await ctx.db.put('measurements', entry);
        editing = null;
      }
      await ctx.refresh();
      if (!signal.aborted) render();
      ctx.toast(form.dataset.form === 'photo' ? 'Photo saved locally.' : 'Measurement saved.');
    } catch (error) {
      ctx.toast(error.message, 'error');
    } finally {
      submit.disabled = false;
    }
  }, { signal });

  render();
  return () => controller.abort();
}
