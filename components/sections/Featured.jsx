'use client';
import { useEffect, useState } from 'react';
import { ACCENTS, CARDS } from '@/components/story/cards';
import { getMany } from '@/utils/api';

// Well-known developers with public activity. Only the card styles that render at the
// same height are used here, so every row of the grid lines up.
const HOME_PROFILES = [
  { login: 'mrdoob', style: 'Sunset', accent: null },
  { login: 'evanw', style: 'Bento', accent: null },
  { login: 'torvalds', style: 'Shipped', accent: null },
  { login: 'shadcn', style: 'Cyber', accent: null },
  { login: 'Rich-Harris', style: 'Aurora', accent: null },
  { login: 'jaredpalmer', style: 'Arcade', accent: null },
];
// More well-known developers for the examples page, in the same equal-height styles.
const EXTRA_PROFILES = [
  { login: 'tj', style: 'Shipped', accent: 2 },
  { login: 'gaearon', style: 'Bento', accent: 3 },
  { login: 'sindresorhus', style: 'Sunset', accent: 1 },
  { login: 'karpathy', style: 'Cyber', accent: 2 },
  { login: 'yyx990803', style: 'Aurora', accent: 3 },
  { login: 'antfu', style: 'Arcade', accent: 4 },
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
            <p className="fp-desc">Their {YEAR} cards in {profiles.length} styles, made from public GitHub data. Tap one to watch the full story.</p>
            {!all && <a className="fp-all" href="/examples">View all →</a>}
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
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.img ? <img className="fp-img" src={c.img} alt={`@${c.login}'s ${YEAR} card`} />
                    : c.s ? <Card s={c.s} /> : <div className="fp-skel" />}
                </div>
                <div className="fp-cap">
                  <span className="fp-who">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://github.com/${c.login}.png?size=56`} alt="" width={38} height={38} loading="lazy" decoding="async" />
                    <span><b>@{c.login}</b><small>{c.style}{accent ? ` · ${accent.name}` : ''}</small></span>
                  </span>
                  <span className="fp-watch">Watch story</span>
                </div>
              </button>
            );
          })}
        </div>
        {!all && <p className="fp-more"><a href="/examples">See all examples →</a></p>}
      </div>
    </section>
  );
}
