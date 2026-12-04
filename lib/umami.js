// Live visitor count from the self-hosted Umami (people active in the last 5 minutes).
// Env: UMAMI_URL, UMAMI_WEBSITE_ID, and either
//   UMAMI_SHARE_ID (recommended: the id from the website's Share URL; read-only, no password), or
//   UMAMI_USERNAME + UMAMI_PASSWORD (use a view-only Umami user).
// The count is cached in Redis for 30s, so Umami gets ~2 requests a minute whatever the traffic.
import { cmd } from './kv.js';

const g = globalThis.__wrappedUmami ??= { token: null };
const CACHE_KEY = 'online:count';
const base = () => (process.env.UMAMI_URL || '').replace(/\/$/, '');
const shareId = () => process.env.UMAMI_SHARE_ID;
export const hasUmami = () => Boolean(base() && process.env.UMAMI_WEBSITE_ID && (shareId() || (process.env.UMAMI_USERNAME && process.env.UMAMI_PASSWORD)));

// Read-only token from the public share link, exactly what Umami's own share page uses.
async function shareToken() {
  const res = await fetch(`${base()}/api/share/${encodeURIComponent(shareId())}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Umami share ${res.status}`);
  g.token = (await res.json()).token;
  return g.token;
}

async function login() {
  const res = await fetch(`${base()}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: process.env.UMAMI_USERNAME, password: process.env.UMAMI_PASSWORD }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Umami login ${res.status}`);
  g.token = (await res.json()).token;
  return g.token;
}

async function fetchActive(retry = true) {
  const token = g.token || (await (shareId() ? shareToken() : login()));
  const res = await fetch(`${base()}/api/websites/${process.env.UMAMI_WEBSITE_ID}/active`, {
    headers: shareId() ? { 'x-umami-share-token': token } : { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (res.status === 401 && retry) { g.token = null; return fetchActive(false); }
  if (!res.ok) throw new Error(`Umami active ${res.status}`);
  const d = await res.json();
  // Umami versions differ: { visitors: n }, { x: n } or [{ x: n }]
  const n = d?.visitors ?? d?.x ?? (Array.isArray(d) ? d[0]?.x : undefined);
  return Number(n) || 0;
}

/** Visitors active in the last 5 minutes, or null when Umami is not set up or unreachable. */
export async function onlineNow() {
  if (!hasUmami()) return null;
  try {
    const cached = await cmd('GET', CACHE_KEY);
    if (cached != null) return Number(cached);
  } catch { /* Redis down: ask Umami directly */ }
  try {
    const n = await fetchActive();
    cmd('SET', CACHE_KEY, String(n), 'PX', 30_000).catch(() => {});
    return n;
  } catch (e) {
    console.error('Umami online count failed:', e.message);
    cmd('SET', CACHE_KEY, '0', 'PX', 15_000).catch(() => {}); // back off briefly
    return null;
  }
}
