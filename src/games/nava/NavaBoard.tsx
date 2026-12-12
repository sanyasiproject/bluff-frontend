// The Navakankari board: inlaid brass lines on carved wood, brass cups at the 24 points, ivory and ebony gotis; tap or drag
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../../lib/cards';
import { NAVA_ADJ, NAVA_POINTS, navaXY, type NavaView } from '../../types';
import { BoardInlay, Cup, NavaCoin } from './NavaArt';
import { pointAt, spotOf } from './lib';

interface Props {
  /** -1 empty, else the seat */
  cells: number[];
  /** my choices now (all empty when it isn't my step) */
  place: number[];
  moves: [number, number][];
  /** gotis that may be taken now (everyone sees them); tappable when I take */
  risk: number[];
  canTake: boolean;
  /** the goti I picked to move */
  sel: number | null;
  /** I may fly: targets glow sky blue */
  flying: boolean;
  last: NavaView['last'];
  /** the seat whose goti the last step took */
  takenSeat: number | null;
  /** lines of three just made (gold), and all standing lines (soft) */
  fresh: number[][];
  standing: number[][];
  /** the winner's seat once over (-1 draw), else null */
  won: number | null;
  /** each seat's goti design */
  looks: readonly string[];
  onPick: (p: number | null) => void;
  onPlace: (p: number) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (p: number) => void;
  children?: ReactNode;
}

const at = (p: number): CSSProperties => {
  const s = spotOf(p);
  return { left: `${s.x}%`, top: `${s.y}%` };
};
const XY = (p: number) => {
  const [x, y] = navaXY(p);
  return { x: x + 0.5, y: y + 0.5 };
};

/** a bar along a line of three (all lines run flat or upright) */
function Bar({ m, className }: { m: number[]; className: string }) {
  const a = XY(m[0]);
  const b = XY(m[m.length - 1]);
  const flat = a.y === b.y;
  const x0 = Math.min(a.x, b.x) - 0.2;
  const y0 = Math.min(a.y, b.y) - 0.2;
  return <rect className={cx(className, flat ? 'flat' : 'up')} x={x0} y={y0} width={flat ? Math.abs(b.x - a.x) + 0.4 : 0.4} height={flat ? 0.4 : Math.abs(b.y - a.y) + 0.4} rx="0.2" />;
}

