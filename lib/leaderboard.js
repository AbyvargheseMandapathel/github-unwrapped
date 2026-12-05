// Leaderboard: one score out of 100 per person per year (see lib/score.js).
//
// Redis holds the fast ranking:
//   lb:<year>        sorted set  login_key -> encoded score (higher score first; same score: reached first ranks higher)
//   lb:<year>:info   hash        login_key -> JSON { login, name, avatarUrl, archetype, lang, score, parts, reachedAt }
//   lb:hidden        set         login_keys removed by request (never ranked again)
// Postgres table `leaderboard` is the permanent copy: Redis can be rebuilt from it (rebuildYear).
import { cmd, pipe } from './kv.js';
import { hasDb, ready, sql } from './db.js';
import { computeScore, SCORE_VERSION } from './score.js';
import { cachedStatsMany } from './server.js';

const DAY = 24 * 60 * 60 * 1000;
const MIN_ACCOUNT_AGE = 30 * DAY; // brand-new accounts are not ranked
const EPOCH = Date.UTC(2024, 0, 1);
const TOP = 100;

const zkey = (year) => `lb:${year}`;
const ikey = (year) => `lb:${year}:info`;
const HIDDEN = 'lb:hidden';

const g = globalThis.__wrappedLb ??= { memo: new Map() };

/** Sorted-set score: score*10 in the high digits, "earlier is better" in the low ones. */
function encode(score, reachedAt) {
  const secs = Math.max(0, Math.floor((reachedAt - EPOCH) / 1000));
  return Math.round(score * 10) * 1e10 + (1e10 - 1 - secs);
}

const tooNew = (stats) => {
  const c = stats.user?.createdAt ? Date.parse(stats.user.createdAt) : NaN;
  return Number.isFinite(c) && Date.now() - c < MIN_ACCOUNT_AGE;
};

/**
 * Called for every real unwrap. Never throws: the leaderboard must not break someone's Wrapped.
 * Returns 'ranked', 'hidden', 'too-new' or 'error'.
 */
export async function recordScore(stats) {
  try {
    const { user, year } = stats;
    const key = user.login.toLowerCase();
    const { total, parts } = computeScore(stats);
    const [hidden, prevRaw] = await pipe([['SISMEMBER', HIDDEN, key], ['HGET', ikey(year), key]]);
    if (Number(hidden)) return 'hidden';
    if (tooNew(stats)) { await cmd('ZREM', zkey(year), key); return 'too-new'; }

    const prev = prevRaw ? JSON.parse(prevRaw) : null;
    const reachedAt = prev && prev.score === total ? prev.reachedAt : Date.now();
    const info = {
      login: user.login, name: user.name, avatarUrl: user.avatarUrl,
      archetype: stats.archetype?.name || null, lang: stats.topLanguages?.[0]?.name || null,
      score: total, parts, reachedAt,
    };
    await pipe([
      ['ZADD', zkey(year), encode(total, reachedAt), key],
      ['HSET', ikey(year), key, JSON.stringify(info)],
    ]);
    g.memo.delete(year);

    // Permanent copy, in the background: a slow database never slows down a Wrapped.
    if (hasDb()) saveToDb(stats, key, total, parts, info).catch((e) => console.error('Leaderboard DB write failed:', e.message));
    return 'ranked';
  } catch (e) { console.error('Could not record score:', e.message); return 'error'; }
}

async function saveToDb(stats, key, total, parts, info) {
  await ready();
  const t = stats.totals;
  const details = {
    name: info.name, avatarUrl: info.avatarUrl, archetype: info.archetype, lang: info.lang,
    activeDays: stats.activeDays, daysInRange: stats.daysInRange, longestStreak: stats.streaks.longest.length,
    contributions: t.contributions, pullRequests: t.pullRequests, reviews: t.reviews, commits: t.commits,
  };
  await sql()`insert into leaderboard (year, login_key, login, score, parts, info, score_version, reached_at)
    values (${stats.year}, ${key}, ${stats.user.login}, ${total}, ${sql().json(parts)}, ${sql().json(details)}, ${SCORE_VERSION}, ${new Date(info.reachedAt)})
    on conflict (year, login_key) do update set
      login = excluded.login, score = excluded.score, parts = excluded.parts, info = excluded.info,
      score_version = excluded.score_version, updated_at = now(),
      reached_at = case when leaderboard.score = excluded.score then leaderboard.reached_at else excluded.reached_at end`;
}

