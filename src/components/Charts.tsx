// Tiny dependency-free SVG charts. Colours come from CSS tokens.

export interface Point { x: number; y: number; label?: string }

export function LineChart({ points, color = "var(--accent)", height = 140, unit = "", invertGood = false }: {
  points: Point[]; color?: string; height?: number; unit?: string; invertGood?: boolean;
}) {
  if (points.length === 0) return <p className="small faint">No data yet.</p>;
  const W = 320, H = height, pad = { l: 34, r: 8, t: 10, b: 20 };
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  let minY = Math.min(...ys), maxY = Math.max(...ys);
  if (minY === maxY) { minY -= 1; maxY += 1; }
  const span = maxY - minY; minY -= span * 0.1; maxY += span * 0.1;
  const sx = (x: number) => pad.l + (maxX === minX ? (W - pad.l - pad.r) / 2 : ((x - minX) / (maxX - minX)) * (W - pad.l - pad.r));
  const sy = (y: number) => pad.t + (1 - (y - minY) / (maxY - minY)) * (H - pad.t - pad.b);
  const d = points.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
  const ticks = [minY + (maxY - minY) * 0.15, (minY + maxY) / 2, maxY - (maxY - minY) * 0.15];
  const fmtDate = (t: number) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const first = points[0].y, last = points[points.length - 1].y;
  const delta = last - first;
  const good = invertGood ? delta < 0 : delta > 0;
  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="trend chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="var(--border)" strokeDasharray="2 4" />
            <text x={pad.l - 6} y={sy(t) + 3} textAnchor="end">{Math.round(t * 10) / 10}</text>
          </g>
        ))}
        <path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={points.length > 30 ? 1.5 : 3} fill={color} />)}
        <text x={pad.l} y={H - 4}>{fmtDate(minX)}</text>
        <text x={W - pad.r} y={H - 4} textAnchor="end">{fmtDate(maxX)}</text>
      </svg>
      {points.length > 1 && (
        <p className="xs muted">
          Latest <span className="mono">{Math.round(last * 10) / 10}{unit}</span> ·{" "}
          <span style={{ color: delta === 0 ? undefined : good ? "var(--good)" : "var(--warn)" }}>
            {delta > 0 ? "+" : ""}{Math.round(delta * 10) / 10}{unit}
          </span>{" "}since first entry
        </p>
      )}
    </div>
  );
}

export function BarChart({ bars, height = 110 }: {
  bars: { label: string; values: { v: number; color: string }[] }[]; height?: number;
}) {
  const W = 320, H = height, pad = { l: 4, r: 4, t: 6, b: 18 };
  const max = Math.max(1, ...bars.map((b) => b.values.reduce((a, x) => a + x.v, 0)));
  const bw = (W - pad.l - pad.r) / bars.length;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="bar chart">
      {bars.map((b, i) => {
        let acc = 0;
        return (
          <g key={i}>
            {b.values.map((v, j) => {
              const h = (v.v / max) * (H - pad.t - pad.b);
              const y = H - pad.b - acc - h;
              acc += h;
              return v.v > 0 ? <rect key={j} x={pad.l + i * bw + bw * 0.18} y={y} width={bw * 0.64} height={Math.max(h - 1, 0)} rx={3} fill={v.color} /> : null;
            })}
            <text x={pad.l + i * bw + bw / 2} y={H - 4} textAnchor="middle">{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}
