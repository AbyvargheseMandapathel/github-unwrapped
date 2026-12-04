'use client';
import { useEffect, useState } from 'react';

export const fmt = (n) => n.toLocaleString('en-US');
export const LV = ['var(--g0)', 'var(--g1)', 'var(--g2)', 'var(--g3)', 'var(--g4)'];

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Animated number that counts up from 0 when it mounts. */
export function Count({ to, ms = 1300 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return setV(to);
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return fmt(v);
}

/** Element whose width or height grows from 0 to `value`% after mount. */
export function Grow({ as: Tag = 'div', prop, value, className, style }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setV(value), 40);
    return () => clearTimeout(id);
  }, [value]);
  return <Tag className={className} style={{ ...style, [prop]: `${v}%` }} />;
}
