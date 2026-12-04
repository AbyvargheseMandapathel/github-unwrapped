const REPO = 'https://github.com/AbyvargheseMandapathel/github-unwrapped';
const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="ft" id="sponsor">
      <div className="dx-wrap">
        <div className="ft-sponsor">
          <span className="ft-label">Supported by</span>
          <a className="ft-slot" href={`${REPO}/issues/new?title=Sponsorship`} target="_blank" rel="noopener noreferrer">Your logo here</a>
          <a className="ft-cta" href={`${REPO}/issues/new?title=Sponsorship`} target="_blank" rel="noopener noreferrer">Sponsor the stories →</a>
        </div>

        <div className="ft-bottom">
          <span>© {YEAR} Git Wrapped</span>
          <nav aria-label="Footer">
            <a href={`${REPO}/issues/new?labels=enhancement&title=Feature%20request%3A%20`} target="_blank" rel="noopener noreferrer">Request a feature</a>
            <a href={REPO} target="_blank" rel="noopener noreferrer">Source code</a>
            <a href="#sponsor">Sponsor</a>
            <a href={`/?y=${YEAR - 1}`}>{YEAR - 1} edition</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
