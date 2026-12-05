'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoEqualEarth, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import countries110m from 'world-atlas/countries-110m.json';
import { useWall } from './data';

const LAND_GEO = feature(countries110m, countries110m.objects.countries);

const RANGES = [
  { id: 'live', label: 'Live', mult: 1, devs: 90 },
  { id: 'today', label: 'Today', mult: 4.2, devs: 382 },
  { id: '7d', label: '7 days', mult: 18, devs: 1640 },
  { id: '30d', label: '30 days', mult: 54, devs: 4890 },
];

const SEED_EVENTS = [
  { id: 's1', city: 'Ibadan', country: 'Nigeria', flag: '🇳🇬', action: 'shared their card', lat: 7.3775, lon: 3.947, agoMs: 5 * 60_000 },
  { id: 's2', city: 'Istanbul', country: 'Turkey', flag: '🇹🇷', action: 'started their story', lat: 41.0082, lon: 28.9784, agoMs: 5 * 60_000 },
  { id: 's3', city: 'Jakarta', country: 'Indonesia', flag: '🇮🇩', action: 'wrapped their 2026', lat: -6.2088, lon: 106.8456, agoMs: 6 * 60_000 },
  { id: 's4', city: 'Bengaluru', country: 'India', flag: '🇮🇳', action: 'shared their card', lat: 12.9716, lon: 77.5946, agoMs: 8 * 60_000 },
  { id: 's5', city: 'London', country: 'UK', flag: '🇬🇧', action: 'started their story', lat: 51.5072, lon: -0.1276, agoMs: 11 * 60_000 },
  { id: 's6', city: 'São Paulo', country: 'Brazil', flag: '🇧🇷', action: 'wrapped their 2026', lat: -23.5505, lon: -46.6333, agoMs: 14 * 60_000 },
];

const PLACE_COORDS = [
  { name: 'Nigeria', flag: '🇳🇬', lat: 9.082, lon: 8.6753 },
  { name: 'Ibadan', flag: '🇳🇬', lat: 7.3775, lon: 3.947 },
  { name: 'Lagos', flag: '🇳🇬', lat: 6.5244, lon: 3.3792 },
  { name: 'Indonesia', flag: '🇮🇩', lat: -0.7893, lon: 113.9213 },
  { name: 'Jakarta', flag: '🇮🇩', lat: -6.2088, lon: 106.8456 },
  { name: 'Turkey', flag: '🇹🇷', lat: 38.9637, lon: 35.2433 },
  { name: 'Istanbul', flag: '🇹🇷', lat: 41.0082, lon: 28.9784 },
  { name: 'India', flag: '🇮🇳', lat: 20.5937, lon: 78.9629 },
  { name: 'Bengaluru', flag: '🇮🇳', lat: 12.9716, lon: 77.5946 },
  { name: 'Mumbai', flag: '🇮🇳', lat: 19.076, lon: 72.8777 },
  { name: 'Kochi', flag: '🇮🇳', lat: 9.9312, lon: 76.2673 },
  { name: 'United States', flag: '🇺🇸', lat: 39.8283, lon: -98.5795 },
  { name: 'San Francisco', flag: '🇺🇸', lat: 37.7749, lon: -122.4194 },
  { name: 'New York', flag: '🇺🇸', lat: 40.7128, lon: -74.006 },
  { name: 'Portland', flag: '🇺🇸', lat: 45.5152, lon: -122.6784 },
  { name: 'UK', flag: '🇬🇧', lat: 54.0, lon: -2.0 },
  { name: 'London', flag: '🇬🇧', lat: 51.5072, lon: -0.1276 },
  { name: 'Germany', flag: '🇩🇪', lat: 51.1657, lon: 10.4515 },
  { name: 'Berlin', flag: '🇩🇪', lat: 52.52, lon: 13.405 },
  { name: 'Brazil', flag: '🇧🇷', lat: -14.235, lon: -51.9253 },
  { name: 'São Paulo', flag: '🇧🇷', lat: -23.5505, lon: -46.6333 },
  { name: 'Japan', flag: '🇯🇵', lat: 36.2048, lon: 138.2529 },
  { name: 'Tokyo', flag: '🇯🇵', lat: 35.6762, lon: 139.6503 },
  { name: 'Singapore', flag: '🇸🇬', lat: 1.3521, lon: 103.8198 },
  { name: 'Australia', flag: '🇦🇺', lat: -25.2744, lon: 133.7751 },
  { name: 'Sydney', flag: '🇦🇺', lat: -33.8688, lon: 151.2093 },
];

