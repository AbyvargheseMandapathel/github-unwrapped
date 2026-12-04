// Shared pieces for the generated social images (next/og ImageResponse, 1200x630).
export const OG_SIZE = { width: 1200, height: 630 };
export const GREEN = '#39D353';
export const HEAT = ['#161B16', '#0E4429', '#006D32', '#26A641', '#39D353'];

export function Mark({ size = 56 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.25, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 40 40">
        <path d="M14 9 4 20l10 11M26 9l10 11-10 11" fill="none" stroke="#000" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/** A decorative contribution grid: 53 weeks x 7 days. */
export function Grid({ levels, cell = 12, gap = 3 }) {
  const cols = [];
  for (let w = 0; w < 53; w++) {
    cols.push(
      <div key={w} style={{ display: 'flex', flexDirection: 'column', gap }}>
        {Array.from({ length: 7 }, (_, d) => <div key={d} style={{ width: cell, height: cell, borderRadius: 3, background: HEAT[levels[w * 7 + d] ?? 0] }} />)}
      </div>,
    );
  }
  return <div style={{ display: 'flex', gap }}>{cols}</div>;
}

// Deterministic "random" levels so the generic image is the same on every build.
export function demoLevels() {
  let x = 7;
  return Array.from({ length: 371 }, () => { x = (x * 1103515245 + 12345) % 2147483648; const r = x / 2147483648; return r < 0.35 ? 0 : r < 0.6 ? 1 : r < 0.8 ? 2 : r < 0.93 ? 3 : 4; });
}
