// Shared state for the turn-based party tables (Darts, Dots and Boxes, Colour Wars): names, bubbles, seats, banners, level-up
import { personOf, selfId } from '../../lib/seatShare';
import { useEffect, useRef, useState } from 'react';
import { useBack } from '../../lib/back';
import { PARTY_COLORS_8, type RoomView } from '../../types';
import type { ChatBubble } from '../../useBluff';
import type { LudoPanel } from '../ludo/LudoMenus';
import { BUBBLE_MS } from '../../lib/common';
import { OVER_HOLD_MS, useOverHold } from '../../lib/overHold';

/** seat corners round the board, me first (near left), then clockwise */
export const PARTY_CORNERS: Record<number, string[]> = { 1: ['bl'], 2: ['bl', 'tr'], 3: ['bl', 'tl', 'tr'], 4: ['bl', 'tl', 'tr', 'br'] };

/** 5 to 8 seats: the k-th seat clockwise from me as a rail spot, l0…l3 / r0…r3 from the top (Rails reads them); me at the bottom of the left rail */
export function railSpotOf(k: number, n: number): string {
  const left = Math.ceil(n / 2);
  return k < left ? `l${left - 1 - k}` : `r${k - left}`;
}

export interface Banner {
  key: number;
  text: string;
  sub?: string;
  tone: 'gold' | 'red' | 'info' | 'good';
}

/** the game's seat order as the server made it; colours follow it */
export function useSeatOrder(view: RoomView, fromView: string[] | null): string[] {
  const seen = useRef<string[]>([]);
  const ids = fromView && fromView.length ? fromView : [...view.players.map((p) => p.id), ...view.leftPlayers.map((p) => p.id)];
  for (const id of ids) if (!seen.current.includes(id)) seen.current.push(id);
  return fromView && fromView.length ? fromView : seen.current;
}

export function usePartyBase(view: RoomView, bubbles: ChatBubble[], order: string[]) {
  const [panel, setPanel] = useState<LudoPanel>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [overSeen, setOverSeen] = useState(false);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const startLevel = useRef<number | null>(null);
  useBack(() => setPanel('menu'));

  const me = view.players.find((p) => p.id === view.meId);
  const playing = view.phase === 'playing';
  const isHost = view.hostId === selfId(view);
  const people = [...view.players, ...view.leftPlayers];
  const name = (id: string | null | undefined) => (id === view.meId ? 'You' : (people.find((p) => p.id === id)?.name ?? 'Someone'));
  const fresh = bubbles.filter((b) => Date.now() - b.at < BUBBLE_MS);
  const bubbleOf = (id: string) => [...fresh].reverse().find((b) => b.from === id) ?? null;
  // PARTY_COLORS, then purple, orange, pink and white for seats 5 to 8
  const colorOf = (id: string | null | undefined) => PARTY_COLORS_8[Math.max(0, order.indexOf(id ?? '')) % PARTY_COLORS_8.length];

  // me at the near left, the others clockwise
  const at = Math.max(0, order.indexOf(view.meId));
  const cornerOf = (id: string) => {
    const n = order.length;
    const k = (order.indexOf(id) - at + n) % n;
    // 5 to 8 seats: railSpotOf (me at the bottom of the left rail, then up it and down the right one)
    if (n > 4) return railSpotOf(k, n);
    return (PARTY_CORNERS[n] ?? PARTY_CORNERS[4])[k] ?? 'bl';
  };

  useEffect(() => {
    if (!playing) return;
    startLevel.current = personOf(view)?.level ?? null;
    setOverSeen(false);
  }, [playing]);
  const myLevel = personOf(view)?.level ?? null;
  useEffect(() => {
    if (view.phase === 'over' && myLevel !== null && startLevel.current !== null && myLevel > startLevel.current) setLevelUp(myLevel);
  }, [view.phase, myLevel]);

  const timer = useRef(0);
  const show = (b: Omit<Banner, 'key'>, delay = 0, ms = 1700) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setBanner({ ...b, key: Date.now() });
      timer.current = window.setTimeout(() => setBanner(null), ms);
    }, delay);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { panel, setPanel, target, setTarget, overSeen, setOverSeen, levelUp, setLevelUp, banner, show, startLevel, me, playing, isHost, name, bubbleOf, colorOf, cornerOf };
}

export type PartyBase = ReturnType<typeof usePartyBase>;

/** the podium waits after the last move so the final board can be seen (at least `OVER_HOLD_MS`) */
export function useOverReady(view: RoomView, delayMs = OVER_HOLD_MS): boolean {
  return useOverHold(view, false, delayMs);
}

/** a plain timer from the over view, stopped games too (Ank's and Word Hunt's end boards) */
export function useOverTimer(view: RoomView, delayMs: number): boolean {
  const [ready, setReady] = useState(view.phase === 'over');
  useEffect(() => {
    if (view.phase !== 'over') return setReady(false);
    const t = window.setTimeout(() => setReady(true), delayMs);
    return () => window.clearTimeout(t);
  }, [view.phase]);
  return ready;
}
