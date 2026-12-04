import ThemeToggle from '@/components/ThemeToggle';
import Footer from '@/components/Footer';
import { getWall } from '@/lib/server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Sponsor Git Wrapped',
  description: 'Put your brand in front of every developer who replays their year on GitHub.',
};

const REPO = 'https://github.com/AbyvargheseMandapathel/github-unwrapped';
const YEAR = new Date().getFullYear();
const ask = (tier) => `${REPO}/issues/new?title=${encodeURIComponent(`Sponsorship: ${tier}`)}&body=${encodeURIComponent('Company:\nWebsite:\nTier:\nAnything else:\n')}`;
const fmt = (n) => n.toLocaleString('en-US');

// PLACEHOLDER PRICES: set real ones before launch.
const TIERS = [
  {
    name: 'Supporter', price: '$49', tone: 'paper',
    pitch: 'For indie makers and small tools.',
    perks: ['Name in the announcement bar', 'Link in the footer', 'Thank-you in the README'],
  },
  {
    name: 'Partner', price: '$199', tone: 'lime', hot: true,
    pitch: 'The best mix of reach and price.',
    perks: ['Everything in Supporter', 'Logo card in the sponsor strip', 'Logo in the README sponsor table', 'One launch-day post from the project'],
  },
  {
    name: 'Headline', price: '$499', tone: 'ink',
    pitch: 'One brand owns the season.',
    perks: ['Everything in Partner', 'First place in every placement', '“Made possible by” line, on its own', 'Only one Headline sponsor at a time'],
  },
];

const FAQ = [
  ['Who sees my brand?', 'Developers who open Git Wrapped to replay their GitHub year, plus everyone who clicks the links they share. Most visits cluster in December and January.'],
  ['Do you track visitors or sell data?', 'No. There are no ad trackers or cookies for sponsors. Your link is a plain link, so add your own UTM tags if you want to measure clicks.'],
  ['How long does a sponsorship run?', 'Month to month. Cancel any time, and your placement comes down at the end of the month.'],
  ['What do you need from me?', 'Your name, a link and, for Partner and above, an SVG logo that reads on both black and white.'],
  ['Can I sponsor for a single launch?', 'Yes. Open a request and say which dates you want; a one-off week is fine.'],
];

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
    </svg>
  );
}

export default function SponsorPage() {
  const wall = getWall();
  const stats = [
    [fmt(wall.count), 'developers have wrapped'],
    [fmt(wall.totals.contributions), 'contributions replayed'],
    [String(wall.lastHour), 'wrapped in the last hour'],
  ];

  return (
    <>
      <div className="dx spn">
        <header className="dx-wrap dx-nav">
          <a className="dx-brand" href="/">
            <span className="dx-logo" aria-hidden="true">&lt;/&gt;</span>
            Git Wrapped <small>{YEAR}</small>
          </a>
          <nav className="dx-links">
            <a href="#placements">Placements</a><a href="#tiers">Tiers</a><a href="#faq">FAQ</a>
          </nav>
          <div className="dx-navr">
            <ThemeToggle />
            <a className="dx-ghbtn" href="/"><span aria-hidden="true">←</span>Back to Wrapped</a>
          </div>
        </header>

        {/* Hero */}
        <section className="dx-wrap spn-hero">
          <p className="spn-eye"><i />Sponsorship · {YEAR} season</p>
          <h1>Be part of<br />every dev&apos;s <span>year.</span></h1>
          <p className="spn-lede">Git Wrapped turns a developer&apos;s GitHub year into a story they share. Sponsors sit right next to that moment, in front of an audience that builds things.</p>
          <div className="spn-ctas">
            <a className="spn-btn" href={ask('Partner')} target="_blank" rel="noopener noreferrer">Become a sponsor →</a>
            <a className="spn-ghost" href="#tiers">See the tiers</a>
          </div>
          <div className="spn-stats">
            {stats.map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}
            <div className="live"><b><i />Live</b><span>numbers from the wall, right now</span></div>
          </div>
        </section>
      </div>

      <main className="spn-main">
        {/* Placements */}
        <section className="dx-wrap spn-sec" id="placements">
          <div className="spn-head">
            <p className="spn-eye"><i />Where you show up</p>
            <h2>Three spots,<br />all above the fold.</h2>
          </div>
          <div className="spn-places">
            <article className="spn-place">
              <div className="spn-mock bar"><span className="tag">Sponsors</span><span>Made possible by <b>Your brand</b></span><span className="go">Sponsor →</span></div>
              <h3>Announcement bar</h3>
              <p>The lime strip at the very top of the page. It&apos;s the first thing every visitor sees.</p>
            </article>
            <article className="spn-place">
              <div className="spn-mock strip"><span className="lbl">Supported by</span><span className="logo">Your brand</span><span className="slot" /><span className="slot" /></div>
              <h3>Sponsor strip</h3>
              <p>Logo cards right under the hero, between the search box and the live wall.</p>
            </article>
            <article className="spn-place">
              <div className="spn-mock foot"><span className="lbl">Supported by</span><span className="logo">Your brand</span></div>
              <h3>Footer and README</h3>
              <p>A permanent spot in the footer and in the project README on GitHub.</p>
            </article>
          </div>
        </section>

        {/* Tiers */}
        <section className="dx-wrap spn-sec" id="tiers">
          <div className="spn-head">
            <p className="spn-eye"><i />Tiers</p>
            <h2>Pick your size.</h2>
            <p className="spn-sub">Monthly, cancel any time. Every tier keeps the project free and open source.</p>
          </div>
          <div className="spn-tiers">
            {TIERS.map((t) => (
              <article key={t.name} className={`spn-tier ${t.tone}`}>
                {t.hot && <span className="spn-hot">Most picked</span>}
                <h3>{t.name}</h3>
                <p className="spn-price"><b>{t.price}</b><span>/ month</span></p>
                <p className="spn-pitch">{t.pitch}</p>
                <ul>{t.perks.map((p) => <li key={p}>{p}</li>)}</ul>
                <a href={ask(t.name)} target="_blank" rel="noopener noreferrer">Choose {t.name} →</a>
              </article>
            ))}
          </div>
        </section>

        {/* Why */}
        <section className="dx-wrap spn-sec spn-why">
          {[
            ['01', 'A happy moment', 'People open Wrapped to celebrate their year. Your brand shows up while they are proud of their work.'],
            ['02', 'Builders only', 'The audience is developers: the people who pick tools, APIs and hosting for their teams.'],
            ['03', 'No trackers', 'No ad networks, no cookies, no dark patterns. Just a clean link that developers trust.'],
            ['04', 'Open source', 'Your support keeps the project free, and the code is public on GitHub for anyone to read.'],
          ].map(([n, h, p]) => (
            <div key={n}><b>{n}</b><h3>{h}</h3><p>{p}</p></div>
          ))}
        </section>

        {/* FAQ */}
        <section className="dx-wrap spn-sec" id="faq">
          <div className="spn-head">
            <p className="spn-eye"><i />FAQ</p>
            <h2>Questions, answered.</h2>
          </div>
          <div className="spn-faq">
            {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </section>

        {/* CTA */}
        <section className="dx-wrap">
          <div className="spn-cta">
            <div>
              <h2>Let&apos;s wrap {YEAR}<br />together.</h2>
              <p>Open a sponsorship request on GitHub. You&apos;ll get a reply within two working days.</p>
            </div>
            <a className="spn-btn dark" href={ask('Partner')} target="_blank" rel="noopener noreferrer"><GitHubIcon />Open a request</a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
