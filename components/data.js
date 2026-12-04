'use client';
// One client-side data layer for every component: stats are fetched once per
// (user, year) and shared, featured profiles arrive in a single batch request,
// and the wall is polled by one timer that pauses while the tab is hidden.
import { useEffect, useState } from 'react';

const stats = new Map(); // "login:year" -> Promise<stats>
const key = (login, year) => `${login.toLowerCase()}:${year}`;

export class LoadError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function json(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new LoadError(data.error || 'GitHub did not respond. Try again in a minute.', res.status);
  return data;
}

/**
 * Stats for one user. `featured` lookups stay off the live wall; a real unwrap
 * of a user already loaded as featured still makes one call so it is counted.
 */
export function getStats(login, year, { featured = false } = {}) {
  const k = key(login, year) + (featured ? '' : ':wall');
  const shared = stats.get(key(login, year));
  if (featured && shared) return shared;
  if (!featured && stats.has(k)) return stats.get(k);
  const p = fetch(`/api/stats?username=${encodeURIComponent(login)}&year=${year}${featured ? '&featured=1' : ''}`).then(json);
  stats.set(k, p);
  if (!shared) stats.set(key(login, year), p);
  p.catch(() => { stats.delete(k); if (stats.get(key(login, year)) === p) stats.delete(key(login, year)); });
  return p;
}

/** Stats for many users in one request. Resolves to { login: stats | LoadError }. */
export async function getMany(logins, year) {
  const missing = logins.filter((l) => !stats.has(key(l, year)));
  if (missing.length) {
    const req = fetch(`/api/batch?year=${year}&usernames=${missing.map(encodeURIComponent).join(',')}`).then(json);
    missing.forEach((l) => {
      const p = req.then(({ results }) => {
        const r = results[l];
        if (!r || r.error) throw new LoadError(r?.error || 'Not found', r?.status || 404);
        return r;
      });
      p.catch(() => stats.delete(key(l, year)));
      stats.set(key(l, year), p);
    });
  }
  const out = {};
  await Promise.all(logins.map((l) => stats.get(key(l, year)).then((s) => { out[l] = s; }, (e) => { out[l] = e; })));
  return out;
}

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

/* Story sponsors: the 8 paid slide slots, fetched once per page load. */
let slotsPromise = null;
export function useStorySponsors() {
  const [list, setList] = useState(null);
  useEffect(() => {
    slotsPromise ??= fetch('/api/sponsor/slots').then((r) => r.json()).catch(() => null);
    slotsPromise.then((d) => d && setList(d.slots.map((x) => (x.status === 'sold' ? x.sponsor : null))));
  }, []);
  return list;
}
