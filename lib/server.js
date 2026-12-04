// Server-only helpers shared by the API route handlers.
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getStats, StatsError } from './stats.js';

const CACHE_MS = 10 * 60 * 1000;

// Survive hot reloads in dev by keeping state on globalThis.
const g = globalThis.__wrapped ??= { cache: new Map(), wall: null, saveTimer: null };

export function parseQuery(url) {
  const { searchParams } = new URL(url);
  const username = (searchParams.get('username') || '').trim();
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(username)) throw new StatsError('Invalid username', 400);
  const thisYear = new Date().getUTCFullYear();
  const year = Number(searchParams.get('year') || thisYear);
  if (!Number.isInteger(year) || year < 2008 || year > thisYear) throw new StatsError('Invalid year', 400);
  return { username, year };
}

export async function cachedStats(username, year) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new StatsError('Server is missing GITHUB_TOKEN', 500);
  const key = `${username.toLowerCase()}:${year}`;
  const hit = g.cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const data = await getStats(token, username, year);
  g.cache.set(key, { at: Date.now(), data });
  if (g.cache.size > 500) g.cache.delete(g.cache.keys().next().value);
  return data;
}

export function errorResponse(err) {
  const status = err instanceof StatsError ? err.status : 500;
  if (status >= 500) console.error(err);
  return Response.json({ error: err.message }, { status, headers: { 'Access-Control-Allow-Origin': '*' } });
}

/* Developer wall: unique count + latest 20, persisted to data/wrapped.json */
const WALL_DIR = join(process.cwd(), 'data');
const WALL_FILE = join(WALL_DIR, 'wrapped.json');

function wall() {
  if (!g.wall) {
    try { g.wall = JSON.parse(readFileSync(WALL_FILE, 'utf8')); }
    catch { g.wall = {}; }
    g.wall.logins ??= [];
    g.wall.latest ??= [];
    g.wall.users ??= {}; // login -> best totals seen, for the aggregate numbers
  }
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
}
export function clearPending(login) {
  g.pending.delete(login.toLowerCase());
}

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
  clearTimeout(g.saveTimer);
  g.saveTimer = setTimeout(async () => {
    try {
      await mkdir(WALL_DIR, { recursive: true });
      await writeFile(WALL_FILE, JSON.stringify(w));
    } catch (e) { console.error('Could not save wall:', e.message); }
  }, 500);
}
