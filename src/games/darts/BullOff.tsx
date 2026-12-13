// Darts bull-off: players who hit zero in the same round throw one dart each at the centre; the bull glows, every bull-off dart stays
// with its thrower's colour and a distance tag, and once all have thrown the closest is marked (Throw again on an exact tie)
import '../../styles/land-darts-bulloff.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import type { DartsBullOff, DartsView, DartThrow } from '../../types';
import { StuckDart, toPct } from './Dart';

/** a distance as people say it: board units × 170 mm (the double ring's outer edge on a real board), whole millimetres like the Upright app */
export const distText = (d: number) => `${Math.round(d * 170)} mm`;

/** once everyone has thrown: who is closest (more than one = an exact tie) */
export function closestOf(bo: DartsBullOff): string[] {
  if (bo.thrown.length < bo.ids.length) return [];
  const min = Math.min(...bo.thrown.map((d) => d.dist ?? Infinity));
  return bo.thrown.filter((d) => d.dist === min).map((d) => d.playerId);
}

/** the bull-off to draw: the view's, or the one that just ended, held a moment with its last dart so everyone sees who was closest */
export function useBullOff(dv: DartsView): { bo: DartsBullOff | null; holding: boolean } {
  const live = dv.bullOff ?? null;
  const [held, setHeld] = useState<DartsBullOff | null>(null);
  const prev = useRef<DartsBullOff | null>(live);
  const timer = useRef(0);
  const sig = live ? `${live.place}:${live.round}:${live.thrown.length}` : '';
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    const p = prev.current;
    prev.current = live;
    if (!p || (live && live.round === p.round && live.place === p.place)) return;
    const last = dv.last;
    const thrown: DartThrow[] = last && last.dist !== undefined && p.ids.includes(last.playerId) && !p.thrown.some((d) => d.seq === last.seq) ? [...p.thrown, last] : p.thrown;
    if (thrown.length < p.ids.length) return;
    setHeld({ ...p, thrown });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHeld(null), 2600);
  }, [sig]);
  return { bo: held ?? live, holding: !!held };
}

/** on the board: a glow round the bull, each bull-off dart with its distance tag (gold 👑 for the closest, = on an exact tie) */
export function BullOffMarks({ bo, colorOf, lookOf, lastSeq }: { bo: DartsBullOff; colorOf: (id: string) => string; lookOf: (id: string) => string | undefined; lastSeq: number | null }) {
  const best = closestOf(bo);
  const tie = best.length > 1;
  return (
    <>
      <span className="da-bull-glow" style={{ left: toPct(0), top: toPct(0) }} aria-hidden />
      {bo.thrown.map((d, i) => (
        <StuckDart key={d.seq} x={d.x} y={d.y} color={colorOf(d.playerId)} look={lookOf(d.playerId)} fresh={d.seq === lastSeq} tilt={(i - 1) * 12} />
      ))}
      {bo.thrown.map((d) => {
        const on = best.includes(d.playerId);
        return (
          <span
            key={`t${d.seq}`}
            className={cx('da-dist', on && (tie ? 'tie' : 'best'))}
            style={{ left: toPct(Math.max(-0.9, Math.min(0.75, d.x))), top: toPct(-Math.max(-0.85, Math.min(0.9, d.y))), ['--c' as string]: colorOf(d.playerId) } as CSSProperties}
            data-no-translate
          >
            {on ? (tie ? '= ' : '👑 ') : ''}
            {distText(d.dist ?? 0)}
          </span>
        );
      })}
    </>
  );
}

/** over the board: what's going on, and a chip per tied player (their distance once thrown) */
export function BullOffPanel({ bo, turnId, name, colorOf }: { bo: DartsBullOff; turnId: string | null; name: (id: string) => string; colorOf: (id: string) => string }) {
  const best = closestOf(bo);
  const title = !best.length ? '🎯 Bull-off: closest to the centre wins' : best.length > 1 ? '🎯 Exact tie: throw again!' : `👑 Closest: ${name(best[0])}`;
  return (
    <div className={cx('da-bo', best.length === 1 && 'done')} role="status">
      <b>{title}</b>
      <span className="da-bo-chips">
        {bo.ids.map((id) => {
          const d = bo.thrown.find((t) => t.playerId === id);
          return (
            <span key={id} className={cx('da-bo-chip', best.includes(id) && 'best', !d && id === turnId && 'now')} style={{ ['--c' as string]: colorOf(id) } as CSSProperties}>
              <i aria-hidden />
              <span>{name(id)}</span>
              <small data-no-translate>{d ? distText(d.dist ?? 0) : id === turnId ? '🎯' : '…'}</small>
            </span>
          );
        })}
      </span>
    </div>
  );
}
