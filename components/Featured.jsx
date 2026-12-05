'use client';
import { useEffect, useState } from 'react';
import { ACCENTS, CARDS, STYLES } from './cards';
import { getMany } from './data';

// Well-known developers with public activity. Each gets a different style and colour.
const HOME_PROFILES = [
  { login: 'torvalds', style: 'Collage', accent: 0 },
  { login: 'antfu', style: 'Zine', accent: 4 },
  { login: 'rauchg', style: 'Poster', accent: null },
  { login: 'tj', style: 'Shipped', accent: null },
  { login: 'evanw', style: 'Bento', accent: null },
  { login: 'mrdoob', style: 'Sunset', accent: null },
  { login: 'shadcn', style: 'Cyber', accent: null },
  { login: 'Rich-Harris', style: 'Aurora', accent: null },
  { login: 'jaredpalmer', style: 'Arcade', accent: null },
];
const EXTRA_PROFILES = [
  { login: 'sindresorhus', style: 'Album', accent: 3 },
  { login: 'gaearon', style: 'Terminal', accent: 3 },
  { login: 'yyx990803', style: 'Receipt', accent: 1 },
  { login: 'karpathy', style: 'Orbit', accent: 2 },
];
const ALL_PROFILES = [...HOME_PROFILES, ...EXTRA_PROFILES];
const YEAR = new Date().getFullYear();

export default function Featured({ all = false }) {
  const profiles = all ? ALL_PROFILES : HOME_PROFILES;
  const [cards, setCards] = useState(() => profiles.map((p) => ({ ...p, s: null, failed: false })));
  const KEY = `wrapped:featured:${YEAR}`;

  useEffect(() => {
    // Show the copy saved on this device right away (kept for a day), then refresh it.
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* ignore */ }
    if (saved?.data) setCards((cs) => cs.map((c) => (saved.data[c.login] ? { ...c, s: saved.data[c.login] } : c)));
    if (saved && Date.now() - saved.at < 24 * 60 * 60 * 1000 && profiles.every((p) => saved.data?.[p.login])) return;

    // Fetch profiles in one batch request.
    getMany(profiles.map((p) => p.login), YEAR)
      .then((r) => {
        const data = { ...(saved?.data || {}) };
        profiles.forEach((p) => { if (!(r[p.login] instanceof Error)) data[p.login] = r[p.login]; });
        try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* storage full */ }
        setCards((cs) => cs.map((c) => (data[c.login] ? { ...c, s: data[c.login], failed: false } : c.s ? c : { ...c, failed: true })));
      })
      .catch(() => setCards((cs) => cs.map((c) => (c.s ? c : { ...c, failed: true }))));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (login) => {
    if (all) {
      window.location.href = `/?u=${encodeURIComponent(login)}&y=${YEAR}`;
      return;
    }
    window.dispatchEvent(new CustomEvent('wrapped:open', { detail: { login, year: YEAR, featured: true } }));
  };
  const visible = cards.filter((c) => !c.failed);

  return (
    <section className={`fp ${all ? 'fp-page' : ''}`} id="examples">
      <div className="dx-wrap">
        <div className="fp-head">
          <div>
            <p className="fp-eyebrow"><i />Examples</p>
            <h2 className="fp-h">{all ? 'All templates' : 'Featured profiles'}</h2>
          </div>
          <div className="fp-meta">
            <p className="fp-desc">Their {YEAR} cards in {STYLES.length} styles and {ACCENTS.length} colours, made from public GitHub data. Tap one to watch the full story.</p>
            {!all && <a className="fp-all" href="/examples">View all {STYLES.length} →</a>}
          </div>
        </div>

        <div className="fp-grid">
          {visible.map((c, i) => {
            const Card = CARDS[c.style];
            const accent = c.accent != null ? ACCENTS[c.accent] : null;
            return (
              <button key={c.login} type="button" className="fp-item" style={{ ...(accent ? { '--acc': accent.c } : {}), '--d': `${i * 70}ms` }}
                onClick={() => c.s && open(c.login)} disabled={!c.s} aria-label={`Watch @${c.login}'s ${YEAR} story`}>
                <div className="fp-card">
                  {c.s ? <Card s={c.s} /> : <div className="fp-skel" />}
                </div>
                <div className="fp-cap">
                  <span className="fp-who">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://github.com/${c.login}.png?size=56`} alt="" />
                    <span><b>@{c.login}</b><small>{c.style}{accent ? ` · ${accent.name}` : ''}</small></span>
                  </span>
                  <span className="fp-watch">Watch story</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
