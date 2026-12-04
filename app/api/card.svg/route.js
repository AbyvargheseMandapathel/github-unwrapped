import { renderCard } from '@/lib/card';
import { cacheHeaders, cachedStats, errorResponse, parseQuery } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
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
