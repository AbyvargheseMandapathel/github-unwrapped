import { timingSafeEqual } from 'node:crypto';
import { hideLogin } from '@/lib/leaderboard';
import { errorResponse, validLogin } from '@/lib/server';

export const dynamic = 'force-dynamic';

// Admin only: remove someone from the leaderboard after a removal request.
//   curl -X POST -H "Authorization: Bearer $REVIEW_SECRET" "https://gitwrapped.site/api/leaderboard/hide?login=octocat"
function authorized(req) {
  const secret = process.env.REVIEW_SECRET;
  const got = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!secret || got.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(secret));
}

export async function POST(req) {
  try {
    if (!authorized(req)) return Response.json({ error: 'Not allowed' }, { status: 403 });
    const login = new URL(req.url).searchParams.get('login') || '';
    if (!validLogin(login)) return Response.json({ error: 'Invalid login' }, { status: 400 });
    await hideLogin(login);
    return Response.json({ ok: true, hidden: login });
  } catch (err) {
    return errorResponse(err);
  }
}
