import ThemeToggle from '@/components/ThemeToggle';
import Footer from '@/components/Footer';
import Featured from '@/components/Featured';

export const metadata = {
  title: 'All templates · Git Wrapped',
  description: 'Every Git Wrapped card template, made from public GitHub data of well-known developers.',
  alternates: { canonical: '/examples' },
  openGraph: { title: 'All templates · Git Wrapped', url: '/examples' },
};

const YEAR = new Date().getFullYear();

export default function ExamplesPage() {
  return (
    <>
      <div className="dx" id="top">
        <header className="dx-wrap dx-nav">
          <a className="dx-brand" href="/">
            <span className="dx-logo" aria-hidden="true">
              <svg viewBox="0 0 40 40" width="58%" height="58%" aria-hidden="true">
                <path d="M14 9 4 20l10 11M26 9l10 11-10 11" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            Git Wrapped <small>{YEAR}</small>
          </a>
          <nav className="dx-links">
            <a href="/leaderboard">Leaderboard</a>
            <a href="/wall">Live wall</a>
            <a href="/#compare">Head to head</a>
            <a href="/sponsor">Sponsor</a>
          </nav>
          <div className="dx-navr">
            <ThemeToggle />
            <a className="dx-ghbtn" href="/"><span aria-hidden="true">←</span>Back to Wrapped</a>
          </div>
        </header>
        <main>
          <Featured all />
        </main>
      </div>
      <Footer />
    </>
  );
}
