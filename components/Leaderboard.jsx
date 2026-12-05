'use client';

import { useRef, useState } from 'react';
import { useWall } from './data';
import { fmt } from './util';
import LaserFlow from './LaserFlow';
import ElectricBorder from './ElectricBorder';
import Grainient from './Grainient';

const YEAR = new Date().getFullYear();

const FALLBACK_LEADERS = [
  { login: 'antfu', contributions: 4190, commits: 3580, streak: 94 },
  { login: 'sindresorhus', contributions: 3420, commits: 2890, streak: 68 },
  { login: 'yyx990803', contributions: 2960, commits: 2410, streak: 51 },
  { login: 'torvalds', contributions: 2840, commits: 2610, streak: 42 },
  { login: 'gaearon', contributions: 1680, commits: 1120, streak: 27 },
  { login: 'karpathy', contributions: 1490, commits: 1320, streak: 24 },
];

const METRICS = [
  { id: 'contributions', label: 'Contributions', unit: '' },
  { id: 'commits', label: 'Commits', unit: '' },
  { id: 'streak', label: 'Longest streak', unit: 'd' },
];

export default function Leaderboard({ full = false }) {
  const wall = useWall();
  const boardRef = useRef(null);
  const [metric, setMetric] = useState('contributions');

  const raw = wall?.leaders?.length ? wall.leaders : FALLBACK_LEADERS;
  const rows = [...raw].sort((a, b) => (b[metric] || 0) - (a[metric] || 0)).slice(0, full ? 10 : 6);
  const maxVal = Math.max(1, ...rows.map((r) => r[metric] || 0));

  const card = (
    <div className="lb-card" ref={boardRef}>
      <div className="lb-bar">
        <span className="lb-btitle">TOP {rows.length} DEVELOPERS</span>
        <div className="lb-tabs" role="tablist" aria-label="Sort leaderboard by">
          {METRICS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={metric === m.id}
              className={metric === m.id ? 'on' : ''}
              onClick={() => setMetric(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <ol className="lb-list">
        {rows.map((u, i) => {
          const val = u[metric] || 0;
          const pct = Math.max(6, Math.round((val / maxVal) * 100));
          const unit = METRICS.find((m) => m.id === metric)?.unit || '';
          return (
            <li key={u.login}>
              <a href={`/?u=${encodeURIComponent(u.login)}&y=${YEAR}`}>
                <span className={`lb-rank r${i + 1}`}>#{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://github.com/${u.login}.png?size=72`} alt="" loading="lazy" />
                <span className="lb-who">
                  <b>@{u.login}</b>
                  <small>{fmt(u.commits || 0)} commits · {u.streak || 0}d streak</small>
                </span>
                <span className="lb-meter" aria-hidden="true">
                  <i style={{ width: `${pct}%` }} />
                </span>
                <strong className="lb-val">{fmt(val)}{unit}</strong>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );

  return (
    <section className={`lb-sec ${full ? 'lb-page' : ''}`} id="leaderboard" aria-label="Leaderboard">
      {full ? (
        <LaserFlow
          surfaceRef={boardRef}
          beamPosition={0.5}
          color="#39D353"
          intensity={0.95}
          flare={1.1}
          spread={1.3}
          spill={0.55}
          fog={0.12}
          dust={0.8}
          style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none', opacity: 0.7 }}
        />
      ) : (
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

      <div className="dx-wrap lb-wrap">
        <div className="lb-head">
          <p className="lb-eye"><i aria-hidden="true" />Leaderboard · {YEAR}</p>
          <h2 className="lb-h">Top builders</h2>
          <p className="lb-sub">Ranked across unwrapped GitHub profiles. Click anyone to replay their year.</p>
          {!full && <a className="lb-all" href="/leaderboard">View leaderboard →</a>}
        </div>

        {full ? card : (
          <ElectricBorder
            color="#39D353"
            speed={1}
            chaos={0.5}
            spread={0.6}
            strands={3}
            thickness={1.5}
            borderRadius={18}
          >
            {card}
          </ElectricBorder>
        )}
      </div>
    </section>
  );
}
