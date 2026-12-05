import { hashtag } from './site.js';
// Renders a 1200x630 shareable SVG card (works as an og:image or README embed).
// Bento layout in the site's style: black base, lime / pink / violet / orange / blue tiles.
// SVGs loaded through <img> cannot fetch web fonts, so the type uses widely installed fallbacks.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => n.toLocaleString('en-US');
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const short = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${+(n / 1e3).toFixed(1)}K` : fmt(n));

const HEAT = ['#1A1A1A', '#0E4429', '#006D32', '#26A641', '#39D353'];

function tile(x, y, w, h, fill, label, value, opts = {}) {
  const ink = opts.ink || '#000';
  const size = opts.size || 64;
  return `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="26" fill="${fill}"/>
  <text x="${x + 24}" y="${y + 40}" class="m" fill="${ink}" opacity=".7">${esc(label)}</text>
  <text x="${x + 22}" y="${y + h - (opts.sub ? 46 : 26)}" class="h" fill="${ink}" style="font-size:${size}px">${esc(value)}</text>
  ${opts.sub ? `<text x="${x + 24}" y="${y + h - 20}" class="b" fill="${ink}" style="font-size:18px;font-weight:700">${esc(opts.sub)}</text>` : ''}`;
}

export function renderCard(s, rank = null) {
  // Contribution grid, bottom left
  const startDow = s.calendarStart ? new Date(`${s.calendarStart}T00:00:00Z`).getUTCDay() : 0;
  const max = Math.max(1, ...s.calendar);
  const cell = 6.2, step = 7.2, gx = 48, gy = 478;
  const cells = s.calendar.map((c, i) => {
    const idx = i + startDow;
    const l = c === 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4));
    return `<rect x="${(gx + Math.floor(idx / 7) * step).toFixed(1)}" y="${(gy + (idx % 7) * step).toFixed(1)}" width="${cell}" height="${cell}" rx="1.4" fill="${HEAT[l]}"/>`;
  }).join('');

  // Monthly bars inside the contributions tile
  const mMax = Math.max(1, ...s.byMonth.map((m) => m.count));
  const top = s.byMonth.findIndex((m) => m.count === mMax);
  const bars = s.byMonth.map((m, i) => {
    const h = Math.max(3, (m.count / mMax) * 54);
    return `<rect x="${688 + i * 13}" y="${(122 - h).toFixed(1)}" width="9" height="${h.toFixed(1)}" rx="2.5" fill="#000" opacity="${i === top ? 1 : 0.3}"/>`;
  }).join('');

  // Languages bar and legend
  let lx = 484;
  const langs = s.topLanguages.slice(0, 5);
  const span = 644;
  const langBar = langs.map((l) => {
    const w = Math.max(4, (l.percent / 100) * span);
    const r = `<rect x="${lx.toFixed(1)}" y="512" width="${(w - 3).toFixed(1)}" height="16" rx="5" fill="${l.color}"/>`;
    lx += w;
    return r;
  }).join('');
  let gxL = 484;
  const legend = langs.map((l) => {
    const label = `${l.name} ${l.percent}%`;
    const r = `<rect x="${gxL}" y="548" width="12" height="12" rx="3" fill="${l.color}"/><text x="${gxL + 18}" y="559" class="m" fill="#CFCFCB" style="font-size:14px">${esc(label)}</text>`;
    gxL += 30 + label.length * 8.6;
    return gxL > 1140 ? '' : r;
  }).join('');

  const arch = s.archetype.name;
  const pillW = Math.round(arch.length * 12.5 + 40);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><style>
    .h { font-family: 'Archivo Black', 'Arial Black', 'Helvetica Neue', Arial, sans-serif; font-weight: 900; letter-spacing: -2px; }
    .b { font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
    .m { font-family: 'JetBrains Mono', Consolas, Menlo, monospace; font-size: 15px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; }
  </style>
  <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#FFFFFF" opacity=".06"/></pattern>
  </defs>
  <rect width="1200" height="630" fill="#050505"/>
  <rect width="1200" height="630" fill="url(#dots)"/>

  <!-- Left: who -->
  <rect x="48" y="48" width="48" height="48" rx="13" fill="#39D353"/>
  <text x="72" y="79" text-anchor="middle" class="m" fill="#000" style="font-size:16px;letter-spacing:0">&lt;/&gt;</text>
  <text x="110" y="80" class="h" fill="#F5F5F2" style="font-size:24px;letter-spacing:-.5px">Git Wrapped</text>
  <text x="44" y="250" class="h" fill="#F5F5F2" style="font-size:128px;letter-spacing:-7px">My</text>
  <text x="44" y="362" class="h" fill="#39D353" style="font-size:128px;letter-spacing:-7px">${s.year}</text>
  <text x="50" y="404" class="m" fill="#8A8A86" style="font-size:17px;letter-spacing:.5px;text-transform:none">@${esc(clip(s.user.login, 30))}</text>
  <rect x="48" y="422" width="${pillW}" height="34" rx="17" fill="none" stroke="#F5F5F2" stroke-width="2"/>
  <text x="${48 + pillW / 2}" y="445" text-anchor="middle" class="b" fill="#F5F5F2" style="font-size:17px;font-weight:700">${esc(arch)}</text>
  ${cells}
  <text x="50" y="584" class="m" fill="#6E6E6A" style="font-size:13px">${s.activeDays} active days · ${esc(s.bestMonth)} peak</text>
  <text x="50" y="612" class="m" fill="#39D353" style="font-size:14px">${rank ? `#${fmt(rank)} on gitwrapped.site/leaderboard` : 'Get yours → gitwrapped.site'}  ·  ${hashtag(s.year)}</text>

  <!-- Right: bento -->
  ${tile(460, 48, 400, 220, '#39D353', 'Contributions', fmt(s.totals.contributions), { size: 76 })}
  ${bars}
  ${tile(876, 48, 276, 220, '#FF5FAE', 'Streak', String(s.streaks.longest.length), { size: 84, sub: 'days in a row' })}
  ${tile(460, 284, 220, 150, '#B794F6', 'Commits', short(s.totals.commits), { size: 50 })}
  ${tile(696, 284, 220, 150, '#FF7A1A', 'Best day', s.bestWeekday.slice(0, 3), { size: 50 })}
  ${tile(932, 284, 220, 150, '#3B5BFF', 'Stars', short(s.totalStars), { size: 50, ink: '#FFFFFF' })}

  <rect x="460" y="450" width="692" height="132" rx="26" fill="#121212" stroke="#262626" stroke-width="1.5"/>
  <text x="484" y="492" class="m" fill="#8A8A86">Languages</text>
  <text x="1128" y="494" text-anchor="end" class="h" fill="#F5F5F2" style="font-size:24px;letter-spacing:-.5px">${esc(langs[0]?.name || '—')}</text>
  ${langBar || '<rect x="484" y="512" width="644" height="16" rx="5" fill="#262626"/>'}
  ${legend}
</svg>`;
}