/** Top 100 for a year, plus one person's rank if `login` is given. Top list is reused for 10s. */
export async function getBoard(year, login) {
  let top = g.memo.get(year);
  if (!top || Date.now() - top.at > 10_000) {
    const [keys, count] = await pipe([['ZREVRANGE', zkey(year), 0, TOP - 1], ['ZCARD', zkey(year)]]);
    const infos = keys.length ? await cmd('HMGET', ikey(year), ...keys) : [];
    top = {
      at: Date.now(),
      count: Number(count) || 0,
      rows: keys.map((k, i) => ({ rank: i + 1, ...JSON.parse(infos[i] || `{"login":"${k}"}`) })),
    };
    g.memo.set(year, top);
  }
  let me = null;
  if (login) {
    const key = login.toLowerCase();
    const [rank, raw] = await pipe([['ZREVRANK', zkey(year), key], ['HGET', ikey(year), key]]);
    if (rank !== null && raw) me = { rank: Number(rank) + 1, ...JSON.parse(raw) };
  }
  return { year, count: top.count, rows: top.rows, me };
}

/** Remove someone from every leaderboard, now and for future unwraps. */
export async function hideLogin(login) {
  const key = login.toLowerCase();
  const y = new Date().getUTCFullYear();
  const years = [y, y - 1, y - 2];
  await pipe([['SADD', HIDDEN, key], ...years.flatMap((yr) => [['ZREM', zkey(yr), key], ['HDEL', ikey(yr), key]])]);
  years.forEach((yr) => g.memo.delete(yr));
  if (hasDb()) { await ready(); await sql()`update leaderboard set hidden = true where login_key = ${key}`; }
}

/** Refill a year's Redis ranking from the database (after Redis data loss, or a formula change). */
export async function rebuildYear(year) {
  await ready();
  const rows = await sql()`select login_key, login, score, parts, info, reached_at from leaderboard
    where year = ${year} and not hidden`;
  const cmds = [['DEL', zkey(year)], ['DEL', ikey(year)]];
  for (const r of rows) {
    const reachedAt = new Date(r.reached_at).getTime();
    const info = { login: r.login, name: r.info.name, avatarUrl: r.info.avatarUrl, archetype: r.info.archetype, lang: r.info.lang, score: r.score, parts: r.parts, reachedAt };
    cmds.push(['ZADD', zkey(year), encode(r.score, reachedAt), r.login_key], ['HSET', ikey(year), r.login_key, JSON.stringify(info)]);
  }
  await pipe(cmds);
  g.memo.delete(year);
  return rows.length;
}

/** Everyone who has unwrapped `year` (database), or everyone on the wall (Redis only). Sorted, lowercase. */
async function knownLogins(year) {
  if (hasDb()) {
    await ready();
    const rows = await sql()`select login from profiles where ${year} = any(years) order by login_key`;
    return rows.map((r) => r.login);
  }
  const keys = await cmd('SMEMBERS', 'wall:logins');
  return [...keys].sort();
}

/**
 * Score people who unwrapped before the leaderboard existed (and later: refresh everyone).
 * Works in chunks so one request never runs long: call again with `next` until it is null.
 * Stats cached in the last 7 days are reused, so most people cost no GitHub request.
 */
export async function backfill(year, offset = 0, limit = 30) {
  const all = await knownLogins(year);
  const chunk = all.slice(offset, offset + limit);
  const results = await cachedStatsMany(chunk, year, { swr: true });
  const counts = { ranked: 0, hidden: 0, 'too-new': 0, error: 0, failed: 0 };
  const failed = [];
  for (let i = 0; i < chunk.length; i++) {
    const s = results[i];
    if (s instanceof Error) { counts.failed++; failed.push(chunk[i]); continue; }
    counts[await recordScore(s)]++;
  }
  const next = offset + chunk.length < all.length ? offset + chunk.length : null;
  return { year, total: all.length, offset, processed: chunk.length, next, counts, failed };
}

/** One person's rank (1-based), or null if not ranked. Never throws. */
export async function rankOf(year, login) {
  try {
    const r = await cmd('ZREVRANK', zkey(year), login.toLowerCase());
    return r === null ? null : Number(r) + 1;
  } catch { return null; }
}
