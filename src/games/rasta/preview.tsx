// Dev only (?rastaPreview=1|mid|over&n=2|3|4): Rasta Rok on a fake room, rules from the shared helpers, bots walk their shortest path
import { useEffect, useMemo, useRef, useState } from 'react';
import { GAME_LOOKS, rastaAtGoal, rastaCanWall, rastaDist, rastaOpen, rastaSideOf, rastaStart, rastaSteps, rastaWallsOf, type RastaMoveInput, type RastaView, type RoomView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeView } from '../turnkit/fakeRoom';
import { RastaTable } from './RastaTable';

const dists = (v: RastaView) => Object.fromEntries(v.seats.map((id, i) => [id, rastaDist(v.walls, v.pawns[i], v.sides[i])]));

function play(v: RastaView, m: RastaMoveInput): RastaView {
  const who = v.turnId;
  if (!who) return v;
  const s = v.seats.indexOf(who);
  const seq = (v.last?.seq ?? 0) + 1;
  let next: RastaView;
  if (m.type === 'step') {
    if (!rastaSteps(v.walls, v.pawns, s).includes(m.to)) return v;
    const pawns = v.pawns.slice();
    const from = pawns[s];
    pawns[s] = m.to;
    const jump = !rastaOpen([], from).includes(m.to);
    next = { ...v, pawns, last: { seq, playerId: who, type: 'step', from, to: m.to, wall: null, jump, auto: false } };
  } else {
    const w = { r: m.r, c: m.c, o: m.o };
    if ((v.wallsLeft[who] ?? 0) <= 0 || !rastaCanWall(v.walls, w, v.pawns, v.sides)) return v;
    next = { ...v, walls: [...v.walls, { ...w, by: who }], wallsLeft: { ...v.wallsLeft, [who]: v.wallsLeft[who] - 1 }, last: { seq, playerId: who, type: 'wall', from: null, to: null, wall: w, jump: false, auto: false } };
  }
  next.dist = dists(next);
  next.moves = v.moves + 1;
  if (m.type === 'step' && rastaAtGoal(v.sides[s], m.to)) {
    const rest = v.seats.filter((id) => id !== who).sort((a, b) => next.dist[a] - next.dist[b]);
    return { ...next, turnId: null, steps: [], winner: who, end: 'goal', places: Object.fromEntries([who, ...rest].map((id, i) => [id, i + 1])) };
  }
  const turnId = v.seats[(s + 1) % v.seats.length];
  return { ...next, turnId, steps: rastaSteps(next.walls, next.pawns, v.seats.indexOf(turnId)) };
}

/** a bot steps to the open cell nearest its goal, now and then drops a wall in front of me */
function botMove(v: RastaView): RastaMoveInput {
  const s = v.seats.indexOf(v.turnId!);
  const me = v.pawns[0];
  if (Math.random() < 0.25 && v.wallsLeft[v.turnId!] > 0) {
    const r = Math.max(0, Math.min(7, Math.floor(me / 9) - 1));
    const c = Math.max(0, Math.min(7, (me % 9) - (Math.random() < 0.5 ? 1 : 0)));
    if (rastaCanWall(v.walls, { r, c, o: 'h' }, v.pawns, v.sides)) return { type: 'wall', r, c, o: 'h' };
  }
  const steps = rastaSteps(v.walls, v.pawns, s);
  steps.sort((a, b) => rastaDist(v.walls, a, v.sides[s]) - rastaDist(v.walls, b, v.sides[s]));
  return { type: 'step', to: steps[0] };
}

/** every pawn look on show: seat i wears the next design (n=4 shows all four) */
const PAWNS = GAME_LOOKS.rasta?.[0].looks.map((l) => l.id) ?? [];
const dressed = (view: RoomView): RoomView => ({ ...view, players: view.players.map((p, i) => ({ ...p, look: { pawn: PAWNS[(i + 1) % PAWNS.length] } })) });

export function RastaPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('rastaPreview') ?? '1';
  const n = q.get('n') === '4' ? 4 : q.get('n') === '3' ? 3 : 2;
  const ids = FAKE_IDS.slice(0, n);
  const [v, setV] = useState<RastaView>(() => {
    const sides = ids.map((_, i) => rastaSideOf(i, n));
    const pawns = sides.map(rastaStart);
    let s: RastaView = {
      seats: ids, sides, pawns, walls: [], wallsLeft: Object.fromEntries(ids.map((id, i) => [id, rastaWallsOf(n, sides[i])])), starter: 'me', turnId: 'me',
      dist: {}, steps: [], moves: 0, last: null, winner: null, end: null, places: {},
    };
    s.dist = dists(s);
    s.steps = rastaSteps(s.walls, s.pawns, 0);
    const fill = mode === 'mid' ? 6 * n : mode === 'over' ? 40 : 0;
    for (let i = 0; i < fill && s.turnId; i++) s = play(s, s.turnId === 'me' ? { type: 'step', to: [...s.steps].sort((a, b) => rastaDist(s.walls, a, 0) - rastaDist(s.walls, b, 0))[0] } : botMove(s));
    return s;
  });
  const ref = useRef(v);
  ref.current = v;

  useEffect(() => {
    if (!v.turnId || v.turnId === 'me') return;
    const t = window.setTimeout(() => setV((s) => play(s, botMove(s))), 700 + Math.random() * 500);
    return () => window.clearTimeout(t);
  }, [v.last?.seq, v.turnId]);

  const view = useMemo(() => dressed(fakeView('rasta', {}, n, { kind: 'rasta', rasta: v }, !!v.end, v.winner ? [v.winner] : [], 30_000)), [v]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'rasta' || ref.current.turnId !== 'me') return false;
        const next = play(ref.current, m.move);
        if (next === ref.current) return false;
        setV(next);
        return true;
      }),
    [],
  );
  return <RastaTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
