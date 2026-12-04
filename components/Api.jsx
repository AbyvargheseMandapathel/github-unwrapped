'use client';
import { useEffect, useState } from 'react';

const YEAR = new Date().getFullYear();
const ENDPOINTS = [
  { path: '/api/stats', q: `?username=octocat&year=${YEAR}`, what: 'Every number from the story, as JSON' },
  { path: '/api/card.svg', q: `?username=octocat&year=${YEAR}`, what: 'A 1200×630 share card, as an SVG image' },
  { path: '/api/wall', q: '', what: 'The live count and the latest developers' },
];
const TABS = ['JSON', 'Card', 'README'];

// Show the interesting part of the response without flooding the window.
function trim(s) {
  return {
    user: { login: s.user.login, name: s.user.name },
    year: s.year,
    totals: s.totals,
    streaks: { longest: s.streaks.longest.length, current: s.streaks.current },
    peakDay: s.peakDay,
    bestWeekday: s.bestWeekday,
    topLanguages: s.topLanguages.slice(0, 3).map((l) => `${l.name} ${l.percent}%`),
    archetype: s.archetype.name,
    '…': 'calendar, byMonth, byWeekday, topRepos and more',
  };
}

function Copy({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="ap-copy" onClick={async () => {
      await navigator.clipboard.writeText(text);
      setDone(true); setTimeout(() => setDone(false), 1600);
    }}>{done ? 'Copied' : label}</button>
  );
}

export default function Api() {
  const [origin, setOrigin] = useState('https://your-host');
  const [tab, setTab] = useState('JSON');
  const [user, setUser] = useState('torvalds');
  const [ran, setRan] = useState('');
  const [json, setJson] = useState(null);
  const [state, setState] = useState('idle'); // idle | loading | error
  const [err, setErr] = useState('');

  useEffect(() => setOrigin(location.origin), []);

  const login = (ran || user).trim();
  const statsUrl = `${origin}/api/stats?username=${login}&year=${YEAR}`;
  const cardUrl = `${origin}/api/card.svg?username=${login}&year=${YEAR}`;
  const readme = `![My ${YEAR} on GitHub](${cardUrl})`;

  async function run(e) {
    e?.preventDefault();
    const u = user.trim().replace(/^@/, '');
    if (!u) return;
    setState('loading'); setErr(''); setRan(u);
    try {
      // featured=1 keeps API demos off the live wall
      const res = await fetch(`/api/stats?username=${encodeURIComponent(u)}&year=${YEAR}&featured=1`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setJson(trim(data)); setState('idle');
    } catch (e2) {
      setJson(null); setErr(e2.message); setState('error');
    }
  }

  const command = tab === 'JSON' ? `curl "${statsUrl}"` : tab === 'Card' ? `curl "${cardUrl}" -o card.svg` : readme;

  return (
    <section className="ap" id="api">
      <div className="dx-wrap ap-grid">
        <div className="ap-copycol">
          <p className="ap-eyebrow"><i />For developers</p>
          <h2 className="ap-h">Build on<br />your year.</h2>
          <p className="ap-desc">Everything in the story is available as an open API. Pull the JSON into your own site, or drop the card into your GitHub profile README.</p>

          <ul className="ap-list">
            {ENDPOINTS.map((ep) => (
              <li key={ep.path}>
                <span className="ap-get">GET</span>
                <span className="ap-path"><b>{ep.path}</b><small>{ep.what}</small></span>
                <Copy text={`${origin}${ep.path}${ep.q}`} />
              </li>
            ))}
          </ul>
          <p className="ap-note">No key needed. CORS is open, and responses are cached for 10 minutes.</p>
        </div>

        <div className="ap-win">
          <div className="ap-bar">
            <span className="ap-dots"><i /><i /><i /></span>
            <div className="ap-tabs" role="tablist" aria-label="Response format">
              {TABS.map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
              ))}
            </div>
          </div>

          <form className="ap-run" onSubmit={run}>
            <span className="ap-prompt">$</span>
            <code className="ap-cmd">{command}</code>
            <Copy text={command} />
          </form>

          <form className="ap-try" onSubmit={run}>
            <label htmlFor="ap-u">Try it with</label>
            <span className="ap-at">@</span>
            <input id="ap-u" value={user} onChange={(e) => setUser(e.target.value)} spellCheck="false" autoComplete="off" />
            <button type="submit" disabled={state === 'loading'}>{state === 'loading' ? 'Running…' : 'Run'}</button>
          </form>

          <div className="ap-out" aria-live="polite">
            {tab === 'JSON' && (
              state === 'error' ? <pre className="ap-err">{`{ "error": "${err}" }`}</pre>
              : json ? <pre>{JSON.stringify(json, null, 2)}</pre>
              : <p className="ap-hint">Press Run to call <b>/api/stats</b> and see the real response here.</p>
            )}
            {tab === 'Card' && (
              ran
                // eslint-disable-next-line @next/next/no-img-element
                ? <img className="ap-card" src={`/api/card.svg?username=${encodeURIComponent(ran)}&year=${YEAR}`} alt={`@${ran}'s ${YEAR} card`} />
                : <p className="ap-hint">Press Run to render <b>/api/card.svg</b> for that username.</p>
            )}
            {tab === 'README' && (
              <div className="ap-readme">
                <p>Paste this into your profile README:</p>
                <pre>{readme}</pre>
                <Copy text={readme} label="Copy snippet" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
