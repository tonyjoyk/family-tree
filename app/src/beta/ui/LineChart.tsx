import { useRef, useState } from 'react';

import type { ChartView } from '../model/adminView';

/**
 * One line, one colour, 12 weeks (metrics-dashboard-audit.md section 3): zero-based, three gridlines,
 * the first week and the last complete week on the axis; the end dot is the big number above it. Touch or point
 * to read any week (every value is also in "See every week's numbers"). Web only: plain SVG, no library.
 */
export const LINE = '#008D80';
const GRID = '#E4E6EA';
const CROSS = '#868A93';

const STEPS = [4, 8, 10, 12, 20, 40, 60, 80, 100, 200, 300, 400, 500, 600, 800, 1000];
export function niceMax(m: number): number {
  for (const s of STEPS) if (m <= s) return s;
  return Math.ceil(m / 500) * 500;
}

export function LineChart({ chart, textScale = 1 }: { chart: ChartView; textScale?: number }) {
  const k = Math.min(1.5, Math.max(1, textScale));
  const { values, labels, what } = chart;
  const W = 340;
  const L = Math.round(34 * k);
  const R = 12;
  const T = 12;
  const B = Math.round(26 * k);
  const H = Math.round(106 + B);
  const font = Math.round(14 * k);
  const max = niceMax(Math.max(...values, 1));
  const n = values.length;
  const x = (i: number) => L + (i * (W - L - R)) / (n - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const [at, setAt] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  const show = (e: { clientX: number }) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r || !r.width) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    setAt(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
  };
  const hide = () => setAt(null);
  const i = at ?? n - 1;

  return (
    <div className="chart" onPointerMove={show} onPointerDown={show} onPointerLeave={hide} onPointerCancel={hide}>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${what}, last ${n} weeks: ${values.join(', ')}`}>
        {[0, max / 2, max].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={GRID} strokeWidth={1} />
            <text x={L - 8} y={y(g) + font / 3} textAnchor="end" fontSize={font}>
              {g}
            </text>
          </g>
        ))}
        <polygon points={`${L},${y(0)} ${pts} ${W - R},${y(0)}`} fill={LINE} opacity={0.1} />
        <polyline points={pts} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {at !== null ? <line x1={x(i)} x2={x(i)} y1={T} y2={y(0)} stroke={CROSS} strokeWidth={1} /> : null}
        <circle cx={x(i)} cy={y(values[i])} r={5} fill={LINE} stroke="#fff" strokeWidth={2} />
        <text x={L} y={H - 4} fontSize={font}>
          {labels[0]}
        </text>
        <text x={W - R} y={H - 4} textAnchor="end" fontSize={font}>
          {labels[n - 1]}
        </text>
      </svg>
      {at !== null ? (
        // Anchored at its own point: at the left edge it hangs right, at the right edge left, so it never leaves the card.
        <div className="tip" aria-hidden style={{ left: `${(x(i) / W) * 100}%`, transform: `translateX(-${(i / (n - 1)) * 100}%)` }}>
          <b>{values[i]}</b> · week of {labels[i]}
        </div>
      ) : null}
    </div>
  );
}
