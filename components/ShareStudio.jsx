'use client';
import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { fmt } from './util';
import { ACCENTS, CARDS, HEATS, STYLES, avatar } from './cards';
import { getStats } from './data';

/* ---------- Compare (vs last year / vs a friend) ---------- */

function Compare({ a, b, mode, onClose }) {
  const rows = [
    ['Contributions', a.totals.contributions, b.totals.contributions],
    ['Commits', a.totals.commits, b.totals.commits],
    ['Pull requests', a.totals.pullRequests, b.totals.pullRequests],
    ['Reviews', a.totals.reviews, b.totals.reviews],
    ['Longest streak', a.streaks.longest.length, b.streaks.longest.length],
    ['Active days', a.activeDays, b.activeDays],
  ];
  const wins = rows.filter(([, x, y]) => x > y).length;
  const leftLabel = mode === 'year' ? String(a.year) : 'You';
  const rightLabel = mode === 'year' ? String(b.year) : `@${b.user.login}`;
  const verdict = mode === 'year'
    ? (wins >= 4 ? `${a.year} beat ${b.year} on ${wins} of ${rows.length}.` : wins === 3 ? 'Dead even with last year.' : `${b.year} still wins on ${rows.length - wins} of ${rows.length}.`)
    : (wins >= 4 ? `You win ${wins} of ${rows.length}.` : wins === 3 ? "It's a tie." : `@${b.user.login} wins ${rows.length - wins} of ${rows.length}.`);

  return (
    <div className="cmp">
      <button className="cmp-x" onClick={onClose} aria-label="Close comparison">×</button>
      <div className="cmp-head">
        <div>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={avatar(a)} alt="" /><b>{leftLabel}</b></div>
        <span>vs</span>
        <div>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={avatar(b)} alt="" /><b>{rightLabel}</b></div>
      </div>
      <p className="cmp-verdict">{verdict}</p>
      <ul>
        {rows.map(([k, x, y]) => {
          const m = Math.max(1, x, y);
          return (
            <li key={k}>
              <div className="cmp-k"><b className={x > y ? 'w' : ''}>{fmt(x)}</b><span>{k}</span><b className={y > x ? 'w' : ''}>{fmt(y)}</b></div>
              <div className="cmp-bars"><i style={{ width: `${(x / m) * 100}%` }} className={x >= y ? 'w' : ''} /><i style={{ width: `${(y / m) * 100}%` }} className={y >= x ? 'w' : ''} /></div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Studio ---------- */

export default function ShareStudio({ s, onBack, onReplay, onClose }) {
  const [style, setStyle] = useState(0);
  const [accent, setAccent] = useState(ACCENTS[0].c);
  const [heat, setHeat] = useState(0);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [compare, setCompare] = useState(null); // { mode, b }
  const [askFriend, setAskFriend] = useState(false);
  const [friend, setFriend] = useState('');
  const track = useRef(null);
  const cardRefs = useRef([]);

  const onScroll = () => {
    const el = track.current;
    setStyle(Math.round(el.scrollLeft / el.clientWidth));
  };
  const goStyle = (i) => track.current.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' });

  const flash = (t) => { setNote(t); setTimeout(() => setNote(''), 2500); };
  const shareUrl = () => `${location.origin}/?u=${s.user.login}&y=${s.year}`;
  const fileName = `git-wrapped-${s.user.login}-${s.year}-${STYLES[style].toLowerCase()}.png`;

  async function render() {
    const node = cardRefs.current[style];
    return toPng(node, { pixelRatio: 3, cacheBust: true });
  }

  async function save() {
    setBusy(true);
    try {
      const url = await render();
      const a = document.createElement('a');
      a.href = url; a.download = fileName; a.click();
      flash('Image saved');
    } catch { flash('Could not create the image. Try again.'); }
    finally { setBusy(false); }
  }

  async function share() {
    setBusy(true);
    try {
      const blob = await (await fetch(await render())).blob();
      const file = new File([blob], fileName, { type: 'image/png' });
      const text = `My ${s.year} in code`;
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text, url: shareUrl() });
      else if (navigator.share) await navigator.share({ text, url: shareUrl() });
      else { await navigator.clipboard.writeText(shareUrl()); flash('Link copied'); }
    } catch (e) {
      if (e?.name !== 'AbortError') { await navigator.clipboard.writeText(shareUrl()).catch(() => {}); flash('Link copied'); }
    } finally { setBusy(false); }
  }

  async function load(login, year, mode) {
    setBusy(true);
    try {
      const data = await getStats(login, year, { featured: true }).catch((e) => {
        throw new Error(e.status === 404 ? `No GitHub user called "${login}".` : e.message);
      });
      setCompare({ mode, b: data });
      setAskFriend(false);
    } catch (e) { flash(e.message || 'GitHub did not respond. Try again.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="studio" style={{ '--acc': accent }}>
      <div className="st-top">
        <button onClick={onBack}>← Back</button>
        <span>Swipe for styles</span>
        <button className="st-x" onClick={onClose} aria-label="Close story">×</button>
      </div>

      <div className="st-track" ref={track} onScroll={onScroll} style={HEATS[heat].vars}>
        {STYLES.map((name, i) => {
          const Card = CARDS[name];
          return (
            <div className="st-slide" key={name}>
              <div className="st-card" ref={(el) => { cardRefs.current[i] = el; }}><Card s={s} /></div>
            </div>
          );
        })}
      </div>

      <div className="st-dots" role="tablist" aria-label="Card style">
        {STYLES.map((n, i) => <button key={n} role="tab" aria-selected={i === style} aria-label={n} className={i === style ? 'on' : ''} onClick={() => goStyle(i)} />)}
      </div>
      <p className="st-name">{STYLES[style]}</p>

      <div className="st-swatches" role="radiogroup" aria-label="Accent colour">
        {ACCENTS.map((a) => (
          <button key={a.c} role="radio" aria-checked={accent === a.c} aria-label={a.name} title={a.name}
            className={accent === a.c ? 'on' : ''} style={{ background: a.c }} onClick={() => setAccent(a.c)} />
        ))}
      </div>
      <div className="st-swatches heat" role="radiogroup" aria-label="Contribution grid colour">
        {HEATS.map((h, i) => (
          <button key={h.name} role="radio" aria-checked={heat === i} aria-label={h.name} title={h.name}
            className={heat === i ? 'on' : ''} style={{ background: h.swatch }} onClick={() => setHeat(i)} />
        ))}
      </div>

      <div className="st-actions">
        <button className="st-share" onClick={share} disabled={busy}>Share</button>
        <button className="st-save" onClick={save} disabled={busy}>Save image</button>
      </div>
      <p className="st-note" role="status">{note}</p>

      <div className="st-links">
        <button onClick={onReplay}>↺ Replay</button>
        {s.year > 2015 && <button onClick={() => load(s.user.login, s.year - 1, 'year')} disabled={busy}>You vs {s.year - 1}</button>}
        <button onClick={() => setAskFriend(true)}>Vs a friend →</button>
      </div>

      {askFriend && (
        <form className="st-friend" onSubmit={(e) => { e.preventDefault(); if (friend.trim()) load(friend.trim().replace(/^@/, ''), s.year, 'friend'); }}>
          <label htmlFor="friend">Compare with a friend</label>
          <div>
            <input id="friend" autoFocus value={friend} onChange={(e) => setFriend(e.target.value)} placeholder="their-username" autoComplete="off" spellCheck="false" />
            <button type="submit" disabled={busy}>{busy ? '…' : 'Compare'}</button>
          </div>
          <button type="button" className="st-cancel" onClick={() => setAskFriend(false)}>Cancel</button>
        </form>
      )}

      {compare && <Compare a={s} b={compare.b} mode={compare.mode} onClose={() => setCompare(null)} />}
    </div>
  );
}
