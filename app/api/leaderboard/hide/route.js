import { forbidden, isAdmin } from '@/lib/admin';
import { hideLogin } from '@/lib/leaderboard';
import { errorResponse, validLogin } from '@/lib/server';

export const dynamic = 'force-dynamic';

// Admin only: remove someone from the leaderboard after a removal request.
//   curl -X POST -H "Authorization: Bearer $REVIEW_SECRET" "https://gitwrapped.site/api/leaderboard/hide?login=octocat"
export async function POST(req) {
  try {
    if (!isAdmin(req)) return forbidden();
    const login = new URL(req.url).searchParams.get('login') || '';
    if (!validLogin(login)) return Response.json({ error: 'Invalid login' }, { status: 400 });
    await hideLogin(login);
    return Response.json({ ok: true, hidden: login });
  } catch (err) {
    return errorResponse(err);
  }
}