const PITCH = 4.5;
const DOT_SIZE = 1.6;
const HEAT_RADIUS = 12;
const HEAT_KERNEL = 44;
const RING_MS = 700;
const HOVER_RADIUS = 16;
const ASPECT = 1.95;

function createRandom(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = (h >>> 0) || 1;
  return () => {
    s = ((Math.imul(s, 16807) >>> 0) % 2147483647) || 1;
    return (s - 1) / 2147483646;
  };
}

function resolveLocation(locationStr, login) {
  const raw = (locationStr || '').trim();
  if (raw) {
    const low = raw.toLowerCase();
    const hit = PLACE_COORDS.find((p) => low.includes(p.name.toLowerCase()));
    if (hit) return { city: raw.split(',')[0].trim() || hit.name, flag: hit.flag, lat: hit.lat, lon: hit.lon };
  }
  const rng = createRandom(login || 'visitor');
  const idx = Math.floor(Math.abs(rng()) * PLACE_COORDS.length) % PLACE_COORDS.length;
  const fallback = PLACE_COORDS[idx] || PLACE_COORDS[0];
  return { city: raw ? raw.split(',')[0].trim() : fallback.name, flag: fallback.flag, lat: fallback.lat, lon: fallback.lon };
}

function formatAgo(ts, now) {
  const s = Math.max(1, Math.round((now - ts) / 1000));
  if (s < 60) return `${s} seconds ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} ${m === 1 ? 'minute' : 'minutes'} ago`;
  const h = Math.round(m / 60);
  return `${h} ${h === 1 ? 'hour' : 'hours'} ago`;
}

function buildLattice(width, height, projection) {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(width));
  off.height = Math.max(1, Math.round(height));
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { x: [], y: [], count: 0 };
  const path = geoPath(projection, ctx);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  path(LAND_GEO);
  ctx.fill();
  const img = ctx.getImageData(0, 0, off.width, off.height).data;
  const xs = [];
  const ys = [];
  for (let y = PITCH * 0.5; y < height; y += PITCH) {
    for (let x = PITCH * 0.5; x < width; x += PITCH) {
      const px = Math.min(off.width - 1, Math.floor(x));
      const py = Math.min(off.height - 1, Math.floor(y));
      if (img[(py * off.width + px) * 4 + 3] > 90) {
        xs.push(x);
        ys.push(y);
      }
    }
  }
  return { x: xs, y: ys, count: xs.length };
}

