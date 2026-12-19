// Dev only (?domineeringPreview=1|mid|over|teams|teams-mid|teams-over|teams-left|corners|corners-teams|corners-over|corners-teams-over&size=6|7|8&me=down|across): Domineering on a fake room with random bots; teams = 2 vs 2, teams-left = my partner left, corners = + L corners with some L pieces laid
// Both ways (everyone lays down or across): both, both-corners, or both- in front of any other mode (both-teams, both-corners-over …)
import { useEffect, useMemo, useRef, useState } from 'react';
import { domineeringCornerCells, type DomineeringCorner, type DomineeringMoveInput, type DomineeringView, type RoomView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeView } from '../turnkit/fakeRoom';
import { domFits, domPartner, type DomDir } from './DomBoard';
import { DomineeringTable } from './DomineeringTable';
import { cornerFits, DOM_TURNS } from './DomL';

/** every move a player could make now: their dominoes (Both ways: either way), and every L when corners are on */
const movesOf = (v: DomineeringView, id: string): DomineeringMoveInput[] => {
  const ways: DomDir[] = v.lay === 'both' ? ['down', 'across'] : [v.roles[id] as DomDir];
  const doms = ways.flatMap((dir) => v.cells.flatMap((_, c): DomineeringMoveInput[] => (domFits(v.cells, v.size, c, dir) ? [{ type: 'place', cell: c, dir }] : [])));
  if (v.pieces !== 'corners') return doms;
  const ls = v.cells.flatMap((_, c) => DOM_TURNS.flatMap((k): DomineeringMoveInput[] => (cornerFits(v.cells, v.size, c, k) ? [{ type: 'corner', cell: c, corner: k }] : [])));
  return [...doms, ...ls];
};

/** the other side's next player still in after seat s (2 seats: the other one) */
const nextAfter = (v: DomineeringView, s: number): string => [1, 3].map((k) => v.seats[(s + k) % v.seats.length]).find((id) => !v.out.includes(id)) ?? v.seats[(s + 1) % v.seats.length];

function apply(v: DomineeringView, m: DomineeringMoveInput): DomineeringView {
  const who = v.turnId;
  if (!who || v.winnerIds.length) return v;
  // Both ways: the move's own way (the server asks for one); else the mover's role
  const dir = v.lay === 'both' && m.type === 'place' ? m.dir : (v.roles[who] as DomDir);
  if (!dir) return v;
  if (m.type === 'corner' ? v.pieces !== 'corners' || !cornerFits(v.cells, v.size, m.cell, m.corner) : !domFits(v.cells, v.size, m.cell, dir)) return v;
  const s = v.seats.indexOf(who);
  const squares = m.type === 'corner' ? (domineeringCornerCells(v.size, m.cell, m.corner) ?? []) : [m.cell, domPartner(m.cell, v.size, dir)];
  const cells = [...v.cells];
  for (const c of squares) cells[c] = s;
  const corner: DomineeringCorner | null = m.type === 'corner' ? m.corner : null;
  const other = nextAfter(v, s);
  const moves = v.moves + 1;
  const next: DomineeringView = { ...v, cells, laid: [...v.laid, { seat: s, cells: squares }], moves, turnId: other, last: { seq: moves, playerId: who, auto: false, cell: m.cell, dir, corner } };
  const options = Object.fromEntries(v.seats.map((id) => [id, movesOf(next, id).length]));
  if (options[other] === 0) {
    const won = v.teams?.find((t) => t.includes(who)) ?? [who];
    const places = Object.fromEntries(v.seats.filter((id) => !v.out.includes(id) || won.includes(id)).map((id) => [id, won.includes(id) ? 1 : 2]));
    return { ...next, options, turnId: null, winner: who, winnerIds: won, places };
  }
  return { ...next, options };
}

/** a random move; with corners on an L `lean` of the time */
const bot = (v: DomineeringView, lean = 0.35): DomineeringMoveInput => {
  const all = movesOf(v, v.turnId ?? '');
  const ls = all.filter((m) => m.type === 'corner');
  const pool = ls.length && Math.random() < lean ? ls : all;
  return pool[Math.floor(Math.random() * pool.length)] ?? { type: 'place', cell: 0 };
};

export function DomineeringPreview() {
  const q = new URLSearchParams(location.search);
  const raw = q.get('domineeringPreview') ?? '1';
  const both = raw.startsWith('both');
  const mode = both ? raw.replace(/^both-?/, '') || '1' : raw;
  const corners = mode.startsWith('corners');
  const rest = corners ? mode.replace(/^corners-?/, '') : mode;
  const teams = rest.startsWith('teams');
  const stage = teams ? rest.slice(6) : rest;
  const left = stage === 'left';
  const size = [6, 7, 8].includes(Number(q.get('size'))) ? Number(q.get('size')) : 7;
  const meDown = q.get('me') !== 'across';
  const ids = FAKE_IDS.slice(0, teams ? 4 : 2);
  const [v, setV] = useState<DomineeringView>(() => {
    const [mine, theirs]: DomDir[] = meDown ? ['down', 'across'] : ['across', 'down'];
    const roles: Record<string, DomDir> = Object.fromEntries(ids.map((id, i) => [id, i % 2 === 0 ? mine : theirs]));
    const first = meDown ? 'me' : 'b1';
    let s: DomineeringView = {
      seats: ids, turnId: first, size, cells: Array(size * size).fill(-1), roles, pieces: corners ? 'corners' : 'dominoes', lay: both ? 'both' : 'own', laid: [], options: {}, last: null, moves: 0, winner: null, places: {},
      format: teams ? 'teams' : 'duel', teams: teams ? [['me', 'b2'], ['b1', 'b3']] : null, out: left ? ['b2'] : [], left: left ? ['b2'] : [], round: 1, winnerIds: [],
    };
    s = { ...s, options: Object.fromEntries(ids.map((id) => [id, movesOf(s, id).length])) };
    // corners: a few turns already played, mostly L corners, so the board shows some
    const turns = stage === 'mid' || (corners && (stage === '' || stage === '1')) ? 8 : stage === 'over' ? 999 : 0;
    for (let i = 0; i < turns && s.turnId; i++) s = apply(s, bot(s, corners && i < 8 ? 0.7 : 0.35));
    return s;
  });
  const ref = useRef(v);
  ref.current = v;

  useEffect(() => {
    if (!v.turnId || v.turnId === 'me') return;
    const t = window.setTimeout(() => setV((s) => apply(s, bot(s))), 1000 + Math.random() * 600);
    return () => window.clearTimeout(t);
  }, [v.moves, v.turnId]);

  const view = useMemo((): RoomView => {
    const over = v.winnerIds.length > 0;
    const base = fakeView('domineering', { size, role: 'random', pieces: v.pieces, lay: v.lay }, ids.length, { kind: 'domineering', domineering: v }, over, v.winnerIds, 30_000);
    if (!left) return base;
    // my partner walked out: their card says Left and I play on alone
    const gone = base.players.find((p) => p.id === 'b2')!;
    return { ...base, players: base.players.filter((p) => p.id !== 'b2'), leftPlayers: [{ id: gone.id, name: gone.name, registered: false, level: gone.level }] };
  }, [v]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'domineering' || ref.current.turnId !== 'me') return false;
        setV((s) => apply(s, m.move));
        return true;
      }),
    [],
  );
  return <DomineeringTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
