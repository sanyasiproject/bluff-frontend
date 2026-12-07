// The Sikka Line stand: a wooden frame with round holes, coins falling with a bounce behind it, ghost coin, last ring, winning glow
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import { cx } from '../../lib/cards';

interface Props {
  cols: number;
  rows: number;
  /** rows × cols: -1 empty, else the colour index */
  cells: number[];
  /** the colours by index (PARTY_COLORS) */
  palette: readonly string[];
  last: { seq: number; col: number; row: number } | null;
  win: number[] | null;
  /** my turn: taps drop coins */
  live: boolean;
  myColor: number;
  onDrop: (col: number) => void;
  /** a tap on a full column */
  onFull?: () => void;
}

/** frame sizes in cell units */
export const SK_SIDE = 0.42;
export const SK_TOP = 1.35;
export const SK_BOT = 0.6;
const HOLE = 0.4;

/** the stand's width / height, for sizing the stage */
export const sikkaRatio = (cols: number, rows: number) => (cols + SK_SIDE * 2) / (rows + SK_TOP + SK_BOT);

const holePath = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

export function SikkaBoard({ cols, rows, cells, palette, last, win, live, myColor, onDrop, onFull }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const press = useRef<number | null>(null);
  const W = cols + SK_SIDE * 2;
  const H = rows + SK_TOP + SK_BOT;
  const full = (c: number) => cells[c] !== -1;

  useEffect(() => {
    if (!live) setHover(null);
  }, [live]);

  /** the column under a screen point, or null off the board */
  const colAt = (clientX: number): number | null => {
    const r = svg.current?.getBoundingClientRect();
    if (!r || !r.width) return null;
    const c = Math.floor(((clientX - r.left) / r.width) * W - SK_SIDE);
    return c >= 0 && c < cols ? c : null;
  };
  const tryDrop = (c: number) => {
    if (!live) return;
    if (full(c)) return onFull?.();
    onDrop(c);
  };
  const down = (e: RPE<SVGSVGElement>) => {
    if (!live) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const c = colAt(e.clientX);
    press.current = c;
    setHover(c);
  };
  const move = (e: RPE<SVGSVGElement>) => {
    if (!live) return;
    const c = colAt(e.clientX);
    if (press.current !== null) press.current = c;
    setHover(c);
  };
  const up = (e: RPE<SVGSVGElement>) => {
    const c = press.current;
    press.current = null;
    if (e.pointerType !== 'mouse') setHover(null);
    if (c !== null && c === colAt(e.clientX)) tryDrop(c);
  };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!live) return;
    const at = hover ?? Math.floor(cols / 2);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setHover(Math.max(0, Math.min(cols - 1, at + (e.key === 'ArrowLeft' ? -1 : 1))));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tryDrop(at);
    }
  };

  // the front panel: one wooden plate with a round hole per cell
  let face = `M${-0.14} ${-0.14}H${cols + 0.14}V${rows + 0.14}H${-0.14}Z`;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) face += holePath(c + 0.5, r + 0.5, HOLE);

  const coins = cells.map((v, i) => {
    if (v < 0) return null;
    const r = Math.floor(i / cols);
    const c = i % cols;
    const fresh = !!last && last.row === r && last.col === c;
    const style = fresh ? ({ '--fall': `${-(r + 0.5 + 0.72)}px`, '--fall-ms': `${Math.round(260 + 140 * Math.sqrt(r + 1))}ms` } as CSSProperties) : undefined;
    return (
      <g key={fresh ? `${i}-${last!.seq}` : i} transform={`translate(${c + 0.5} ${r + 0.5})`}>
        <g className={cx('sk-coin', fresh && 'fresh')} style={style}>
          <Coin color={v} />
        </g>
      </g>
    );
  });

  const ghostCol = live && hover !== null ? hover : null;
  const winA = win?.length ? win[0] : null;
  const winB = win?.length ? win[win.length - 1] : null;
  const ctr = (i: number) => ({ x: (i % cols) + 0.5, y: Math.floor(i / cols) + 0.5 });

  return (
    <svg
      ref={svg}
      className={cx('sk-svg', live && 'live')}
      viewBox={`${-SK_SIDE} ${-SK_TOP} ${W} ${H}`}
      role="img"
      aria-label={`Sikka Line stand, ${cols} columns by ${rows} rows`}
      tabIndex={live ? 0 : -1}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => ((press.current = null), setHover(null))}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
      onKeyDown={key}
    >
      <defs>
        {palette.map((col, i) => (
          <radialGradient key={col} id={`sk-c-${i}`} cx="0.38" cy="0.32" r="0.78">
            <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="0.2" stopColor={col} />
            <stop offset="0.82" stopColor={col} />
            <stop offset="1" stopColor="#000" stopOpacity="0.5" />
          </radialGradient>
        ))}
        <linearGradient id="sk-wood" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#c98d4e" />
          <stop offset="0.5" stopColor="#a96a32" />
          <stop offset="1" stopColor="#8a5223" />
        </linearGradient>
        <linearGradient id="sk-post" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6e3f18" />
          <stop offset="0.45" stopColor="#a8682f" />
          <stop offset="1" stopColor="#5c3312" />
        </linearGradient>
      </defs>

      {/* the back board seen through the holes, side posts and feet */}
      <rect className="sk-back" x={-0.1} y={-0.1} width={cols + 0.2} height={rows + 0.2} rx={0.12} />
      <rect className="sk-post" x={-SK_SIDE} y={-0.35} width={SK_SIDE - 0.1} height={rows + 0.85} rx={0.08} fill="url(#sk-post)" />
      <rect className="sk-post" x={cols + 0.1} y={-0.35} width={SK_SIDE - 0.1} height={rows + 0.85} rx={0.08} fill="url(#sk-post)" />
      <rect className="sk-foot" x={-SK_SIDE - 0.05} y={rows + 0.38} width={SK_SIDE + 0.55} height={0.18} rx={0.07} />
      <rect className="sk-foot" x={cols - 0.5} y={rows + 0.38} width={SK_SIDE + 0.55} height={0.18} rx={0.07} />

      {coins}

      <path className="sk-face" d={face} fill="url(#sk-wood)" fillRule="evenodd" />
      <g className="sk-rims">
        {cells.map((_, i) => {
          const p = ctr(i);
          return <circle key={i} cx={p.x} cy={p.y} r={HOLE} />;
        })}
      </g>

      {/* full columns dim; arrows above the open ones */}
      {Array.from({ length: cols }, (_, c) => (
        <g key={c} className={cx('sk-col', full(c) && 'full', ghostCol === c && 'on')}>
          <rect className="sk-col-hit" x={c} y={-SK_TOP} width={1} height={rows + SK_TOP + 0.14} />
          {full(c) ? (
            <rect className="sk-col-dim" x={c + 0.06} y={-0.08} width={0.88} height={rows + 0.16} rx={0.1} />
          ) : (
            <path className="sk-arrow" d={`M${c + 0.32} ${-0.36}L${c + 0.5} ${-0.18}L${c + 0.68} ${-0.36}`} />
          )}
        </g>
      ))}

      {last && <circle key={`l${last.seq}`} className="sk-last" cx={last.col + 0.5} cy={last.row + 0.5} r={HOLE + 0.03} />}
      {win?.map((i) => {
        const p = ctr(i);
        return <circle key={`w${i}`} className="sk-win" cx={p.x} cy={p.y} r={HOLE + 0.02} />;
      })}
      {winA !== null && winB !== null && (
        <path key={`s${win!.join()}`} className="sk-strike" d={`M${ctr(winA).x} ${ctr(winA).y}L${ctr(winB).x} ${ctr(winB).y}`} pathLength={1} />
      )}

      {ghostCol !== null && !full(ghostCol) && (
        <g transform={`translate(${ghostCol + 0.5} -0.72)`}>
          <g className="sk-ghost">
            <Coin color={myColor} />
          </g>
        </g>
      )}
    </svg>
  );
}

/** a glossy coin with a raised rim */
function Coin({ color }: { color: number }) {
  return (
    <>
      <circle r={HOLE - 0.02} fill={`url(#sk-c-${Math.max(0, color)})`} />
      <circle r={HOLE - 0.1} className="sk-coin-rim" />
      <ellipse rx={0.16} ry={0.09} cx={-0.12} cy={-0.17} fill="#fff" opacity={0.5} />
    </>
  );
}
