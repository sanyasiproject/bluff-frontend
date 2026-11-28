// Small hand-drawn SVG charts for the admin Games and Economy tabs; numbers also sit in the bars' titles
import type { ReactNode } from 'react';

const fmt = (n: number) => (Math.abs(n) >= 10_000 ? `${Math.round(n / 1000)}k` : Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`);

/** horizontal bars, one per row, longest first as given */
export function HBars({ rows, color = 'var(--nt-gold, #ffc531)', label }: { rows: { key: string; label: ReactNode; value: number; dim?: boolean }[]; color?: string; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <figure className="ao-hbars" aria-label={label}>
      <figcaption>{label}</figcaption>
      {rows.map((r) => (
        <div key={r.key} className={r.dim ? 'ao-hbar dim' : 'ao-hbar'}>
          <span className="ao-hbar-l">{r.label}</span>
          <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
            <rect x={0} y={1} width={Math.max(r.value > 0 ? 1 : 0, (r.value / max) * 100)} height={8} rx={2} fill={color} />
          </svg>
          <span className="ao-hbar-v" data-no-translate>
            {fmt(r.value)}
          </span>
        </div>
      ))}
    </figure>
  );
}

export interface Series {
  key: string;
  label: string;
  color: string;
}

const W = 900;
const H = 150;

/**
 * columns over time or hours: each column stacks its series up from the axis; `down` series stack below it
 * (coins out under coins in); labels are every few columns
 */
export function Columns({
  label,
  cols,
  up,
  down = [],
  every = 1,
  legend = true,
}: {
  label: string;
  cols: { key: string; tick: string; values: Record<string, number> }[];
  up: Series[];
  down?: Series[];
  every?: number;
  legend?: boolean;
}) {
  const sum = (c: (typeof cols)[number], s: Series[]) => s.reduce((n, x) => n + Math.max(0, c.values[x.key] ?? 0), 0);
  const maxUp = Math.max(0, ...cols.map((c) => sum(c, up)));
  const maxDown = Math.max(0, ...cols.map((c) => sum(c, down)));
  const span = Math.max(1, maxUp + maxDown);
  const plot = H - 18;
  // the top 14 units keep the scale label clear of the bars
  const axis = 14 + (maxUp / span) * (plot - 14);
  const scale = (plot - 14) / span;
  const slot = W / Math.max(1, cols.length);
  const bw = Math.max(2, Math.min(28, slot * 0.7));
  return (
    <figure className="ao-cols-chart">
      <figcaption>{label}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} data-no-translate>
        {cols.map((c, i) => {
          const x = i * slot + (slot - bw) / 2;
          let top = axis;
          let bottom = axis;
          const title = [...up, ...down].map((s) => `${s.label}: ${c.values[s.key] ?? 0}`).join(', ');
          return (
            <g key={c.key}>
              <title>{`${c.tick} · ${title}`}</title>
              {up.map((s) => {
                const h = Math.max(0, c.values[s.key] ?? 0) * scale;
                top -= h;
                return h > 0 ? <rect key={s.key} x={x} y={top} width={bw} height={h} fill={s.color} /> : null;
              })}
              {down.map((s) => {
                const h = Math.max(0, c.values[s.key] ?? 0) * scale;
                const y = bottom;
                bottom += h;
                return h > 0 ? <rect key={s.key} x={x} y={y} width={bw} height={h} fill={s.color} opacity={0.85} /> : null;
              })}
              {i % every === 0 && (
                <text x={x + bw / 2} y={H - 3} className="ao-tick" textAnchor="middle">
                  {c.tick}
                </text>
              )}
            </g>
          );
        })}
        <line x1={0} x2={W} y1={axis} y2={axis} className="ao-axis" />
        <text x={2} y={10} className="ao-tick">
          {fmt(maxUp)}
        </text>
        {maxDown > 0 && (
          <text x={2} y={plot - 2} className="ao-tick">
            −{fmt(maxDown)}
          </text>
        )}
      </svg>
      {legend && (
        <div className="ao-legend">
          {[...up, ...down].map((s) => (
            <span key={s.key}>
              <i style={{ background: s.color }} /> {s.label}
            </span>
          ))}
        </div>
      )}
    </figure>
  );
}
