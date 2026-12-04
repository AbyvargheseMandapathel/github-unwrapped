export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ok: true, token: Boolean(process.env.GITHUB_TOKEN) });
}
