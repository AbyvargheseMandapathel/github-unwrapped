// Abuse protection: per-IP rate limits (stored in Redis, shared by every app process) and the site URL.
import { createHash } from 'node:crypto';
import { pipe } from './kv.js';
import { SITE } from './site.js';

/** Client IP. Behind Cloudflare use its header; Caddy sets X-Forwarded-For. */
export function clientIp(req) {
  const h = req.headers;
  return (h.get('cf-connecting-ip') || h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || 'local').trim();
}

const PREVIEW_BOT = /Twitterbot|facebookexternalhit|LinkedInBot|Slackbot|Discordbot|TelegramBot|WhatsApp|redditbot|Applebot/i;

/** Short one-way hash, so we never store raw IPs. */
export const ipHash = (ip) => createHash('sha256').update(`${process.env.REVIEW_SECRET || 'wrapped'}:${ip}`).digest('base64url').slice(0, 16);

/**
 * Fixed-window limit: at most `max` calls per `windowSec` for this IP and bucket.
 * Returns null when allowed, or a 429 Response. Fails open if Redis is down, so the site keeps working.
 */
export async function rateLimit(req, bucket, max, windowSec) {
  // Link-preview crawlers (X, Facebook, LinkedIn, Slack...) fetch for everyone from a few shared IPs.
  if (PREVIEW_BOT.test(req.headers.get('user-agent') || '')) max *= 20;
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

/** The public site URL: SITE_URL or https://gitwrapped.site. Never built from the request's Host header. */
export const siteUrl = () => SITE;
