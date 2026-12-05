import Hero from '@/components/Hero';
import Wall from '@/components/Wall';
import Featured from '@/components/Featured';
import HeadToHead from '@/components/HeadToHead';
import Leaderboard from '@/components/Leaderboard';
import GeoVisitors from '@/components/GeoVisitors';
import Footer from '@/components/Footer';
import Sponsors, { AnnouncementBar } from '@/components/Sponsors';

// A shared story link (/?u=octocat&y=2026) gets that person's stats as its preview image.
export async function generateMetadata({ searchParams }) {
  const q = await searchParams;
  // A shared head-to-head link: /?vs=alice,bob
  const vs = typeof q?.vs === 'string' ? q.vs.split(',').filter((v) => /^[a-zA-Z0-9-]{1,39}$/.test(v)) : [];
  if (vs.length === 2) {
    return {
      title: `@${vs[0]} vs @${vs[1]}: GitHub head to head`,
      description: `Who had the bigger ${new Date().getFullYear()} on GitHub? @${vs[0]} and @${vs[1]} go six rounds: contributions, commits, streaks, active days, stars and pull requests.`,
      robots: { index: false },
      openGraph: { images: [{ url: `/api/vs?a=${vs[0]}&b=${vs[1]}`, width: 1200, height: 630 }] },
      twitter: { card: 'summary_large_image', images: [`/api/vs?a=${vs[0]}&b=${vs[1]}`] },
    };
  }
  const u = typeof q?.u === 'string' && /^[a-zA-Z0-9-]{1,39}$/.test(q.u) ? q.u : null;
  if (!u) return {};
  const y = /^\d{4}$/.test(q?.y || '') ? q.y : String(new Date().getFullYear());
  const image = `/api/og?username=${u}&year=${y}`;
  return {
    title: `@${u}'s ${y} on GitHub · Git Wrapped`,
    description: `See @${u}'s ${y} in code: contributions, streaks, languages and their developer archetype.`,
    openGraph: { images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', images: [image] },
  };
}

export default function Page() {
  return (
    <>
      <AnnouncementBar />
      <Hero />
      <Sponsors />
      <main>
        <Wall />
        <Featured />
        <HeadToHead />
        <Leaderboard />
        <GeoVisitors title="Visitors" />
      </main>
      <Footer />
    </>
  );
}
