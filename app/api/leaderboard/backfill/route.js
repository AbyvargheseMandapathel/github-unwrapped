import { forbidden, isAdmin } from '@/lib/admin';
import { backfill } from '@/lib/leaderboard';
import { errorResponse, parseYear } from '@/lib/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 600;

// Admin only: score everyone who already unwrapped, in one call. Safe to run again any time
// (it just refreshes scores). Optional ?year=2025.
//   curl -X POST -H "Authorization: Bearer $REVIEW_SECRET" https://gitwrapped.site/api/leaderboard/backfill
export async function POST(req) {
  try {
    if (!isAdmin(req)) return forbidden();
    const year = parseYear(new URL(req.url).searchParams.get('year'));
    const counts = { ranked: 0, hidden: 0, 'too-new': 0, error: 0, failed: 0 };
    const failed = [];
    let total = 0;
    for (let offset = 0; offset !== null;) {
      const r = await backfill(year, offset, 30);
      total = r.total;
      for (const k in counts) counts[k] += r.counts[k];
      failed.push(...r.failed);
      offset = r.next;
    }
    return Response.json({ year, total, counts, failed }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return errorResponse(err);
  }
}
