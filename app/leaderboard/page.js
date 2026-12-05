import ThemeToggle from '@/components/ThemeToggle';
import Footer from '@/components/Footer';
import Leaderboard from '@/components/Leaderboard';

export const metadata = {
  title: 'Leaderboard · Git Wrapped',
  description: 'Top GitHub builders ranked by contributions, commits, and longest streak.',
  alternates: { canonical: '/leaderboard' },
  openGraph: { title: 'Leaderboard · Git Wrapped', url: '/leaderboard' },
};

const YEAR = new Date().getFullYear();

export default function LeaderboardPage() {
  return (
    <>
      <div className="dx" id="top">
        <header className="dx-wrap dx-nav" style={{ position: 'relative', zIndex: 2 }}>
          <a className="dx-brand" href="/">
            <span className="dx-logo" aria-hidden="true">
              <svg viewBox="0 0 40 40" width="58%" height="58%" aria-hidden="true">
                <path d="M14 9 4 20l10 11M26 9l10 11-10 11" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            Git Wrapped <small>{YEAR}</small>
          </a>
          <nav className="dx-links">
            <a href="/wall">Wall</a>
            <a href="/examples">Examples</a>
            <a href="/sponsor">Sponsor</a>
          </nav>
          <div className="dx-navr">
            <ThemeToggle />
            <a className="dx-ghbtn" href="/"><span aria-hidden="true">←</span>Back to Wrapped</a>
          </div>
        </header>
        <main>
          <Leaderboard full />
        </main>
      </div>
      <Footer />
    </>
  );
}