export function NavaBoard({ cells, place, moves, risk, canTake, sel, flying, last, takenSeat, fresh, standing, won, looks, onPick, onPlace, onMove, onRemove, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ from: number; x0: number; y0: number; dx: number; dy: number; moved: boolean } | null>(null);
  const placeSet = new Set(place);
  const riskSet = new Set(risk);
  const movable = new Set(moves.map((m) => m[0]));
  const targets = new Set(sel === null ? [] : moves.filter((m) => m[0] === sel).map((m) => m[1]));
  const live = place.length > 0 || moves.length > 0 || (canTake && risk.length > 0);
  // the victim's gotis a take can't touch (in a line) get a shield
  const victim = risk.length ? cells[risk[0]] : -1;
  const shielded = new Set(risk.length ? cells.flatMap((c, p) => (c === victim && !riskSet.has(p) ? [p] : [])) : []);
  const millPts = new Set(fresh.flat());

  /** the point under a pointer, or null */
  const pointUnder = (x: number, y: number): number | null => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !r.width) return null;
    return pointAt((x - r.left) / r.width, (y - r.top) / r.height);
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!live) return;
    const p = pointUnder(e.clientX, e.clientY);
    if (p === null) return onPick(null);
    if (canTake && riskSet.size) {
      if (riskSet.has(p)) onRemove(p);
      return;
    }
    if (placeSet.size) {
      if (placeSet.has(p)) onPlace(p);
      return;
    }
    if (sel !== null && targets.has(p)) return onMove(sel, p);
    if (movable.has(p)) {
      onPick(p);
      ref.current?.setPointerCapture?.(e.pointerId);
      setDrag({ from: p, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, moved: false });
      return;
    }
    onPick(null);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    setDrag({ ...drag, dx, dy, moved: drag.moved || Math.hypot(dx, dy) > 6 });
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    setDrag(null);
    if (!drag.moved) return;
    const p = pointUnder(e.clientX, e.clientY);
    if (p !== null && moves.some((m) => m[0] === drag.from && m[1] === p)) onMove(drag.from, p);
  };

  const seq = last?.seq ?? 0;
  const trailFrom = last?.type === 'move' ? last.from : null;
  const trailTo = last && last.type !== 'remove' ? last.to : null;
  const goneAt = last?.type === 'remove' ? last.to : null;
  const w = ref.current?.offsetWidth ?? 1;
  const toList = sel !== null ? [...targets] : place;
  const selXY = sel !== null ? XY(sel) : null;

  return (
    <div
      ref={ref}
      className={cx('nv-board', live && 'live', canTake && riskSet.size > 0 && 'taking', won !== null && 'over')}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => setDrag(null)}
    >
      <svg className="nv-lines" viewBox="0 0 7 7" aria-hidden>
        <BoardInlay />
        {standing.map((m) => (
          <Bar key={`s${m.join('-')}`} m={m} className={cx('nv-mill', `s${cells[m[0]]}`)} />
        ))}
        {trailFrom !== null && trailTo !== null && (
          <line key={`t${seq}`} className="nv-trail" x1={XY(trailFrom).x} y1={XY(trailFrom).y} x2={XY(trailTo).x} y2={XY(trailTo).y} />
        )}
        {selXY && !flying &&
          [...targets].map((t) => <line key={`p${t}`} className="nv-path" x1={selXY.x} y1={selXY.y} x2={XY(t).x} y2={XY(t).y} />)}
        {Array.from({ length: NAVA_POINTS }, (_, p) => (
          <Cup key={p} {...XY(p)} />
        ))}
        {fresh.map((m) => (
          <Bar key={`f${seq}-${m.join('-')}`} m={m} className="nv-millbar" />
        ))}
      </svg>
      {trailFrom !== null && <span key={`fr${seq}`} className="nv-mark from" style={at(trailFrom)} aria-hidden />}
      {goneAt !== null && cells[goneAt] < 0 && <span key={`x${seq}`} className="nv-mark gone" style={at(goneAt)} aria-hidden />}
      {toList.map((p) => (
        <span key={`to${p}`} className={cx('nv-to', flying && sel !== null && 'fly')} style={at(p)} aria-hidden />
      ))}
      {cells.map((s, p) => {
        if (s < 0) return null;
        const dragging = drag?.moved && drag.from === p;
        const arrive = last && last.to === p && last.type !== 'remove';
        const style = at(p) as CSSProperties & Record<string, string | number>;
        if (arrive && last.type === 'move' && last.from !== null) {
          const [fx, fy] = navaXY(last.from);
          const [tx, ty] = navaXY(p);
          style['--dx'] = `${(fx - tx) * 125}%`;
          style['--dy'] = `${(fy - ty) * 125}%`;
        }
        if (dragging) style.transform = `translate(${(drag.dx / w) * 7 * 125}%, ${(drag.dy / w) * 7 * 125}%)`;
        if (won !== null) style['--i'] = (p % 8) + Math.floor(p / 8);
        const fly = arrive && last.type === 'move' && last.from !== null && !NAVA_ADJ[last.from].includes(p);
        return (
          <span
            key={`g${p}-${arrive ? seq : 0}`}
            className={cx(
              'nv-piece',
              movable.has(p) && sel === null && 'can',
              movable.has(p) && sel !== null && sel !== p && 'can dim',
              sel === p && 'sel',
              riskSet.has(p) && (canTake ? 'doomed' : 'risk'),
              shielded.has(p) && 'shield',
              millPts.has(p) && 'lit',
              arrive && 'last',
              arrive && (last.type === 'place' ? 'drop' : fly ? 'fly' : 'slide'),
              dragging && 'drag',
              won !== null && won >= 0 && (s === won ? 'win' : 'lose'),
            )}
            style={style}
          >
            <NavaCoin seat={s} look={looks[s]} />
          </span>
        );
      })}
      {fresh.length > 0 &&
        [...millPts].map((p) => (
          <span key={`k${seq}-${p}`} className="nv-spark" style={at(p)} aria-hidden>
            {Array.from({ length: 6 }, (_, i) => (
              <i key={i} style={{ '--a': `${i * 60 + 15}deg` } as CSSProperties} />
            ))}
          </span>
        ))}
      {goneAt !== null && takenSeat !== null && cells[goneAt] < 0 && (
        <span key={`l${seq}`} className="nv-piece lift" style={at(goneAt)} aria-hidden>
          <NavaCoin seat={takenSeat} look={looks[takenSeat]} />
        </span>
      )}
      {children}
    </div>
  );
}
