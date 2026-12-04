// Renders a 1200x630 shareable SVG card (works as an og:image or README embed).

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => n.toLocaleString('en-US');

export function renderCard(s) {
  const startDow = s.calendarStart ? new Date(s.calendarStart + 'T00:00:00Z').getUTCDay() : 0;
  const max = Math.max(1, ...s.calendar);
  const levels = ['#EEF2EF', '#C7EBD2', '#7ED69C', '#2FB065', '#0F7A3E'];
  const cells = s.calendar.map((c, i) => {
    const idx = i + startDow;
    const x = 60 + Math.floor(idx / 7) * 20;
    const y = 446 + (idx % 7) * 20;
    const lvl = c === 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4));
    return `<rect x="${x}" y="${y}" width="16" height="16" rx="4" fill="${levels[lvl]}"/>`;
  }).join('');

  const stat = (x, value, label) => `
    <text x="${x}" y="356" class="v">${esc(value)}</text>
    <text x="${x}" y="390" class="l">${esc(label)}</text>`;

  const pillW = Math.max(220, s.archetype.name.length * 15 + 48);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><style>
    text { font-family: 'Fraunces', Georgia, serif; fill: #0C1F17; }
    .v { font-size: 60px; font-weight: 800; letter-spacing: -2px; }
    .l { font-size: 19px; fill: #5E6E66; font-family: 'Figtree', 'Segoe UI', sans-serif; }
    .s { font-family: 'Figtree', 'Segoe UI', sans-serif; }
  </style></defs>
  <rect width="1200" height="630" fill="#FFFFFF"/>
  <rect x="0" y="0" width="1200" height="10" fill="#16A34A"/>
  <text x="60" y="100" class="s" style="font-size:22px;font-weight:600;fill:#0F7A3E">Git Wrapped ${s.year}</text>
  <text x="1140" y="100" text-anchor="end" class="s" style="font-size:22px;fill:#5E6E66">@${esc(s.user.login)}</text>
  <text x="60" y="186" style="font-size:78px;font-weight:800;letter-spacing:-3px">${esc(s.user.name)}</text>
  <rect x="60" y="214" width="${pillW}" height="46" rx="23" fill="#C7EBD2"/>
  <text x="84" y="245" class="s" style="font-size:22px;font-weight:700;fill:#0B3D2E">${esc(s.archetype.name)}</text>
  ${stat(60, fmt(s.totals.contributions), 'contributions')}
  ${stat(360, fmt(s.totals.commits), 'commits')}
  ${stat(620, fmt(s.totals.pullRequests), 'pull requests')}
  ${stat(880, `${s.streaks.longest.length} days`, 'longest streak')}
  ${cells}
</svg>`;
}
