// Story-slide sponsor slots: 8 per season, sold one-time through Dodo Payments.
//
// Life of a slot:
//   open → held (15 min at checkout) → review (paid) → live
//                                                    ↘ refunded (90%, 10% fee kept) → open
// Price starts at $99 and rises by $100 for every slot that is held, in review or live.
// A paid slot is approved automatically after 48 hours if nobody acts on it.
// State: data/slots.json. Every money event: data/payments.json. Move both to a database on serverless hosts.
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { button, cardPreview, esc, sendMail } from './mail.js';

export const SLOT_COUNT = 8;
export const SLIDES = ['The total', 'The breakdown', 'The grid', 'The streak', 'The rhythm', 'The peak', 'The languages', 'The repos'];
const BASE_CENTS = 9900;
const STEP_CENTS = 10000;
const HOLD_MS = 15 * 60 * 1000;
const REVIEW_MS = 48 * 60 * 60 * 1000;
export const FEE_RATE = 0.10; // kept on a rejected sponsorship

const DIR = join(process.cwd(), 'data');
const FILE = join(DIR, 'slots.json');
const LEDGER = join(DIR, 'payments.json');
const g = globalThis.__wrappedSlots ??= { state: null, lock: Promise.resolve() };

export const season = () => new Date().getUTCFullYear();
export const dollars = (cents) => `$${(cents / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const pad = (n) => String(n).padStart(2, '0');
const site = () => process.env.SITE_URL || 'http://localhost:3000';

export class SlotError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

/* ---------- storage ---------- */

function load() {
  const s = season();
  if (!g.state || g.state.season !== s) {
    let saved = null;
    try { saved = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* first run */ }
    g.state = saved?.season === s ? saved : {
      season: s,
      slots: Array.from({ length: SLOT_COUNT }, (_, i) => ({ n: i + 1, status: 'open' })),
    };
  }
  return g.state;
}

const reopen = (slot) => {
  for (const k of Object.keys(slot)) if (k !== 'n') delete slot[k];
  slot.status = 'open';
};

async function save() {
  await mkdir(DIR, { recursive: true });
  await writeFile(FILE, JSON.stringify(g.state, null, 2));
}

async function record(entry) {
  let list = [];
  try { list = JSON.parse(readFileSync(LEDGER, 'utf8')); } catch { /* first entry */ }
  list.push({ at: new Date().toISOString(), season: season(), ...entry });
  await mkdir(DIR, { recursive: true });
  await writeFile(LEDGER, JSON.stringify(list, null, 2));
}

// Serialise every change so two buyers can never take the same slot.
function locked(fn) {
  const run = g.lock.then(fn, fn);
  g.lock = run.catch(() => {});
  return run;
}

/** Release stale holds and auto-approve reviews older than 48 hours. Runs before every read. */
function sweep() {
  return locked(async () => {
    const st = load();
    const now = Date.now();
    let changed = false;
    const approved = [];
    for (const slot of st.slots) {
      if (slot.status === 'held' && slot.holdUntil < now) { reopen(slot); changed = true; }
      if (slot.status === 'review' && slot.paidAt + REVIEW_MS < now) {
        Object.assign(slot, { status: 'live', liveAt: now, autoApproved: true });
        approved.push({ ...slot });
        changed = true;
      }
    }
    if (changed) await save();
    for (const slot of approved) {
      await record({ type: 'approved', auto: true, slot: slot.n, paymentId: slot.paymentId });
      mailLive(slot);
    }
    return st;
  });
}

const takenCount = (st) => st.slots.filter((x) => x.status !== 'open').length;
export const priceFor = (taken) => BASE_CENTS + STEP_CENTS * taken;

/** Public view for the site, the story and the sponsor page. */
export async function publicSlots() {
  const st = await sweep();
  return {
    season: st.season,
    left: st.slots.filter((x) => x.status === 'open').length,
    nextPrice: priceFor(takenCount(st)),
    slots: st.slots.map((x) => ({
      n: x.n,
      slide: SLIDES[x.n - 1],
      // "review" is shown as sold; the card only appears in the story once it is live.
      status: x.status === 'review' || x.status === 'live' ? 'sold' : x.status,
      sponsor: x.status === 'live' ? x.sponsor : null,
    })),
  };
}

/* ---------- Dodo ---------- */

const dodoBase = () => (process.env.DODO_ENV === 'live' ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com');

async function dodo(path, body) {
  const res = await fetch(`${dodoBase()}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.DODO_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { console.error(`Dodo ${path} failed`, res.status, data); throw new SlotError('Payment provider error. Try again in a minute.', 502); }
  return data;
}

