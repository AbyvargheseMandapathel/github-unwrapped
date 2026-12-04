const REPO = 'https://github.com/AbyvargheseMandapathel/github-unwrapped';
const ASK = `${REPO}/issues/new?title=Sponsorship`;

// Add real sponsors here: { name, logo: '/sponsors/name.svg', url }. Empty slots fill the rest.
export const SPONSORS = [];
const SLOTS = 4;

export default function Sponsors() {
  const open = Math.max(0, SLOTS - SPONSORS.length);
  return (
    <section className="sp" aria-label="Sponsors">
      <div className="dx-wrap sp-row">
        <p className="sp-label">Supported by</p>
        <div className="sp-cards">
          {SPONSORS.map((s) => (
            <a key={s.name} className="sp-card real" href={s.url} target="_blank" rel="noopener noreferrer sponsored">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.logo} alt={s.name} />
            </a>
          ))}
          {Array.from({ length: open }, (_, i) => (
            <a key={i} className="sp-card" href={ASK} target="_blank" rel="noopener noreferrer">
              <span className="sp-plus">+</span>Your logo here
            </a>
          ))}
        </div>
        <a className="sp-cta" href={ASK} target="_blank" rel="noopener noreferrer">Become a sponsor →</a>
      </div>
    </section>
  );
}

/** Thin bar above the nav that names the sponsors, or asks for one while there are none. */
export function AnnouncementBar() {
  const names = SPONSORS.map((s) => (
    <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer sponsored">{s.name}</a>
  ));
  return (
    <div className="ab" role="region" aria-label="Announcement">
      <div className="dx-wrap ab-row">
        <span className="ab-tag">Sponsors</span>
        {names.length
          ? <p>Git Wrapped {new Date().getFullYear()} is made possible by {names.reduce((acc, n, i) => (i === 0 ? [n] : [...acc, i === names.length - 1 ? ' and ' : ', ', n]), [])}.</p>
          : <p>Git Wrapped is free and open source. Put your brand in front of every developer who unwraps.</p>}
        <a className="ab-cta" href={ASK} target="_blank" rel="noopener noreferrer">Become a sponsor →</a>
      </div>
    </div>
  );
}
