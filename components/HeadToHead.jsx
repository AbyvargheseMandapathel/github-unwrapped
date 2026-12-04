'use client';
import { useState } from 'react';
import { fmt } from './util';
import { getStats } from './data';

const YEAR = new Date().getFullYear();
const ROWS = [
  ['Contributions', (s) => s.totals.contributions],
  ['Commits', (s) => s.totals.commits],
  ['Longest streak', (s) => s.streaks.longest.length, ' days'],
  ['Active days', (s) => s.activeDays],
  ['Stars', (s) => s.totalStars],
  ['Pull requests', (s) => s.totals.pullRequests],
];

async function load(login) {
  // featured=1 keeps comparisons off the live wall
  try {
    return await getStats(login, YEAR, { featured: true });
  } catch (e) {
    throw new Error(e.status === 404 ? `There's no GitHub user called "${login}".` : e.message);
  }
}

export default function HeadToHead() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState(null);

  async function compare(e) {
    e.preventDefault();
    const [x, y] = [a, b].map((v) => v.trim().replace(/^@/, ''));
    if (!x || !y) return setErr('Enter both usernames to start the match.');
    if (x.toLowerCase() === y.toLowerCase()) return setErr('Pick two different people.');
    setBusy(true); setErr('');
    try {
      const [sa, sb] = await Promise.all([load(x), load(y)]);
      setRes({ a: sa, b: sb });
    } catch (e2) { setErr(e2.message); setRes(null); }
    finally { setBusy(false); }
  }

  let winsA = 0, winsB = 0;
  if (res) ROWS.forEach(([, f]) => { const x = f(res.a), y = f(res.b); if (x > y) winsA++; else if (y > x) winsB++; });
  const verdict = !res ? null
    : winsA === winsB ? "It's a draw."
    : `@${(winsA > winsB ? res.a : res.b).user.login} takes it, ${Math.max(winsA, winsB)}–${Math.min(winsA, winsB)}`;

  const face = (login) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`https://github.com/${login}.png?size=80`} alt="" />
  );

  return (
    <section className="h2h" id="compare">
      <div className="dx-wrap h2h-wrap">
        <p className="h2h-eye">Head to head</p>
        <h2 className="h2h-h">You vs a friend.</h2>
        <p className="h2h-desc">Six rounds of {YEAR}, side by side.</p>

        <form className="h2h-form" onSubmit={compare}>
          <label><span>@</span><input value={a} onChange={(e) => setA(e.target.value)} placeholder="you" aria-label="Your GitHub username" spellCheck="false" autoComplete="off" /></label>
          <em aria-hidden="true">vs</em>
          <label><span>@</span><input value={b} onChange={(e) => setB(e.target.value)} placeholder="a-friend" aria-label="Friend's GitHub username" spellCheck="false" autoComplete="off" /></label>
          <button type="submit" disabled={busy}>{busy ? 'Comparing…' : res ? 'Rematch' : 'Compare'}</button>
        </form>
        <p className="h2h-err" role="status">{err}</p>

        {res && (
          <div className="h2h-board">
            <div className="h2h-players">
              <span className={winsA > winsB ? 'w' : ''}>{face(res.a.user.login)}@{res.a.user.login}<small>{res.a.archetype.name}</small></span>
              <b>{verdict}</b>
              <span className={winsB > winsA ? 'w' : ''}>{face(res.b.user.login)}@{res.b.user.login}<small>{res.b.archetype.name}</small></span>
            </div>
            <ul>
              {ROWS.map(([label, f, unit], i) => {
                const x = f(res.a), y = f(res.b);
                const m = Math.max(1, x, y);
                return (
                  <li key={label} style={{ '--d': `${i * 70}ms` }}>
                    <b className={x > y ? 'w' : ''}>{fmt(x)}{unit || ''}</b>
                    <i className="l"><s style={{ width: `${(x / m) * 100}%` }} className={x >= y ? 'w' : ''} /></i>
                    <span>{label}</span>
                    <i><s style={{ width: `${(y / m) * 100}%` }} className={y >= x ? 'w' : ''} /></i>
                    <b className={y > x ? 'w' : ''}>{fmt(y)}{unit || ''}</b>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
