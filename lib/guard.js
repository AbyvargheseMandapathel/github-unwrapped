// Abuse protection: per-IP rate limits (stored in Redis, shared by every app process) and the site URL.
import { createHash } from 'node:crypto';
import { pipe } from './kv.js';

/** Client IP. Behind Cloudflare use its header; Caddy sets X-Forwarded-For. */
export function clientIp(req) {
  const h = req.headers;
  return (h.get('cf-connecting-ip') || h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || 'local').trim();
}

/** Short one-way hash, so we never store raw IPs. */
export const ipHash = (ip) => createHash('sha256').update(`${process.env.REVIEW_SECRET || 'wrapped'}:${ip}`).digest('base64url').slice(0, 16);

/**
 * Fixed-window limit: at most `max` calls per `windowSec` for this IP and bucket.
 * Returns null when allowed, or a 429 Response. Fails open if Redis is down, so the site keeps working.
 */
export async function rateLimit(req, bucket, max, windowSec) {
  const key = `rl:${bucket}:${ipHash(clientIp(req))}`;
  try {
    const [, count] = await pipe([['SET', key, '0', 'NX', 'PX', windowSec * 1000], ['INCRBY', key, 1]]);
    if (Number(count) <= max) return null;
  } catch (e) {
    console.error('Rate limit check failed:', e.message);
    return null;
  }
  return Response.json({ error: 'Too many requests. Try again in a minute.' }, {
    status: 429,
    headers: { 'Retry-After': String(windowSec), 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' },
  });
}

/** The public site URL. Required in production so links are never built from a spoofable Host header. */
export function siteUrl() {
  const s = process.env.SITE_URL;
  if (s) return s.replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production') throw new Error('SITE_URL must be set in production');
  return 'http://localhost:3000';
}
