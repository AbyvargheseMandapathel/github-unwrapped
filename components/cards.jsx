'use client';
import { fmt } from './util';

export const ACCENTS = [
  { name: 'Lime', c: '#C6F432' },
  { name: 'Paper', c: '#F2F0E9' },
  { name: 'Mint', c: '#8EE6A8' },
  { name: 'Cobalt', c: '#3B5BFF' },
  { name: 'Pink', c: '#FF5FAE' },
];
export const STYLES = ['Orbit', 'Album', 'Receipt', 'Terminal'];

export const avatar = (s) => `${s.user.avatarUrl}${s.user.avatarUrl.includes('?') ? '&' : '?'}s=160`;

function Heat({ s, cols }) {
  const max = Math.max(1, ...s.calendar);
  const dow = s.calendarStart ? new Date(`${s.calendarStart}T00:00:00Z`).getUTCDay() : 0;
  const cells = [...Array(dow).fill(-1), ...s.calendar];
  return (
    <div className="sc-heat" style={cols ? { gridTemplateColumns: `repeat(${cols}, 1fr)`, gridAutoFlow: 'row', gridTemplateRows: 'none' } : undefined}>
      {cells.map((c, i) => <i key={i} data-l={c < 0 ? 'x' : c === 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4))} />)}
    </div>
  );
}

/* ---------- Card styles ---------- */

