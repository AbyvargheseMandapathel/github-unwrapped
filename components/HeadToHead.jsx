'use client';
import { useEffect, useState } from 'react';
import { fmt } from './util';

const YEAR = new Date().getFullYear();
const ROWS = [
  ['Contributions', (s) => s.totals.contributions],
  ['Commits', (s) => s.totals.commits],
  ['Longest streak', (s) => s.streaks.longest.length, ' days'],
  ['Active days', (s) => s.activeDays],
  ['Stars', (s) => s.totalStars],
  ['Pull requests', (s) => s.totals.pullRequests],
];
const valid = (v) => /^[a-zA-Z0-9-]{1,39}$/.test(v);

async function load(login) {
  // featured=1 keeps comparisons off the live wall
  const res = await fetch(`/api/stats?username=${encodeURIComponent(login)}&year=${YEAR}&featured=1`);
  const data = await res.json();
  if (!res.ok) throw new Error(res.status === 404 ? `There's no GitHub user called "${login}".` : data.error || 'GitHub did not respond.');
  return data;
}

function Player({ side, value, onChange, stats, win, placeholder }) {
  const [shown, setShown] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setShown(valid(value.trim()) ? value.trim() : ''), 450);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <div className={`vs-player ${side} ${win ? 'win' : ''}`}>
      {win && <span className="vs-crown" aria-label="Winner">♛</span>}
      <div className="vs-face">
        {shown
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={`https://github.com/${shown}.png?size=200`} alt="" />
          : <span>{side === 'left' ? '1' : '2'}</span>}
      </div>
      <label className="vs-input">
        <span>@</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
          aria-label={side === 'left' ? 'Your GitHub username' : "Friend's GitHub username"} spellCheck="false" autoComplete="off" />
      </label>
      <p className="vs-arch">{stats ? stats.archetype.name : side === 'left' ? 'Player one' : 'Player two'}</p>
    </div>
  );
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

  return (
    <section className="vs" id="compare">
      <div className="dx-wrap">
        <div className="vs-head">
          <p className="vs-eyebrow"><i />1 vs 1</p>
          <h2 className="vs-h">Head to head</h2>
          <p className="vs-desc">Put your {YEAR} next to a friend&apos;s. Six rounds: contributions, commits, streak, active days, stars and pull requests.</p>
        </div>

        <form className="vs-arena" onSubmit={compare}>
          <Player side="left" value={a} onChange={setA} placeholder="you" stats={res?.a} win={res && winsA > winsB} />

          <div className="vs-mid">
            <span className="vs-badge">VS</span>
            <button type="submit" disabled={busy}>{busy ? 'Fighting…' : res ? 'Rematch' : 'Compare'}</button>
          </div>

          <Player side="right" value={b} onChange={setB} placeholder="a-friend" stats={res?.b} win={res && winsB > winsA} />
        </form>
        <p className="vs-err" role="status">{err}</p>

        <div className={`vs-board ${res ? 'live' : ''}`}>
          <p className="vs-verdict">{verdict || 'Scoreboard'}</p>
          <ul>
            {ROWS.map(([label, f, unit], i) => {
              const x = res ? f(res.a) : null, y = res ? f(res.b) : null;
              const m = res ? Math.max(1, x, y) : 1;
              return (
                <li key={label} style={{ '--d': `${i * 90}ms` }}>
                  <b className={res && x > y ? 'w' : ''}>{res ? `${fmt(x)}${unit || ''}` : '?'}</b>
                  <div className="vs-bar l"><i className={res && x >= y ? 'w' : ''} style={{ width: res ? `${(x / m) * 100}%` : '0%' }} /></div>
                  <span>{label}</span>
                  <div className="vs-bar"><i className={res && y >= x ? 'w' : ''} style={{ width: res ? `${(y / m) * 100}%` : '0%' }} /></div>
                  <b className={res && y > x ? 'w' : ''}>{res ? `${fmt(y)}${unit || ''}` : '?'}</b>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
