// The Kanche Jhatka tray: a wooden frame round carved wells, stone pillars, glass marbles with colour-blind marks, fused locked groups, rolls replayed with the tray tipping, swipe to tilt
import { useLayoutEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { cx } from '../../lib/cards';
import { reducedMotion } from '../../lib/motion';
import { KANCHE_EMPTY, KANCHE_GREY, KANCHE_PILLAR, type KancheDir } from '../../types';
import { fuseLinks, inwardOf, kancheHex, KANCHE_SYMBOLS, marbleLookClass, type TiltPreview } from './lib';

export interface TrayRoll {
  seq: number;
  moves: [number, number][];
  locked: number[];
  /** the tray tips this way while the marbles roll */
  dir?: KancheDir | null;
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
  /** my colour: preview locks of it are gold, of others red (gifts) */
  mine?: number;
  /** the marble dropped last turn (a small ring) */
  lastDrop?: number | null;
  /** a small tray (rules sheet, recap): no input */
  mini?: boolean;
  /** cells to ring (the worked example's drop) */
  marks?: number[];
  /** each colour's marble look (marbleLooks); plain Glass when missing */
  looks?: readonly string[];
}

/** pixels from the screen's side edge where swipes are left to the phone's back gesture */
const EDGE_DEAD = 24;
/** the tray tips while the marbles roll (ms) */
const TIP_MS = 640;
const TIP: Record<KancheDir, string> = { up: 'rotateX(9deg)', down: 'rotateX(-9deg)', left: 'rotateY(-9deg)', right: 'rotateY(9deg)' };

export function KancheTray({ size, cells, locked, khatra, placed, edges, roll, ghost, lean, over, canSwipe, onTapCell, onLean, onSwipe, mine = -9, lastDrop = null, mini, marks, looks }: Props) {
  const tiltRef = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; far: number; dir: KancheDir | null; swipe: boolean } | null>(null);
  const pct = 100 / size;
  const pos = (i: number): CSSProperties => ({ left: `${(i % size) * pct}%`, top: `${Math.floor(i / size) * pct}%`, width: `${pct}%`, height: `${pct}%` });
  const rolled = new Map<number, number>((roll?.moves ?? []).map(([a, b]) => [b, a]));
  const freshLock = new Set(roll?.locked ?? []);
  const ghostFrom = new Map<number, number>((ghost?.moves ?? []).map(([a, b]) => [b, a]));
  const ghostLock = new Set(ghost?.locks ?? []);
  const moving = new Set((ghost?.moves ?? []).map(([a]) => a));
  const ringed = new Set(marks ?? []);

  // the tray tips the way of the tilt and settles back while the rolls play
  const tipped = useRef(roll?.seq ?? null);
  useLayoutEffect(() => {
    if (!roll || roll.seq === tipped.current) return;
    tipped.current = roll.seq;
    if (mini || !roll.dir || !roll.moves.length || reducedMotion()) return;
    const t = TIP[roll.dir];
    tiltRef.current?.animate?.(
      [{ transform: 'perspective(900px)' }, { transform: `perspective(900px) ${t}`, offset: 0.22 }, { transform: `perspective(900px) ${t}`, offset: 0.62 }, { transform: 'perspective(900px)' }],
      { duration: TIP_MS, easing: 'ease-in-out' },
    );
  }, [roll?.seq]);

  const cellAt = (x: number, y: number): number | null => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return null;
    // a tap on the frame counts for the edge cell next to it
    const col = Math.min(size - 1, Math.max(0, Math.floor(((x - r.left) / r.width) * size)));
    const row = Math.min(size - 1, Math.max(0, Math.floor(((y - r.top) / r.height) * size)));
    return row * size + col;
  };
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
      const i = cellAt(e.clientX, e.clientY);
      if (i !== null) onTapCell(i);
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
      className={cx('kc-m', c === KANCHE_GREY ? 'grey' : `sym-${KANCHE_SYMBOLS[c] ?? 'dot'}`, c !== KANCHE_GREY && marbleLookClass(looks?.[c]), extra.ghost && 'ghost', ...(extra.cls ?? []))}
      style={{ ...pos(i), ['--c' as string]: kancheHex(c), ...extra.style } as CSSProperties}
      aria-hidden
    >
      <i className="kc-glass">
        <i className="kc-swirl" />
        <i className="kc-sym" />
      </i>
    </span>
  );
  // gold when the lock is mine (or nobody's in particular), red when it is a gift
  const lockTone = (c: number) => (mine >= 0 && c !== mine ? 'will-gift' : 'will-lock');

  // fused groups: a bed under each locked marble and a bridge to each locked neighbour of its colour, drawn twice (gold rim, then the tint)
  const links = fuseLinks(cells, locked, size);
  const anyLocked = locked.some(Boolean);
  const fuse = (layer: 'rim' | 'tint') => (
    <div className={cx('kc-fuse', layer)} aria-hidden>
      {cells.map((v, i) => (locked[i] && v >= 0 ? <i key={`b${i}`} className={cx('kc-bed', freshLock.has(i) && 'fresh')} style={{ ...pos(i), ['--c' as string]: kancheHex(v) } as CSSProperties} /> : null))}
      {links.map(([i, d]) => (
        <i
          key={`l${i}${d}`}
          className={cx('kc-link', d, (freshLock.has(i) || freshLock.has(d === 'h' ? i + 1 : i + size)) && 'fresh')}
          style={{ left: `${((i % size) + (d === 'h' ? 0.5 : 0)) * pct}%`, top: `${(Math.floor(i / size) + (d === 'v' ? 0.5 : 0)) * pct}%`, width: `${pct}%`, height: `${pct}%`, ['--c' as string]: kancheHex(cells[i]) } as CSSProperties}
        />
      ))}
    </div>
  );

  return (
    <div ref={tiltRef} className={cx('kc-tilt', lean && `lean-${lean}`, mini && 'mini')}>
      <div
        className={cx('kc-tray', over && 'over', canSwipe && 'can-swipe', edges.size > 0 && 'can-drop')}
        style={{ ['--kc-n' as string]: size } as CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        role={mini ? 'img' : 'application'}
        aria-label={mini ? 'Tray example' : 'The tray: tap an edge cell to drop, swipe to tilt'}
      >
        <div ref={box} className="kc-floor">
          {cells.map((v, i) => (
            <span key={`w${i}`} className={cx('kc-well', v === KANCHE_PILLAR && 'pillar', edges.has(i) && `open in-${inwardOf(i, size)}`, ringed.has(i) && 'mark')} style={pos(i)} />
          ))}
          {anyLocked && fuse('rim')}
          {anyLocked && fuse('tint')}
          {ghost?.moves.map(([a, b]) => {
            const h = Math.floor(a / size) === Math.floor(b / size);
            const lo = Math.min(a, b);
            const span = h ? Math.abs(b - a) : Math.abs(b - a) / size;
            return (
              <i
                key={`t${a}`}
                className={cx('kc-trail', h ? 'h' : 'v')}
                style={{ left: `${((lo % size) + 0.5) * pct}%`, top: `${(Math.floor(lo / size) + 0.5) * pct}%`, [h ? 'width' : 'height']: `${span * pct}%`, ['--c' as string]: kancheHex(cells[a]) } as CSSProperties}
                aria-hidden
              />
            );
          })}
          {cells.map((v, i) => {
            if (v === KANCHE_EMPTY || v === KANCHE_PILLAR) return null;
            const from = rolled.get(i);
            const dc = from !== undefined ? (from % size) - (i % size) : 0;
            const dr = from !== undefined ? Math.floor(from / size) - Math.floor(i / size) : 0;
            const style: CSSProperties | undefined =
              from !== undefined
                ? ({ ['--dx' as string]: `${dc * 100}%`, ['--dy' as string]: `${dr * 100}%`, ['--ox' as string]: `${-Math.sign(dc) * 6}%`, ['--oy' as string]: `${-Math.sign(dr) * 6}%`, ['--spin' as string]: `${(dc - dr) * 160}deg` } as CSSProperties)
                : undefined;
            return marble(i, v, {
              key: `m${i}-${from !== undefined || freshLock.has(i) ? roll?.seq : 0}-${placed === i ? 'p' : ''}`,
              style,
              cls: [
                locked[i] && 'locked',
                from !== undefined && 'roll',
                freshLock.has(i) && 'lockin',
                khatra.has(i) && !locked[i] && 'khatra',
                placed === i && 'placed',
                lastDrop === i && !ghost && placed === null && 'last-drop',
                moving.has(i) && 'leaving',
                !!ghost && !ghostFrom.has(i) && ghostLock.has(i) && !moving.has(i) && lockTone(v),
              ],
            });
          })}
          {ghost?.moves.map(([, to]) => marble(to, ghost.cells[to], { key: `g${to}`, ghost: true, cls: [ghostLock.has(to) && lockTone(ghost.cells[to])] }))}
        </div>
      </div>
    </div>
  );
}
