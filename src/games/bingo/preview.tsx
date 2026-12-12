// Dev only (?bingoPreview=1|play|over|watch&n=2..4&look=ink|star|heart|fire|cycle): Bingo on a fake room with a tiny rule engine and random bots;
// `look` is my marker (cycle: the next one every 4 s)
import { useEffect, useMemo, useRef, useState } from 'react';
import { BINGO_GOAL, BINGO_MAX, bingoDoneLines, bingoFill, bingoPartialOk, GAME_LOOKS, type BingoMoveInput, type BingoView, type PluggedMove } from '../../types';
import type { Actions } from '../../useBluff';
import { FAKE_IDS, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { BingoTable } from './BingoTable';

interface Game { v: BingoView; grids: Record<string, number[]> }
const rnd = (n: number) => Math.floor(Math.random() * n);
const EMPTY = () => Array<number>(BINGO_MAX).fill(0);
const SETUP_SEC = 60;
const CALL_SEC = 20;

/** my view of the game: only my own grid, everyone's once it's over */
function seen(g: Game, me: string): BingoView {
  return { ...g.v, mine: g.grids[me] ? [...g.grids[me]] : null, grids: g.v.phase === 'over' ? g.grids : {}, now: Date.now() };
}

function startPlay(g: Game): Game {
  const grids = Object.fromEntries(Object.entries(g.grids).map(([id, gr]) => [id, bingoFill(gr, rnd)]));
  const ready = Object.fromEntries(g.v.seats.map((id) => [id, true]));
  return { grids, v: { ...g.v, phase: 'play', ready, turnId: g.v.starter, callEndsAt: Date.now() + CALL_SEC * 1000 } };
}

function call(g: Game, who: string, num: number, auto = false): Game {
  const v = g.v;
  if (v.phase !== 'play' || v.turnId !== who || v.called.includes(num)) return g;
  const called = [...v.called, num];
  const lines = Object.fromEntries(v.seats.map((id) => [id, bingoDoneLines(g.grids[id], called).length]));
  const at = v.seats.indexOf(who);
  const after = v.seats.map((_, k) => v.seats[(at + k) % v.seats.length]);
  const bingo = after.filter((id) => lines[id] >= BINGO_GOAL);
  const last = { seq: (v.last?.seq ?? 0) + 1, playerId: who, num, auto };
  if (bingo.length) {
    const rest = after.filter((id) => id !== bingo[0]).sort((a, b) => lines[b] - lines[a]);
    const places = Object.fromEntries([bingo[0], ...rest].map((id, i) => [id, i + 1]));
    return { ...g, v: { ...v, called, lines, last, bingo, winner: bingo[0], places, phase: 'over', turnId: null, callEndsAt: null } };
  }
  return { ...g, v: { ...v, called, lines, last, turnId: after[1], callEndsAt: Date.now() + CALL_SEC * 1000 } };
}

const MARKERS = GAME_LOOKS.bingo?.[0].looks.map((l) => l.id) ?? [];

/** my marker from &look=, or every design in turn with &look=cycle */
function usePreviewMarker(): string | null {
  const want = new URLSearchParams(location.search).get('look');
  const [k, setK] = useState(0);
  useEffect(() => {
    if (want !== 'cycle') return;
    const t = window.setInterval(() => setK((x) => x + 1), 4000);
    return () => window.clearInterval(t);
  }, [want]);
  return want === 'cycle' ? MARKERS[k % MARKERS.length] : want;
}

const randomUncalled = (g: Game) => {
  const open = Array.from({ length: BINGO_MAX }, (_, i) => i + 1).filter((n) => !g.v.called.includes(n));
  return open[rnd(open.length)];
};

export function BingoPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('bingoPreview') ?? '1';
  const watch = mode === 'watch';
  const n = fakeCount();
  const ids = watch ? FAKE_IDS.slice(1, n + 1) : FAKE_IDS.slice(0, n);
  const [g, setG] = useState<Game>(() => {
    const now = Date.now();
    const v: BingoView = {
      phase: 'setup', seats: ids, setupSec: SETUP_SEC, setupEndsAt: now + SETUP_SEC * 1000, ready: {}, mine: null, grids: {}, called: [],
      starter: ids[0], turnId: null, callSec: CALL_SEC, callEndsAt: null, lines: Object.fromEntries(ids.map((id) => [id, 0])),
      last: null, bingo: [], winner: null, places: {}, now,
    };
    let s: Game = { v, grids: Object.fromEntries(ids.map((id) => [id, EMPTY()])) };
    if (mode === 'play' || mode === 'over') s = startPlay(s);
    // over: play until someone is one call from BINGO
    if (mode === 'over') while (s.v.phase === 'play' && Math.max(...Object.values(s.v.lines)) < BINGO_GOAL - 1) s = call(s, s.v.turnId!, randomUncalled(s));
    return s;
  });
  const ref = useRef(g);
  ref.current = g;
  const marker = usePreviewMarker();

  // bots get ready after a moment; the setup ends at its time
  useEffect(() => {
    if (g.v.phase !== 'setup') return;
    const ts = ids.filter((id) => id !== 'me').map((id) => window.setTimeout(() => setG((s) => ({ grids: { ...s.grids, [id]: bingoFill(s.grids[id], rnd) }, v: { ...s.v, ready: { ...s.v.ready, [id]: true } } })), 1000 + rnd(2500)));
    ts.push(window.setTimeout(() => setG((s) => (s.v.phase === 'setup' ? startPlay(s) : s)), g.v.setupEndsAt - Date.now()));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [g.v.phase]);
  useEffect(() => {
    if (g.v.phase === 'setup' && g.v.seats.every((id) => g.v.ready[id])) setG((s) => startPlay(s));
  }, [g.v.ready]);

  // bots call after a think; my clock runs out into a random call
  useEffect(() => {
    const t0 = g.v.turnId;
    if (!t0 || g.v.phase !== 'play') return;
    const ms = t0 === 'me' ? (g.v.callEndsAt ?? 0) - Date.now() : 900 + rnd(900);
    const t = window.setTimeout(() => setG((s) => (s.v.turnId === t0 ? call(s, t0, randomUncalled(s), t0 === 'me') : s)), ms);
    return () => window.clearTimeout(t);
  }, [g.v.last?.seq, g.v.turnId]);

  const onMove = (m: PluggedMove) => {
    if (m.kind !== 'bingo') return false;
    const mv = m.move as BingoMoveInput;
    const s = ref.current;
    if (mv.type === 'call') {
      setG(call(s, 'me', mv.num));
      return true;
    }
    if (s.v.phase !== 'setup' || s.v.ready.me) return false;
    if (mv.type === 'grid' && bingoPartialOk(mv.grid)) setG({ ...s, grids: { ...s.grids, me: mv.grid } });
    if (mv.type === 'auto') setG({ ...s, grids: { ...s.grids, me: bingoFill(s.grids.me, rnd) } });
    if (mv.type === 'ready') setG({ grids: { ...s.grids, me: bingoFill(s.grids.me, rnd) }, v: { ...s.v, ready: { ...s.v.ready, me: true } } });
    return true;
  };
  const actions = useMemo(
    () =>
      new Proxy({} as Actions, {
        get: (_t, key) => {
          if (key === 'gameMove' || key === 'gameMoveQuiet') return async (m: PluggedMove) => onMove(m);
          if (key === 'toast') return (text: string) => console.info('toast', text);
          return async () => null;
        },
      }),
    [],
  );

  const view = useMemo(() => {
    const fv = fakeView('bingo', { setup: SETUP_SEC }, watch ? n + 1 : n, { kind: 'bingo', bingo: seen(g, 'me') }, g.v.phase === 'over', g.v.winner ? [g.v.winner] : []);
    const dressed = { ...fv, players: fv.players.map((p) => (p.id === 'me' && marker ? { ...p, look: { marker } } : p)) };
    return watch ? { ...dressed, players: dressed.players.filter((p) => p.id !== 'me') } : dressed;
  }, [g, marker]);
  return <BingoTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