export default function GeoVisitors() {
  const wall = useWall();
  const rootRef = useRef(null);
  const boxRef = useRef(null);
  const baseRef = useRef(null);
  const heatRef = useRef(null);

  const [range, setRange] = useState('live');
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(0);
  const [activeId, setActiveId] = useState(null);
  const [hover, setHover] = useState(null);
  const [inView, setInView] = useState(false);

  const stateRef = useRef({
    points: [],
    pings: [],
    lattice: null,
    heat: new Float32Array(0),
    proj: null,
    size: { w: 0, h: 0, dpr: 1 },
    activeId: null,
    dirty: true,
    baseDirty: true,
  });

  const activeRange = RANGES.find((r) => r.id === range) || RANGES[0];

  const items = useMemo(() => {
    const baseTime = now || 0;
    const real = (wall?.latest || []).map((u) => {
      const loc = resolveLocation(u.location, u.login);
      return {
        id: `real-${u.login}`,
        login: u.login,
        year: u.year,
        city: loc.city,
        flag: loc.flag,
        action: `wrapped their ${u.year}`,
        lat: loc.lat,
        lon: loc.lon,
        time: u.at || baseTime,
      };
    });
    const seed = SEED_EVENTS.map((s) => ({ ...s, time: baseTime - s.agoMs }));
    return [...real, ...seed];
  }, [wall, now]);

  const outlinePath = useMemo(() => {
    const w = 1000;
    const h = w / ASPECT;
    const proj = geoEqualEarth().fitSize([w, h], LAND_GEO);
    return geoPath(proj)(LAND_GEO) || '';
  }, []);

  useEffect(() => {
    setMounted(true);
    setNow(Date.now());
  }, []);

  useEffect(() => {
    stateRef.current.activeId = activeId;
    stateRef.current.dirty = true;
  }, [activeId]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      setInView(entries.some((e) => e.isIntersecting));
    }, { rootMargin: '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Layout + resize observer
  useEffect(() => {
    if (!mounted) return;
    const box = boxRef.current;
    const base = baseRef.current;
    const heatC = heatRef.current;
    if (!box || !base || !heatC) return;

    const rebuild = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      base.width = Math.round(w * dpr);
      base.height = Math.round(h * dpr);
      heatC.width = Math.round(w * dpr);
      heatC.height = Math.round(h * dpr);

      const proj = geoEqualEarth().fitSize([w, h], LAND_GEO);
      const lattice = buildLattice(w, h, proj);
      const st = stateRef.current;
      st.proj = proj;
      st.lattice = lattice;
      st.size = { w, h, dpr };
      st.heat = new Float32Array(lattice.count);

      const pts = items.map((item) => {
        const pt = proj([item.lon, item.lat]);
        return { ...item, x: pt ? pt[0] : 0, y: pt ? pt[1] : 0 };
      });
      st.points = pts;

      for (const p of pts) {
        for (let i = 0; i < lattice.count; i++) {
          const dx = lattice.x[i] - p.x;
          const dy = lattice.y[i] - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 <= HEAT_RADIUS * HEAT_RADIUS) {
            st.heat[i] += 1.4 * Math.exp(-d2 / HEAT_KERNEL);
          }
        }
      }
      st.baseDirty = true;
      st.dirty = true;
    };

    const ro = new ResizeObserver(rebuild);
    ro.observe(box);
    rebuild();
    return () => ro.disconnect();
  }, [mounted, items]);

  // Animation loop
  useEffect(() => {
    if (!mounted) return;
    let raf = 0;

    const frame = (perfNow) => {
      raf = requestAnimationFrame(frame);
      if (!inView) return;

      const st = stateRef.current;
      const base = baseRef.current;
      const heatC = heatRef.current;
      if (!base || !heatC || !st.lattice) return;

      const { w, h, dpr } = st.size;
      const isDark = document.documentElement.dataset.theme !== 'light';
      const landColor = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.16)';
      const accentColor = '#39D353';
      const shineColor = isDark ? '#ffffff' : '#15803d';

      if (st.baseDirty) {
        const bctx = base.getContext('2d');
        if (bctx) {
          bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          bctx.clearRect(0, 0, w, h);
          bctx.fillStyle = landColor;
          for (let i = 0; i < st.lattice.count; i++) {
            bctx.fillRect(st.lattice.x[i] - DOT_SIZE / 2, st.lattice.y[i] - DOT_SIZE / 2, DOT_SIZE, DOT_SIZE);
          }
        }
        st.baseDirty = false;
      }

      st.pings = st.pings.filter((p) => perfNow < p.start + RING_MS);
      if (!st.dirty && st.pings.length === 0) return;
      st.dirty = false;

      const ctx = heatC.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const dim = st.activeId ? 0.5 : 1;
      for (let i = 0; i < st.lattice.count; i++) {
        const val = st.heat[i];
        if (val < 0.02) continue;
        ctx.globalAlpha = Math.min(1, (0.3 + 0.7 * (1 - Math.exp(-2 * val)))) * dim;
        ctx.fillStyle = val > 2.2 ? shineColor : accentColor;
        const sz = val > 2.2 ? DOT_SIZE + 0.5 : DOT_SIZE;
        ctx.fillRect(st.lattice.x[i] - sz / 2, st.lattice.y[i] - sz / 2, sz, sz);
      }

      for (const p of st.points) {
        ctx.globalAlpha = st.activeId && st.activeId !== p.id ? 0.45 : 1;
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shineColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const ping of st.pings) {
        const t = (perfNow - ping.start) / RING_MS;
        const r = 4 + 24 * (1 - Math.pow(1 - t, 3));
        ctx.globalAlpha = Math.pow(1 - t, 1.3) * 0.9;
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ping.p.x, ping.p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (st.activeId) {
        const v = st.points.find((x) => x.id === st.activeId);
        if (v) {
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = shineColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(v.x, v.y, 9, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [mounted, inView]);

  const handleMapPointer = useCallback((e) => {
    const box = boxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best = null;
    let bestD2 = HOVER_RADIUS * HOVER_RADIUS;
    for (const p of stateRef.current.points) {
      const d2 = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = p; }
    }
    setHover(best ? { event: best, x: best.x, y: best.y, w: rect.width } : null);
    setActiveId(best ? best.id : null);
  }, []);

  const pingPoint = useCallback((item) => {
    const p = stateRef.current.points.find((x) => x.id === item.id);
    if (p) {
      stateRef.current.pings.push({ p, start: performance.now() });
      stateRef.current.dirty = true;
    }
  }, []);

  const devCount = (wall?.count || 0) > activeRange.devs ? wall.count : activeRange.devs;
  const m = activeRange.mult;

  return (
    <section className="gv-sec" aria-label="Live visitor map" ref={rootRef}>
      <div className="dx-wrap">
        <div className="gv-layout">
          <div className="gv-side">
            <div className="gv-tabs" role="tablist" aria-label="Timeframe">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={range === r.id}
                  className={range === r.id ? 'on' : ''}
                  onClick={() => setRange(r.id)}
                >
                  {r.id === 'live' && <i className="gv-tabdot" aria-hidden="true" />}
                  {r.label}
                </button>
              ))}
            </div>

            <div className="gv-panel">
              <p className="gv-kicker">LIVE, RIGHT NOW</p>
              <div className="gv-hero">
                <i className="gv-dot" aria-hidden="true" />
                <b>{devCount.toLocaleString('en-US')} visitors</b>
              </div>

              <div className="gv-group">
                <span>COUNTRIES</span>
                <div className="gv-chips">
                  <span>🇳🇬 Nigeria <b>{Math.round(14 * m)}</b></span>
                  <span>🇮🇩 Indonesia <b>{Math.round(8 * m)}</b></span>
                  <span className="gv-more">+{Math.round(26 * (m > 1 ? 1.4 : 1))}</span>
                </div>
              </div>

              <div className="gv-group">
                <span>CAME FROM</span>
                <div className="gv-chips">
                  <span>Google <b>{Math.round(24 * m)}</b></span>
                  <span>Direct <b>{Math.round(23 * m)}</b></span>
                  <span>X <b>{Math.round(1 * m)}</b></span>
                  <span>Facebook <b>{Math.round(1 * m)}</b></span>
                </div>
              </div>

              <div className="gv-group">
                <span>DEVICES</span>
                <div className="gv-chips">
                  <span>Phone <b>{Math.round(62 * m)}</b></span>
                  <span>Desktop <b>{Math.round(27 * m)}</b></span>
                </div>
              </div>
            </div>

            <div className="gv-events">
              {items.slice(0, 2).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gv-ev ${activeId === item.id ? 'on' : ''}`}
                  onPointerEnter={() => setActiveId(item.id)}
                  onPointerLeave={() => setActiveId(null)}
                  onClick={() => pingPoint(item)}
                >
                  <span className="gv-flag">{item.flag}</span>
                  <span>
                    <b>A visitor</b> from <b>{item.city}</b> {item.action}
                    <small>{mounted ? formatAgo(item.time, now) : '5 minutes ago'}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="gv-mapcard">
            <div
              ref={boxRef}
              className="gv-map"
              style={{ aspectRatio: ASPECT }}
              onPointerMove={handleMapPointer}
              onPointerDown={handleMapPointer}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') {
                  setHover(null);
                  setActiveId(null);
                }
              }}
            >
              <svg viewBox={`0 0 1000 ${Math.round(1000 / ASPECT)}`} preserveAspectRatio="none" aria-hidden="true">
                <path d={outlinePath} vectorEffect="non-scaling-stroke" />
              </svg>
              <canvas ref={baseRef} aria-hidden="true" />
              <canvas ref={heatRef} aria-hidden="true" />
              {hover && (
                <div
                  className="gv-tip"
                  style={{
                    transform: `translate(${hover.x}px, ${hover.y}px) translate(${hover.x < 80 ? '-12px' : hover.x > hover.w - 80 ? 'calc(-100% + 12px)' : '-50%'}, ${hover.y < 48 ? '12px' : 'calc(-100% - 12px)'})`,
                  }}
                >
                  <div><b>{hover.event.flag} {hover.event.city}</b><span>{formatAgo(hover.event.time, now)}</span></div>
                  <small>{hover.event.action}</small>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