/** Reserve a slot and open a Dodo checkout at the current price. */
// First come, first served: the buyer always gets the lowest open slide.
export async function startCheckout({ sponsor, email, contact, origin }) {
  if (!process.env.DODO_API_KEY || !process.env.DODO_PRODUCT_ID) throw new SlotError('Payments are not set up yet', 503);
  await sweep();
  return locked(async () => {
    const st = load();
    const slot = st.slots.find((x) => x.status === 'open');
    if (!slot) throw new SlotError('All 8 slides are taken right now. A slot on hold may free up within 15 minutes.', 409);
    const n = slot.n;

    const amount = priceFor(takenCount(st));
    const body = await dodo('/checkouts', {
      product_cart: [{ product_id: process.env.DODO_PRODUCT_ID, quantity: 1, amount }],
      customer: { email, name: sponsor.name },
      return_url: `${origin}/sponsor?paid=${n}`,
      metadata: { season: st.season, slot: n, sponsor_name: sponsor.name, sponsor_url: sponsor.url, contact },
    });
    if (!body.checkout_url) throw new SlotError('Could not open checkout. Try again in a minute.', 502);

    Object.assign(slot, { status: 'held', holdUntil: Date.now() + HOLD_MS, sessionId: body.session_id, sponsor, email, contact, amount });
    await save();
    return { url: body.checkout_url, amount, slot: n };
  });
}

/* ---------- webhooks ---------- */

