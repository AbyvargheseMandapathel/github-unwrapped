'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Count, Grow, LV, fmt } from './util';
import ShareStudio from './ShareStudio';

const DURATION = 6500;
const THEMES = ['t-white', 't-mint', 't-white', 't-deep', 't-white', 't-mint', 't-white', 't-white', 't-deep', 't-mint', 't-white'];

const day = (d, o) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });

function verdict(c) {
  if (c > 2000) return 'Your grid barely has a blank square left.';
  if (c > 800) return 'You showed up again and again.';
  if (c > 200) return 'A solid year of building things.';
  if (c > 0) return 'Every commit counts, and these ones especially.';
  return 'A quiet year in public. Plenty of empty squares to fill next year.';
}

function Chart({ data }) {
  const max = Math.max(1, ...data.map((a) => a.count));
  const top = data.findIndex((a) => a.count === max);
  return (
    <div className="chart">
      {data.map((a, i) => (
        <div key={a.name}>
          <Grow as="s" prop="height" value={Math.max(3, (a.count / max) * 100)} className={i === top ? 'top' : ''} />
          <small>{a.name.slice(0, 3)}</small>
        </div>
      ))}
    </div>
  );
}

function Heat({ s }) {
  const max = Math.max(1, ...s.calendar);
  const dow = s.calendarStart ? new Date(`${s.calendarStart}T00:00:00Z`).getUTCDay() : 0;
  return (
    <div className="in heat">
      {Array.from({ length: dow }, (_, i) => <i key={`p${i}`} style={{ visibility: 'hidden' }} />)}
      {s.calendar.map((c, i) => {
        const l = c ? Math.min(4, Math.ceil((c / max) * 4)) : 0;
        return <i key={i} data-z={l ? undefined : ''} style={{ background: LV[l], animationDelay: `${i * 3}ms` }} />;
      })}
    </div>
  );
}

function slides(s) {
  const st = s.streaks.longest;
  const first = s.user.name.split(' ')[0];
  const lang = s.topLanguages[0];

  return [
    <>
      <p className="in lead">Hi {first}.</p>
      <h2 className="in mega">Your {s.year}, wrapped.</h2>
      <p className="in note">You&apos;ve been on GitHub since {s.user.memberSince}. Tap to see what this year looked like.</p>
    </>,
    <>
      <p className="in lead">This year you made</p>
      <div className="in mega"><Count to={s.totals.contributions} /></div>
      <p className="in note"><b>contributions.</b> {verdict(s.totals.contributions)}</p>
    </>,
    <>
      <h2 className="in head">How you showed up</h2>
      <div className="in tiles">
        {[['commits', s.totals.commits], ['pull requests', s.totals.pullRequests], ['issues opened', s.totals.issues], ['reviews given', s.totals.reviews]].map(([label, n]) => (
          <div className="tile" key={label}><b><Count to={n} /></b><span>{label}</span></div>
        ))}
      </div>
    </>,
    <>
      <h2 className="in head">{s.activeDays} green days</h2>
      <Heat s={s} />
      <p className="in note">
        {s.peakDay.date
          ? <>Your biggest day was <b>{day(s.peakDay.date, { month: 'long', day: 'numeric' })}</b>, with {s.peakDay.count} contributions.</>
          : 'No active days yet.'}
      </p>
    </>,
    <>
      <p className="in lead">Your longest streak</p>
      <div className="in mega"><Count to={st.length} /> <small>days</small></div>
      <p className="in note">
        {st.start ? `${day(st.start, { month: 'short', day: 'numeric' })} to ${day(st.end, { month: 'short', day: 'numeric' })}. ` : ''}
        {s.streaks.current > 1 ? `You're on a ${s.streaks.current}-day run right now.` : 'Ready for the next one?'}
      </p>
    </>,
    <>
      <h2 className="in head">{s.bestWeekday}s were your day</h2>
      <div className="in"><Chart data={s.byWeekday} /></div>
      <p className="in note">{Math.round(s.weekendShare * 100)}% of your work happened on weekends.</p>
    </>,
    <>
      <h2 className="in head">You peaked in {s.bestMonth}</h2>
      <div className="in"><Chart data={s.byMonth} /></div>
    </>,
    <>
      <h2 className="in head">{lang ? `Mostly ${lang.name}` : 'No languages yet'}</h2>
      <div className="in">
        {s.topLanguages.map((l) => (
          <div className="lang" key={l.name}>
            <div className="row"><span>{l.name}</span><span>{l.percent}%</span></div>
            <div className="track"><Grow className="fill" prop="width" value={l.percent} style={{ background: l.color }} /></div>
          </div>
        ))}
      </div>
    </>,
    <>
      <h2 className="in head">Where you spent the year</h2>
      <div className="in">
        {s.topRepos.length ? s.topRepos.map((r, i) => (
          <div className="repo" key={r.name}>
            <span className="rk">{i + 1}</span>
            <div>
              <div className="nm">{r.name}</div>
              <div className="mt">{fmt(r.commits)} commits, {fmt(r.stars)} stars{r.language ? `, ${r.language}` : ''}</div>
            </div>
          </div>
        )) : <p className="note">No commits to public repositories this year.</p>}
      </div>
    </>,
    <>
      <p className="in lead">Your developer archetype</p>
      <div className="in arch">{s.archetype.name}</div>
      <p className="in note">{s.archetype.blurb}</p>
    </>,
    null, // final screen: ShareStudio
  ];
}

export default function Story({ stats, onClose }) {
  const all = slides(stats);
  const last = all.length - 1;
  const [cur, setCur] = useState(0);
  const closeRef = useRef(null);
  const go = useCallback((i) => setCur(Math.max(0, Math.min(i, last))), [last]);

  // Auto-advance
  useEffect(() => {
    if (cur >= last) return;
    const t = setTimeout(() => go(cur + 1), DURATION);
    return () => clearTimeout(t);
  }, [cur, last, go]);

  // Keyboard, scroll lock, focus
  useEffect(() => {
    closeRef.current?.focus();
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); setCur((c) => Math.min(c + 1, last)); }
      if (e.key === 'ArrowLeft') setCur((c) => Math.max(c - 1, 0));
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [last, onClose]);

  const theme = THEMES[cur % THEMES.length];
  const chrome = { color: theme === 't-deep' ? '#EAF6EE' : 'var(--ink)' };

  return (
    <section id="story" className="on" role="dialog" aria-modal="true" aria-label="Your year in review">
      <div className="frame">
        <div className="bars" style={chrome}>
          {all.map((_, k) => (
            <i key={k}>
              <b key={k === cur ? `run-${cur}` : k} className={k < cur || (k === cur && cur === last) ? 'done' : k === cur ? 'run' : ''} />
            </i>
          ))}
        </div>
        {cur < last && <div className="who" style={chrome}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={stats.user.avatarUrl} alt="" />
          <span>@{stats.user.login}</span>
          <button ref={closeRef} onClick={onClose} aria-label="Close story">×</button>
        </div>}
        {cur < last ? (
          <>
            <div className="tap l" aria-hidden="true" onClick={() => go(cur - 1)} />
            <div className="tap r" aria-hidden="true" onClick={() => go(cur + 1)} />
            <div key={cur} className={`slide on ${theme}`}>{all[cur]}</div>
          </>
        ) : (
          <ShareStudio s={stats} onBack={() => go(cur - 1)} onReplay={() => go(0)} onClose={onClose} />
        )}
      </div>
    </section>
  );
}
