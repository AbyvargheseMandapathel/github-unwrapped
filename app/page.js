import Hero from '@/components/Hero';
import Wall from '@/components/Wall';
import Featured from '@/components/Featured';
import HeadToHead from '@/components/HeadToHead';
import Footer from '@/components/Footer';

export default function Page() {
  return (
    <>
      <Hero />
      <main>
        <Wall />
        <Featured />
        <HeadToHead />
      </main>
      <Footer />
    </>
  );
}