/** Standard Webhooks signature check (what Dodo uses). */
export function verifyWebhook(raw, headers) {
  const secret = process.env.DODO_WEBHOOK_SECRET;
  if (!secret) throw new SlotError('Webhook secret missing', 500);
  const id = headers.get('webhook-id'), ts = headers.get('webhook-timestamp'), sig = headers.get('webhook-signature');
  if (!id || !ts || !sig) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 5 * 60) return false; // replay guard
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${ts}.${raw}`).digest();
  return sig.split(' ').some((part) => {
    const [v, b64] = part.split(',');
    if (v !== 'v1' || !b64) return false;
    const got = Buffer.from(b64, 'base64');
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

// Dodo does not document where checkout metadata appears in payment events, so look in the likely places.
const meta = (d) => d?.metadata || d?.payment?.metadata || d?.checkout_session?.metadata || {};
function findSlot(st, d) {
  const md = meta(d);
  const sessionId = d?.checkout_session_id || d?.session_id;
  return st.slots.find((x) => sessionId && x.sessionId === sessionId)
    || st.slots.find((x) => d?.payment_id && x.paymentId === d.payment_id)
    || (Number(md.season) === st.season ? st.slots.find((x) => x.n === Number(md.slot)) : null);
}

export function handleEvent(event) {
  const d = event?.data || {};
  return locked(async () => {
    const st = load();
    const slot = findSlot(st, d);

    switch (event?.type) {
      case 'payment.succeeded': {
        if (!slot) { console.error('Paid webhook did not match a slot', d.payment_id); await record({ type: 'unmatched_payment', paymentId: d.payment_id, cents: d.total_amount }); return; }
        if (slot.paymentId === d.payment_id && slot.status !== 'held' && slot.status !== 'open') return; // repeat delivery
        const md = meta(d);
        Object.assign(slot, {
          status: 'review',
          holdUntil: null,
          paymentId: d.payment_id ?? null,
          paidCents: d.total_amount ?? slot.amount ?? null,
          paidAt: Date.now(),
          sponsor: slot.sponsor || { name: md.sponsor_name, url: md.sponsor_url },
          email: slot.email || d.customer?.email || null,
          contact: slot.contact || md.contact || null,
        });
        await save();
        await record({ type: 'paid', slot: slot.n, paymentId: slot.paymentId, cents: slot.paidCents, sponsor: slot.sponsor, email: slot.email, contact: slot.contact });
        mailPaid(slot);
        return;
      }
      case 'payment.failed':
      case 'payment.cancelled':
        if (slot?.status === 'held') { reopen(slot); await save(); }
        await record({ type: event.type, slot: slot?.n ?? null, paymentId: d.payment_id ?? null });
        return;
      case 'refund.succeeded': {
        // Covers refunds started here and ones made by hand in the Dodo dashboard.
        const s = st.slots.find((x) => x.paymentId && x.paymentId === d.payment_id);
        await record({ type: 'refunded', slot: s?.n ?? null, paymentId: d.payment_id ?? null, refundId: d.refund_id ?? null, cents: d.amount ?? null });
        if (s && s.status !== 'open') { reopen(s); await save(); }
        return;
      }
      case 'refund.failed':
        await record({ type: 'refund_failed', paymentId: d.payment_id ?? null, refundId: d.refund_id ?? null });
        mailAdmin('Refund failed', `<p>Dodo could not process refund <code>${esc(d.refund_id)}</code> for payment <code>${esc(d.payment_id)}</code>. Check the Dodo dashboard.</p>`);
        return;
      default:
    }
  });
}

/* ---------- review: signed links in the admin email ---------- */

function reviewSecret() {
  const s = process.env.REVIEW_SECRET || process.env.DODO_WEBHOOK_SECRET;
  if (!s) throw new SlotError('REVIEW_SECRET missing', 500);
  return s;
}
const sign = (slot, paymentId, action, exp) => createHmac('sha256', reviewSecret()).update(`${slot}|${paymentId}|${action}|${exp}`).digest('base64url');

export function reviewLink(slot, paymentId, action) {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const q = new URLSearchParams({ slot: String(slot), pay: paymentId, action, exp: String(exp), sig: sign(slot, paymentId, action, exp) });
  return `${site()}/api/sponsor/review?${q}`;
}

export function checkReviewLink(q) {
  const slot = Number(q.get('slot')), pay = q.get('pay'), action = q.get('action'), exp = Number(q.get('exp')), sig = q.get('sig') || '';
  if (!['approve', 'reject'].includes(action) || !pay || !slot || !exp) return null;
  if (exp < Date.now()) return null;
  const want = Buffer.from(sign(slot, pay, action, exp)), got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return { slot, pay, action };
}

/** Look up a slot for the review page. */
export async function reviewTarget(n, paymentId) {
  const st = await sweep();
  const slot = st.slots.find((x) => x.n === n);
  return slot && slot.paymentId === paymentId ? { ...slot, slide: SLIDES[n - 1] } : null;
}

export async function approve(n, paymentId) {
  await sweep();
  return locked(async () => {
    const slot = load().slots.find((x) => x.n === n);
    if (!slot || slot.paymentId !== paymentId) throw new SlotError('This sponsorship no longer exists.', 404);
    if (slot.status === 'live') return 'already';
    if (slot.status !== 'review') throw new SlotError(`This slot is ${slot.status}, so it can't be approved.`, 409);
    Object.assign(slot, { status: 'live', liveAt: Date.now() });
    await save();
    await record({ type: 'approved', slot: n, paymentId });
    mailLive(slot);
    return 'done';
  });
}

export async function reject(n, paymentId) {
  await sweep();
  return locked(async () => {
    const slot = load().slots.find((x) => x.n === n);
    if (!slot || slot.paymentId !== paymentId) throw new SlotError('This sponsorship no longer exists.', 404);
    if (slot.status === 'open' || slot.status === 'held') return 'already';
    const paid = slot.paidCents || slot.amount || 0;
    const refund = Math.round(paid * (1 - FEE_RATE));
    const r = await dodo('/refunds', {
      payment_id: paymentId,
      reason: 'Sponsor not a fit for Git Wrapped (10% processing fee kept)',
      items: [{ item_id: process.env.DODO_PRODUCT_ID, amount: refund }],
      metadata: { season: season(), slot: n },
    });
    const snapshot = { ...slot };
    reopen(slot);
    await save();
    await record({ type: 'rejected', slot: n, paymentId, refundCents: refund, feeCents: paid - refund, refundId: r.refund_id ?? null, refundStatus: r.status ?? null });
    mailRejected(snapshot, refund, paid - refund);
    return 'done';
  });
}

