'use client';
import { useState } from 'react';
import { fmt } from './util';

const YEAR = new Date().getFullYear();
const ROWS = [
  ['Contributions', (s) => s.totals.contributions],
  ['Commits', (s) => s.totals.commits],
  ['Longest streak', (s) => s.streaks.longest.length, 'd'],
  ['Active days', (s) => s.activeDays],
  ['Stars', (s) => s.totalStars],
  ['Pull requests', (s) => s.totals.pullRequests],
];

async function load(login) {
  // featured=1 keeps comparisons off the live wall
  const res = await fetch(`/api/stats?username=${encodeURIComponent(login)}&year=${YEAR}&featured=1`);
  const data = await res.json();
  if (!res.ok) throw new Error(res.status === 404 ? `No GitHub user called "${login}".` : data.error || 'GitHub did not respond.');
  return data;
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
    if (!x || !y) return setErr('Enter two usernames.');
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
  const verdict = !res ? '' : winsA === winsB ? "It's a draw." : `@${(winsA > winsB ? res.a : res.b).user.login} wins ${Math.max(winsA, winsB)} of ${ROWS.length}.`;

  return (
    <section className="hh" id="compare">
      <div className="dx-wrap">
        <div className="hh-head">
          <h2 className="hh-h">Head to head</h2>
          <p className="hh-desc">Put your {YEAR} next to a friend&apos;s. Commits, streaks, active days and stars.</p>
        </div>

        <form className="hh-form" onSubmit={compare}>
          <label className="hh-in"><span>@</span><input value={a} onChange={(e) => setA(e.target.value)} placeholder="you" aria-label="Your GitHub username" spellCheck="false" autoComplete="off" /></label>
          <span className="hh-vs">vs</span>
          <label className="hh-in"><span>@</span><input value={b} onChange={(e) => setB(e.target.value)} placeholder="a-friend" aria-label="Friend's GitHub username" spellCheck="false" autoComplete="off" /></label>
          <button type="submit" disabled={busy}>{busy ? 'Comparing…' : 'Compare'}</button>
        </form>
        <p className="hh-err" role="status">{err}</p>

        {res && (
          <div className="hh-result">
            <div className="hh-people">
              {[res.a, res.b].map((s, i) => (
                <div key={s.user.login} className={`hh-p ${(i === 0 ? winsA > winsB : winsB > winsA) ? 'win' : ''}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.user.avatarUrl} alt="" />
                  <b>@{s.user.login}</b>
                  <small>{s.archetype.name}</small>
                </div>
              ))}
            </div>
            <p className="hh-verdict">{verdict}</p>
            <ul className="hh-rows">
              {ROWS.map(([label, f, unit]) => {
                const x = f(res.a), y = f(res.b), m = Math.max(1, x, y);
                return (
                  <li key={label}>
                    <b className={x > y ? 'w' : ''}>{fmt(x)}{unit || ''}</b>
                    <div className="hh-bar l"><i className={x >= y ? 'w' : ''} style={{ width: `${(x / m) * 100}%` }} /></div>
                    <span>{label}</span>
                    <div className="hh-bar"><i className={y >= x ? 'w' : ''} style={{ width: `${(y / m) * 100}%` }} /></div>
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
