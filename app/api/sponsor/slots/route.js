import { publicSlots } from '@/lib/slots';

export const dynamic = 'force-dynamic';

// GET /api/sponsor/slots: the 8 story slots, live sponsors, and the next price (in cents).
export async function GET() {
  return Response.json(await publicSlots(), { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=30' } });
}
