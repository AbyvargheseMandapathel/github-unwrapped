'use client';

import { useEffect, useRef } from 'react';
import './ElectricBorder.css';

function roundedRectPoint(t, w, h, r) {
  const straightW = Math.max(0, w - 2 * r);
  const straightH = Math.max(0, h - 2 * r);
  const arc = (Math.PI * r) / 2;
  const perim = 2 * straightW + 2 * straightH + 4 * arc;
  let d = (((t % 1) + 1) % 1) * perim;

  if (d <= straightW) return [r + d, 0, 0, -1];
  d -= straightW;
  if (d <= arc) {
    const a = -Math.PI / 2 + (d / arc) * (Math.PI / 2);
    return [w - r + Math.cos(a) * r, r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
  }
  d -= arc;
  if (d <= straightH) return [w, r + d, 1, 0];
  d -= straightH;
  if (d <= arc) {
    const a = (d / arc) * (Math.PI / 2);
    return [w - r + Math.cos(a) * r, h - r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
  }
  d -= arc;
  if (d <= straightW) return [w - r - d, h, 0, 1];
  d -= straightW;
  if (d <= arc) {
    const a = Math.PI / 2 + (d / arc) * (Math.PI / 2);
    return [r + Math.cos(a) * r, h - r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
  }
  d -= arc;
  if (d <= straightH) return [0, h - r - d, -1, 0];
  d -= straightH;
  const a = Math.PI + (d / Math.max(1, arc)) * (Math.PI / 2);
  return [r + Math.cos(a) * r, r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
}

export default function ElectricBorder({
  color = '#39D353',
  speed = 1,
  chaos = 0.5,
  spread = 0.6,
  strands = 3,
  thickness = 1.5,
  borderRadius = 18,
  className = '',
  style,
  children,
}) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const cfgRef = useRef({ color, speed, chaos, spread, strands, thickness, borderRadius });
  cfgRef.current = { color, speed, chaos, spread, strands, thickness, borderRadius };

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const pad = 18;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let t0 = performance.now();

    const resize = () => {
      w = root.clientWidth;
      h = root.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round((w + pad * 2) * dpr);
      canvas.height = Math.round((h + pad * 2) * dpr);
    };

    const draw = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const c = cfgRef.current;
      const t = reduce ? 0 : ((now - t0) / 1000) * c.speed;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w + pad * 2, h + pad * 2);

      const r = Math.min(c.borderRadius, w / 2, h / 2);
      const count = Math.max(1, Math.min(6, Math.round(c.strands)));
      const steps = Math.max(96, Math.round((w + h) * 0.4));
      const amp = 8 * c.chaos * (0.5 + c.spread);

      ctx.save();
      ctx.translate(pad, pad);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let s = 0; s < count; s++) {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const [px, py, nx, ny] = roundedRectPoint(u, w, h, r);
          const n1 = Math.sin(u * 38 + t * 5.2 + s * 2.1);
          const n2 = Math.cos(u * 83 - t * 7.8 + s * 4.3) * 0.55;
          const disp = (n1 + n2) * amp * (s === 0 ? 0.55 : 0.9);
          const x = px + nx * disp;
          const y = py + ny * disp;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = s === 0 ? 0.85 : 0.45 / s;
        ctx.lineWidth = s === 0 ? c.thickness : Math.max(0.75, c.thickness * 0.7);
        ctx.shadowColor = c.color;
        ctx.shadowBlur = s === 0 ? 10 : 4;
        ctx.stroke();
      }

      ctx.restore();
      ctx.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(root);
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(root);

    resize();
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div ref={rootRef} className={`electric-border ${className}`.trim()} style={{ borderRadius, ...style }}>
      <canvas ref={canvasRef} className="electric-border-canvas" aria-hidden="true" />
      <div className="electric-border-content" style={{ borderRadius }}>{children}</div>
    </div>
  );
}
