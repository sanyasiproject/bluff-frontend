// My working sum for the round: tap a number, an operator, a number; each step's result becomes a new tile (kept here until locked)
import { useEffect, useMemo, useState } from 'react';
import { ankApply, type AnkOp, type AnkStep } from '../../types';
import { ANK_ERROR_TEXT, giveIndex, usedOf, valuesOf } from './lib';
import { ankSfx } from './sounds';

export interface Oops {
  key: number;
  text: string;
}

export function useBuild(nums: number[], round: number, live: boolean, target = 0) {
  const [steps, setSteps] = useState<AnkStep[]>([]);
  const [pick, setPick] = useState<number | null>(null);
  const [op, setOp] = useState<AnkOp | null>(null);
  const [give, setGive] = useState<number | null>(null);
  const [oops, setOops] = useState<Oops | null>(null);
  const [hit, setHit] = useState(0);
  const values = useMemo(() => valuesOf(nums, steps), [nums, steps]);
  const used = useMemo(() => usedOf(steps), [steps]);

  // a new round starts with a clean slate
  useEffect(() => {
    setSteps([]);
    setPick(null);
    setOp(null);
    setGive(null);
    setOops(null);
  }, [round, nums.join(',')]);

  const fail = (text: string) => {
    ankSfx.nope();
    navigator.vibrate?.([8, 30, 8]);
    setOops({ key: Date.now(), text });
  };

  const tapTile = (i: number) => {
    if (!live || used.has(i) || i >= values.length) return;
    setOops(null);
    if (pick === null || op === null) {
      ankSfx.tile();
      setPick(i === pick ? null : i);
      return;
    }
    if (i === pick) return setOp(null);
    const v = ankApply(values[pick], op, values[i]);
    if (typeof v !== 'number') return fail(ANK_ERROR_TEXT[v]);
    ankSfx.step();
    // the target hit: a chime and a buzz
    if (v === target) {
      window.setTimeout(() => ankSfx.exact(), 160);
      navigator.vibrate?.([20, 40, 60]);
      setHit(Date.now());
    }
    setSteps([...steps, { a: pick, op, b: i }]);
    if (give === pick || give === i) setGive(null);
    setPick(null);
    setOp(null);
  };

  const tapOp = (o: AnkOp) => {
    if (!live) return;
    if (pick === null) return fail('Pick a number first');
    setOops(null);
    ankSfx.op();
    setOp(op === o ? null : o);
  };

  const undo = () => {
    if (!live) return;
    setOops(null);
    if (op !== null) return setOp(null);
    if (pick !== null) return setPick(null);
    if (!steps.length) return;
    ankSfx.wipe();
    const next = steps.slice(0, -1);
    setSteps(next);
    if (give !== null && give >= 6 + next.length) setGive(null);
  };

  const clear = () => {
    if (!live) return;
    if (steps.length || pick !== null || give !== null) ankSfx.wipe();
    setSteps([]);
    setPick(null);
    setOp(null);
    setGive(null);
    setOops(null);
  };

  /** long-press: give this tile instead of the last result (again to undo) */
  const hold = (i: number) => {
    if (!live || used.has(i) || i >= values.length) return;
    ankSfx.tile();
    navigator.vibrate?.(15);
    setGive(give === i ? null : i);
  };

  const answer = giveIndex(steps, give, pick);
  return { steps, pick, op, give, oops, hit, values, used, answer, tapTile, tapOp, undo, clear, hold, fail };
}

export type Build = ReturnType<typeof useBuild>;
