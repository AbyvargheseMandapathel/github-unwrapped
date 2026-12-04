// Zero-dependency server: JSON API, SVG card, and the static story UI.
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStats, StatsError } from './lib/stats.js';
import { renderCard } from './lib/card.js';

const root = fileURLToPath(new URL('.', import.meta.url));

// Minimal .env.local / .env loader
for (const f of ['.env.local', '.env']) {
  const p = join(root, f);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const PORT = Number(process.env.PORT) || 3000;
const TOKEN = process.env.GITHUB_TOKEN;
const CACHE_MS = 10 * 60 * 1000;
const cache = new Map();

// Wall of developers who unwrapped: unique count + latest 20, persisted to data/wrapped.json
const WALL_FILE = join(root, 'data', 'wrapped.json');
let wall = { logins: [], latest: [] };
try { wall = JSON.parse(readFileSync(WALL_FILE, 'utf8')); } catch {}
const seen = new Set(wall.logins);
let saveTimer;
function recordUnwrap(user) {
  const key = user.login.toLowerCase();
  if (!seen.has(key)) { seen.add(key); wall.logins.push(key); }
  wall.latest = [{ login: user.login, avatarUrl: user.avatarUrl }, ...wall.latest.filter((u) => u.login.toLowerCase() !== key)].slice(0, 20);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    await mkdir(join(root, 'data'), { recursive: true });
    await writeFile(WALL_FILE, JSON.stringify(wall));
  }, 500);
}

async function cachedStats(username, year) {
  const key = `${username.toLowerCase()}:${year}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const data = await getStats(TOKEN, username, year);
  cache.set(key, { at: Date.now(), data });
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return data;
}

function parseQuery(url) {
  const username = (url.searchParams.get('username') || '').trim();
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(username)) throw new StatsError('Invalid username', 400);
  const thisYear = new Date().getUTCFullYear();
  const year = Number(url.searchParams.get('year') || thisYear);
  if (!Number.isInteger(year) || year < 2008 || year > thisYear) throw new StatsError('Invalid year', 400);
  return { username, year };
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const send = (status, body, type = 'application/json', extra = {}) => {
    res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*', ...extra });
    res.end(body);
  };
  try {
    if (url.pathname === '/api/stats' || url.pathname === '/api/card.svg') {
      if (!TOKEN) throw new StatsError('Server is missing GITHUB_TOKEN', 500);
      const { username, year } = parseQuery(url);
      const stats = await cachedStats(username, year);
      if (url.pathname === '/api/stats') recordUnwrap(stats.user);
      if (url.pathname === '/api/stats') return send(200, JSON.stringify(stats), 'application/json', { 'Cache-Control': 'public, max-age=600' });
      return send(200, renderCard(stats), 'image/svg+xml', { 'Cache-Control': 'public, max-age=600' });
    }
    if (url.pathname === '/api/wall') return send(200, JSON.stringify({ count: wall.logins.length, latest: wall.latest }));
    if (url.pathname === '/api/health') return send(200, JSON.stringify({ ok: true, token: Boolean(TOKEN) }));

    const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const file = normalize(join(root, 'public', rel));
    if (!file.startsWith(join(root, 'public'))) return send(403, 'Forbidden', 'text/plain');
    try {
      return send(200, await readFile(file), TYPES[extname(file)] || 'application/octet-stream');
    } catch {
      return send(404, JSON.stringify({ error: 'Not found' }));
    }
  } catch (err) {
    const status = err instanceof StatsError ? err.status : 500;
    if (status >= 500) console.error(err);
    return send(status, JSON.stringify({ error: err.message }));
  }
});

server.listen(PORT, () => {
  console.log(`Git Wrapped running at http://localhost:${PORT}`);
  if (!TOKEN) console.warn('⚠  GITHUB_TOKEN not set — add it to .env.local');
});
