import { handleEvent, verifyWebhook } from '@/lib/slots';

export const dynamic = 'force-dynamic';

// POST /api/sponsor/webhook: Dodo Payments events (Standard Webhooks signature).
export async function POST(req) {
  const raw = await req.text(); // must be the exact bytes Dodo signed
  let ok = false;
  try { ok = verifyWebhook(raw, req.headers); } catch (e) { console.error(e); return new Response('Not configured', { status: 500 }); }
  if (!ok) return new Response('Bad signature', { status: 401 });

  try {
    await handleEvent(JSON.parse(raw), req.headers.get('webhook-id'));
    return new Response('ok');
  } catch (e) {
    console.error('Webhook failed', e);
    return new Response('Error', { status: 500 }); // Dodo retries
  }
}
