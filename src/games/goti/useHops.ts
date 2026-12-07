// Plays the last move hop by hop on the board before it was made: taken gotis stay till the chain ends, then fade; a crown flips
import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../lib/motion';
import { useTimeouts } from '../../lib/useTimeouts';
import type { GotiPiece, GotiView } from '../../types';
import { jumpedBetween } from './lib';
import { gotiSfx } from './sounds';

export interface Hops {
  seq: number;
  /** the board before the move */
  cells: (GotiPiece | null)[];
  piece: GotiPiece;
  path: number[];
  captured: number[];
  /** the square index in path the piece stands on */
  step: number;
  /** pieces already jumped, still on the board */
  hit: number[];
  /** the chain is over: taken pieces fade */
  fading: boolean;
}

const HOP_MS = 230;
const FADE_MS = 320;

/** the move being played (null when the board shows the server's cells) and the square of a fresh crown */
export function useHops(gv: GotiView, onLanded: (crowned: boolean) => void) {
  const tm = useTimeouts();
  const before = useRef(gv.cells);
  const seen = useRef(gv.last?.seq ?? null);
  const [hops, setHops] = useState<Hops | null>(null);
  const [crown, setCrown] = useState<{ seq: number; at: number } | null>(null);
  const landed = useRef(onLanded);
  landed.current = onLanded;

  useEffect(() => {
    const last = gv.last;
    const old = before.current;
    if (!last || last.seq === seen.current) return;
    seen.current = last.seq;
    tm.clearAll();
    const end = last.path[last.path.length - 1];
    const finish = () => {
      setHops(null);
      if (last.crowned) {
        gotiSfx.king();
        setCrown({ seq: last.seq, at: end });
      }
      landed.current(last.crowned);
    };
    const piece = old[last.path[0]];
    if (reducedMotion() || last.path.length < 2 || !piece) {
      gotiSfx.hop();
      if (last.captured.length) gotiSfx.take();
      return finish();
    }
    const seq = last.seq;
    setHops({ seq, cells: old, piece, path: last.path, captured: last.captured, step: 0, hit: [], fading: false });
    const hit: number[] = [];
    for (let k = 1; k < last.path.length; k++) {
      tm.later(() => {
        const j = jumpedBetween(old, gv.size, last.path[k - 1], last.path[k]);
        if (j !== null) hit.push(j);
        setHops((h) => (h && h.seq === seq ? { ...h, step: k, hit: [...hit] } : h));
        if (j !== null) gotiSfx.take();
        else gotiSfx.hop();
      }, 40 + (k - 1) * HOP_MS);
    }
    const done = 40 + (last.path.length - 1) * HOP_MS;
    if (last.captured.length) {
      tm.later(() => setHops((h) => (h && h.seq === seq ? { ...h, fading: true } : h)), done);
      tm.later(finish, done + FADE_MS);
    } else tm.later(finish, done);
  }, [gv.last?.seq]);

  // the board before the next move
  useEffect(() => {
    before.current = gv.cells;
  }, [gv.cells]);

  // a new game: nothing left playing
  useEffect(() => {
    if (!gv.last) {
      tm.clearAll();
      setHops(null);
      setCrown(null);
    }
  }, [gv.last === null]);

  return { hops, crown };
}
