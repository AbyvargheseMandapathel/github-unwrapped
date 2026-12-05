'use client';
import { useEffect, useState } from 'react';
import OnlineNow from './OnlineNow';
import Story from './Story';
import ThemeToggle from './ThemeToggle';
import YearGrid from './YearGrid';
import LightTunnel from './LightTunnel';
import CurvedInput from './CurvedInput';
import { getStats, refreshWall, useWall } from './data';
import { fmt } from './util';

const NOW = new Date().getFullYear();
const YEARS = Array.from({ length: NOW - 2014 }, (_, i) => NOW - i);
const REPO = 'https://github.com/AbyvargheseMandapathel/githubwrapped';

const GitHubIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
  </svg>
);
const Bolt = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>;
const Gift = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v9h14v-9M12 8v13M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z" /></svg>;
const Share = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>;

export default function Hero() {
  const [user, setUser] = useState('');
  const [year, setYear] = useState(NOW);
  const [msg, setMsg] = useState({ text: '', err: false });
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState(null);
  const [mobile, setMobile] = useState(false);
  const wall = useWall();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 560px)');
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  async function unwrap(login, y, featured = false) {
    login = login.trim().replace(/^@/, '');
    if (!login) return;
    setMsg({ text: `Reading ${login}'s ${y} from GitHub…`, err: false });
    setBusy(true);
    try {
      if (!featured) setTimeout(refreshWall, 300); // show the "Unwrapping…" state
      const data = await getStats(login, y, { featured }).catch((e) => {
        throw new Error(
          e.status === 404 ? `There's no GitHub user called "${login}". Check the spelling and try again.` :
          e.status === 400 ? 'Usernames use only letters, numbers and dashes.' : e.message);
      });
      if (!featured) refreshWall();
      setMsg({ text: '', err: false });
      setStats(data);
      window.minilytics?.('goal', 'wrapped_generated', { year: y, featured: Boolean(featured) });
      history.replaceState(null, '', `/?u=${data.user.login}&y=${y}`);
    } catch (e) {
      setMsg({ text: e.message, err: true });
    } finally {
      setBusy(false);
    }
  }

  // Featured profile cards ask the hero to open their story.
  useEffect(() => {
    const onOpen = (e) => unwrap(e.detail.login, e.detail.year, e.detail.featured);
    window.addEventListener('wrapped:open', onOpen);
    return () => window.removeEventListener('wrapped:open', onOpen);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Open a shared link like /?u=octocat&y=2025 straight into the story.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const u = q.get('u');
    const y = YEARS.includes(Number(q.get('y'))) ? Number(q.get('y')) : NOW;
    setYear(y);
    if (!u) return; // e.g. /?y=2025 from the footer just preselects the year
    setUser(u);
    unwrap(u, y);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { setStats(null); history.replaceState(null, '', '/'); };

  return (
    <div className="dx" id="top">
      <LightTunnel
        cableColor="#ffffff"
        pulseColor="#ffffff"
        cableCount={56}
        pulseDensity={0.5}
        flowDirection="inward"
        mouseInteraction
        clickSurge
        opacity={0.45}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: -1 }}
      />
      <header className="dx-wrap dx-nav">
        <a className="dx-brand" href="/">
          <span className="dx-logo" aria-hidden="true"><svg viewBox="0 0 40 40" width="58%" height="58%" aria-hidden="true"><path d="M14 9 4 20l10 11M26 9l10 11-10 11" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          Git Wrapped <small>{NOW}</small>
        </a>
        <nav className="dx-links">
          <a href="#wall">Wall</a><a href="#examples">Examples</a>
        </nav>
        <div className="dx-navr">
          <ThemeToggle />
          <a className="dx-ghbtn" href={REPO} target="_blank" rel="noopener noreferrer"><GitHubIcon />Star on GitHub</a>
        </div>
      </header>

      <section className="dx-wrap dx-hero">
        <div className="dx-copy">
          <OnlineNow />
          <h1 className="dx-h1">
            Your {NOW}<br />
            <span className="dx-lime">dev <span className="dx-under">story.
              <svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 26c40-10 90-16 150-14s100 6 142 2M20 34c60-8 130-10 200-6" /></svg>
            </span></span>
          </h1>

          <p className="dx-lede">Turn your GitHub activity into a shareable {NOW} recap: commits, streaks, languages, projects and the kind of developer you were.</p>

          <div className="dx-curved-wrap">
            <CurvedInput
              value={user}
              onChange={setUser}
              onSubmit={(val) => !busy && unwrap(val, year)}
              type="text"
              placeholder={mobile ? 'GitHub username' : 'Enter your GitHub username'}
              buttonText={busy ? 'Generating…' : mobile ? 'Unwrap' : 'Generate my Wrapped'}
              theme="dark"
              width="100%"
              bend={mobile ? -18 : -36}
              height={mobile ? 60 : 74}
              cornerRadius={mobile ? 22 : 28}
              borderWidth={1.5}
              fontSize={mobile ? 14 : 16}
              backgroundColor="#101412"
              textColor="#F4F6F4"
              placeholderColor="#8B968F"
              borderColor="#2E4235"
              buttonColor="#39D353"
              buttonTextColor="#060A07"
              shadowColor="#39D353"
              shadowSize="lg"
              icon={
                <g transform="translate(-12 -12)">
                  <path
                    fill="#F4F6F4"
                    d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"
                  />
                </g>
              }
            />
            <label className="dx-year-pill">
              <span>Year</span>
              <select aria-label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
          </div>
          <p className={`dx-msg ${msg.err ? 'err' : ''}`} role="status">{msg.text}</p>

          <ul className="dx-feats">
            <li><Bolt />Takes a few seconds</li>
            <li><Gift />Free</li>
            <li><Share />Shareable card</li>
          </ul>

          {wall?.count > 0 && (
            <a className="dx-proof" href="#wall">
              <span className="dx-faces">
                {wall.latest.slice(0, 4).map((u) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={u.login} src={`${u.avatarUrl}${u.avatarUrl.includes('?') ? '&' : '?'}s=64`} alt="" />
                ))}
              </span>
              <span><b>{fmt(wall.count)}</b> {wall.count === 1 ? 'developer has' : 'developers have'} wrapped their {NOW}</span>
              <span className="dx-proof-link">See the wall</span>
            </a>
          )}
        </div>

        <YearGrid year={NOW} />
      </section>

      {stats && <Story stats={stats} onClose={close} />}
    </div>
  );
}
