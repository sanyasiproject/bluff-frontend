// Dev only (?domineeringPreview=1|mid|over|teams|teams-mid|teams-over|teams-left&size=6|7|8&me=down|across): Domineering on a fake room with random bots; teams = 2 vs 2, teams-left = my partner left
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DomineeringMoveInput, DomineeringView, RoomView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeView } from '../turnkit/fakeRoom';
import { domFits, domPartner, type DomDir } from './DomBoard';
import { DomineeringTable } from './DomineeringTable';

const spots = (v: DomineeringView, id: string): number[] => {
  const dir = v.roles[id] as DomDir;
  return v.cells.flatMap((_, c) => (domFits(v.cells, v.size, c, dir) ? [c] : []));
};

/** the other side's next player still in after seat s (2 seats: the other one) */
const nextAfter = (v: DomineeringView, s: number): string => [1, 3].map((k) => v.seats[(s + k) % v.seats.length]).find((id) => !v.out.includes(id)) ?? v.seats[(s + 1) % v.seats.length];

function apply(v: DomineeringView, m: DomineeringMoveInput): DomineeringView {
  const who = v.turnId;
  if (!who || v.winnerIds.length) return v;
  const dir = v.roles[who] as DomDir;
  if (!domFits(v.cells, v.size, m.cell, dir)) return v;
  const s = v.seats.indexOf(who);
  const cells = [...v.cells];
  cells[m.cell] = s;
  cells[domPartner(m.cell, v.size, dir)] = s;
  const other = nextAfter(v, s);
  const moves = v.moves + 1;
  const next: DomineeringView = { ...v, cells, moves, turnId: other, last: { seq: moves, playerId: who, auto: false, cell: m.cell, dir } };
  const options = Object.fromEntries(v.seats.map((id) => [id, spots(next, id).length]));
  if (options[other] === 0) {
    const won = v.teams?.find((t) => t.includes(who)) ?? [who];
    const places = Object.fromEntries(v.seats.filter((id) => !v.out.includes(id) || won.includes(id)).map((id) => [id, won.includes(id) ? 1 : 2]));
    return { ...next, options, turnId: null, winner: who, winnerIds: won, places };
  }
  return { ...next, options };
}

const bot = (v: DomineeringView): DomineeringMoveInput => {
  const all = spots(v, v.turnId ?? '');
  return { type: 'place', cell: all[Math.floor(Math.random() * all.length)] ?? 0 };
};

export function DomineeringPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('domineeringPreview') ?? '1';
  const teams = mode.startsWith('teams');
  const stage = teams ? mode.slice(6) : mode;
  const left = stage === 'left';
  const size = [6, 7, 8].includes(Number(q.get('size'))) ? Number(q.get('size')) : 7;
  const meDown = q.get('me') !== 'across';
  const ids = FAKE_IDS.slice(0, teams ? 4 : 2);
  const [v, setV] = useState<DomineeringView>(() => {
    const [mine, theirs]: DomDir[] = meDown ? ['down', 'across'] : ['across', 'down'];
    const roles: Record<string, DomDir> = Object.fromEntries(ids.map((id, i) => [id, i % 2 === 0 ? mine : theirs]));
    const first = meDown ? 'me' : 'b1';
    let s: DomineeringView = {
      seats: ids, turnId: first, size, cells: Array(size * size).fill(-1), roles, options: {}, last: null, moves: 0, winner: null, places: {},
      format: teams ? 'teams' : 'duel', teams: teams ? [['me', 'b2'], ['b1', 'b3']] : null, out: left ? ['b2'] : [], round: 1, winnerIds: [],
    };
    s = { ...s, options: Object.fromEntries(ids.map((id) => [id, spots(s, id).length])) };
    const turns = stage === 'mid' ? 8 : stage === 'over' ? 999 : 0;
    for (let i = 0; i < turns && s.turnId; i++) s = apply(s, bot(s));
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
    const base = fakeView('domineering', { size, role: 'random' }, ids.length, { kind: 'domineering', domineering: v }, over, v.winnerIds, 30_000);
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
