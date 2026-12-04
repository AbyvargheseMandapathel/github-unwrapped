// Renders a 1200x630 shareable SVG card (works as an og:image or README embed).

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => n.toLocaleString('en-US');

export function renderCard(s) {
  // Heatmap: 53 columns x 7 rows, aligned to the weekday of the first day.
  const startDow = s.calendarStart ? new Date(s.calendarStart + 'T00:00:00Z').getUTCDay() : 0;
  const max = Math.max(1, ...s.calendar);
  const levels = ['#1c1b2e', '#3b2a7a', '#6a3df0', '#b14dff', '#ff5fd2'];
  const cells = s.calendar.map((c, i) => {
    const idx = i + startDow;
    const x = 620 + Math.floor(idx / 7) * 10.4;
    const y = 400 + (idx % 7) * 10.4;
    const lvl = c === 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4));
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="8.4" height="8.4" rx="2" fill="${levels[lvl]}"/>`;
  }).join('');

  const stat = (x, y, value, label) => `
    <text x="${x}" y="${y}" class="v">${esc(value)}</text>
    <text x="${x}" y="${y + 28}" class="l">${esc(label)}</text>`;

  const langs = s.topLanguages.slice(0, 3).map((l, i) => `
    <circle cx="${68 + i * 170}" cy="${545}" r="7" fill="${esc(l.color)}"/>
    <text x="${84 + i * 170}" y="${551}" class="lang">${esc(l.name)} ${l.percent}%</text>`).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b0a14"/><stop offset="1" stop-color="#160f2e"/>
    </linearGradient>
    <linearGradient id="hot" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#7b5cff"/><stop offset="1" stop-color="#ff5fd2"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.85" cy="0.1" r="0.6">
      <stop offset="0" stop-color="#ff5fd2" stop-opacity="0.35"/><stop offset="1" stop-color="#ff5fd2" stop-opacity="0"/>
    </radialGradient>
    <style>
      text { font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; fill: #f4f1ff; }
      .v { font-size: 52px; font-weight: 800; }
      .l { font-size: 17px; fill: #a59cc9; letter-spacing: 1.5px; text-transform: uppercase; }
      .lang { font-size: 20px; fill: #d8d2f5; }
    </style>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <text x="60" y="92" style="font-size:22px;fill:#a59cc9;letter-spacing:4px">GIT WRAPPED · ${s.year}</text>
  <text x="60" y="168" style="font-size:64px;font-weight:800">${esc(s.user.name)}</text>
  <text x="60" y="214" style="font-size:30px;font-weight:700" fill="url(#hot)"><tspan fill="url(#hot)">${esc(s.archetype.name)}</tspan></text>
  <rect x="60" y="250" width="1080" height="2" fill="#2a2546"/>
  ${stat(60, 330, fmt(s.totals.contributions), 'contributions')}
  ${stat(340, 330, fmt(s.totals.commits), 'commits')}
  ${stat(600, 330, fmt(s.totals.pullRequests), 'pull requests')}
  ${stat(880, 330, `${s.streaks.longest.length}d`, 'longest streak')}
  ${stat(60, 450, s.bestWeekday, 'power day')}
  ${stat(340, 450, s.bestMonth, 'peak month')}
  ${cells}
  ${langs}
  <text x="1140" y="590" text-anchor="end" style="font-size:18px;fill:#6f6896">@${esc(s.user.login)}</text>
</svg>`;
}
