// Dev only: a mind game on a fake room for two (no server): my moves go through the game's own little rules, a random bot answers
// ?<kind>Preview=teams|teamsover|knockout|komid|koover (or &format= beside any mode) seats 4 players (knockout &n=3 for three)
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import type { MindSides, PluggedMove, PluggedView } from '../../types';
import { fakeActions, fakeAuth, fakeView } from '../turnkit/fakeRoom';
import type { TableProps } from '../registry';
import type { MindCore } from './useMind';

export const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
export const SEATS = ['me', 'b1'];
export const SEATS4 = ['me', 'b1', 'b2', 'b3'];
/** a random whole number from lo to hi */
export const between = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

const FORMAT_MODES: Record<string, string> = { teams: '1', teamsover: 'over', knockout: '1', komid: 'mid', koover: 'over' };

/** the game's own mode once the format words are taken out (?nimPreview=komid → "mid") */
export const baseMode = (mode: string) => FORMAT_MODES[mode] ?? mode;

/** the seats and format fields for a preview mode (or &format=) */
export function previewSides(mode: string): MindSides & { seats: string[] } {
  const q = new URLSearchParams(location.search);
  const fmt = q.get('format') ?? mode;
  if (fmt.startsWith('teams')) return { seats: SEATS4, format: 'teams', teams: [['me', 'b2'], ['b1', 'b3']], out: [], round: 1, winnerIds: [] };
  if (fmt === 'knockout' || fmt === 'komid' || fmt === 'koover') {
    const seats = SEATS4.slice(0, Math.min(4, Math.max(3, Number(q.get('n')) || 4)));
    return { seats, format: 'knockout', teams: null, out: fmt === 'komid' ? [seats[2]] : [], round: fmt === 'komid' ? 2 : 1, winnerIds: [] };
  }
  return { seats: SEATS, format: 'duel', teams: null, out: [], round: 1, winnerIds: [] };
}

/** the next seat still in after `who` that passes `ok` */
function nextSeat(v: MindCore, who: string, ok: (s: string) => boolean = () => true): string | null {
  const i = v.seats.indexOf(who);
  for (let k = 1; k <= v.seats.length; k++) {
    const s = v.seats[(i + k) % v.seats.length];
    if (!v.out.includes(s) && ok(s)) return s;
  }
  return null;
}

const sideOf = (v: MindCore, id: string) => (v.teams ? (v.teams[0].includes(id) ? 0 : 1) : -1);

/** after a move: the other player's turn, or the end with places */
// teams: the next player on the other team; knockout: someone out, then a wait for the fresh deal
export function nextOf<V extends MindCore>(v: V, who: string, done: boolean, lastWins = true): V {
  const moves = v.moves + 1;
  if (v.format === 'teams' && v.teams) {
    // turns alternate the teams; the team whose player can't move (misère: took the last coin) loses
    const side = sideOf(v, who);
    if (!done) return { ...v, turnId: nextSeat(v, who, (s) => sideOf(v, s) !== side), moves };
    const winnerIds = v.teams[lastWins ? side : 1 - side];
    const places = Object.fromEntries(v.seats.map((s) => [s, winnerIds.includes(s) ? 1 : 2]));
    return { ...v, turnId: null, moves, winner: winnerIds[0], winnerIds, places };
  }
  if (v.format === 'knockout') {
    if (!done) return { ...v, turnId: nextSeat(v, who), moves };
    // whoever is left with no move is out (misère: whoever took the last coin)
    const out = [...v.out, lastWins ? (nextSeat(v, who) ?? who) : who];
    const still = v.seats.filter((s) => !out.includes(s));
    if (still.length > 1) return { ...v, turnId: null, moves, out };
    const places: Record<string, number> = { [still[0]]: 1 };
    [...out].reverse().forEach((s, i) => (places[s] = i + 2));
    return { ...v, turnId: null, moves, out, winner: still[0], winnerIds: still, places };
  }
  const other = v.seats.find((s) => s !== who) ?? who;
  if (!done) return { ...v, turnId: other, moves };
  const winner = lastWins ? who : other;
  const loser = winner === who ? other : who;
  return { ...v, turnId: null, moves, winner, winnerIds: [winner], places: { [winner]: 1, [loser]: 2 } };
}

const isOver = (v: MindCore) => v.winnerIds.length > 0 || !!v.winner;

/** knockout: fresh piles for the rest, the player after the one just out goes first (the old last move stays, as the server may keep it) */
function redeal<V extends MindCore>(v: V, deal: () => Partial<V>): V {
  const gone = v.out[v.out.length - 1];
  return { ...v, ...deal(), round: v.round + 1, turnId: nextSeat(v, gone) };
}

interface Kit<V extends MindCore, M> {
  kind: string;
  opts: Record<string, unknown>;
  start: V;
  /** the move, or null when it isn't legal */
  apply: (v: V, who: string, m: M) => V | null;
  bot: (v: V) => M;
  wrap: (v: V) => PluggedView;
  unwrap: (m: PluggedMove) => M | null;
  Table: ComponentType<TableProps>;
  /** bot moves played before showing (?…Preview=mid / over) */
  warm?: number;
  /** knockout: the fresh piles of a new round */
  deal: () => Partial<V>;
}

export function MindPreview<V extends MindCore, M>({ kind, opts, start, apply, bot, wrap, unwrap, Table, warm = 0, deal }: Kit<V, M>) {
  const [v, setV] = useState<V>(() => {
    let s = start;
    for (let i = 0; i < warm && !isOver(s); i++) s = s.turnId ? (apply(s, s.turnId, bot(s)) ?? s) : redeal(s, deal);
    return s;
  });
  const ref = useRef(v);
  ref.current = v;

  useEffect(() => {
    if (!v.turnId || v.turnId === 'me') return;
    const t = window.setTimeout(() => setV((s) => (s.turnId ? (apply(s, s.turnId, bot(s)) ?? s) : s)), 1100 + Math.random() * 600);
    return () => window.clearTimeout(t);
  }, [v.moves, v.turnId]);

  // knockout: ~1.5 s after someone is out, a fresh deal for the rest
  useEffect(() => {
    if (v.turnId || isOver(v) || v.format !== 'knockout') return;
    const t = window.setTimeout(() => setV((s) => (s.turnId || isOver(s) ? s : redeal(s, deal))), 1500);
    return () => window.clearTimeout(t);
  }, [v.turnId, v.out.length]);

  const view = useMemo(() => {
    const room = fakeView(kind, opts, v.seats.length, wrap(v), isOver(v), v.winnerIds, 30_000);
    return v.teams ? { ...room, teams: v.teams, config: { ...room.config, teams: true } } : room;
  }, [v]);
  const actions = useMemo(
    () =>
      fakeActions((pm) => {
        const mv = unwrap(pm);
        if (!mv || ref.current.turnId !== 'me') return false;
        const next = apply(ref.current, 'me', mv);
        if (!next) return false;
        setV(next);
        return true;
      }),
    [],
  );
  return <Table view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}

/** the preview mode from the URL (?nimPreview=over → "over") */
export const previewMode = (key: string) => new URLSearchParams(location.search).get(key) ?? '1';
