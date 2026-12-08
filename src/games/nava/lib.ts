// Navakankari helpers for the table: point spots, colours and names, reading the server's legal lists (never rules of our own)
import { NAVA_ADJ, NAVA_MILLS, NAVA_POINTS, navaMillsAt, navaXY, type NavaView } from '../../types';

/** a point's centre on the board in % (7 grid steps with half a step of margin) */
export const spotOf = (p: number): { x: number; y: number } => {
  const [x, y] = navaXY(p);
  return { x: ((x + 0.5) / 7) * 100, y: ((y + 0.5) / 7) * 100 };
};

/** the point under a spot on the board (fractions 0..1), if within half a grid step */
export function pointAt(fx: number, fy: number): number | null {
  let best: number | null = null;
  let bestD = 0.5 / 7;
  for (let p = 0; p < NAVA_POINTS; p++) {
    const s = spotOf(p);
    const d = Math.hypot(s.x / 100 - fx, s.y / 100 - fy);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** the board's drawn lines (ring sides and the 4 cross lines) as point pairs */
export const NAVA_SEGMENTS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let p = 0; p < NAVA_POINTS; p++) for (const q of NAVA_ADJ[p]) if (q > p) out.push([p, q]);
  return out;
})();

/** seat 0 plays light gotis, seat 1 dark */
export const SEAT_NAMES = ['Light', 'Dark'] as const;
/** rail glow and chip colours that both show on the dark room */
export const SEAT_COLORS = ['#f3e3c3', '#a1887f'] as const;

/** the lines of three the last step made (gold flash), from the server's `last` */
export function freshMills(v: NavaView): number[][] {
  const l = v.last;
  if (!l || l.type === 'remove' || l.mills < 1) return [];
  return navaMillsAt(v.cells, l.to);
}

/** whether a player may fly now: flying on, all placed, exactly 3 on the board */
export const canFly = (v: NavaView, id: string) => v.flying && (v.inHand[id] ?? 0) === 0 && (v.onBoard[id] ?? 0) === 3;

/** every line of three on the board now, for a soft glow */
export const millsOnBoard = (cells: number[]) => NAVA_MILLS.filter((m) => cells[m[0]] >= 0 && m.every((q) => cells[q] === cells[m[0]])).map((m) => [...m]);
