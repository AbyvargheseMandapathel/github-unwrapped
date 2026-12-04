import Hero from '@/components/Hero';
import Wall from '@/components/Wall';
import Featured from '@/components/Featured';
import HeadToHead from '@/components/HeadToHead';
import Footer from '@/components/Footer';
import Sponsors from '@/components/Sponsors';

export default function Page() {
  return (
    <>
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
