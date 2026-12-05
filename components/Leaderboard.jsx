'use client';
import { useEffect, useState } from 'react';
import { SCORE_PARTS } from '@/lib/score';
import { fmt } from './util';

const REPO = 'https://github.com/AbyvargheseMandapathel/githubwrapped';
const removeUrl = (login) => `${REPO}/issues/new?${new URLSearchParams({
  title: `Remove @${login || 'me'} from the leaderboard`,
  body: `Please remove ${login ? `@${login}` : 'my account'} from the Git Wrapped leaderboard.\n\n(Open this issue from that GitHub account so we can confirm it is you.)`,
  labels: 'leaderboard-removal',
})}`;

function Row({ r, me }) {
  return (
    <li className={`lb-row ${me ? 'me' : ''} ${r.rank <= 3 ? `top top${r.rank}` : ''}`}>
      <span className="lb-rank">{r.rank}</span>
      <a className="lb-who" href={`/?u=${encodeURIComponent(r.login)}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.avatarUrl || `https://github.com/${r.login}.png`} alt="" loading="lazy" width="40" height="40" />
        <span><b>@{r.login}</b><small>{[r.archetype, r.lang].filter(Boolean).join(' · ')}</small></span>
      </a>
      <span className="lb-score"><b>{Math.round(r.score)}</b><small>/100</small></span>
    </li>
  );
}

function Breakdown({ parts }) {
  return (
    <ul className="lb-parts">
      {SCORE_PARTS.map((p) => (
        <li key={p.key}>
          <span>{p.label}</span>
          <i><s style={{ width: `${((parts?.[p.key] || 0) / p.max) * 100}%` }} /></i>
          <b>{Math.round(parts?.[p.key] || 0)}<small>/{p.max}</small></b>
        </li>
      ))}
    </ul>
  );
}

export default function Leaderboard({ initial }) {
  const [board, setBoard] = useState(initial);
  const [q, setQ] = useState('');
  const [me, setMe] = useState(null); // { login, found, data }
  const [busy, setBusy] = useState(false);

  const find = async (login) => {
    login = login.trim().replace(/^@/, '');
    if (!login) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/leaderboard?year=${board.year}&login=${encodeURIComponent(login)}`).then((x) => x.json());
      if (r.rows) setBoard(r);
      setMe({ login, found: !!r.me, data: r.me });
      try { localStorage.setItem('lb-login', login); } catch { /* ignore */ }
    } catch { setMe({ login, found: false, error: true }); }
    setBusy(false);
  };

  useEffect(() => {
    let saved = null;
    try { saved = localStorage.getItem('lb-login'); } catch { /* ignore */ }
    if (saved) { setQ(saved); find(saved); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = me?.found ? me.data.login.toLowerCase() : null;

  return (
    <section className="lb">
      <div className="dx-wrap">
        <div className="lb-head">
          <div>
            <p className="lb-eyebrow"><i />Leaderboard {board.year}</p>
            <h1 className="lb-h">Top developers,<br /><span>scored out of 100.</span></h1>
          </div>
          <div className="lb-intro">
            <p>One score for the year: showing up often counts most, then streaks, contributions and working with others. {board.count > 0 && <><b>{fmt(board.count)}</b> {board.count === 1 ? 'developer' : 'developers'} ranked so far.</>}</p>
            <form className="lb-find" onSubmit={(e) => { e.preventDefault(); find(q); }}>
              <span>@</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="your-username" aria-label="GitHub username" spellCheck="false" autoComplete="off" />
              <button type="submit" disabled={busy}>{busy ? 'Finding…' : 'Find my rank'}</button>
            </form>
          </div>
        </div>

        {me && (
          <div className="lb-me">
            {me.found ? (
              <>
                <div className="lb-me-top">
                  <span className="lb-me-rank"><small>Your rank</small><b>#{fmt(me.data.rank)}</b><small>of {fmt(board.count)}</small></span>
                  <span className="lb-me-score"><small>Your score</small><b>{Math.round(me.data.score)}<em>/100</em></b></span>
                </div>
                <Breakdown parts={me.data.parts} />
              </>
            ) : (
              <p className="lb-me-none">
                {me.error ? 'Could not load the leaderboard. Try again in a minute.' : <>@{me.login} is not on the leaderboard yet. <a href={`/?u=${encodeURIComponent(me.login)}`}>Generate your Wrapped</a> to get a score.</>}
              </p>
            )}
          </div>
        )}

        {board.rows.length ? (
          <ol className="lb-list">
            {board.rows.map((r) => <Row key={r.login} r={r} me={mine === r.login.toLowerCase()} />)}
          </ol>
        ) : (
          <p className="lb-empty">No one is ranked yet. <a href="/">Be the first →</a></p>
        )}

        <details className="lb-how">
          <summary>How the score works</summary>
          <ul>
            <li><b>Active days, 35 points:</b> the share of the year so far with at least one contribution.</li>
            <li><b>Longest streak, 25 points:</b> full marks at about 100 days in a row.</li>
            <li><b>Contributions, 20 points:</b> full marks at about 2,000. Early ones count most, so volume alone can&apos;t win.</li>
            <li><b>Collaboration, 15 points:</b> pull requests plus reviews, full marks at about 200.</li>
            <li><b>Consistency, 5 points:</b> how many months so far had any activity.</li>
          </ul>
          <p>Only public GitHub data is used. Accounts younger than 30 days are not ranked. Ties go to whoever reached the score first. Scores update each time you generate your Wrapped.</p>
          <p><a href={removeUrl(me?.login)} target="_blank" rel="noopener noreferrer">Remove me from the leaderboard</a></p>
        </details>
      </div>
    </section>
  );
}
