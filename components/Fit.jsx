'use client';
import { useLayoutEffect, useRef, useState } from 'react';

/* Scales a card to 90% of the slide width, or smaller if needed so the whole card fits its height.
   The card itself keeps its natural size, so saved images stay full resolution. */
export default function Fit({ children, width = 0.9, className = 'st-fit' }) {
  const box = useRef(null);
  const inner = useRef(null);
  const [k, setK] = useState(0); // 0 = not measured yet: stay hidden so the card never flashes at the wrong size
  useLayoutEffect(() => {
    const measure = () => {
      const b = box.current, c = inner.current;
      if (!b || !c) return;
      if (!c.offsetWidth || !c.offsetHeight || !b.clientWidth || !b.clientHeight) return;
      const next = Math.min((b.clientWidth * width) / c.offsetWidth, b.clientHeight / c.offsetHeight);
      // A NaN/Infinity scale makes the whole transform invalid, which also drops the
      // translate(-50%, -50%) and leaves the card hanging off the right edge.
      if (Number.isFinite(next) && next > 0) setK(next);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box.current); ro.observe(inner.current);
    measure();
    return () => ro.disconnect();
  }, []);
  return (
    <div className={className} ref={box}>
      <div ref={inner} style={{ transform: `translate(-50%, -50%) scale(${k || 1})`, visibility: k ? undefined : 'hidden' }}>{children}</div>
    </div>
  );
}
