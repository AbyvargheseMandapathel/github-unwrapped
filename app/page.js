import Hero from '@/components/Hero';
import Wall from '@/components/Wall';
import Featured from '@/components/Featured';

const STEPS = [
  ['The total', 'Every contribution, counted up.'],
  ['The breakdown', 'Commits, pull requests, issues and reviews.'],
  ['Every day', 'Your full grid, with your biggest day called out.'],
  ['Streaks', "Your longest run, and the one you're on now."],
  ['Your rhythm', 'Your strongest weekday and how much you worked weekends.'],
  ['Month by month', 'When you peaked and when you rested.'],
  ['Languages', 'Weighted by the commits you actually made.'],
  ['Top repos', 'Where you spent the year.'],
  ['Your archetype', 'The Machine, The Gatekeeper, The Weekend Warrior or another.'],
  ['Your card', 'Download it, or embed it in your README.'],
];

export default function Page() {
  return (
    <>
      <Hero />
      <Wall />
      <Featured />

      <main>
        <section className="block tint" id="inside">
          <div className="wrap">
            <h2>Ten moments from your year</h2>
            <p className="intro">Tap through them like a story. Every number comes from your public GitHub activity in the year you pick.</p>
            <ol className="steps">
              {STEPS.map(([title, text]) => (
                <li key={title}><b>{title}</b><span>{text}</span></li>
              ))}
            </ol>
          </div>
        </section>

        <section className="block" id="api">
          <div className="wrap apiwrap">
            <div>
              <h2>Use the data</h2>
              <p className="intro">The same numbers are available as JSON, and as an SVG card you can embed in any README.</p>
            </div>
            <pre>
              <span className="k">GET</span> /api/stats?username=octocat&amp;year=2026{'\n'}
              <span className="k">GET</span> /api/card.svg?username=octocat&amp;year=2026{'\n\n'}
              ![My 2026](https://your-host/api/card.svg?username=octocat)
            </pre>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap"><span>Uses public GitHub data only.</span><span>Open source, MIT license.</span></div>
      </footer>
    </>
  );
}
