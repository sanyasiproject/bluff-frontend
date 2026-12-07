// The Kanche Jhatka tray: wooden wells, stone pillars, glass marbles with colour-blind marks, rolls replayed from the last tilt, swipe to tilt
import { useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { cx } from '../../lib/cards';
import { KANCHE_EMPTY, KANCHE_GREY, KANCHE_PILLAR, type KancheDir } from '../../types';
import { kancheHex, KANCHE_SYMBOLS, type TiltPreview } from './lib';

export interface TrayRoll {
  seq: number;
  moves: [number, number][];
  locked: number[];
}

interface Props {
  size: number;
  cells: number[];
  locked: boolean[];
  /** loose marbles one tilt from locking (orange pulse) */
  khatra: Set<number>;
  /** the marble placed this turn */
  placed: number | null;
  /** empty edge cells I may tap now (they pulse) */
  edges: Set<number>;
  /** the last tilt to replay (rolls, then the gold pulse) */
  roll: TrayRoll | null;
  /** the tilt being looked at: ghost marbles and the groups that would lock */
  ghost: TiltPreview | null;
  /** the tray leans this way (swipe or a picked arrow) */
  lean: KancheDir | null;
  /** game over: loose marbles fade, locked groups stay bright */
  over: boolean;
  /** swipes tilt now */
  canSwipe: boolean;
  onTapCell: (cell: number) => void;
  onLean: (dir: KancheDir | null) => void;
  onSwipe: (dir: KancheDir) => void;
  /** a small tray (rules sheet): no input */
  mini?: boolean;
  /** cells to ring (the worked example's drop) */
  marks?: number[];
}

/** pixels from the screen's side edge where swipes are left to the phone's back gesture */
const EDGE_DEAD = 24;

export function KancheTray({ size, cells, locked, khatra, placed, edges, roll, ghost, lean, over, canSwipe, onTapCell, onLean, onSwipe, mini, marks }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; far: number; dir: KancheDir | null; swipe: boolean } | null>(null);
  const pct = 100 / size;
  const pos = (i: number): CSSProperties => ({ left: `${(i % size) * pct}%`, top: `${Math.floor(i / size) * pct}%`, width: `${pct}%`, height: `${pct}%` });
  const rolled = new Map<number, number>((roll?.moves ?? []).map(([a, b]) => [b, a]));
  const freshLock = new Set(roll?.locked ?? []);
  const ghostFrom = new Map<number, number>((ghost?.moves ?? []).map(([a, b]) => [b, a]));
  const ghostLock = new Set(ghost?.locks ?? []);
  const moving = new Set((ghost?.moves ?? []).map(([a]) => a));

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mini) return;
    const swipe = canSwipe && e.clientX > EDGE_DEAD && e.clientX < window.innerWidth - EDGE_DEAD;
    drag.current = { x: e.clientX, y: e.clientY, far: 0, dir: null, swipe };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const dist = Math.hypot(dx, dy);
    d.far = Math.max(d.far, dist);
    if (!d.swipe) return;
    // dragging back to the centre cancels
    const dir: KancheDir | null = dist < 18 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (dir !== d.dir) {
      d.dir = dir;
      onLean(dir);
    }
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.far < 12) {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const col = Math.floor(((e.clientX - r.left) / r.width) * size);
      const row = Math.floor(((e.clientY - r.top) / r.height) * size);
      if (col >= 0 && col < size && row >= 0 && row < size) onTapCell(row * size + col);
      return;
    }
    if (d.swipe && d.dir) onSwipe(d.dir);
    else if (d.swipe) onLean(null);
  };
  const cancel = () => {
    if (drag.current?.swipe) onLean(null);
    drag.current = null;
  };

  const marble = (i: number, c: number, extra: { ghost?: boolean; key: string; style?: CSSProperties; cls?: (string | false | undefined)[] }) => (
    <span
      key={extra.key}
      className={cx('kc-m', c === KANCHE_GREY ? 'grey' : `sym-${KANCHE_SYMBOLS[c] ?? 'dot'}`, extra.ghost && 'ghost', ...(extra.cls ?? []))}
      style={{ ...pos(i), ['--c' as string]: kancheHex(c), ...extra.style } as CSSProperties}
      aria-hidden
    >
      <i className="kc-glass">
        <i className="kc-sym" />
      </i>
    </span>
  );

  return (
    <div className={cx('kc-tilt', lean && `lean-${lean}`, mini && 'mini')}>
      <div
        ref={box}
        className={cx('kc-tray', over && 'over', canSwipe && 'can-swipe', edges.size > 0 && 'can-drop')}
        style={{ ['--kc-n' as string]: size } as CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        role={mini ? 'img' : 'application'}
        aria-label={mini ? 'Tray example' : 'The tray: tap an edge cell to drop, swipe to tilt'}
      >
        {cells.map((v, i) => (
          <span key={`w${i}`} className={cx('kc-well', v === KANCHE_PILLAR && 'pillar', edges.has(i) && 'open', marks?.includes(i) && 'mark')} style={pos(i)} />
        ))}
        {cells.map((v, i) => {
          if (v === KANCHE_EMPTY || v === KANCHE_PILLAR) return null;
          const from = rolled.get(i);
          const style: CSSProperties | undefined =
            from !== undefined ? ({ ['--dx' as string]: `${((from % size) - (i % size)) * 100}%`, ['--dy' as string]: `${(Math.floor(from / size) - Math.floor(i / size)) * 100}%` } as CSSProperties) : undefined;
          return marble(i, v, {
            key: `m${i}-${from !== undefined || freshLock.has(i) ? roll?.seq : 0}-${placed === i ? 'p' : ''}`,
            style,
            cls: [
              locked[i] && 'locked',
              from !== undefined && 'roll',
              freshLock.has(i) && 'lockin',
              khatra.has(i) && !locked[i] && 'khatra',
              placed === i && 'placed',
              moving.has(i) && 'leaving',
              !!ghost && !ghostFrom.has(i) && ghostLock.has(i) && 'will-lock',
            ],
          });
        })}
        {ghost?.moves.map(([, to]) => marble(to, ghost.cells[to], { key: `g${to}`, ghost: true, cls: [ghostLock.has(to) && 'will-lock'] }))}
      </div>
    </div>
  );
}
