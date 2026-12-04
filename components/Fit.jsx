'use client';
import { useEffect, useRef, useState } from 'react';

/* Scales a card to 90% of the slide width, or smaller if needed so the whole card fits its height.
   The card itself keeps its natural size, so saved images stay full resolution. */
export default function Fit({ children, width = 0.9, className = 'st-fit' }) {
  const box = useRef(null);
  const inner = useRef(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const measure = () => {
      const b = box.current, c = inner.current;
      if (!b || !c) return;
      setK(Math.min((b.clientWidth * width) / c.offsetWidth, b.clientHeight / c.offsetHeight));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box.current); ro.observe(inner.current);
    measure();
    return () => ro.disconnect();
  }, []);
  return (
    <div className={className} ref={box}>
      <div ref={inner} style={{ transform: `translate(-50%, -50%) scale(${k})` }}>{children}</div>
    </div>
  );
}
