import { getWall, wallVersion } from '@/lib/server';

export const dynamic = 'force-dynamic';

export function GET(req) {
  const etag = wallVersion();
  const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache', ETag: etag };
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  return Response.json(getWall(), { headers });
}
