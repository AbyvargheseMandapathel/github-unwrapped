// Server-only helpers shared by the API route handlers.
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getStatsMany, StatsError } from './stats.js';

const MIN = 60 * 1000;
const NOT_FOUND = { notFound: true };

// Survive hot reloads in dev by keeping state on globalThis.
const g = globalThis.__wrapped ??= {};
g.cache ??= null;       // key -> { at, data } (data may be NOT_FOUND)
g.inflight ??= new Map(); // key -> Promise, so identical lookups share one GitHub call
g.wall ??= null;
g.timers ??= {};

/** How long a result stays fresh: the current year keeps changing, past years barely do. */
export function freshMs(year) {
  return year === new Date().getUTCFullYear() ? 15 * MIN : 24 * 60 * MIN;
}
const STALE_MS = 7 * 24 * 60 * MIN; // served if GitHub is down or rate-limited
const NOT_FOUND_MS = 10 * MIN;
const MAX_ENTRIES = 2000;

export function parseQuery(url) {
  const { searchParams } = new URL(url);
  const username = (searchParams.get('username') || '').trim().replace(/^@/, '');
  if (!validLogin(username)) throw new StatsError('Invalid username', 400);
  return { username, year: parseYear(searchParams.get('year')) };
}

export const validLogin = (u) => /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(u);

export function parseYear(raw) {
  const thisYear = new Date().getUTCFullYear();
  const year = Number(raw || thisYear);
  if (!Number.isInteger(year) || year < 2008 || year > thisYear) throw new StatsError('Invalid year', 400);
  return year;
}

/* Stats cache, persisted to data/stats-cache.json so restarts do not refetch everything. */
const DATA_DIR = join(process.cwd(), 'data');
const CACHE_FILE = join(DATA_DIR, 'stats-cache.json');

function cache() {
  if (!g.cache) {
    g.cache = new Map();
    try {
      const now = Date.now();
      for (const [k, v] of JSON.parse(readFileSync(CACHE_FILE, 'utf8'))) {
        if (now - v.at < STALE_MS) g.cache.set(k, v);
      }
    } catch { /* no cache yet */ }
  }
  return g.cache;
}

function saveSoon(name, file, getJson) {
  clearTimeout(g.timers[name]);
  g.timers[name] = setTimeout(async () => {
    try {
      await mkdir(DATA_DIR, { recursive: true });
      await writeFile(file, getJson());
    } catch (e) { console.error(`Could not save ${name}:`, e.message); }
  }, 2000);
}

function put(key, data) {
  const c = cache();
  c.delete(key); // re-insert so Map order is least-recently-written first
  c.set(key, { at: Date.now(), data });
  while (c.size > MAX_ENTRIES) c.delete(c.keys().next().value);
  saveSoon('cache', CACHE_FILE, () => JSON.stringify([...c]));
}

function token() {
  const t = process.env.GITHUB_TOKEN;
  if (!t) throw new StatsError('Server is missing GITHUB_TOKEN', 500);
  return t;
}

// Bump the version when the stats shape or archetypes change, so old cached results are not served.
const keyOf = (u, year) => `v2:${u.toLowerCase()}:${year}`;
const BATCH = 3; // users per GraphQL request; big batches of busy users time out on GitHub's side

// One GraphQL request for the chunk; if GitHub times out (502), retry each user alone.
async function fetchChunk(logins, year) {
  try {
    return await getStatsMany(token(), logins, year);
  } catch (e) {
    if (logins.length === 1 || !(e instanceof StatsError) || e.status !== 502) throw e;
    return Promise.all(logins.map((l) => getStatsMany(token(), [l], year).then(([d]) => d)));
  }
}

/**
 * Stats for many users at once. Cached users cost nothing; the rest share as few
 * GitHub requests as possible. Returns an array aligned with `usernames`
 * of stats objects, or StatsError instances for users that failed.
 */
/**
 * Options:
 *   freshMs: override how long a result counts as fresh.
 *   swr:     serve any saved copy (up to 7 days) at once and refresh it in the background.
 */
export async function cachedStatsMany(usernames, year, opts = {}) {
  const c = cache();
  const now = Date.now();
  const out = new Array(usernames.length);
  const waits = [];
  const toFetch = [];
  const stale = []; // served from the saved copy; refreshed after we answer

  usernames.forEach((u, i) => {
    const key = keyOf(u, year);
    const hit = c.get(key);
    const ttl = hit?.data === NOT_FOUND ? NOT_FOUND_MS : (opts.freshMs ?? freshMs(year));
    if (hit && now - hit.at < ttl) out[i] = hit.data;
    else if (opts.swr && hit && hit.data !== NOT_FOUND && now - hit.at < STALE_MS) {
      out[i] = hit.data;
      if (!g.inflight.has(key)) stale.push(u);
    }
    else if (g.inflight.has(key)) waits.push(g.inflight.get(key).then((d) => { out[i] = d; }, (e) => { out[i] = staleOr(key, e); }));
    else if (!toFetch.some((t) => t.key === key)) toFetch.push({ u, key, idx: [i] });
    else toFetch.find((t) => t.key === key).idx.push(i);
  });

  for (let s = 0; s < toFetch.length; s += BATCH) {
    const chunk = toFetch.slice(s, s + BATCH);
    const p = fetchChunk(chunk.map((t) => t.u), year);
    chunk.forEach((t, j) => {
      const one = p.then((list) => {
        const d = list[j] ?? NOT_FOUND;
        put(t.key, d);
        return d;
      });
      one.catch(() => {}).finally(() => g.inflight.delete(t.key));
      g.inflight.set(t.key, one);
      waits.push(one.then(
        (d) => t.idx.forEach((i) => { out[i] = d; }),
        (e) => t.idx.forEach((i) => { out[i] = staleOr(t.key, e); }),
      ));
    });
  }

  await Promise.all(waits);
  if (stale.length) cachedStatsMany(stale, year, { freshMs: 0 }).catch(() => {});
  return out.map((d) => (d === NOT_FOUND ? new StatsError('User not found', 404) : d));
}

