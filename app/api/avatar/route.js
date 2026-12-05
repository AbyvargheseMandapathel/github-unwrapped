// Same-origin copy of a GitHub avatar, so the share studio can draw it into a PNG
// without cross-origin fetches (which phone browsers and Brave Shields often block).
export async function GET(req) {
  const src = new URL(req.url).searchParams.get('src') || '';
  let url;
  try { url = new URL(src); } catch { return new Response('bad src', { status: 400 }); }
  if (url.protocol !== 'https:' || url.hostname !== 'avatars.githubusercontent.com') {
    return new Response('bad src', { status: 400 });
  }
  const r = await fetch(url, { next: { revalidate: 86400 } });
  if (!r.ok) return new Response('not found', { status: 502 });
  return new Response(r.body, {
    headers: {
      'Content-Type': r.headers.get('content-type') || 'image/png',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
