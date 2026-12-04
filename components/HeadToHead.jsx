'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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

  const [copied, setCopied] = useState(false);
  const [sheet, setSheet] = useState(false);

  // A shared link (/?vs=alice,bob#compare) replays that match on arrival.
  useEffect(() => {
    const vs = new URLSearchParams(location.search).get('vs');
    const [x, y] = (vs || '').split(',').map((v) => v.trim()).filter((v) => /^[a-zA-Z0-9-]{1,39}$/.test(v));
    if (!x || !y) return;
    setA(x); setB(y);
    run(x, y);
    document.getElementById('compare')?.scrollIntoView({ behavior: 'smooth' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function compare(e) {
    e.preventDefault();
    run(a, b);
  }

  async function run(p, q) {
    const [x, y] = [p, q].map((v) => v.trim().replace(/^@/, ''));
    if (!x || !y) return setErr('Enter both usernames to start the match.');
    if (x.toLowerCase() === y.toLowerCase()) return setErr('Pick two different people.');
    setBusy(true); setErr('');
    try {
      const [sa, sb] = await Promise.all([load(x), load(y)]);
      setRes({ a: sa, b: sb });
      window.minilytics?.('goal', 'compare_done');
      setCopied(false);
    } catch (e2) { setErr(e2.message); setRes(null); }
    finally { setBusy(false); }
  }

  let winsA = 0, winsB = 0;
  if (res) ROWS.forEach(([, f]) => { const x = f(res.a), y = f(res.b); if (x > y) winsA++; else if (y > x) winsB++; });
  const verdict = !res ? null
    : winsA === winsB ? "It's a draw."
    : `@${(winsA > winsB ? res.a : res.b).user.login} takes it, ${Math.max(winsA, winsB)}–${Math.min(winsA, winsB)}`;

  const shareUrl = () => `${location.origin}/?vs=${res.a.user.login},${res.b.user.login}#compare`;
  const shareText = () => `${verdict === "It's a draw." ? `@${res.a.user.login} vs @${res.b.user.login}: it's a draw!` : verdict} on GitHub in ${YEAR}. Who wins your matchup?`;

  const cardUrl = () => `/api/vs?a=${res.a.user.login}&b=${res.b.user.login}&year=${YEAR}`;
  async function copy() {
    try { await navigator.clipboard.writeText(shareUrl()); setCopied(true); setTimeout(() => setCopied(false), 2000); window.minilytics?.('goal', 'copy_link', { from: 'compare' }); } catch { /* clipboard blocked */ }
  }
  const enc = encodeURIComponent;
  const links = () => [
    ['X', `https://x.com/intent/post?text=${enc(shareText())}&url=${enc(shareUrl())}`],
    ['WhatsApp', `https://wa.me/?text=${enc(`${shareText()} ${shareUrl()}`)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(shareUrl())}`],
    ['Telegram', `https://t.me/share/url?url=${enc(shareUrl())}&text=${enc(shareText())}`],
  ];
  async function download() {
    const blob = await fetch(cardUrl()).then((r) => r.blob());
    const a2 = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${res.a.user.login}-vs-${res.b.user.login}-${YEAR}.png` });
    a2.click(); setTimeout(() => URL.revokeObjectURL(a2.href), 1000);
    window.minilytics?.('goal', 'download_card', { from: 'compare' });
  }
  // Phones: share the card image itself (Instagram, WhatsApp status...) where the browser allows files.
  async function shareImage() {
    try {
      const blob = await fetch(cardUrl()).then((r) => r.blob());
      const file = new File([blob], `${res.a.user.login}-vs-${res.b.user.login}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${shareText()} ${shareUrl()}` }); window.minilytics?.('goal', 'share_image', { from: 'compare' }); }
      else download();
    } catch { /* cancelled */ }
  }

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
          <button type="submit" data-ml-goal="compare_click" disabled={busy}>{busy ? 'Comparing…' : res ? 'Rematch' : 'Compare'}</button>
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
            <div className="h2h-share">
              <button type="button" className="h2h-sbtn main" onClick={() => setSheet(true)}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Share result
              </button>
            </div>
          </div>
        )}
      </div>
      {sheet && res && createPortal(
        <div className="vs-sheet" onClick={() => setSheet(false)}>
          <div className="vs-box" role="dialog" aria-modal="true" aria-label="Share result" onClick={(e) => e.stopPropagation()}>
            <div className="vs-head">
              <b>Share the result</b>
              <button type="button" className="vs-x" onClick={() => setSheet(false)} aria-label="Close" autoFocus>×</button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="vs-card" src={cardUrl()} alt={`@${res.a.user.login} vs @${res.b.user.login}: ${verdict}`} width={1200} height={630} />
            <div className="vs-acts">
              <button type="button" className="vs-btn main" onClick={shareImage}>Share image</button>
              <button type="button" className="vs-btn" onClick={download}>Download PNG</button>
              <button type="button" className="vs-btn" onClick={copy}>{copied ? 'Link copied ✓' : 'Copy link'}</button>
            </div>
            <p className="vs-label">Post the link</p>
            <div className="vs-links">
              {links().map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name}</a>)}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
