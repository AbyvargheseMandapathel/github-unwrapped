import { clientIp, ipHash, rateLimit, siteUrl } from '@/lib/guard';
import { SlotError, startCheckout } from '@/lib/slots';

export const dynamic = 'force-dynamic';

const clean = (v, max) => String(v ?? '').trim().slice(0, max);

// POST /api/sponsor/checkout  { name, url, tagline, logo, email, contact }  ->  { url }
export async function POST(req) {
  const limited = await rateLimit(req, 'checkout', 5, 600);
  if (limited) return limited;
  try {
    const b = await req.json().catch(() => ({}));
    const name = clean(b.name, 40), url = clean(b.url, 200), tagline = clean(b.tagline, 60), email = clean(b.email, 120), logo = clean(b.logo, 300), contact = clean(b.contact, 120);
    if (b.agree !== true) throw new SlotError('Please confirm you’ve checked with us on X and understand payments are non-refundable');
    if (!name) throw new SlotError('Add your brand name');
    if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(url)) throw new SlotError('Add your website, starting with https://');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new SlotError('Add an email for the receipt');
    if (!contact) throw new SlotError('Add a way for us to reach you');
    if (!tagline) throw new SlotError('Add a short tagline');
    if (!/^https:\/\/[^\s]+$/i.test(logo)) throw new SlotError('The logo link must start with https://');

    const out = await startCheckout({ sponsor: { name, url, tagline, logo }, email, contact, origin: siteUrl(), buyer: ipHash(clientIp(req)),
      // Minilytics cookies, so the payment is credited to the visit that brought the buyer.
      attribution: { visitor: req.cookies.get('ml_vid')?.value?.slice(0, 100), session: req.cookies.get('ml_sid')?.value?.slice(0, 100) } });
    return Response.json(out);
  } catch (e) {
    const status = e instanceof SlotError ? e.status : 500;
    if (status >= 500) console.error(e);
    return Response.json({ error: e instanceof SlotError ? e.message : 'Something went wrong. Try again in a minute.' }, { status });
  }
}
