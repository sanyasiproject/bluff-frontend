// Bingo helpers for the app: the next number to place, line strokes, rail corners, the server clock
import { BINGO_LINES, BINGO_MAX, BINGO_SIZE, BINGO_WORD } from '../../types';

/** the lowest number not yet on the grid, or null when it's full */
export function nextNumber(grid: readonly number[]): number | null {
  const have = new Set(grid);
  for (let n = 1; n <= BINGO_MAX; n++) if (!have.has(n)) return n;
  return null;
}

/** how many cells hold a number */
export const placedCount = (grid: readonly number[]) => grid.filter((n) => n > 0).length;

/** the B-I-N-G-O letters a line count lights */
export const litLetters = (lines: number) => BINGO_WORD.slice(0, Math.min(BINGO_WORD.length, Math.max(0, lines)));

/** a struck line drawn from its first cell's centre to its last, in % of the grid */
export function lineStroke(i: number): { x: number; y: number; len: number; rot: number } {
  const cells = BINGO_LINES[i];
  const at = (c: number) => [((c % BINGO_SIZE) + 0.5) * (100 / BINGO_SIZE), (Math.floor(c / BINGO_SIZE) + 0.5) * (100 / BINGO_SIZE)];
  const [x0, y0] = at(cells[0]);
  const [x1, y1] = at(cells[cells.length - 1]);
  const pad = 100 / BINGO_SIZE / 2.6;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const d = Math.hypot(dx, dy);
  const ux = dx / d;
  const uy = dy / d;
  return { x: x0 - ux * pad, y: y0 - uy * pad, len: d + 2 * pad, rot: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/** rail corners for any seat count: me bottom left, then up the left rail and down the right one */
export function railCorners(order: string[], meId: string, cornerOf: (id: string) => string): { id: string; corner: string }[] {
  const n = order.length;
  if (n <= 4) return order.map((id) => ({ id, corner: cornerOf(id) }));
  const at = Math.max(0, order.indexOf(meId));
  const left = Math.ceil(n / 2);
  const ring = Array.from({ length: n }, (_, k) => order[(at + k) % n]);
  // left rail top to bottom, then right rail top to bottom (Rails keeps this order within a corner)
  const l = ring.slice(0, left).reverse().map((id) => ({ id, corner: 'tl' }));
  const r = ring.slice(left).map((id) => ({ id, corner: 'tr' }));
  return [...l, ...r];
}

/** a server time on this phone's clock, given when the view arrived and the server's now in it */
export const toLocal = (t: number | null | undefined, gotAt: number, serverNow: number) => (t == null ? null : gotAt + (t - serverNow));
