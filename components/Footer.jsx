import { liveSponsors } from '@/lib/slots';

const REPO = 'https://github.com/AbyvargheseMandapathel/githubwrapped';
const YEAR = new Date().getFullYear();
const ext = { target: '_blank', rel: 'noopener noreferrer' };

export default async function Footer() {
  const SPONSORS = await liveSponsors();
  return (
    <footer className="ft ftm">
      <div className="dx-wrap">
        <div className="ftm-top">
          <a className="ft-logo" href="/"><span><svg viewBox="0 0 40 40" width="58%" height="58%" aria-hidden="true"><path d="M14 9 4 20l10 11M26 9l10 11-10 11" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>Git Wrapped</a>
          <nav className="ftm-links" aria-label="Footer">
            <a href="/#wall">Wall</a>
            <a href="/leaderboard">Leaderboard</a>
            <a href="/#examples">Examples</a>
            <a href="/#compare">Head to head</a>
            <a href="/sponsor">Sponsor</a>
            <a href={REPO} {...ext}>GitHub</a>
            <a href={`${REPO}/issues/new?labels=bug&title=Bug%3A%20`} {...ext}>Report a bug</a>
          </nav>
        </div>

        <div className="ft-band" id="sponsor">
          <span className="ft-band-label">Sponsored by</span>
          <div className="ft-band-logos">
            {SPONSORS.length === 0 && <a href="/sponsor" className="ft-band-empty">Your brand here</a>}
            {SPONSORS.map((sp) => (
              <a key={sp.n} href={sp.url} target="_blank" rel="noopener noreferrer sponsored" title={sp.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {sp.logo ? <img src={sp.logo} alt={sp.name} /> : sp.name}
              </a>
            ))}
          </div>
          <a className="ft-band-cta" href="/sponsor" data-ml-goal="sponsor_cta">Become a sponsor →</a>
        </div>

        <div className="ft-bottom">
          <span>© {YEAR} Git Wrapped · Not affiliated with GitHub.</span>
          <span className="ftm-eds"><a href={`/?y=${YEAR - 1}`}>{YEAR - 1}</a> · <a href={`/?y=${YEAR - 2}`}>{YEAR - 2}</a> · <a href="#top">Top ↑</a></span>
        </div>
      </div>
    </footer>
  );
}
