'use client';
// The live wall, polled by one shared timer that pauses while the tab is hidden.
import { useEffect, useState } from 'react';

/* Wall: one shared poller for every subscriber. */
const wall = { data: null, subs: new Set(), timer: null, busy: false };
const WALL_MS = 20000;

async function pollWall() {
  if (wall.busy || document.hidden) return;
  wall.busy = true;
  try {
    // The browser revalidates with the ETag, so an unchanged wall costs a 304.
    const res = await fetch('/api/wall', { cache: 'no-cache' });
    if (res.ok) { wall.data = await res.json(); wall.subs.forEach((f) => f(wall.data)); }
  } catch { /* offline: keep the last data */ } finally { wall.busy = false; }
}
const onVisible = () => { if (!document.hidden) pollWall(); };

export function refreshWall() { pollWall(); }

export function useWall() {
  const [data, setData] = useState(wall.data);
  useEffect(() => {
    wall.subs.add(setData);
    if (wall.subs.size === 1) {
      pollWall();
      wall.timer = setInterval(pollWall, WALL_MS);
      document.addEventListener('visibilitychange', onVisible);
    }
    return () => {
      wall.subs.delete(setData);
      if (!wall.subs.size) { clearInterval(wall.timer); document.removeEventListener('visibilitychange', onVisible); }
    };
  }, []);
  return data;
}
