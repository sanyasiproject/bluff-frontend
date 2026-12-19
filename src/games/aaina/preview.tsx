// Dev only (?aainaPreview=1|mid|over&n=2..4&rounds=6|8|10&out=1): Aaina Mahal on a fake room; pushes worked out here with aainaPush / aainaTrace, simple bots
import { useEffect, useMemo, useRef, useState } from 'react';
import { AAINA_PUSH_LINES, aainaOpposite, aainaPush, aainaTrace, sameAainaSlot, type AainaMoveInput, type AainaMural, type AainaSide, type AainaSlot, type AainaTile, type AainaView, type RoomView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { AainaTable } from './AainaTable';

const SIDES: AainaSide[] = ['T', 'R', 'B', 'L'];
/** the server's lantern places by player count */
const LAMPS: Record<number, AainaSlot[]> = {
  2: [{ side: 'L', index: 2 }, { side: 'R', index: 4 }],
  3: [{ side: 'L', index: 2 }, { side: 'T', index: 4 }, { side: 'R', index: 4 }],
  4: [{ side: 'L', index: 2 }, { side: 'T', index: 4 }, { side: 'R', index: 4 }, { side: 'B', index: 2 }],
};
const VALUES: (1 | 2 | 3)[] = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3];

const rnd = (k: number) => Math.floor(Math.random() * k);
const rollTile = (): AainaTile => (rnd(100) < 40 ? ((1 + rnd(2)) as AainaTile) : 0);
function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

const withBeams = (v: AainaView): AainaView => ({ ...v, beams: Object.fromEntries(Object.entries(v.lanterns).map(([id, l]) => [id, aainaTrace(v.tiles, l)])) });
const litOf = (v: AainaView, id: string) => v.murals.find((m) => sameAainaSlot(m, v.beams[id]?.exit ?? null))?.value ?? 0;

/** a hand-rolled start: lamps by seat, 40% mirrors, 10 murals off the lamps and off where the beams leave now */
function setup(n: number, rounds: number): AainaView {
  const seats = FAKE_IDS.slice(0, n);
  const tiles = Array.from({ length: 49 }, rollTile);
  const lamps = LAMPS[n];
  const lanterns = Object.fromEntries(seats.map((id, i) => [id, lamps[i]]));
  const taken = [...lamps, ...lamps.map((l) => aainaTrace(tiles, l).exit)];
  const free = SIDES.flatMap((side) => Array.from({ length: 7 }, (_, index) => ({ side, index }))).filter((s) => !taken.some((t) => sameAainaSlot(t, s)));
  const murals: AainaMural[] = shuffle(free).slice(0, VALUES.length).map((s, i) => ({ ...s, value: VALUES[i] }));
  const scores = Object.fromEntries(seats.map((id) => [id, 0]));
  return withBeams({ seats, turnId: seats[0], tiles, spare: rollTile(), lanterns, murals, beams: {}, scores, out: [], round: 1, rounds, blocked: null, last: null, moves: 0, over: false, places: {} });
}

/** a push as the server plays it: shift, re-trace, score everyone still in, pass the turn, count rounds */
function apply(v: AainaView, m: AainaMoveInput): AainaView {
  const who = v.turnId;
  if (!who || v.over) return v;
  const at: AainaSlot = { side: m.side, index: m.index };
  if (!(AAINA_PUSH_LINES as readonly number[]).includes(m.index) || sameAainaSlot(at, v.blocked)) return v;
  const { tiles, out } = aainaPush(v.tiles, at, m.tile);
  const next = withBeams({ ...v, tiles, spare: out, blocked: aainaOpposite(at) });
  const alive = v.seats.filter((id) => !v.out.includes(id));
  const gained: Record<string, number> = {};
  const scores = { ...v.scores };
  for (const id of alive) {
    gained[id] = litOf(next, id);
    scores[id] += gained[id];
  }
  const moves = v.moves + 1;
  const i = alive.indexOf(who);
  const lastOfRound = i === alive.length - 1;
  const over = lastOfRound && v.round >= v.rounds;
  const round = lastOfRound && !over ? v.round + 1 : v.round;
  const places: Record<string, number> = {};
  if (over) for (const id of v.seats) places[id] = 1 + v.seats.filter((x) => scores[x] > scores[id]).length;
  return { ...next, scores, moves, round, over, places, turnId: over ? null : alive[(i + 1) % alive.length], last: { seq: moves, playerId: who, auto: false, at, tile: m.tile, gained } };
}

/** a bot: mostly the push that scores it most, sometimes any open push */
function botMove(v: AainaView): AainaMoveInput {
  const tiles: AainaTile[] = v.spare === 0 ? [0] : [1, 2];
  const all: AainaMoveInput[] = [];
  for (const side of SIDES) for (const index of AAINA_PUSH_LINES) if (!sameAainaSlot({ side, index }, v.blocked)) for (const tile of tiles) all.push({ type: 'push', side, index, tile });
  if (Math.random() < 0.3) return all[rnd(all.length)];
  const score = (m: AainaMoveInput) => {
    const t = aainaPush(v.tiles, m, m.tile).tiles;
    const exit = aainaTrace(t, v.lanterns[v.turnId!]).exit;
    return v.murals.find((q) => sameAainaSlot(q, exit))?.value ?? 0;
  };
  return shuffle(all).sort((a, b) => score(b) - score(a))[0];
}

/** a player who left: off the room's list, out of the game */
function leaver(view: RoomView, id: string): RoomView {
  const p = view.players.find((x) => x.id === id);
  if (!p) return view;
  return { ...view, players: view.players.filter((x) => x.id !== id), leftPlayers: [...view.leftPlayers, { id: p.id, name: p.name } as RoomView['leftPlayers'][number]] };
}

export function AainaPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('aainaPreview') ?? '1';
  const n = fakeCount();
  const rounds = [6, 8, 10].includes(Number(q.get('rounds'))) ? Number(q.get('rounds')) : 8;
  const gone = q.get('out') === '1' && n > 2 ? FAKE_IDS[n - 1] : null;
  const [v, setV] = useState<AainaView>(() => {
    let s = setup(n, rounds);
    if (gone) s = { ...s, out: [gone] };
    const turns = mode === 'mid' ? Math.round(rounds / 2) * (n - (gone ? 1 : 0)) : mode === 'over' ? 999 : 0;
    for (let i = 0; i < turns && !s.over; i++) s = apply(s, botMove(s));
    return s;
  });
  const ref = useRef(v);
  ref.current = v;

  useEffect(() => {
    if (v.over || !v.turnId || v.turnId === 'me') return;
    const t = window.setTimeout(() => setV((s) => apply(s, botMove(s))), 1900 + Math.random() * 900);
    return () => window.clearTimeout(t);
  }, [v.moves, v.turnId, v.over]);

  const view = useMemo(() => {
    const top = Math.max(...v.seats.map((id) => v.scores[id]));
    const winners = v.over ? v.seats.filter((id) => v.scores[id] === top) : [];
    const base = fakeView('aaina', { rounds, mirrors: 'normal' }, n, { kind: 'aaina', aaina: v }, v.over, winners, 30_000);
    return gone ? leaver(base, gone) : base;
  }, [v]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'aaina' || ref.current.turnId !== 'me') return false;
        setV((s) => apply(s, m.move));
        return true;
      }),
    [],
  );
  return <AainaTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