// On a GitHub failure, an older copy is better than an error.
function staleOr(key, err) {
  const hit = cache().get(key);
  if (hit && hit.data !== NOT_FOUND && Date.now() - hit.at < STALE_MS) return hit.data;
  return err instanceof StatsError ? err : new StatsError('GitHub did not respond', 502);
}

export async function cachedStats(username, year) {
  const [d] = await cachedStatsMany([username], year);
  if (d instanceof Error) throw d;
  return d;
}

/** Cache-Control for a stats response: browsers and CDNs can reuse it while it is fresh. */
export function cacheHeaders(year) {
  const s = Math.floor(freshMs(year) / 1000);
  return {
    'Cache-Control': `public, max-age=${Math.min(s, 600)}, s-maxage=${s}, stale-while-revalidate=${s * 4}`,
    'Access-Control-Allow-Origin': '*',
  };
}

export function errorResponse(err) {
  const status = err instanceof StatsError ? err.status : 500;
  if (status >= 500) console.error(err);
  const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
  if (status === 429) headers['Retry-After'] = '120';
  return Response.json({ error: err.message }, { status, headers });
}

/* Developer wall: unique count + latest 20, persisted to data/wrapped.json */
const WALL_FILE = join(DATA_DIR, 'wrapped.json');

function wall() {
  if (!g.wall) {
    try { g.wall = JSON.parse(readFileSync(WALL_FILE, 'utf8')); }
    catch { g.wall = {}; }
  }
  // Fill in fields every time: state kept across dev hot reloads may predate them.
  g.wall.logins ??= [];
  g.wall.latest ??= [];
  g.wall.users ??= {}; // login -> best totals seen, for the aggregate numbers
  g.pending ??= new Map();
  return g.wall;
}

export function getWall() {
  const w = wall();
  const people = Object.entries(w.users);
  const totals = people.reduce((t, [, u]) => {
    t.contributions += u.contributions; t.commits += u.commits;
    return t;
  }, { contributions: 0, commits: 0 });
  const best = people.reduce((b, [login, u]) => (u.streak > (b?.days ?? 0) ? { days: u.streak, login: u.login || login } : b), null);
  const hourAgo = Date.now() - 60 * 60 * 1000;
  const lastHour = w.latest.filter((u) => u.at && u.at > hourAgo).length;
  // Lookups running right now (cleared when GitHub answers), minus anyone already shown as done.
  const unwrapping = [...g.pending.values()]
    .filter((p) => Date.now() - p.since < 60_000)
    .map((p) => ({ login: p.login, avatarUrl: `https://github.com/${p.login}.png`, pending: true }));
  return { count: w.logins.length, lastHour, unwrapping, latest: w.latest, totals: { ...totals, longestStreak: best } };
}

/* Lookups in progress, for the "Unwrapping…" state on the wall */
g.pending ??= new Map();
export function markPending(login) {
  g.pending.set(login.toLowerCase(), { login, since: Date.now() });
  g.wallVersion = (g.wallVersion || 0) + 1;
}
export function clearPending(login) {
  if (g.pending.delete(login.toLowerCase())) g.wallVersion = (g.wallVersion || 0) + 1;
}

/** Changes whenever the wall does, for ETag / 304 responses. */
export const wallVersion = () => `W/"wall-${g.wallVersion || 0}-${wall().logins.length}-${Math.floor(Date.now() / 60000)}"`;

export function recordUnwrap(stats) {
  const { user } = stats;
  const w = wall();
  const key = user.login.toLowerCase();
  if (!w.logins.includes(key)) w.logins.push(key);
  // Keep each person's biggest year so the totals count everyone once.
  const prev = w.users[key];
  if (!prev || stats.totals.contributions >= prev.contributions) {
    w.users[key] = {
      login: user.login,
      contributions: stats.totals.contributions,
      commits: stats.totals.commits,
      streak: stats.streaks.longest.length,
    };
  }
  w.latest = [
    { login: user.login, avatarUrl: user.avatarUrl, year: stats.year, at: Date.now() },
    ...w.latest.filter((u) => u.login.toLowerCase() !== key),
  ].slice(0, 20);
  g.wallVersion = (g.wallVersion || 0) + 1;
  saveSoon('wall', WALL_FILE, () => JSON.stringify(w));
}
