'use client';
import { useEffect, useState } from 'react';
import { ACCENTS, CARDS, STYLES } from './cards';
import { getMany } from './data';

// Well-known developers with public activity. Each gets a different style and colour.
const PROFILES = [
  { login: 'torvalds', style: 'Collage', accent: 0 },
  { login: 'sindresorhus', style: 'Album', accent: 3 },
  { login: 'gaearon', style: 'Collage', accent: 3 },
  { login: 'yyx990803', style: 'Receipt', accent: 1 },
  { login: 'antfu', style: 'Zine', accent: 4 },
  { login: 'karpathy', style: 'Orbit', accent: 2, home: false }, // only on /examples
  { login: 'rauchg', style: 'Poster', accent: 0 },
];
const YEAR = new Date().getFullYear();

export default function Featured({ all = false }) {
  const [cards, setCards] = useState(() => PROFILES.map((p) => ({ ...p, s: null, failed: false })));
  const KEY = `wrapped:featured:${YEAR}`;

  useEffect(() => {
    // Show the copy saved on this device right away (kept for a day), then refresh it.
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* ignore */ }
    if (saved?.data) setCards((cs) => cs.map((c) => (saved.data[c.login] ? { ...c, s: saved.data[c.login] } : c)));
    if (saved && Date.now() - saved.at < 24 * 60 * 60 * 1000 && PROFILES.every((p) => saved.data?.[p.login])) return;

    // All six profiles in one request.
    getMany(PROFILES.map((p) => p.login), YEAR)
      .then((r) => {
        const data = {};
        PROFILES.forEach((p) => { if (!(r[p.login] instanceof Error)) data[p.login] = r[p.login]; });
        try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* storage full */ }
        setCards((cs) => cs.map((c) => (data[c.login] ? { ...c, s: data[c.login], failed: false } : c.s ? c : { ...c, failed: true })));
      })
      .catch(() => setCards((cs) => cs.map((c) => (c.s ? c : { ...c, failed: true }))));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // On the home page the hero opens the story; elsewhere go to the home page with the shared-link URL.
  const open = (login) => (all
    ? (window.location.href = `/?u=${encodeURIComponent(login)}&y=${YEAR}`)
    : window.dispatchEvent(new CustomEvent('wrapped:open', { detail: { login, year: YEAR, featured: true } })));
  const visible = cards.filter((c) => !c.failed && (all || c.home !== false));

  return (
    <section className="fp" id="examples">
      <div className="dx-wrap">
        <div className="fp-head">
          <div>
            <p className="fp-eyebrow"><i />Examples</p>
            <h2 className="fp-h">{all ? 'All examples' : 'Featured profiles'}</h2>
          </div>
          <p className="fp-desc">Their {YEAR} cards in {STYLES.length} styles and {ACCENTS.length} colours, made from public GitHub data. Tap one to watch the full story.</p>
        </div>

        <div className="fp-grid">
          {visible.map((c, i) => {
            const Card = CARDS[c.style];
            const accent = ACCENTS[c.accent];
            return (
              <button key={c.login} type="button" className="fp-item" style={{ '--acc': accent.c, '--d': `${i * 70}ms` }}
                onClick={() => c.s && open(c.login)} disabled={!c.s} aria-label={`Watch @${c.login}'s ${YEAR} story`}>
                <div className="fp-card">
                  {c.s ? <Card s={c.s} /> : <div className="fp-skel" />}
                </div>
                <div className="fp-cap">
                  <span className="fp-who">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://github.com/${c.login}.png?size=56`} alt="" />
                    <span><b>@{c.login}</b><small>{c.style} · {accent.name}</small></span>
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
