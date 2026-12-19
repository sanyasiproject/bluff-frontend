// Shared state for the coin-pile mind tables: seats, my turn, sending a move, and the last move kept fresh while it animates
import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../lib/motion';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import type { MindLast, MindSides, PluggedMove } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { TEAM_COLORS, useSides } from './sides';

/** what every coin-pile view has (with the 3–4 player format fields) */
export interface MindCore extends MindSides {
  seats: string[];
  turnId: string | null;
  last: MindLast | null;
  moves: number;
  winner: string | null;
  places: Record<string, number>;
}

/** how long a last move animates */
export const FRESH_MS = 1300;

/** `onLast` runs once per new move as it arrives (sounds), with reduced motion too */
export function useMind(props: TableProps, g: MindCore, onLast?: () => void) {
  const { view, actions, bubbles } = props;
  const order = useSeatOrder(view, g.seats);
  const base = usePartyBase(view, bubbles, order);
  const tm = useTimeouts();
  const [busy, setBusy] = useState(false);
  const sides = useSides(g, view.meId);
  const myTurn = base.playing && !!base.me && g.turnId === view.meId && !sides.done;
  // teams: both partners wear their team's colour
  const colorOf = (id: string | null | undefined) => {
    const t = sides.teamOf(id);
    return t === null ? base.colorOf(id) : TEAM_COLORS[t];
  };
  const live = myTurn && !busy;

  // the last move animates once when it arrives (not when the table opens)
  const [fresh, setFresh] = useState<number | null>(null);
  const seen = useRef(g.last?.seq ?? 0);
  const onLastRef = useRef(onLast);
  onLastRef.current = onLast;
  useEffect(() => {
    const s = g.last?.seq ?? 0;
    if (s === seen.current) return;
    seen.current = s;
    if (g.last) onLastRef.current?.();
    if (!g.last || reducedMotion()) return setFresh(null);
    setFresh(s);
    tm.later(() => setFresh((f) => (f === s ? null : f)), FRESH_MS);
  }, [g.last?.seq]);

  const send = async (move: PluggedMove) => {
    if (busy) return false;
    unlockSpeech();
    setBusy(true);
    const ok = await actions.gameMove(move);
    setBusy(false);
    return ok;
  };

  /** coins fly toward the mover's card: the left rail or the right, near (bottom) or far (top) */
  const toward = (id: string | null | undefined) => {
    const c = id ? base.cornerOf(id) : 'tr';
    return { dx: c === 'bl' || c === 'tl' ? -150 : 150, dy: c === 'bl' || c === 'br' ? 70 : -90 };
  };
  /** turns each player has played in a duel (strict turns, so they split from the last mover) */
  const turnsOf = (id: string) => {
    if (!g.last) return 0;
    return id === g.last.playerId ? Math.ceil(g.moves / 2) : Math.floor(g.moves / 2);
  };
  const isFresh = !!g.last && fresh === g.last.seq;
  return { ...base, base, colorOf, order, tm, busy, myTurn, live, fresh: isFresh, send, toward, turnsOf, sides, stale: sides.stale };
}

export type Mind = ReturnType<typeof useMind>;
