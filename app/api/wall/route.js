import { etagOf, getWall } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const body = await getWall();
  const etag = etagOf(body);
  const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache', ETag: etag };
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  return Response.json(body, { headers });
}
