// Dev only (?sikkaPreview=1|mid|over&n=2..4&line=4|5&jodi=1&look=plain|anna|star|mohur): Sikka Line on a fake room with a tiny rule
// engine and greedy bots; each seat shows the next coin design, starting from `look` for me (in Jodi a team wears its first partner's design)
import { useEffect, useMemo, useRef, useState } from 'react';
import { sikkaDropRow, sikkaSizeOf, type SikkaView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { COIN_LOOKS } from './designs';
import { runAt, winningCols } from './lib';
import { SikkaTable } from './SikkaTable';

interface Game { v: SikkaView; ids: string[] }

function drop(g: Game, col: number): Game {
  const v = g.v;
  if (!v.turnId) return g;
  const row = sikkaDropRow(v.cells, v.cols, v.rows, col);
  if (row < 0) return g;
  const who = v.turnId;
  const color = v.colors[v.seats.indexOf(who)];
  const cells = v.cells.slice();
  const at = row * v.cols + col;
  cells[at] = color;
  const run = runAt(cells, v.cols, v.rows, at);
  const won = run.length >= v.line;
  const full = cells.every((c) => c >= 0);
  const best = { ...v.best };
  for (const id of v.seats) if (v.colors[v.seats.indexOf(id)] === color) best[id] = Math.max(best[id] ?? 0, run.length);
  const winners = won ? v.seats.filter((id) => v.colors[v.seats.indexOf(id)] === color) : [];
  const over = won || full;
  const places = over ? Object.fromEntries(v.seats.map((id) => [id, winners.includes(id) || (!won && full) ? 1 : 2])) : {};
  const next = v.seats[(v.seats.indexOf(who) + 1) % v.seats.length];
  return {
    ...g,
    v: { ...v, cells, moves: v.moves + 1, turnId: over ? null : next, last: { seq: (v.last?.seq ?? 0) + 1, playerId: who, col, row, auto: false }, win: won ? run : null, winners, draw: !won && full, best, places },
  };
}

/** greedy: win, else block, else a random column near the middle */
function botCol(g: Game): number {
  const v = g.v;
  const mine = v.colors[v.seats.indexOf(v.turnId!)];
  const win = winningCols(v.cells, v.cols, v.rows, v.line, mine);
  if (win.length) return win[0];
  for (const c of new Set(v.colors)) {
    const block = c === mine ? [] : winningCols(v.cells, v.cols, v.rows, v.line, c);
    if (block.length) return block[0];
  }
  const open = Array.from({ length: v.cols }, (_, c) => c).filter((c) => v.cells[c] === -1);
  open.sort((a, b) => Math.abs(a - v.cols / 2) - Math.abs(b - v.cols / 2) + (Math.random() - 0.5) * 3);
  return open[0] ?? 0;
}

export function SikkaPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('sikkaPreview') ?? '1';
  const jodi = q.get('jodi') === '1';
  const n = jodi ? 4 : fakeCount();
  const line = q.get('line') === '5' ? 5 : 4;
  const ids = FAKE_IDS.slice(0, n);
  const [g, setG] = useState<Game>(() => {
    const { cols, rows } = sikkaSizeOf(n, line, jodi, false);
    const colors = ids.map((_, i) => (jodi ? i % 2 : i));
    const v: SikkaView = {
      cols, rows, line, cells: Array<number>(cols * rows).fill(-1), seats: ids, colors,
      teams: jodi ? [[ids[0], ids[2]], [ids[1], ids[3]]] : null, starter: 'me', turnId: 'me', moves: 0, last: null,
      win: null, winners: [], draw: false, best: Object.fromEntries(ids.map((id) => [id, 0])), places: {},
    };
    let s: Game = { v, ids };
    const fill = mode === 'mid' ? 4 * n : 0;
    for (let i = 0; i < fill && s.v.turnId; i++) s = drop(s, botCol(s));
    // over: I stack one column while the bots play elsewhere, then the last coin drops after a moment
    if (mode === 'over') {
      for (let k = 0; k < line - 1 && s.v.turnId; ) {
        if (s.v.turnId === 'me') {
          s = drop(s, 1);
          k++;
        } else s = drop(s, cols - 1 - (s.v.moves % 3));
      }
      while (s.v.turnId && s.v.turnId !== 'me') s = drop(s, cols - 1 - (s.v.moves % 3));
    }
    return mode === 'mid' && s.v.turnId ? { ...s, v: { ...s.v, turnId: 'me' } } : s;
  });
  const ref = useRef(g);
  ref.current = g;

  useEffect(() => {
    if (mode !== 'over') return;
    const t = window.setTimeout(() => setG((s) => drop(s, 1)), 1200);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const t0 = g.v.turnId;
    if (!t0 || t0 === 'me' || mode === 'over') return;
    const t = window.setTimeout(() => setG((s) => drop(s, botCol(s))), 800 + Math.random() * 600);
    return () => window.clearTimeout(t);
  }, [g.v.last?.seq, g.v.turnId]);

  const view = useMemo(() => {
    const fv = fakeView('sikka', { line }, n, { kind: 'sikka', sikka: g.v }, !g.v.turnId, g.v.winners, 30_000);
    // every seat a different design, so all of them show
    const from = Math.max(0, COIN_LOOKS.indexOf(q.get('look') as never));
    const players = fv.players.map((p, i) => ({ ...p, look: { coin: COIN_LOOKS[(from + i) % COIN_LOOKS.length] } }));
    return jodi ? { ...fv, players, config: { ...fv.config, teams: true } } : { ...fv, players };
  }, [g]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'sikka' || ref.current.v.turnId !== 'me') return false;
        setG((s) => drop(s, m.move.col));
        return true;
      }),
    [],
  );
  return <SikkaTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
