import { renderCard } from '@/lib/card';
import { cachedStats, errorResponse, parseQuery } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const { username, year } = parseQuery(req.url);
    const stats = await cachedStats(username, year);
    return new Response(renderCard(stats), {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
