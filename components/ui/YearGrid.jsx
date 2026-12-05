'use client';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/utils/format';

// 5x7 pixel digits used to spell the year in contribution squares.
const DIGITS = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
};
// Dark-to-lime contribution levels for the black hero.
const LEVELS = ['#141414', '#0E4429', '#006D32', '#26A641', '#39D353'];
const PAD = 2; // empty weeks on each side of the digits

export default function YearGrid({ year }) {
  const word = String(year).split('');
  const cols = word.length * 6 - 1 + PAD * 2;
  const ref = useRef(null);

  useEffect(() => {
    const ink = new Set();
    word.forEach((d, k) => DIGITS[d].forEach((row, r) => [...row].forEach((bit, c) => {
      if (bit === '1') ink.add((PAD + k * 6 + c) * 7 + r);
    })));
    // Only the digits light up; every other square stays empty so the year reads clearly.
    const cells = [...ref.current.children];
    const reduce = prefersReducedMotion();
    const timers = cells.map((c, i) => {
      if (!ink.has(i)) return null;
      if (reduce) { c.dataset.l = 4; return null; }
      return setTimeout(() => { c.dataset.l = 4; }, 250 + Math.floor(i / 7) * 45 + (i % 7) * 12);
    });
    return () => timers.forEach((t) => t && clearTimeout(t));
  }, [year]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="yg" aria-hidden="true">
      <div className="yg-cells" ref={ref} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols * 7 }, (_, i) => <i key={i} data-l="0" />)}
      </div>
      <div className="yg-foot">
        <span>{year} contributions</span>
        <span className="yg-lv">Less {LEVELS.map((c) => <i key={c} style={{ background: c }} />)} More</span>
      </div>
    </div>
  );
}
