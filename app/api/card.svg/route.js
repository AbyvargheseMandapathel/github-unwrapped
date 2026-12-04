import { renderCard } from '@/lib/card';
import { rateLimit } from '@/lib/guard';
import { cacheHeaders, cachedStats, errorResponse, parseQuery } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const limited = await rateLimit(req, 'card', 60, 60);
    if (limited) return limited;
    const { username, year } = parseQuery(req.url);
    const stats = await cachedStats(username, year);
    return new Response(renderCard(stats), {
      headers: {
        'Content-Type': 'image/svg+xml',
        ...cacheHeaders(year),
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
