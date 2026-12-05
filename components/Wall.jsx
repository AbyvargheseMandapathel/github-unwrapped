'use client';
import { cloneElement, useCallback, useEffect, useState } from 'react';
import { fmt } from './util';
import { getStats, useWall } from './data';
import { CARDS } from './cards';
import Fit from './Fit';
import Grainient from './Grainient';

const YEAR = new Date().getFullYear();

/** Pop-up with one person's summary card, opened from a wall tile. */
function CardModal({ u, onClose, onWatch }) {
  const [state, setState] = useState({ s: null, err: '' });
  const year = u.year || YEAR;
  useEffect(() => {
    let alive = true;
    // featured: looking at someone else's card does not put them back on the wall
    getStats(u.login, year, { featured: true })
      .then((s) => alive && setState({ s, err: '' }))
      .catch((e) => alive && setState({ s: null, err: e.message }));
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { alive = false; document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [u.login, year, onClose]);

  const watch = () => {
    onClose();
    if (onWatch) onWatch(u.login, year);
    else window.dispatchEvent(new CustomEvent('wrapped:open', { detail: { login: u.login, year, featured: true } }));
  };
  const Card = CARDS.Collage;
  return (
    <div className="wc" role="dialog" aria-modal="true" aria-label={`@${u.login}'s ${year} card`} onClick={onClose}>
      <div className="wc-box" onClick={(e) => e.stopPropagation()}>
        <button className="wc-x" onClick={onClose} aria-label="Close" autoFocus>×</button>
        {state.s
          ? <Fit width={1} className="wc-fit"><div className="wc-card"><Card s={state.s} /></div></Fit>
          : <div className="wc-fit">{state.err ? <p className="wc-err">{state.err}</p> : <div className="fp-skel wc-skel" />}</div>}
        <div className="wc-acts">
          <button onClick={watch} disabled={!state.s}>▶ Watch story</button>
          <a href={`https://github.com/${u.login}`} target="_blank" rel="noopener noreferrer">GitHub profile ↗</a>
        </div>
      </div>
    </div>
  );
}

const FRAMES = ['#C4B5FD', '#F2E8DA', '#9CC9F5', '#39D353', '#2A2A2A', '#FF9ECF'];
const TILTS = [-6, 4, -3, 5, -5, 3, -4, 6];
const JUST_NOW = 2 * 60 * 1000;
const EXISTING_PROFILES = ['torvalds', 'sindresorhus', 'gaearon', 'yyx990803', 'antfu', 'karpathy'].map((login) => ({
  login,
  avatarUrl: `https://github.com/${login}.png`,
  year: YEAR,
}));

function ago(ts) {
  if (!ts) return '';
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
const img = (u, size) => `${u.avatarUrl}${u.avatarUrl.includes('?') ? '&' : '?'}s=${size}`;

function Tile({ u, i, onOpen }) {
  const fresh = u.at && Date.now() - u.at < JUST_NOW;
  return (
    <a className="lw-tile" href={`/?u=${u.login}&y=${u.year || YEAR}`}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onOpen(u); }}
      style={{ '--tilt': `${TILTS[i % TILTS.length]}deg`, '--frame': FRAMES[i % FRAMES.length] }} title={`@${u.login}`}>
      <span className="lw-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img(u, 240)} alt={`@${u.login}`} loading="lazy" />
      </span>
      <span className={`lw-chip ${u.pending ? 'live' : fresh ? 'new' : ''}`}>
        {u.pending ? <><i />Unwrapping…</> : fresh ? <>✦ Just wrapped</> : u.at ? <>✦ {u.year} · {ago(u.at)}</> : <>✦ Wrapped</>}
      </span>
    </a>
  );
}

function Placeholder({ i, href = '#u' }) {
  return (
    <a className="lw-tile lw-ph" href={href} style={{ '--tilt': `${TILTS[i % TILTS.length]}deg` }}>
      <span className="lw-img"><b>?</b></span>
      <span className="lw-chip">This could be you</span>
    </a>
  );
}

export default function Wall({ grid = false }) {
  const data = useWall();
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);

  const count = data?.count ?? 0;
  const latest = data?.latest ?? [];
  const pending = (data?.unwrapping ?? []).filter((p) => !latest.some((u) => u.login.toLowerCase() === p.login.toLowerCase() && Date.now() - u.at < 60000));
  const people = [...pending, ...latest];
  const moving = !grid; // marquee on home, alternating left/right rows on /wall
  const gridPeople = people.length > 0 ? people : EXISTING_PROFILES;
  const placeholders = grid ? 0 : Math.max(0, 8 - people.length);

  const pill = data?.lastHour
    ? <><b>{fmt(data.lastHour)}</b> {data.lastHour === 1 ? 'developer' : 'developers'} wrapped in the last hour</>
    : count
      ? <><b>{fmt(count)}</b> {count === 1 ? 'developer has' : 'developers have'} wrapped so far</>
      : null;

  const tiles = (grid ? gridPeople : people).map((u, i) => (
    <Tile key={`${u.login}-${u.pending ? 'p' : 'd'}`} u={u} i={i} onOpen={setOpen} />
  ));
  if (!grid) {
    for (let i = 0; i < placeholders; i++) {
      tiles.push(<Placeholder key={`ph${i}`} i={people.length + i} />);
    }
  }

  const rows = grid
    ? tiles.length <= 8
      ? [tiles, [...tiles].reverse()]
      : Array.from({ length: Math.ceil(tiles.length / 8) }, (_, r) => tiles.slice(r * 8, r * 8 + 8))
    : [tiles];

  const activity = latest.slice(0, 10);
  const onWatch = grid ? (login, year) => { window.location.href = `/?u=${encodeURIComponent(login)}&y=${year}`; } : undefined;

  return (
    <section className={`lw ${grid ? 'lw-page' : ''}`} id="wall">
      {!grid && (
        <Grainient
          colors={['#080808', '#0D1E14', '#144225', '#217840', '#39D353']}
          angle={55}
          flow={0.8}
          silk={0.35}
          grainAmount={0.08}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 0,
            opacity: 0.5,
            maskImage: 'linear-gradient(to bottom, transparent 0%, transparent 6%, #000 32%, #000 68%, transparent 94%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, transparent 6%, #000 32%, #000 68%, transparent 94%, transparent 100%)',
          }}
        />
      )}
      <div className="dx-wrap lw-top">
        <div>
          <p className="lw-eyebrow"><i />Live wall</p>
          <h2 className="lw-h">Developers<br />wrapping <span className="lw-live">live
            <svg viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true"><path d="M4 20c30-8 70-12 110-8 20 2 10 8-12 10 30-2 60-6 94-10" /></svg>
          </span></h2>
        </div>
        <p className="lw-desc">A real-time wall of developers looking back on their year in code. Click anyone to see their card.</p>
        <div className="lw-actions">
          {pill && <span className="lw-pill"><i />{pill}</span>}
          {!grid && <a className="lw-all" href="/wall">View all →</a>}
        </div>
      </div>

      {grid ? (
        <div className="lw-rows">
          {rows.map((row, r) => (
            <div key={r} className={`lw-rail moving ${r % 2 === 1 ? 'rev' : ''}`}>
              <div className="lw-track">
                {row}
                {[1, 2, 3].map((n) => row.map((t) => cloneElement(t, { key: `${t.key}-dup${n}`, tabIndex: -1, 'aria-hidden': true })))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`lw-rail ${moving ? 'moving' : ''}`}>
          <div className="lw-track">
            {tiles}
            {/* Repeat the set so the rail stays full on very wide screens; the animation moves half the track, so copies come in pairs. */}
            {moving && [1, 2, 3].map((n) => tiles.map((t) => cloneElement(t, { key: `${t.key}-dup${n}`, tabIndex: -1, 'aria-hidden': true })))}
          </div>
        </div>
      )}

      {activity.length > 0 && (
        <div className="dx-wrap">
          <div className="lw-ticker">
            <span className="lw-tlabel">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>
              Live activity
            </span>
            <div className={`lw-tview ${activity.length >= 3 ? 'moving' : ''}`}>
              <div className="lw-titems">
                {[...activity, ...(activity.length >= 3 ? activity : [])].map((u, i) => (
                  <span className="lw-titem" key={`${u.login}-${i}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img(u, 48)} alt="" />
                    <b>@{u.login}</b> wrapped their {u.year ?? 'year'}
                    {u.at && <small>{ago(u.at)}</small>}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {open && <CardModal u={open} onClose={close} onWatch={onWatch} />}
    </section>
  );
}
