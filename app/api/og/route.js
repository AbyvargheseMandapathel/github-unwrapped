import { ImageResponse } from 'next/og';
import { cachedStats, parseQuery } from '@/lib/server';
import { rateLimit } from '@/lib/guard';
import { GREEN, Grid, Mark, OG_SIZE } from '@/lib/og';

export const dynamic = 'force-dynamic';

const fmt = (n) => n.toLocaleString('en-US');

// GET /api/og?username=octocat&year=2026: the share image for one person's Wrapped link.
export async function GET(req) {
  const limited = await rateLimit(req, 'og', 60, 60);
  if (limited) return limited;
  let s = null;
  try {
    const { username, year } = parseQuery(req.url);
    s = await cachedStats(username, year);
  } catch { /* fall through to the generic image */ }
  if (!s) return Response.redirect(new URL('/opengraph-image', req.url), 302);

  const max = Math.max(1, ...s.calendar);
  const dow = s.calendarStart ? new Date(`${s.calendarStart}T00:00:00Z`).getUTCDay() : 0;
  const levels = [...Array(dow).fill(0), ...s.calendar.map((c) => (c ? Math.min(4, Math.ceil((c / max) * 4)) : 0))];
  const tiles = [
    ['Contributions', fmt(s.totals.contributions), GREEN, '#000'],
    ['Longest streak', `${s.streaks.longest.length} days`, '#FF5FAE', '#000'],
    ['Commits', fmt(s.totals.commits), '#B794F6', '#000'],
    ['Top language', s.topLanguages[0]?.name || '—', '#F2F0E9', '#111'],
  ];

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 56, background: '#050505', color: '#F5F5F2' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.user.avatarUrl} width={84} height={84} style={{ borderRadius: 20 }} alt="" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 46, fontWeight: 900, letterSpacing: -1.5 }}>{`${s.user.name}'s ${s.year}`}</div>
            <div style={{ fontSize: 24, color: '#8A8A86' }}>{`@${s.user.login} · ${s.archetype.name}`}</div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12, fontSize: 24, fontWeight: 800 }}><Mark size={44} />Git Wrapped</div>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          {tiles.map(([label, value, bg, ink]) => (
            <div key={label} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: 170, padding: 22, borderRadius: 26, background: bg, color: ink }}>
              <div style={{ fontSize: 18, fontWeight: 700, opacity: 0.7 }}>{label}</div>
              <div style={{ fontSize: value.length > 9 ? 40 : 54, fontWeight: 900, letterSpacing: -2 }}>{value}</div>
            </div>
          ))}
        </div>
        <Grid levels={levels} cell={14} gap={4} />
      </div>
    ),
    { ...OG_SIZE, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } },
  );
}
