// Two dice at the Ludo table: which die my next tap uses, and two quick moves shown one after the other
import { useLayoutEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../lib/motion';
import type { LudoLastMove, LudoSeat, LudoTwoDice, LudoView } from '../../types';

export type Die = 0 | 1;
/** the gotis each die can move */
export type DieGotis = [number[], number[]];

/** the die the next tap uses: the one I picked while it can move something, else the first that can */
export function dieInHand(can: DieGotis, mine: Die | null): Die | null {
  if (mine !== null && can[mine].length > 0) return mine;
  return can[0].length > 0 ? 0 : can[1].length > 0 ? 1 : null;
}

/** the die that moves this goti: the one in hand if it can, else the other one */
export function dieFor(can: DieGotis, inHand: Die | null, token: number): Die | null {
  if (inHand !== null && can[inHand].includes(token)) return inHand;
  return can[0].includes(token) ? 0 : can[1].includes(token) ? 1 : null;
}

/** how many really different moves are left: the same number on both dice, or gotis on one square, count once */
export function moveChoices(two: LudoTwoDice, can: DieGotis, tokens: number[]): number {
  return new Set(can.flatMap((list, d) => list.map((t) => `${two.dice?.[d]}:${tokens[t]}`))).size;
}

/** both dice show the same number */
export const isDouble = (two: LudoTwoDice | null | undefined): boolean => !!two?.dice && two.dice[0] === two.dice[1];

/** the last move is over far enough for the next goti to start: it has landed, and whoever it hit is in the air (as in Gotis.tsx) */
function landMs(last: LudoLastMove | null): number {
  if (!last) return 0;
  const n = Math.max(1, last.from < 0 ? 1 : last.to - last.from);
  const hops = (last.from < 0 ? 420 : Math.min(190, 1500 / n)) * n;
  return hops + (last.captured.length > 0 ? 250 + (last.captured.length - 1) * 90 : 100);
}

export interface BoardNow {
  seats: LudoSeat[];
  last: LudoLastMove | null;
}

/** the board as it's drawn. One die: the view itself. Two dice: a move waits until the one before it has landed */
export function useBoard(lv: LudoView): BoardNow & { lagMs: number; restMs: () => number } {
  const [shown, setShown] = useState<BoardNow>(lv);
  const [lagMs, setLagMs] = useState(0);
  const now = useRef<BoardNow>(shown);
  const queue = useRef<BoardNow[]>([]);
  const freeAt = useRef(0);
  const timer = useRef(0);
  const restMs = () => Math.max(0, freeAt.current - Date.now()) + queue.current.reduce((ms, b) => ms + landMs(b.last), 0);

  const show = (b: BoardNow) => {
    now.current = b;
    setShown(b);
  };
  const drain = () => {
    window.clearTimeout(timer.current);
    const q = queue.current;
    while (q.length > 0) {
      const wait = freeAt.current - Date.now();
      // far behind (a sleeping tab, a slow phone): catch up at once
      if (wait > 0 && q.length < 3 && !document.hidden) {
        timer.current = window.setTimeout(drain, wait);
        return;
      }
      const next = q.shift()!;
      freeAt.current = reducedMotion() ? 0 : Date.now() + landMs(next.last);
      show(next);
    }
  };

  useLayoutEffect(() => {
    if (!lv.two) return;
    const q = queue.current;
    const seq = lv.last?.seq ?? 0;
    const tail = (q[q.length - 1] ?? now.current).last?.seq ?? 0;
    const b: BoardNow = { seats: lv.seats, last: lv.last };
    if (seq < tail) {
      // a new game
      q.length = 0;
      freeAt.current = 0;
      show(b);
    } else if (seq === tail) {
      if (q.length > 0) q[q.length - 1] = b;
      else show(b);
    } else {
      setLagMs(restMs());
      q.push(b);
      drain();
    }
  }, [lv.seats, lv.last]);
  useLayoutEffect(() => () => window.clearTimeout(timer.current), []);

  return lv.two ? { ...shown, lagMs, restMs } : { seats: lv.seats, last: lv.last, lagMs: 0, restMs };
}
