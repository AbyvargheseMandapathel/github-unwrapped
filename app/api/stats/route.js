import { cacheHeaders, cachedStats, clearPending, errorResponse, markPending, parseQuery, recordUnwrap } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  let login, year;
  try {
    const { username, year: y } = parseQuery(req.url);
    year = y;
    login = username;
    // Featured examples are not real visitors, so they stay off the live wall.
    const featured = new URL(req.url).searchParams.has('featured');
    if (!featured) markPending(username);
    const stats = await cachedStats(username, year);
    if (!featured) recordUnwrap(stats);
    return Response.json(stats, { headers: cacheHeaders(year) });
  } catch (err) {
    return errorResponse(err);
  } finally {
    if (login) clearPending(login);
  }
}
