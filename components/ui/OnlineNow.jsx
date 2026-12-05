'use client';
import { useEffect, useState } from 'react';

/** "● 12 devs online now" pill, from Umami's live visitor count. Hidden until there is a number. */
export default function OnlineNow({ className = '' }) {
  const [n, setN] = useState(null);
  useEffect(() => {
    let stop = false;
    const tick = () => {
      if (document.hidden) return;
      fetch('/api/online').then((r) => r.json()).then((d) => { if (!stop) setN(d.online); }).catch(() => {});
    };
    tick();
    const t = setInterval(tick, 30_000);
    return () => { stop = true; clearInterval(t); };
  }, []);
  if (!n) return null;
  return (
    <p className={`online ${className}`} aria-live="polite">
      <i aria-hidden="true" /><b>{n.toLocaleString('en-US')}</b> {n === 1 ? 'dev' : 'devs'} online now
    </p>
  );
}
