import { rateLimit } from '@/lib/guard';
import { getBoard } from '@/lib/leaderboard';
import { errorResponse, parseYear, validLogin } from '@/lib/server';

export const dynamic = 'force-dynamic';

// GET /api/leaderboard?year=2026&login=octocat -> { year, count, rows: top 100, me: { rank, score, parts, ... } | null }
export async function GET(req) {
  try {
    const limited = await rateLimit(req, 'leaderboard', 60, 60);
    if (limited) return limited;
    const q = new URL(req.url).searchParams;
    const year = parseYear(q.get('year'));
    const login = (q.get('login') || '').trim().replace(/^@/, '');
    const body = await getBoard(year, validLogin(login) ? login : null);
    return Response.json(body, { headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } });
  } catch (err) {
    return errorResponse(err);
  }
}
