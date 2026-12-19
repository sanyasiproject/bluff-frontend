// Dev only (?coinrowPreview=1|mid|over&n=2..4&take=2&values=big&len=10|14|18): Coins in a Row on a fake room with greedy bots
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CoinRowMoveInput, CoinRowView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { CoinRowTable } from './CoinRowTable';

/** places by total, ties share */
function placesOf(v: CoinRowView): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of v.seats) out[id] = 1 + v.seats.filter((o) => (v.totals[o] ?? 0) > (v.totals[id] ?? 0)).length;
  return out;
}

function apply(v: CoinRowView, m: CoinRowMoveInput): CoinRowView {
  const who = v.turnId;
  if (!who || v.over) return v;
  const count = Math.min(m.count, v.takeMax, v.row.length);
  const row = [...v.row];
  const values = m.end === 'left' ? row.splice(0, count) : row.splice(row.length - count, count);
  const totals = { ...v.totals, [who]: (v.totals[who] ?? 0) + values.reduce((a, b) => a + b, 0) };
  const moves = v.moves + 1;
  const last = { seq: moves, playerId: who, auto: false, end: m.end, values };
  const next = v.seats[(v.seats.indexOf(who) + 1) % v.seats.length];
  const s: CoinRowView = { ...v, row, totals, moves, last, turnId: row.length ? next : null, over: !row.length };
  return s.over ? { ...s, places: placesOf(s) } : s;
}

/** a greedy bot: the richer end (2 coins when it may) */
function bot(v: CoinRowView): CoinRowMoveInput {
  const n = v.row.length;
  const k = Math.min(v.takeMax, n) as 1 | 2;
  const l = v.row.slice(0, k).reduce((a, b) => a + b, 0);
  const r = v.row.slice(n - k).reduce((a, b) => a + b, 0);
  return { type: 'take', end: l >= r ? 'left' : 'right', count: k };
}

export function CoinRowPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('coinrowPreview') ?? '1';
  const n = fakeCount();
  const len = [10, 14, 18].includes(Number(q.get('len'))) ? Number(q.get('len')) : 14;
  const big = q.get('values') === 'big';
  const takeMax = q.get('take') === '2' ? 2 : 1;
  const ids = FAKE_IDS.slice(0, n);
  const [v, setV] = useState<CoinRowView>(() => {
    const row = Array.from({ length: len }, () => 1 + Math.floor(Math.random() * (big ? 20 : 9)));
    let s: CoinRowView = { seats: ids, turnId: 'me', row, takeMax, totals: Object.fromEntries(ids.map((id) => [id, 0])), last: null, moves: 0, over: false, places: {} };
    const turns = mode === 'mid' ? Math.floor(len / 3) : mode === 'over' ? 99 : 0;
    for (let i = 0; i < turns && s.turnId; i++) s = apply(s, bot(s));
    return s;
  });
  const ref = useRef(v);
  ref.current = v;

  useEffect(() => {
    if (!v.turnId || v.turnId === 'me') return;
    const t = window.setTimeout(() => setV((s) => apply(s, bot(s))), 1100 + Math.random() * 600);
    return () => window.clearTimeout(t);
  }, [v.moves, v.turnId]);

  const winners = v.over ? v.seats.filter((id) => v.places[id] === 1) : [];
  const view = useMemo(() => fakeView('coinrow', { length: len, take: takeMax, values: big ? 'big' : 'small' }, n, { kind: 'coinrow', coinrow: v }, v.over, winners, 30_000), [v]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'coinrow' || ref.current.turnId !== 'me') return false;
        setV((s) => apply(s, m.move));
        return true;
      }),
    [],
  );
  return <CoinRowTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
