import ThemeToggle from '@/components/ThemeToggle';
import Footer from '@/components/Footer';
import Wall from '@/components/Wall';
import PrismaticBurst from '@/components/PrismaticBurst';

export const metadata = {
  title: `Live Wall: developers unwrapping ${new Date().getFullYear()}`,
  description: 'A real-time wall of developers looking back on their year in code. Click anyone to see their card.',
  alternates: { canonical: '/wall' },
  openGraph: { title: 'Live Wall · Git Wrapped', url: '/wall' },
};

const YEAR = new Date().getFullYear();

export default function WallPage() {
  return (
    <>
      <div className="dx" id="top">
        <PrismaticBurst
          colors={['#A855F7', '#7C3AED', '#6366F1']}
          animationType="rotate3d"
          intensity={2}
          speed={0.5}
          zoom={1}
          rayWidth={1}
          twist={0}
          mouseInteraction={false}
          clickBurst={false}
          intro
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}
        />
        <header className="dx-wrap dx-nav" style={{ position: 'relative', zIndex: 1 }}>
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
            <a href="/#examples">Examples</a>
            <a href="/#compare">Head to head</a>
            <a href="/sponsor">Sponsor</a>
          </nav>
          <div className="dx-navr">
            <ThemeToggle />
            <a className="dx-ghbtn" href="/"><span aria-hidden="true">←</span>Back to Wrapped</a>
          </div>
        </header>
        <main>
          <Wall grid />
        </main>
      </div>
      <Footer />
    </>
  );
}
