// Dev only (?stonerowPreview=1|mid|over&n=2..4&piles=8|10|12&values=big): Row of Piles on a fake room with simple bots
import { useEffect, useMemo, useRef, useState } from 'react';
import type { StoneRowMoveInput, StoneRowView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { StoneRowTable } from './StoneRowTable';

function apply(v: StoneRowView, mv: StoneRowMoveInput): StoneRowView {
  const who = v.turnId;
  if (!who || v.over || mv.count < 1 || mv.count > v.maxTake) return v;
  const row = [...v.row];
  const values = row.splice(0, mv.count);
  const totals = { ...v.totals, [who]: (v.totals[who] ?? 0) + values.reduce((a, b) => a + b, 0) };
  const m = Math.max(v.m, mv.count);
  const moves = v.moves + 1;
  const next = v.seats[(v.seats.indexOf(who) + 1) % v.seats.length];
  const over = row.length === 0;
  const places: Record<string, number> = {};
  if (over) for (const id of v.seats) places[id] = 1 + v.seats.filter((o) => (totals[o] ?? 0) > (totals[id] ?? 0)).length;
  return { ...v, row, totals, m, maxTake: Math.min(2 * m, row.length), moves, last: { seq: moves, playerId: who, auto: false, count: mv.count, values }, turnId: over ? null : next, over, places };
}

/** a simple bot: the count with the best take, never leaving the whole row in reach */
function bot(v: StoneRowView): StoneRowMoveInput {
  let best = 1;
  let score = -Infinity;
  for (let x = 1; x <= v.maxTake; x++) {
    const got = v.row.slice(0, x).reduce((a, b) => a + b, 0);
    const reach = v.row.slice(x, x + 2 * Math.max(v.m, x)).reduce((a, b) => a + b, 0);
    const s = got - 0.6 * reach + Math.random() * 3;
    if (s > score) [best, score] = [x, s];
  }
  return { type: 'take', count: best };
}

export function StoneRowPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('stonerowPreview') ?? '1';
  const n = fakeCount();
  const piles = [8, 10, 12].includes(Number(q.get('piles'))) ? Number(q.get('piles')) : 10;
  const big = q.get('values') === 'big';
  const ids = FAKE_IDS.slice(0, n);
  const [v, setV] = useState<StoneRowView>(() => {
    const row = Array.from({ length: piles }, () => 1 + Math.floor(Math.random() * (big ? 20 : 9)));
    let s: StoneRowView = { seats: ids, turnId: 'me', row, m: 1, maxTake: 2, totals: Object.fromEntries(ids.map((id) => [id, 0])), last: null, moves: 0, over: false, places: {} };
    const turns = mode === 'mid' ? 3 : mode === 'over' ? 99 : 0;
    for (let i = 0; i < turns && s.turnId; i++) s = apply(s, bot(s));
    return s;
  });
  const ref = useRef(v);
  ref.current = v;

  useEffect(() => {
    if (!v.turnId || v.turnId === 'me') return;
    const t = window.setTimeout(() => setV((s) => apply(s, bot(s))), 1200 + Math.random() * 600);
    return () => window.clearTimeout(t);
  }, [v.moves, v.turnId]);

  const winners = v.over ? v.seats.filter((id) => v.places[id] === 1) : [];
  const view = useMemo(() => fakeView('stonerow', { piles, values: big ? 'big' : 'small' }, n, { kind: 'stonerow', stonerow: v }, v.over, winners, 30_000), [v]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'stonerow' || ref.current.turnId !== 'me') return false;
        setV((s) => apply(s, m.move));
        return true;
      }),
    [],
  );
  return <StoneRowTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
