// The finished board stays on screen with its last move before any result screen
import { useEffect, useRef, useState } from 'react';
import type { RoomView } from '../types';

/** how long the final board stays before the first result screen */
export const OVER_HOLD_MS = 3000;
/** how long the final board stays after a long last-move animation ends */
export const OVER_TAIL_MS = 2000;

/** true once the result screens may show: at once if stopped or already over when opened, else after the hold (and `busy` + the tail) */
export function useOverHold(view: Pick<RoomView, 'phase' | 'stopped'>, busy = false, minMs = OVER_HOLD_MS): boolean {
  const over = view.phase === 'over';
  const [ready, setReady] = useState(over);
  // when the over view arrived, and when the last animation ended (-1 while it runs)
  const since = useRef(0);
  const animEnd = useRef(0);
  useEffect(() => {
    if (!over) {
      since.current = 0;
      animEnd.current = 0;
      setReady(false);
      return;
    }
    if (ready) return;
    if (view.stopped) return setReady(true);
    if (!since.current) since.current = Date.now();
    if (busy) {
      animEnd.current = -1;
      return;
    }
    if (animEnd.current < 0) animEnd.current = Date.now();
    const at = Math.max(since.current + Math.max(minMs, OVER_HOLD_MS), animEnd.current ? animEnd.current + OVER_TAIL_MS : 0);
    const t = window.setTimeout(() => setReady(true), Math.max(0, at - Date.now()));
    return () => window.clearTimeout(t);
  }, [over, view.stopped, busy, ready, minMs]);
  return ready;
}
