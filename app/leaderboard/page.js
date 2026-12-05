import ThemeToggle from '@/components/ThemeToggle';
import Footer from '@/components/Footer';
import Leaderboard from '@/components/Leaderboard';
import { getBoard } from '@/lib/leaderboard';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: `GitHub Wrapped ${new Date().getFullYear()} leaderboard`,
  description: 'The top developers of the year by Git Wrapped score: one number out of 100 for active days, streaks, contributions and collaboration.',
  alternates: { canonical: '/leaderboard' },
  openGraph: { title: 'Leaderboard · Git Wrapped', url: '/leaderboard' },
};

const YEAR = new Date().getFullYear();

export default async function LeaderboardPage() {
  let board = { year: YEAR, count: 0, rows: [], me: null };
  try { board = await getBoard(YEAR); } catch (e) { console.error('Leaderboard read failed:', e.message); }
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
            <a href="/wall">Live wall</a>
            <a href="/examples">Examples</a>
            <a href="/#compare">Head to head</a>
          </nav>
          <div className="dx-navr">
            <ThemeToggle />
            <a className="dx-ghbtn" href="/"><span aria-hidden="true">←</span>Get your score</a>
          </div>
        </header>
        <main>
          <Leaderboard initial={board} full />
        </main>
      </div>
      <Footer />
    </>
  );
}
