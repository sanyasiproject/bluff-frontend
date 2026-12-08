// Ank Nishana helpers for the app: error words, operator signs, the server clock and the answer I'd give (the server checks every answer)
import { ankApply, ankRun, type AnkError, type AnkOp, type AnkStep } from '../../types';

/** the server's refusal texts, shown live while building */
export const ANK_ERROR_TEXT: Record<AnkError, string> = {
  index: 'Use each number once',
  negative: 'No negatives',
  fraction: 'Only whole-number division',
  steps: 'Too many steps',
};

export const ANK_OPS: AnkOp[] = ['+', '-', '*', '/'];
export const OP_SIGN: Record<AnkOp, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' };
export const OP_NAME: Record<AnkOp, string> = { '+': 'Plus', '-': 'Minus', '*': 'Times', '/': 'Divide' };

/** server time from a view's `now`, kept as an offset from this phone's clock */
export const clockOffset = (now: number | undefined): number => (now ? now - Date.now() : 0);

/** value indexes already used by the steps */
export function usedOf(steps: readonly AnkStep[]): Set<number> {
  const s = new Set<number>();
  for (const st of steps) {
    s.add(st.a);
    s.add(st.b);
  }
  return s;
}

/** the value index Lock sends: a long-pressed tile, else the last step, else the picked number */
export function giveIndex(steps: readonly AnkStep[], give: number | null, pick: number | null): number | null {
  if (give !== null) return give;
  if (steps.length) return 5 + steps.length;
  return pick;
}

/** every value of a step list (numbers, then results); an invalid list keeps what ran */
export const valuesOf = (nums: readonly number[], steps: readonly AnkStep[]) => ankRun(nums, steps).values;

/** "Exact!" or how far off */
export const offText = (diff: number) => (diff === 0 ? 'Exact!' : `${diff} away`);

/** how close an answer is: exact, within 5, within 10, or no points */
export type Band = 'exact' | 'near' | 'close' | 'miss';
export const bandOf = (diff: number | null | undefined): Band => (diff === 0 ? 'exact' : diff != null && diff <= 5 ? 'near' : diff != null && diff <= 10 ? 'close' : 'miss');

/** how a made tile was made, short: "50+8" */
export function madeCaption(values: readonly number[], s: AnkStep): string {
  return `${values[s.a]}${OP_SIGN[s.op]}${values[s.b]}`;
}

/** the first free value that hits the target (a made one first), or null */
export function exactIndex(values: readonly number[], used: Set<number>, target: number): number | null {
  if (!target) return null;
  for (let i = values.length - 1; i >= 0; i--) if (!used.has(i) && values[i] === target && i >= 6) return i;
  return null;
}

/** what a step would make, for the working line ("75 × 4 = 300"), or null */
export function preview(values: readonly number[], a: number | null, op: AnkOp | null, b: number | null): number | null {
  if (a === null || op === null || b === null) return null;
  const v = ankApply(values[a], op, values[b]);
  return typeof v === 'number' ? v : null;
}

/** the one thing to do next while building */
export function promptOf(o: { live: boolean; locked: boolean; pick: number | null; op: AnkOp | null; steps: number; exact: boolean }): string {
  if (o.locked) return 'Locked in. Wait for the reveal';
  if (!o.live) return '';
  if (o.exact) return '🎯 Exact! Lock it in';
  if (o.pick === null) return o.steps ? 'Tap a number, or lock your answer' : 'Tap a number to start';
  if (o.op === null) return 'Now pick a sign';
  return 'Now tap another number';
}