/* ---------- emails ---------- */

function mailAdmin(subject, html) {
  return sendMail({ to: process.env.ADMIN_EMAIL, subject: `[Git Wrapped] ${subject}`, html });
}

function mailPaid(slot) {
  const s = slot.sponsor || {};
  const slide = `slide ${pad(slot.n)} (${SLIDES[slot.n - 1]})`;
  mailAdmin(`New sponsor: ${s.name} paid ${dollars(slot.paidCents || 0)} for ${slide}`, `
    <h2 style="margin:0 0 8px">New sponsor to review</h2>
    <p><b>${esc(s.name)}</b> paid <b>${dollars(slot.paidCents || 0)}</b> for ${slide}.</p>
    <p>Website: <a href="${esc(s.url)}">${esc(s.url)}</a><br>Receipt email: ${esc(slot.email)}<br>Contact: <b>${esc(slot.contact || '—')}</b><br>Tagline: ${esc(s.tagline || '—')}<br>Logo: ${s.logo ? `<a href="${esc(s.logo)}">${esc(s.logo)}</a>` : '—'}<br>Payment: <code>${esc(slot.paymentId)}</code></p>
    ${cardPreview(s)}
    <p>${button(reviewLink(slot.n, slot.paymentId, 'approve'), 'Approve')}${button(reviewLink(slot.n, slot.paymentId, 'reject'), `Reject & refund ${dollars(Math.round((slot.paidCents || 0) * (1 - FEE_RATE)))}`, '#fff', '#C0362C')}</p>
    <p style="font-size:13px;color:#64635C">If you do nothing, this sponsor goes live automatically in 48 hours.</p>`);
  sendMail({ to: slot.email, subject: 'Your Git Wrapped sponsorship is reserved', html: `
    <h2 style="margin:0 0 8px">Thanks, ${esc(s.name)}!</h2>
    <p>We received your payment of <b>${dollars(slot.paidCents || 0)}</b> for ${slide} in the ${season()} season. The slot is reserved for you.</p>
    <p>We review every sponsor, and Git Wrapped favours developer tools. We'll confirm within 48 hours. Here is how your card will look:</p>
    ${cardPreview(s)}
    <p style="font-size:13px;color:#64635C">If your brand isn't a fit, we refund your payment minus a 10% processing fee.</p>` });
}

function mailLive(slot) {
  const s = slot.sponsor || {};
  sendMail({ to: slot.email, subject: 'Your Git Wrapped sponsorship is live', html: `
    <h2 style="margin:0 0 8px">You're live 🎉</h2>
    <p>${esc(s.name)} now appears on slide ${pad(slot.n)} (${SLIDES[slot.n - 1]}) of every ${season()} Git Wrapped story.</p>
    ${cardPreview(s)}
    <p>${button(`${site()}/sponsor`, 'See the sponsor page')}</p>` });
}

function mailRejected(slot, refund, fee) {
  const s = slot.sponsor || {};
  sendMail({ to: slot.email, subject: 'About your Git Wrapped sponsorship', html: `
    <h2 style="margin:0 0 8px">Thanks for your interest, ${esc(s.name)}</h2>
    <p>Git Wrapped is built for developers, so we keep sponsor slots for developer tools and closely related products. After review, we decided this sponsorship isn't the right fit.</p>
    <p>We've refunded <b>${dollars(refund)}</b> to your original payment method (your payment minus a ${dollars(fee)} processing fee). It usually arrives within 5–10 business days.</p>` });
  mailAdmin(`Rejected and refunded ${s.name}`, `<p>Slide ${pad(slot.n)} is open again. Refunded ${dollars(refund)}, kept ${dollars(fee)}.</p>`);
}
