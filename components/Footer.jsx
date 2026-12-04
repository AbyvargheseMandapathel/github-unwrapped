const REPO = 'https://github.com/AbyvargheseMandapathel/github-unwrapped';
const YEAR = new Date().getFullYear();
const ext = { target: '_blank', rel: 'noopener noreferrer' };

export default function Footer() {
  return (
    <footer className="ft">
      <div className="dx-wrap">
        <div className="ft-cta">
          <h2>Your year<br />is <span>waiting.</span></h2>
          <a className="ft-btn" href="#u">Wrap my {YEAR}</a>
        </div>

        <div className="ft-grid">
          <div className="ft-brand">
            <p className="ft-logo"><span>&lt;/&gt;</span>Git Wrapped</p>
            <p className="ft-tag">Your GitHub year, replayed as a story. Free, open source and built only on public data.</p>
            <div className="ft-sponsor" id="sponsor">
              <span>Supported by</span>
              <a href={`${REPO}/issues/new?title=Sponsorship`} {...ext}>Your logo here</a>
            </div>
          </div>

          <nav className="ft-col" aria-label="Explore">
            <h3>Explore</h3>
            <a href="#wall">Live wall</a>
            <a href="#examples">Examples</a>
            <a href="#compare">Head to head</a>
          </nav>
          <nav className="ft-col" aria-label="Project">
            <h3>Project</h3>
            <a href={REPO} {...ext}>Source code</a>
            <a href={`${REPO}/issues/new?labels=enhancement&title=Feature%20request%3A%20`} {...ext}>Request a feature</a>
            <a href={`${REPO}/issues/new?labels=bug&title=Bug%3A%20`} {...ext}>Report a bug</a>
            <a href={`${REPO}/issues/new?title=Sponsorship`} {...ext}>Sponsor the stories</a>
          </nav>
          <nav className="ft-col" aria-label="Editions">
            <h3>Editions</h3>
            <a href="/">{YEAR} edition</a>
            <a href={`/?y=${YEAR - 1}`}>{YEAR - 1} edition</a>
            <a href={`/?y=${YEAR - 2}`}>{YEAR - 2} edition</a>
          </nav>
        </div>

        <div className="ft-bottom">
          <span>© {YEAR} Git Wrapped. Not affiliated with GitHub.</span>
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
