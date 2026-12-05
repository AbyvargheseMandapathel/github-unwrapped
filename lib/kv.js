// Storage: Redis (your own server, e.g. on the VPS). Set REDIS_URL, e.g. redis://:password@127.0.0.1:6379/0
// Without it, data lives in memory only (fine for local dev; lost on restart). Nothing is written to disk.
import Redis from 'ioredis';

export const hasRedis = () => Boolean(process.env.REDIS_URL);

function client() {
  const g = globalThis.__wrappedRedis ??= {};
  if (!g.client) {
    g.client = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2, enableReadyCheck: true, lazyConnect: false });
    g.client.on('error', (e) => console.error('[redis]', e.message));
  }
  return g.client;
}

/** Run several Redis commands in one round trip. Returns their results in order. */
export async function pipe(cmds) {
  if (!cmds.length) return [];
  if (!hasRedis()) return cmds.map((c) => mem(c));
  const res = await client().pipeline(cmds.map(([op, ...args]) => [op.toLowerCase(), ...args.map(String)])).exec();
  return res.map(([err, r]) => { if (err) throw err; return r; });
}
export const cmd = async (...c) => (await pipe([c]))[0];

export const getJson = async (key) => { const v = await cmd('GET', key); return v == null ? null : JSON.parse(v); };
export const setJson = (key, val, ttlMs) => (ttlMs ? cmd('SET', key, JSON.stringify(val), 'PX', Math.ceil(ttlMs)) : cmd('SET', key, JSON.stringify(val)));

/**
 * Cross-instance lock: only one server at a time runs fn for this name.
 * Waits up to ~10s for the lock; the lock expires on its own after 15s if a server dies.
 */
export async function withLock(name, fn) {
  const key = `lock:${name}`;
  const id = Math.random().toString(36).slice(2);
  for (let i = 0; ; i++) {
    if (await cmd('SET', key, id, 'NX', 'PX', 15000)) break;
    if (i > 100) throw new Error('Busy, try again');
    await new Promise((r) => setTimeout(r, 100));
  }
  try { return await fn(); }
  finally {
    if (hasRedis()) await cmd('EVAL', 'if redis.call("GET",KEYS[1])==ARGV[1] then return redis.call("DEL",KEYS[1]) else return 0 end', 1, key, id).catch(() => {});
    else if (mstore().get(key)?.v === id) mstore().delete(key);
  }
}

/* ---------- in-memory stand-in for the commands used above (dev only) ---------- */

const mstore = () => (globalThis.__wrappedKv ??= new Map()); // key -> { v, exp }
function live(key) {
  const e = mstore().get(key);
  if (e && e.exp && e.exp < Date.now()) { mstore().delete(key); return undefined; }
  return e;
}
const val = (key, init) => { let e = live(key); if (!e) { e = { v: init() }; mstore().set(key, e); } return e.v; };

function mem([op, key, ...a]) {
  op = op.toUpperCase();
  const m = mstore();
  switch (op) {
    case 'GET': return live(key)?.v ?? null;
    case 'MGET': return [key, ...a].map((k) => live(k)?.v ?? null);
    case 'SET': {
      const nx = a.includes('NX'), px = a.indexOf('PX');
      if (nx && live(key)) return null;
      m.set(key, { v: String(a[0]), exp: px > -1 ? Date.now() + Number(a[px + 1]) : 0 });
      return 'OK';
    }
    case 'DEL': return m.delete(key) ? 1 : 0;
    case 'INCRBY': { const e = live(key); const n = Number(e?.v || 0) + Number(a[0]); m.set(key, { v: String(n), exp: e?.exp || 0 }); return n; }
    case 'SADD': { const s = val(key, () => new Set()); const had = s.has(a[0]); s.add(a[0]); return had ? 0 : 1; }
    case 'SRANDMEMBER': { const s = live(key)?.v; return s ? [...s].slice(0, Number(a[0] ?? 1)) : []; }
    case 'SCARD': return live(key)?.v.size ?? 0;
    case 'HGET': return live(key)?.v.get(a[0]) ?? null;
    case 'HSET': { const h = val(key, () => new Map()); for (let i = 0; i < a.length; i += 2) h.set(a[i], String(a[i + 1])); return 1; }
    case 'HMGET': { const h = live(key)?.v; return a.map((f) => h?.get(f) ?? null); }
    case 'ZADD': { const z = val(key, () => new Map()); z.set(a[1], Number(a[0])); return 1; }
    case 'ZREVRANGE': {
      const z = live(key)?.v; if (!z) return [];
      const sorted = [...z].sort((x, y) => y[1] - x[1]).slice(Number(a[0]), Number(a[1]) === -1 ? undefined : Number(a[1]) + 1);
      return a.includes('WITHSCORES') ? sorted.flatMap(([k, s]) => [k, String(s)]) : sorted.map(([k]) => k);
    }
    case 'ZCOUNT': { const z = live(key)?.v; return z ? [...z.values()].filter((s) => s >= Number(a[0])).length : 0; }
    case 'ZREMRANGEBYRANK': { // keep only the top entries (used with 0, -(keep+1))
      const z = live(key)?.v; if (!z) return 0;
      const asc = [...z].sort((x, y) => x[1] - y[1]);
      const stop = Number(a[1]) < 0 ? asc.length + Number(a[1]) : Number(a[1]);
      const drop = asc.slice(Number(a[0]), stop + 1); drop.forEach(([k]) => z.delete(k)); return drop.length;
    }
    case 'SMEMBERS': return [...(live(key)?.v || [])];
    case 'SISMEMBER': return live(key)?.v.has(a[0]) ? 1 : 0;
    case 'HDEL': { const h = live(key)?.v; return h?.delete(a[0]) ? 1 : 0; }
    case 'ZCARD': return live(key)?.v.size ?? 0;
    case 'ZREM': { const z = live(key)?.v; return z?.delete(a[0]) ? 1 : 0; }
    case 'ZREVRANK': {
      const z = live(key)?.v; if (!z?.has(a[0])) return null;
      return [...z].sort((x, y) => y[1] - x[1]).findIndex(([k]) => k === a[0]);
    }
    case 'RPUSH': { const l = val(key, () => []); l.push(...a); return l.length; }
    case 'LRANGE': { const l = live(key)?.v || []; return l.slice(Number(a[0]), Number(a[1]) === -1 ? undefined : Number(a[1]) + 1); }
    case 'EXPIRE': { const e = live(key); if (e) e.exp = Date.now() + Number(a[0]) * 1000; return e ? 1 : 0; }
    default: throw new Error(`kv memory: ${op} not supported`);
  }
}
