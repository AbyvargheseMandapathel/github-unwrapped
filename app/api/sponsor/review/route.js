import { approve, checkReviewLink, reviewLink, dollars, FEE_RATE, reject, reviewTarget } from '@/lib/slots';
import { esc } from '@/lib/mail';

export const dynamic = 'force-dynamic';

// Signed links from the admin email. GET only shows a confirm page, because email
// scanners open links automatically; the action itself needs the POST button.
const page = (title, body, status = 200) => new Response(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{font-family:system-ui,sans-serif;background:#050505;color:#F5F5F2;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px}
.c{max-width:460px;background:#121212;border:1px solid #2A2A2A;border-radius:22px;padding:28px}h1{margin:0 0 12px;font-size:26px}p{color:#CFCFCB;line-height:1.5}
button{border:0;border-radius:999px;padding:14px 22px;font-weight:800;font-size:16px;cursor:pointer}.ok{background:#39D353;color:#000}.no{background:#E5534B;color:#fff}a{color:#39D353}</style></head>
<body><div class="c">${body}</div></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const link = checkReviewLink(q);
  if (!link) return page('Link expired', '<h1>Link expired or invalid</h1><p>Open the latest email for this sponsor, or check the Dodo dashboard.</p>', 403);
  const t = await reviewTarget(link.slot, link.pay);
  if (!t) return page('Not found', '<h1>Sponsorship not found</h1><p>It may already have been refunded.</p>', 404);
  if (t.status !== 'review') return page('Done', `<h1>Already handled</h1><p>Slide ${link.slot} is <b>${esc(t.status)}</b>.</p>`);
  const s = t.sponsor || {};
  // 90% of the pre-tax price; Dodo adds the matching share of tax to the refund.
  const refund = dollars(Math.round((t.amount || 0) * (1 - FEE_RATE)));
  const action = link.action === 'approve'
    ? `<p>Put <b>${esc(s.name)}</b> live on slide ${link.slot} (${esc(t.slide)})?</p><form method="post"><button class="ok">Approve and go live</button></form>`
    : link.action === 'reject_full'
      ? `<p>Reject <b>${esc(s.name)}</b>, refund the <b>full payment</b> (${dollars(t.amount || 0)} + tax, no fee kept) and reopen slide ${link.slot}?</p><form method="post"><button class="no">Reject and refund in full</button></form>`
      : `<p>Reject <b>${esc(s.name)}</b>, refund <b>${refund}</b> + matching tax (10% fee kept) and reopen slide ${link.slot}?</p><form method="post"><button class="no">Reject and refund ${refund}</button></form>`;
  return page('Review sponsor', `<h1>Review sponsor</h1><p><a href="${esc(s.url)}">${esc(s.url)}</a> · paid ${dollars(t.amount || 0)} + tax</p>${action}`);
}

export async function POST(req) {
  const q = new URL(req.url).searchParams;
  const link = checkReviewLink(q);
  if (!link) return page('Link expired', '<h1>Link expired or invalid</h1>', 403);
  try {
    const r = link.action === 'approve' ? await approve(link.slot, link.pay)
      : await reject(link.slot, link.pay, { full: link.action === 'reject_full' });
    const what = link.action === 'approve' ? 'is live' : 'was refunded and the slot is open again';
    return page('Done', `<h1>${r === 'already' ? 'Already handled' : 'Done'}</h1><p>Slide ${link.slot} ${what}. The sponsor has been emailed.</p><p><a href="/sponsor">Open the sponsor page</a></p>`);
  } catch (e) {
    if (!e.status) console.error('Review action failed', e);
    const msg = e.status ? e.message : 'Something went wrong. Check the server logs and the Dodo dashboard.';
    // Payment method only allows full refunds: offer that as a second, signed choice.
    const fullChoice = e.fullOnly
      ? `<p>You can refund the whole payment instead (no fee kept), or keep the payment and refund by hand in the Dodo dashboard later.</p><form method="post" action="${esc(reviewLink(link.slot, link.pay, 'reject_full').replace(/^https?:\/\/[^/]+/, ''))}"><button class="no">Refund in full instead</button></form>`
      : '';
    return page('Error', `<h1>Couldn't finish that</h1><p>${esc(msg)}</p>${fullChoice}`, e.status || 500);
  }
}
