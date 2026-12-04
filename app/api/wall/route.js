import { getWall } from '@/lib/server';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json(getWall(), { headers: { 'Access-Control-Allow-Origin': '*' } });
}
