// Dev only (?ankPreview=1|play|reveal|over&n=2..8&time=s&look=classic|wood|slate|gold|cycle): Ank Nishana on a fake room with a tiny round runner and bots;
// `look` is my tile design (cycle: the next one every 4 s)
import { useEffect, useMemo, useRef, useState } from 'react';
import { ANK_LARGE, ANK_SMALL, ankApply, ankPoints, ankRun, GAME_LOOKS, type AnkAnswer, type AnkOp, type AnkStep, type AnkView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { AnkTable } from './AnkTable';

const pickN = <T,>(xs: readonly T[], n: number) => [...xs].sort(() => Math.random() - 0.5).slice(0, n);

/** six numbers and a target made by a random walk, with the walk as the best answer */
function deal(): { nums: number[]; target: number; best: AnkStep[] } {
  for (;;) {
    const big = Math.random() < 0.5 ? 1 : 2;
    const nums = [...pickN(ANK_LARGE, big), ...pickN([...ANK_SMALL, ...ANK_SMALL], 6 - big)];
    const vals = [...nums];
    const free = [0, 1, 2, 3, 4, 5];
    const steps: AnkStep[] = [];
    for (let k = 0; k < 4 && free.length > 1; k++) {
      const [a, b] = pickN(free, 2).sort((x, y) => vals[y] - vals[x]);
      const op = (['+', '*', '-', '*'] as AnkOp[])[k % 4];
      const v = ankApply(vals[a], op, vals[b]);
      if (typeof v !== 'number' || v === 0) continue;
      free.splice(free.indexOf(a), 1);
      free.splice(free.indexOf(b), 1);
      steps.push({ a, op, b });
      vals.push(v);
      free.push(vals.length - 1);
      if (v >= 101 && v <= 999) return { nums, target: v, best: steps };
    }
  }
}

const TILES = GAME_LOOKS.ank?.[0].looks.map((l) => l.id) ?? [];

/** my tile design from &look=, or every design in turn with &look=cycle */
function usePreviewTiles(): string | null {
  const want = new URLSearchParams(location.search).get('look');
  const [k, setK] = useState(0);
  useEffect(() => {
    if (want !== 'cycle') return;
    const t = window.setInterval(() => setK((x) => x + 1), 4000);
    return () => window.clearInterval(t);
  }, [want]);
  return want === 'cycle' ? TILES[k % TILES.length] : want;
}

function startRound(v: AnkView, round: number, now: number): AnkView {
  return { ...v, round, phase: 'countdown', nums: [], target: 0, startsAt: now + 3000, endsAt: now + 3000 + v.time * 1000, nextAt: null, mine: null, locked: {}, reveal: null };
}

export function AnkPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('ankPreview') ?? '1';
  const n = fakeCount();
  const ids = FAKE_IDS.slice(0, n);
  const time = Number(q.get('time')) || 60;
  const pending = useRef<{ nums: number[]; target: number; best: AnkStep[] } | null>(null);
  const answers = useRef<Record<string, AnkAnswer | null>>({});
  const botAt = useRef<Record<string, number>>({});
  const [v, setV] = useState<AnkView>(() => {
    const zero = Object.fromEntries(ids.map((id) => [id, 0]));
    const base: AnkView = { round: 1, rounds: 5, phase: 'countdown', time, nums: [], target: 0, startsAt: 0, endsAt: 0, nextAt: null, seats: ids, mine: null, locked: {}, reveal: null, history: [], scores: { ...zero }, exacts: { ...zero }, timeMs: { ...zero }, winner: null, places: {}, now: Date.now() };
    return startRound(base, mode === 'over' ? 5 : 1, Date.now() - (mode === '1' ? 0 : 3000));
  });
  const ref = useRef(v);
  ref.current = v;
  const tiles = usePreviewTiles();

  const answerOf = (s: AnkView, steps: AnkStep[], idx: number, now: number): AnkAnswer => {
    const value = ankRun(s.nums, steps).values[idx];
    const diff = Math.abs(value - s.target);
    const first = diff === 0 && !Object.values(answers.current).some((a) => a?.first);
    return { steps, answer: idx, value, diff, points: ankPoints(diff), first, ms: now - s.startsAt };
  };

  // the round runner: 3-2-1 → play (bots lock) → reveal → next round or over
  useEffect(() => {
    const t = window.setInterval(() => {
      const s = ref.current;
      const now = Date.now();
      if (s.phase === 'countdown' && now >= s.startsAt) {
        pending.current = deal();
        answers.current = {};
        botAt.current = Object.fromEntries(ids.slice(1).map((id) => [id, now + (0.15 + Math.random() * 0.7) * s.time * 1000]));
        const d = pending.current;
        return setV({ ...s, phase: 'play', nums: d.nums, target: d.target, now });
      }
      if (s.phase !== 'play') {
        if (s.phase === 'reveal' && s.nextAt && now >= s.nextAt) setV(startRound(s, s.round + 1, now));
        return;
      }
      let locked = { ...s.locked };
      for (const id of ids.slice(1)) {
        if (locked[id] || now < botAt.current[id]) continue;
        const exact = Math.random() < 0.4 && pending.current;
        answers.current[id] = exact ? answerOf(s, pending.current!.best, 5 + pending.current!.best.length, now) : answerOf(s, [], Math.floor(Math.random() * 6), now);
        locked = { ...locked, [id]: true };
      }
      const allIn = ids.every((id) => locked[id]);
      if (now < s.endsAt && !allIn) {
        if (Object.keys(locked).length !== Object.keys(s.locked).length) setV({ ...s, locked, now });
        return;
      }
      const ans = Object.fromEntries(ids.map((id) => [id, answers.current[id] ?? null]));
      const reveal = { round: s.round, nums: s.nums, target: s.target, answers: ans, best: pending.current?.best ?? [], bestValue: s.target };
      const scores = { ...s.scores };
      const exacts = { ...s.exacts };
      for (const id of ids) {
        const a = ans[id];
        scores[id] += a ? a.points + (a.first ? 1 : 0) : 0;
        exacts[id] += a?.diff === 0 ? 1 : 0;
      }
      const last = s.round >= s.rounds;
      const sorted = [...ids].sort((a, b) => scores[b] - scores[a]);
      const places = last ? Object.fromEntries(sorted.map((id, i) => [id, i + 1])) : {};
      setV({ ...s, phase: last ? 'over' : 'reveal', locked, reveal, history: [...s.history, reveal], scores, exacts, nextAt: last ? null : now + 8000, winner: last ? sorted[0] : null, places, now });
    }, 250);
    return () => window.clearInterval(t);
  }, []);

  const view = useMemo(() => {
    const fv = fakeView('ank', { time }, n, { kind: 'ank', ank: v }, v.phase === 'over', v.winner ? [v.winner] : []);
    return { ...fv, players: fv.players.map((p) => (p.id === 'me' && tiles ? { ...p, look: { tiles } } : p)) };
  }, [v, tiles]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        const s = ref.current;
        if (m.kind !== 'ank' || s.phase !== 'play' || s.mine) return false;
        const run = ankRun(s.nums, m.move.steps);
        if (run.error || m.move.answer >= run.values.length) return false;
        const a = answerOf(s, m.move.steps, m.move.answer, Date.now());
        answers.current.me = a;
        setV({ ...s, mine: a, locked: { ...s.locked, me: true } });
        return true;
      }),
    [],
  );
  return <AnkTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