const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Orbit: the whole year as a ring of 365 rays, one per day. */
function Orbit({ s }) {
  const max = Math.max(1, ...s.calendar);
  const n = Math.max(1, s.calendar.length);
  const C = 160, R0 = 74, RMAX = 138;
  const start = s.calendarStart ? new Date(`${s.calendarStart}T00:00:00Z`) : new Date(Date.UTC(s.year, 0, 1));
  const total = (Date.UTC(s.year + 1, 0, 1) - Date.UTC(s.year, 0, 1)) / 864e5; // 365 or 366
  const offset = (start - Date.UTC(s.year, 0, 1)) / 864e5;
  const ang = (d) => ((d + offset) / total) * 2 * Math.PI - Math.PI / 2;
  const pt = (a, r) => [C + Math.cos(a) * r, C + Math.sin(a) * r];

  const rays = s.calendar.map((c, i) => {
    const a = ang(i);
    const lvl = c === 0 ? 0 : c / max;
    const [x1, y1] = pt(a, R0);
    const [x2, y2] = pt(a, R0 + 4 + lvl * (RMAX - R0 - 4));
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeOpacity={c === 0 ? 0.14 : 0.35 + lvl * 0.65} />;
  });
  const ticks = MONTH_LETTERS.map((m, i) => {
    const a = ((Date.UTC(s.year, i, 1) - Date.UTC(s.year, 0, 1)) / 864e5 / total) * 2 * Math.PI - Math.PI / 2;
    const [x, y] = pt(a, RMAX + 12);
    return <text key={i} x={x} y={y}>{m}</text>;
  });
  const peak = s.peakDay.date ? (new Date(`${s.peakDay.date}T00:00:00Z`) - start) / 864e5 : -1;
  const [px, py] = peak >= 0 ? pt(ang(peak), RMAX + 1) : [0, 0];

  return (
    <div className="sc sc-orbit">
      <div className="o-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatar(s)} alt="" crossOrigin="anonymous" />
        <span><b>@{s.user.login}</b><small>One lap around {s.year}</small></span>
      </div>
      <svg className="o-ring" viewBox="0 0 320 320" aria-hidden="true">
        <circle cx={C} cy={C} r={R0 - 6} className="o-core" />
        <g className="o-rays">{rays}</g>
        <g className="o-months">{ticks}</g>
        {peak >= 0 && <circle cx={px} cy={py} r="4.5" className="o-peak" />}
        <text x={C} y={C - 4} className="o-num">{fmt(s.totals.contributions)}</text>
        <text x={C} y={C + 16} className="o-lbl">contributions</text>
      </svg>
      <div className="o-stats">
        <div><b>{fmt(s.totals.commits)}</b><small>commits</small></div>
        <div><b>{s.streaks.longest.length}d</b><small>best streak</small></div>
        <div><b>{s.activeDays}</b><small>active days</small></div>
      </div>
      <p className="o-arch"><span>Archetype</span>{s.archetype.name}</p>
      {s.peakDay.date && <p className="o-note">● Peak day: {new Date(`${s.peakDay.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}, {s.peakDay.count} contributions</p>}
    </div>
  );
}

/** Album: the year as a record. Top repositories are the tracklist. */
function Album({ s }) {
  const tracks = s.topRepos.slice(0, 5);
  const lang = s.topLanguages[0];
  return (
    <div className="sc sc-album">
      <div className="a-cover">
        <div className="a-disc"><span className="a-label">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={avatar(s)} alt="" crossOrigin="anonymous" />
        </span></div>
        <div className="a-sleeve">
          <p className="a-artist">{s.user.name}</p>
          <p className="a-title">{s.year}</p>
          <p className="a-sub">The year in code</p>
          {lang && <span className="a-sticker">Mostly<br /><b>{lang.name}</b></span>}
        </div>
      </div>
      <div className="a-back">
        <p className="a-side">Side A · {tracks.length ? 'Top repositories' : 'Tracklist'}</p>
        <ol>
          {tracks.length ? tracks.map((r, i) => (
            <li key={r.name}><span>{i + 1}</span><b>{r.name.split('/')[1] || r.name}</b><small>{fmt(r.commits)}</small></li>
          )) : <li><span>1</span><b>Untitled (private sessions)</b><small>{fmt(s.totals.commits)}</small></li>}
        </ol>
        <div className="a-run"><span>Total runtime</span><b>{fmt(s.totals.contributions)} contributions</b></div>
        <div className="a-meta"><span>@{s.user.login}</span><span>{s.archetype.name}</span></div>
      </div>
    </div>
  );
}

function Receipt({ s }) {
  const maxM = Math.max(1, ...s.byMonth.map((m) => m.count));
  const items = [
    ['Commits', fmt(s.totals.commits)],
    ['Pull requests', fmt(s.totals.pullRequests)],
    ['Code reviews', fmt(s.totals.reviews)],
    ['Issues', fmt(s.totals.issues)],
    ['Longest streak', `${s.streaks.longest.length} days`],
    ['Active days', fmt(s.activeDays)],
    ['Top language', s.topLanguages[0]?.name ?? '–'],
  ];
  return (
    <div className="sc sc-receipt">
      <div className="r-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatar(s)} alt="" crossOrigin="anonymous" />
        <div><b>@{s.user.login}</b><span>Year in code · {s.year}</span></div>
      </div>
      <p className="r-title">Your {s.year}<br />receipt</p>
      <ul>{items.map(([k, v]) => <li key={k}><span>{k}</span><i /><b>{v}</b></li>)}</ul>
      <div className="r-total"><span>Total contributions</span><b>{fmt(s.totals.contributions)}</b></div>
      <div className="r-bars">{s.byMonth.flatMap((m, i) => [
        <i key={`a${i}`} style={{ height: `${Math.max(14, (m.count / maxM) * 100)}%` }} />,
        <i key={`b${i}`} style={{ height: `${Math.max(10, (m.count / maxM) * 70)}%` }} />,
      ])}</div>
      <p className="r-foot">Jan ··········· Dec<br />Thank you for shipping</p>
      <span className="r-stamp">{s.archetype.name.replace(/^The /, '')}</span>
    </div>
  );
}

function Terminal({ s }) {
  const lang = s.topLanguages[0];
  const rows = [
    ['contributions', fmt(s.totals.contributions)],
    ['commits', fmt(s.totals.commits)],
    ['pull_requests', fmt(s.totals.pullRequests)],
    ['longest_streak', `${s.streaks.longest.length}d`],
    ['active_days', `${s.activeDays}/${s.daysInRange}`],
    ['peak', `${s.bestMonth} · ${s.bestWeekday.slice(0, 3)}`],
    ['top_language', lang ? `${lang.name} ${lang.percent}%` : 'n/a'],
  ];
  return (
    <div className="sc sc-term">
      <div className="t-bar"><i /><i /><i /><span>~/{s.user.login}</span></div>
      <p className="t-cmd"><em>$</em> git wrapped --user {s.user.login} --year {s.year}</p>
      <p className="t-ok">✓ fetched {s.daysInRange} days of activity</p>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="t-arch">archetype <b>&quot;{s.archetype.name}&quot;</b></p>
      <Heat s={s} />
      <p className="t-cmd t-end"><em>$</em> <span className="t-cur" /></p>
    </div>
  );
}

export const CARDS = { Orbit, Album, Receipt, Terminal };

