export const uid = () => crypto.randomUUID();
export const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
export const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const dateOf = text => new Date(`${text}T12:00:00`);
export const validDate = text => typeof text === "string" && /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(dateOf(text).getTime()) && localDate(dateOf(text)) === text;
export const prettyDate = text => dateOf(text).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const number = (value, digits = 1) => Number(value).toLocaleString("en-GB", { maximumFractionDigits: digits });
export const weekday = date => dateOf(date).getDay();
export function weekDates(today = localDate()) {
  const start = dateOf(today);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return localDate(date);
  });
}
export function chart(points, { label = "Progress", unit = "", color = "var(--accent-strong)" } = {}) {
  const safe = points.filter(point => Number.isFinite(point.value));
  if (!safe.length) return `<div class="empty chart-empty">No data yet. Your recorded ${escape(label.toLowerCase())} will appear here.</div>`;
  const min = Math.min(...safe.map(point => point.value));
  const max = Math.max(...safe.map(point => point.value));
  const pad = Math.max((max - min) * .2, 1);
  const y = value => 135 - (value - min + pad) / (max - min + 2 * pad) * 112;
  const x = index => safe.length === 1 ? 250 : 30 + index * 440 / (safe.length - 1);
  const coords = safe.map((point, index) => `${x(index)},${y(point.value)}`);
  return `<figure class="chart"><svg viewBox="0 0 500 170" role="img" aria-label="${escape(label)}">
    <path d="M30 25H470M30 80H470M30 135H470" stroke="var(--line)" fill="none" stroke-dasharray="4 5"/>
    ${safe.length > 1 ? `<polyline points="${coords.join(" ")}" fill="none" stroke="${escape(color)}" stroke-width="3" stroke-linejoin="round"/>` : ""}
    ${safe.map((point, index) => `<circle cx="${x(index)}" cy="${y(point.value)}" r="4" fill="${escape(color)}"><title>${escape(point.label)}: ${number(point.value)} ${escape(unit)}</title></circle>`).join("")}
    <text x="30" y="163" fill="var(--muted)" font-size="10">${escape(safe[0].label)}</text>
    <text x="470" y="163" text-anchor="end" fill="var(--muted)" font-size="10">${escape(safe.at(-1).label)}</text>
  </svg><figcaption>${escape(label)} · ${safe.length} ${safe.length === 1 ? "record" : "records"} · latest ${number(safe.at(-1).value)} ${escape(unit)}</figcaption>
  <details><summary>View chart data</summary><div class="table-wrap"><table><thead><tr><th>Date / period</th><th>${escape(label)}</th></tr></thead><tbody>${safe.map(point => `<tr><td>${escape(point.label)}</td><td>${number(point.value)} ${escape(unit)}</td></tr>`).join("")}</tbody></table></div></details></figure>`;
}
