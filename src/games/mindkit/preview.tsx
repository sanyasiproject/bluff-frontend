// Dev only: a mind game on a fake room for two (no server): my moves go through the game's own little rules, a random bot answers
// ?<kind>Preview=teams|teamsover|knockout|komid|kome|ko2|koleft|koover (or &format= beside any mode) seats 4 players (knockout &n=3 for three)
// knockout: komid = b2 won round 1 (misère Nim: b2 is out), kome = I won round 1 and watch, ko2 = two rounds won, koleft = b2 won and b3 left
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

const FORMAT_MODES: Record<string, string> = { teams: '1', teamsover: 'over', knockout: '1', komid: 'mid', kome: 'them', ko2: '1', koleft: '1', koover: 'over' };
/** knockout modes: who is already done (won a round, or misère: out), who left, and the round */
const KO_MODES: Record<string, { out: number[]; left: number[] }> = { knockout: { out: [], left: [] }, koover: { out: [], left: [] }, komid: { out: [2], left: [] }, kome: { out: [0], left: [] }, ko2: { out: [2, 1], left: [] }, koleft: { out: [2, 3], left: [3] } };

/** the game's own mode once the format words are taken out (?nimPreview=komid → "mid") */
export const baseMode = (mode: string) => FORMAT_MODES[mode] ?? mode;

/** the seats and format fields for a preview mode (or &format=) */
export function previewSides(mode: string): MindSides & { seats: string[] } {
  const q = new URLSearchParams(location.search);
  const fmt = q.get('format') ?? mode;
  if (fmt.startsWith('teams')) return { seats: SEATS4, format: 'teams', teams: [['me', 'b2'], ['b1', 'b3']], out: [], left: [], round: 1, winnerIds: [] };
  const ko = KO_MODES[fmt];
  if (ko) {
    const seats = SEATS4.slice(0, Math.min(4, Math.max(3, Number(q.get('n')) || 4)));
    const pickSeats = (xs: number[]) => xs.map((i) => seats[i]).filter(Boolean);
    const out = pickSeats(ko.out);
    const left = pickSeats(ko.left);
    // a fresh deal per round won (leaving starts none)
    return { seats, format: 'knockout', teams: null, out, left, round: 1 + out.length - left.length, winnerIds: [] };
  }
  return { seats: SEATS, format: 'duel', teams: null, out: [], left: [], round: 1, winnerIds: [] };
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

/** places for knockout's done players in order: round winners the best place still open (misère: the worst), leavers the worst */
export function koPlaces(v: Pick<MindCore, 'seats' | 'out' | 'left' | 'places'>, lastWins: boolean): Record<string, number> {
  const places = { ...v.places };
  for (const id of v.out) {
    if (places[id]) continue;
    const taken = new Set(Object.values(places));
    const open = v.seats.map((_, i) => i + 1).filter((p) => !taken.has(p));
    places[id] = lastWins && !v.left.includes(id) ? open[0] : open[open.length - 1];
  }
  return places;
}

/** after a move: the other player's turn, or the end with places */
// teams: the next player on the other team; knockout: the round's winner finishes (misère: the last coin is out), then a wait for the fresh deal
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
    // the last move wins the round: the mover finishes in the best place open (misère: took the last coin, out in the worst)
    const out = [...v.out, who];
    const places = koPlaces({ ...v, out }, lastWins);
    const still = v.seats.filter((s) => !out.includes(s));
    if (still.length > 1) return { ...v, turnId: null, moves, out, places };
    // one left: they take the last place open (misère: the last one in, 1st)
    const taken = new Set(Object.values(places));
    places[still[0]] = v.seats.map((_, i) => i + 1).find((p) => !taken.has(p)) ?? v.seats.length;
    const winner = Object.keys(places).find((id) => places[id] === 1) ?? still[0];
    return { ...v, turnId: null, moves, out, winner, winnerIds: [winner], places };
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
    // knockout modes that open mid-game: the done players already hold their places
    const lastWins = (start as { lastWins?: boolean }).lastWins !== false;
    let s = start.format === 'knockout' ? { ...start, places: koPlaces(start, lastWins) } : start;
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
    // knockout leavers: off the seats, into the room's left list
    const gone = room.players.filter((p) => v.left.includes(p.id));
    const left = gone.length ? { ...room, players: room.players.filter((p) => !v.left.includes(p.id)), leftPlayers: gone.map((p) => ({ id: p.id, name: p.name, registered: false, level: p.level })) } : room;
    return v.teams ? { ...left, teams: v.teams, config: { ...left.config, teams: true } } : left;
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
