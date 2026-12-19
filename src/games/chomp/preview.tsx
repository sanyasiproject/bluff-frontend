// Dev only (?chompPreview=1|mid|lone|over&n=2..4&bar=4x5|5x6|6x7|7x8): Chomp on a fake room with random bots and the poison step
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChompMoveInput, ChompView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { biteOf, poisonOnly } from './ChompBar';
import { ChompTable } from './ChompTable';

function apply(v: ChompView, m: ChompMoveInput): ChompView {
  const who = v.turnId;
  if (!who || v.over || m.col >= (v.widths[m.row] ?? 0)) return v;
  const moves = v.moves + 1;
  if (m.row === 0 && m.col === 0) {
    if (!poisonOnly(v.widths)) return v;
    const places = Object.fromEntries(v.seats.map((id) => [id, id === who ? v.seats.length : 1]));
    return { ...v, widths: v.widths.map(() => 0), moves, loser: who, over: true, turnId: null, places, last: { seq: moves, playerId: who, auto: true, row: 0, col: 0, eaten: 1 } };
  }
  const eaten = biteOf(v.widths, m.row, m.col).size;
  const widths = v.widths.map((w, r) => (r >= m.row && w > m.col ? m.col : w));
  const next = v.seats[(v.seats.indexOf(who) + 1) % v.seats.length];
  return { ...v, widths, moves, turnId: next, last: { seq: moves, playerId: who, auto: false, row: m.row, col: m.col, eaten } };
}

/** a random bot: any square but the poison */
function bot(v: ChompView): ChompMoveInput {
  const all: [number, number][] = [];
  v.widths.forEach((w, r) => {
    for (let c = 0; c < w; c++) if (r || c) all.push([r, c]);
  });
  const [row, col] = all[Math.floor(Math.random() * all.length)] ?? [0, 0];
  return { type: 'eat', row, col };
}

export function ChompPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('chompPreview') ?? '1';
  const n = fakeCount();
  const [rows, cols] = (/^(\d)x(\d)$/.exec(q.get('bar') ?? '') ?? ['', '5', '6']).slice(1).map(Number);
  const ids = FAKE_IDS.slice(0, n);
  const [v, setV] = useState<ChompView>(() => {
    let s: ChompView = { seats: ids, turnId: 'me', rows, cols, widths: Array(rows).fill(cols), last: null, moves: 0, loser: null, over: false, places: {} };
    if (mode === 'mid') s = apply(apply(s, { type: 'eat', row: 3, col: 4 }), { type: 'eat', row: 1, col: 5 });
    if (mode === 'lone' || mode === 'over') s = { ...s, turnId: ids[1], widths: [2, ...Array(rows - 1).fill(0)] };
    if (mode === 'over') s = apply(apply(s, { type: 'eat', row: 0, col: 1 }), { type: 'eat', row: 0, col: 0 });
    return s;
  });
  const ref = useRef(v);
  ref.current = v;

  // bots bite after a think; the poison goes by itself after 900 ms
  useEffect(() => {
    if (!v.turnId || v.over) return;
    if (poisonOnly(v.widths)) {
      const t = window.setTimeout(() => setV((s) => apply(s, { type: 'eat', row: 0, col: 0 })), 900);
      return () => window.clearTimeout(t);
    }
    if (v.turnId === 'me') return;
    const t = window.setTimeout(() => setV((s) => apply(s, bot(s))), 1100 + Math.random() * 600);
    return () => window.clearTimeout(t);
  }, [v.moves, v.turnId]);

  const winners = v.over ? v.seats.filter((id) => v.places[id] === 1) : [];
  const view = useMemo(() => fakeView('chomp', { board: `${rows}x${cols}` }, n, { kind: 'chomp', chomp: v }, v.over, winners, 30_000), [v]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'chomp' || ref.current.turnId !== 'me') return false;
        setV((s) => apply(s, m.move));
        return true;
      }),
    [],
  );
  return <ChompTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
