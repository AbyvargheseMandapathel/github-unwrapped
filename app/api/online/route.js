import { onlineNow } from '@/lib/umami';

export const dynamic = 'force-dynamic';

// GET /api/online -> { online: 12 } (people on the site in the last 5 minutes), or { online: null }.
export async function GET() {
  return Response.json({ online: await onlineNow() }, {
    headers: { 'Cache-Control': 'public, max-age=20, s-maxage=30' },
  });
}
