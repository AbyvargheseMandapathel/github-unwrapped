'use client';
import { useEffect, useState } from 'react';

const YEAR = new Date().getFullYear();

// Days left in the year, worked out in the browser so the number is never stale.
function daysLeft() {
  const now = new Date();
  return Math.max(0, Math.ceil((new Date(now.getFullYear() + 1, 0, 1) - now) / 86400000));
}

export default function FooterCta() {
  const [user, setUser] = useState('');
  const [left, setLeft] = useState(null);
  useEffect(() => setLeft(daysLeft()), []);

  const go = (e) => {
    e.preventDefault();
    const login = user.trim().replace(/^@/, '');
    if (!login) return document.getElementById('u')?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.dispatchEvent(new CustomEvent('wrapped:open', { detail: { login, year: YEAR, featured: false } }));
  };

  return (
    <div className="fc">
      <div className="fc-grid" aria-hidden="true">
        {Array.from({ length: 84 }, (_, i) => <i key={i} style={{ '--o': ((i * 37) % 11) / 10 }} />)}
      </div>
      <div className="fc-copy">
        <p className="fc-eyebrow">{left === null ? `${YEAR} edition` : `${left} days left in ${YEAR}`}</p>
        <h2>Your year<br />is waiting.</h2>
        <p className="fc-sub">Commits, streaks, languages and your developer archetype, replayed as a story in about a minute.</p>
      </div>
      <form className="fc-form" onSubmit={go}>
        <label className="fc-input">
          <span>github.com/</span>
          <input value={user} onChange={(e) => setUser(e.target.value)} placeholder="username"
            aria-label="GitHub username" spellCheck="false" autoComplete="off" />
        </label>
        <button type="submit">Wrap my {YEAR} <b aria-hidden="true">→</b></button>
        <small>Free, no sign-in. Public data only.</small>
      </form>
    </div>
  );
}
