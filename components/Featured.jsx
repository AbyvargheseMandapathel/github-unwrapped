'use client';
import { useEffect, useState } from 'react';
import { ACCENTS, CARDS, STYLES } from './cards';

// Well-known developers with public activity. Each gets a different style and colour.
const PROFILES = [
  { login: 'torvalds', style: 'Collage', accent: 0 },
  { login: 'sindresorhus', style: 'Album', accent: 3 },
  { login: 'gaearon', style: 'Collage', accent: 3 },
  { login: 'yyx990803', style: 'Receipt', accent: 1 },
  { login: 'antfu', style: 'Zine', accent: 4 },
  { login: 'karpathy', style: 'Orbit', accent: 2 },
];
const YEAR = new Date().getFullYear();

export default function Featured() {
  const [cards, setCards] = useState(() => PROFILES.map((p) => ({ ...p, s: null, failed: false })));

  useEffect(() => {
    PROFILES.forEach((p, i) => {
      fetch(`/api/stats?username=${p.login}&year=${YEAR}&featured=1`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((s) => setCards((cs) => cs.map((c, k) => (k === i ? { ...c, s } : c))))
        .catch(() => setCards((cs) => cs.map((c, k) => (k === i ? { ...c, failed: true } : c))));
    });
  }, []);

  const open = (login) => window.dispatchEvent(new CustomEvent('wrapped:open', { detail: { login, year: YEAR, featured: true } }));
  const visible = cards.filter((c) => !c.failed);

  return (
    <section className="fp" id="examples">
      <div className="dx-wrap">
        <div className="fp-head">
          <div>
            <p className="fp-eyebrow"><i />Examples</p>
            <h2 className="fp-h">Featured profiles</h2>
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
      </div>
    </section>
  );
}
