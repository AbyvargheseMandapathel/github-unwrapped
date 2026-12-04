const REPO = 'https://github.com/AbyvargheseMandapathel/github-unwrapped';
const ASK = '/sponsor';

// Add real sponsors here: { name, logo: '/sponsors/name.svg', url }. Empty slots fill the rest.
// PLACEHOLDERS: replace with real sponsors before launch.
export const SPONSORS = [
  { name: 'Sponsor One', url: 'https://example.com' },
  { name: 'Sponsor Two', url: 'https://example.com' },
  { name: 'Sponsor Three', url: 'https://example.com' },
];
const SLOTS = 10; // cells in the sponsor grid (5 x 2)

// One sponsor per story slide (01 Total … 08 Repos). null = open slot that links to /sponsor.
// Shape: { name, url, tagline?, logo? }
export const STORY_SPONSORS = [null, null, null, null, null, null, null, null];

export default function Sponsors() {
  const open = Math.max(0, SLOTS - SPONSORS.length);
  return (
    <section className="sp" aria-label="Sponsors">
      <div className="dx-wrap">
        <p className="sp-intro">
          Git Wrapped is supported by these incredible partners and sponsors.<br />
          <a href={ASK}>Advertise with us</a>
        </p>
        <div className="sp-grid">
          {SPONSORS.map((s) => (
            <a key={s.name} className="sp-cell" href={s.url} target="_blank" rel="noopener noreferrer sponsored" title={s.name}>
              {s.logo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={s.logo} alt={s.name} />
                : <span className="sp-word">{s.name}</span>}
            </a>
          ))}
          {Array.from({ length: open }, (_, i) => (
            <a key={`o${i}`} className="sp-cell sp-open" href={ASK}><span>+</span>Your logo</a>
          ))}
        </div>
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
        {names.length ? (
          <p className="ab-text">
            {/* Wide screens: one sentence. Small screens: the names scroll as a ticker. */}
            <span className="ab-full">Git Wrapped {new Date().getFullYear()} is made possible by {names.reduce((acc, n, i) => (i === 0 ? [n] : [...acc, i === names.length - 1 ? ' and ' : ', ', n]), [])}.</span>
            <span className="ab-tick" aria-hidden="true">
              <span>{[...SPONSORS, ...SPONSORS].map((sp, i) => <a key={i} href={sp.url} tabIndex={-1} target="_blank" rel="noopener noreferrer sponsored">{sp.name}</a>)}</span>
            </span>
          </p>
        ) : <p className="ab-text"><span className="ab-full">Git Wrapped is free and open source. Put your brand in front of every developer who unwraps.</span></p>}
        <a className="ab-cta" href={ASK}><span className="ab-long">Become a sponsor</span><span className="ab-short">Sponsor</span> →</a>
      </div>
    </div>
  );
}
