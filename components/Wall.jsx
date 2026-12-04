'use client';
import { cloneElement, useEffect, useState } from 'react';
import { fmt } from './util';

const FRAMES = ['#C4B5FD', '#F2E8DA', '#9CC9F5', '#C6F432', '#2A2A2A', '#FF9ECF'];
const TILTS = [-6, 4, -3, 5, -5, 3, -4, 6];
const JUST_NOW = 2 * 60 * 1000;

function ago(ts) {
  if (!ts) return '';
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
const img = (u, size) => `${u.avatarUrl}${u.avatarUrl.includes('?') ? '&' : '?'}s=${size}`;

function Tile({ u, i }) {
  const fresh = u.at && Date.now() - u.at < JUST_NOW;
  return (
    <a className="lw-tile" href={`https://github.com/${u.login}`} target="_blank" rel="noopener noreferrer"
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

function Placeholder({ i }) {
  return (
    <a className="lw-tile lw-ph" href="#u" style={{ '--tilt': `${TILTS[i % TILTS.length]}deg` }}>
      <span className="lw-img"><b>?</b></span>
      <span className="lw-chip">This could be you</span>
    </a>
  );
}

export default function Wall() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = () => fetch('/api/wall').then((r) => r.json()).then((d) => alive && setData(d)).catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const count = data?.count ?? 0;
  const latest = data?.latest ?? [];
  const pending = (data?.unwrapping ?? []).filter((p) => !latest.some((u) => u.login.toLowerCase() === p.login.toLowerCase() && Date.now() - u.at < 60000));
  const people = [...pending, ...latest];
  const moving = true; // always scroll; placeholders pad short lists
  const placeholders = Math.max(0, 8 - people.length);

  const pill = data?.lastHour
    ? <><b>{fmt(data.lastHour)}</b> {data.lastHour === 1 ? 'developer' : 'developers'} wrapped in the last hour</>
    : count
      ? <><b>{fmt(count)}</b> {count === 1 ? 'developer has' : 'developers have'} wrapped so far</>
      : <>Waiting for the first developer</>;

  const tiles = [
    ...people.map((u, i) => <Tile key={`${u.login}-${u.pending ? 'p' : 'd'}`} u={u} i={i} />),
    ...Array.from({ length: placeholders }, (_, i) => <Placeholder key={`ph${i}`} i={people.length + i} />),
  ];

  const activity = latest.slice(0, 10);

  return (
    <section className="lw" id="wall">
      <div className="dx-wrap lw-top">
        <div>
          <p className="lw-eyebrow"><i />Live wall</p>
          <h2 className="lw-h">Developers<br />wrapping <span className="lw-live">live
            <svg viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true"><path d="M4 20c30-8 70-12 110-8 20 2 10 8-12 10 30-2 60-6 94-10" /></svg>
          </span></h2>
        </div>
        <p className="lw-desc">A real-time wall of developers looking back on their year in code. Click anyone to visit their GitHub.</p>
        <span className="lw-pill"><i />{pill}</span>
      </div>

      <div className={`lw-rail ${moving ? 'moving' : ''}`}>
        <div className="lw-track">
          {tiles}
          {moving && tiles.map((t) => cloneElement(t, { key: `${t.key}-dup` }))}
        </div>
      </div>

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
    </section>
  );
}
