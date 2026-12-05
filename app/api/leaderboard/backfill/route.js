import { forbidden, isAdmin } from '@/lib/admin';
import { backfill } from '@/lib/leaderboard';
import { errorResponse, parseYear } from '@/lib/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

// Admin only: score everyone who already unwrapped. Runs one chunk per call; repeat with
// offset=<next> until next is null. Safe to run again any time (it just refreshes scores).
//   curl -X POST -H "Authorization: Bearer $REVIEW_SECRET" "https://gitwrapped.site/api/leaderboard/backfill?offset=0"
export async function POST(req) {
  try {
    if (!isAdmin(req)) return forbidden();
    const q = new URL(req.url).searchParams;
    const year = parseYear(q.get('year'));
    const offset = Math.max(0, Number(q.get('offset')) || 0);
    const limit = Math.min(60, Math.max(1, Number(q.get('limit')) || 30));
    return Response.json(await backfill(year, offset, limit), { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return errorResponse(err);
  }
}
