// Dev only (?tapuPreview=1|mid|over&n=2..8&size=7|8): Tapu on a fake room with a tiny rule engine and random bots
import { useEffect, useMemo, useRef, useState } from 'react';
import { GAME_LOOKS, tapuMoves, tapuSinkable, tapuSizeOf, tapuStarts, type RoomView, type TapuMoveInput, type TapuView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { TapuTable } from './TapuTable';

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

/** the next player still in who can move; the stuck ones go out on the way */
function nextTurn(v: TapuView, from: string): TapuView {
  let out = v.out;
  let pieces = v.pieces;
  const places = { ...v.places };
  let at = v.seats.indexOf(from);
  for (let k = 0; k < v.seats.length; k++) {
    at = (at + 1) % v.seats.length;
    const id = v.seats[at];
    if (out.includes(id)) continue;
    const alive = v.seats.filter((x) => !out.includes(x));
    if (alive.length <= 1) break;
    if (tapuMoves(v.tiles, pieces, v.size, pieces[at]).length) return { ...v, out, pieces, places, turnId: id, step: 'move', steps: tapuMoves(v.tiles, pieces, v.size, pieces[at]) };
    places[id] = alive.length;
    out = [...out, id];
    pieces = pieces.map((p, i) => (i === at ? -1 : p));
  }
  const winner = v.seats.find((x) => !out.includes(x)) ?? null;
  if (winner) places[winner] = 1;
  return { ...v, out, pieces, places, turnId: null, steps: [], winner };
}

function apply(v: TapuView, m: TapuMoveInput): TapuView {
  const who = v.turnId;
  if (!who) return v;
  const seat = v.seats.indexOf(who);
  if (m.type === 'move' && v.step === 'move' && v.steps.includes(m.to)) {
    const pieces = v.pieces.map((p, i) => (i === seat ? m.to : p));
    return { ...v, pieces, step: 'sink', steps: [], last: { seq: (v.last?.seq ?? 0) + 1, playerId: who, from: v.pieces[seat], to: m.to, sunk: null, auto: false } };
  }
  if (m.type === 'sink' && v.step === 'sink' && tapuSinkable(v.tiles, v.pieces).includes(m.at) && v.last) {
    const tiles = v.tiles.map((t, i) => (i === m.at ? false : t));
    return nextTurn({ ...v, tiles, moves: v.moves + 1, last: { ...v.last, sunk: m.at } }, who);
  }
  return v;
}

/** a random bot: any step, then a tile next to a rival if it can */
function botTurn(v: TapuView): TapuView {
  const a = apply(v, { type: 'move', to: pick(v.steps) });
  const near = a.seats.flatMap((id, i) => (id === v.turnId || a.pieces[i] < 0 ? [] : tapuMoves(a.tiles, a.pieces, a.size, a.pieces[i])));
  const any = tapuSinkable(a.tiles, a.pieces);
  return apply(a, { type: 'sink', at: pick(near.length ? near : any) });
}

/** every pawn look on show: seat i wears the next design (n=4 shows all four) */
const PAWNS = GAME_LOOKS.tapu?.[0].looks.map((l) => l.id) ?? [];
const dressed = (view: RoomView): RoomView => ({ ...view, players: view.players.map((p, i) => ({ ...p, look: { pawn: PAWNS[(i + 1) % PAWNS.length] } })) });

export function TapuPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('tapuPreview') ?? '1';
  const n = fakeCount();
  // 6 or more players get a bigger island, as on the server
  const size = tapuSizeOf(q.get('size') === '8' ? 8 : 7, n);
  const ids = FAKE_IDS.slice(0, n);
  const [v, setV] = useState<TapuView>(() => {
    const pieces = tapuStarts(size, n);
    const tiles = Array<boolean>(size * size).fill(true);
    let s: TapuView = { size, tiles, seats: ids, pieces, starter: 'me', turnId: 'me', step: 'move', steps: tapuMoves(tiles, pieces, size, pieces[0]), out: [], moves: 0, last: null, winner: null, places: {} };
    const turns = mode === 'mid' ? 6 * n : mode === 'over' ? 999 : 0;
    for (let i = 0; i < turns && s.turnId; i++) s = botTurn(s);
    return s;
  });
  const ref = useRef(v);
  ref.current = v;

  useEffect(() => {
    if (!v.turnId || v.turnId === 'me') return;
    const t = window.setTimeout(() => setV((s) => botTurn(s)), 900 + Math.random() * 500);
    return () => window.clearTimeout(t);
  }, [v.last?.seq, v.last?.sunk, v.turnId]);

  const view = useMemo(() => dressed(fakeView('tapu', { size }, n, { kind: 'tapu', tapu: v }, !v.turnId, v.winner ? [v.winner] : [], 30_000)), [v]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'tapu' || ref.current.turnId !== 'me') return false;
        setV((s) => apply(s, m.move));
        return true;
      }),
    [],
  );
  return <TapuTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
