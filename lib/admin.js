// Admin-only API calls: `Authorization: Bearer <REVIEW_SECRET>`.
import { timingSafeEqual } from 'node:crypto';

export function isAdmin(req) {
  const secret = process.env.REVIEW_SECRET;
  const got = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!secret || got.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(secret));
}

export const forbidden = () => Response.json({ error: 'Not allowed' }, { status: 403 });
