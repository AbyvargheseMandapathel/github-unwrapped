import Hero from '@/components/Hero';
import Wall from '@/components/Wall';
import Featured from '@/components/Featured';
import HeadToHead from '@/components/HeadToHead';
import Footer from '@/components/Footer';
import Sponsors, { AnnouncementBar } from '@/components/Sponsors';

// A shared story link (/?u=octocat&y=2026) gets that person's stats as its preview image.
export async function generateMetadata({ searchParams }) {
  const q = await searchParams;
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
      </main>
      <Footer />
    </>
  );
}
