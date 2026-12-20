// Dev only (?khazanaPreview=1|leak|over&n=2..8&hard=1&helper=0): the Khazana table on a fake room, a hand-made map and a tiny rule engine with random bots
import { useEffect, useMemo, useRef, useState } from 'react';
import { KHAZANA_DRIVE, KHAZANA_REACH, KHAZANA_TERRAINS, type KhazanaMoveInput, type KhazanaTerrain, type KhazanaTip, type KhazanaView } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { CELLS, around, dist, makeAllows, markOf, optionsOf, type Allows, type KhazanaMapData } from './hex';
import { KhazanaTable } from './KhazanaTable';

const T: Record<string, KhazanaTerrain> = { g: 'grass', f: 'forest', w: 'water', d: 'desert', h: 'hills' };
// rows top to bottom: a river down the middle, woods on the left, desert and hills on the right
const ROWS = ['ffggwgdddd', 'ffggwggddh', 'fffgwwgddd', 'ffgggwggdh', 'gfggwwgghh', 'ggggwgghhh', 'ffggwggghh', 'ffgwwgddhh'];
const MAP: KhazanaMapData = {
  terrain: ROWS.join('').split('').map((ch) => T[ch]),
  forts: [13, 56, 71],
  halts: [32, 37],
  rail: [30, 31, 32, 33, 34, 35, 36, 37, 38, 39],
};

/** the server's tip ids and words (preview only: real views carry the text) */
function allTips(hard: boolean): string[] {
  const base: string[] = [];
  KHAZANA_TERRAINS.forEach((a, i) => KHAZANA_TERRAINS.slice(i + 1).forEach((b) => base.push(`on:${a}:${b}`)));
  for (const t of KHAZANA_TERRAINS) base.push(`on:${t}`);
  for (const d of [1, 2]) for (const t of KHAZANA_TERRAINS) base.push(`near:${t}:${d}`);
  base.push('fort:1', 'fort:2', 'fort:3', 'halt:1', 'halt:2', 'rail:0', 'rail:1', 'rail:2');
  const halves = ['half:north', 'half:south', 'half:west', 'half:east'];
  return hard ? [...base, ...halves, ...base.map((id) => `not-${id}`)] : [...base, ...halves];
}
const steps = (d: number): string => `${d} step${d === 1 ? '' : 's'}`;
function tipText(id: string): string {
  const not = id.startsWith('not-');
  const [kind, a, b] = (not ? id.slice(4) : id).split(':');
  const d = Number(kind === 'near' ? b : a);
  if (kind === 'on') return `${not ? 'Not on' : 'On'} ${b ? `${a} or ${b}` : a}`;
  if (kind === 'near') return `${not ? 'Not within' : 'Within'} ${steps(d)} of ${a}`;
  if (kind === 'fort') return not ? `More than ${steps(d)} from any fort` : `Within ${steps(d)} of a fort`;
  if (kind === 'halt') return not ? `More than ${steps(d)} from any rail halt` : `Within ${steps(d)} of a rail halt`;
  if (kind === 'rail' && d === 0) return not ? 'Off the rail line' : 'On the rail line';
  if (kind === 'rail') return not ? `More than ${steps(d)} from the rail line` : `Within ${steps(d)} of the rail line`;
  return `In the ${a} half of the map`;
}
const tip = (id: string): KhazanaTip => ({ id, text: tipText(id) });
const ALL = Array.from({ length: CELLS }, (_, c) => c);

/** n tips that meet on one cell only, none of them spare (7 or 8: some may be spare, as on the server) */
function deal(pool: string[], n: number, allows: Allows): { treasure: number; tips: string[] } {
  const fits = (ids: string[]) => ALL.filter((c) => ids.every((id) => allows(id, c)));
  for (let k = 0; k < CELLS; k++) {
    const cell = (k * 37 + 11) % CELLS;
    const opts = pool.filter((id) => allows(id, cell));
    const pick: string[] = [];
    let budget = 4000;
    const go = (from: number): boolean => {
      if (pick.length === n) return fits(pick).length === 1 && (n > 6 || pick.every((_, j) => fits(pick.filter((__, i) => i !== j)).length >= 2));
      for (let i = from; i < opts.length && budget-- > 0; i++) {
        pick.push(opts[i]);
        if (go(i + 1)) return true;
        pick.pop();
      }
      return false;
    };
    if (go(0)) return { treasure: cell, tips: [...pick] };
  }
  return { treasure: 0, tips: pool.slice(0, n) };
}

interface Sim {
  v: KhazanaView;
  tipOf: Record<string, string>;
  treasure: number;
  helper: boolean;
}

/** my view: the helper's cells worked out the way the server does */
function withPossible(s: Sim, allows: Allows): KhazanaView {
  const v = s.v;
  if (!s.helper || v.over || !v.myTip) return { ...v, possible: null };
  const opts = v.seats.filter((id) => id !== 'me').map((r) => optionsOf(v, allows, r));
  const possible = ALL.filter((c) => allows(v.myTip!.id, c) && !v.marks.some((k) => k.cell === c && k.kind === 'no') && opts.every((o) => o.some((id) => allows(id, c))));
  return { ...v, possible };
}

/** the next seat; a stuck jeep misses that turn and is free again */
function nextTurn(v: KhazanaView, from: string): KhazanaView {
  let stuck = v.stuck;
  let at = v.seats.indexOf(from);
  for (let k = 0; k < v.seats.length; k++) {
    at = (at + 1) % v.seats.length;
    const id = v.seats[at];
    if (!stuck.includes(id)) return { ...v, stuck, turnId: id, step: 'act' };
    stuck = stuck.filter((x) => x !== id);
  }
  return { ...v, stuck, turnId: from, step: 'act' };
}

const leakable = (s: Sim, allows: Allows, who: string) => ALL.filter((c) => !allows(s.tipOf[who], c) && !markOf(s.v, who, c));

/** the end: every tip shown, the treasure out */
function finish(s: Sim, v: KhazanaView, winner: string | null): KhazanaView {
  const tips = Object.fromEntries(v.seats.map((id) => [id, tip(s.tipOf[id])]));
  const places = Object.fromEntries(v.seats.map((id) => [id, !winner || id === winner ? 1 : 2]));
  return { ...v, over: true, turnId: null, step: 'act', treasure: s.treasure, tips, winner, places, possible: null, stuck: [] };
}

/** one move by whoever's turn it is; null when the server would refuse it */
function apply(s: Sim, allows: Allows, m: KhazanaMoveInput): Sim | null {
  const v = s.v;
  const who = v.turnId;
  if (!who || v.over) return null;
  const seq = (v.last?.seq ?? 0) + 1;
  const toLeak = (nv: KhazanaView): KhazanaView => (leakable({ ...s, v: nv }, allows, who).length ? { ...nv, step: 'leak' } : nextTurn(nv, who));
  if (m.type === 'leak') {
    if (v.step !== 'leak' || allows(s.tipOf[who], m.cell) || markOf(v, who, m.cell)) return null;
    return { ...s, v: nextTurn({ ...v, marks: [...v.marks, { cell: m.cell, playerId: who, kind: 'no' }], moves: v.moves + 1, last: { seq, playerId: who, auto: false, type: 'leak', cell: m.cell } }, who) };
  }
  if (v.step !== 'act') return null;
  const jeep = m.jeep ?? v.jeeps[who];
  if (dist(v.jeeps[who], jeep) > KHAZANA_DRIVE || dist(jeep, m.cell) > KHAZANA_REACH) return null;
  const jeeps = { ...v.jeeps, [who]: jeep };
  if (m.type === 'ask') {
    if (m.of === who || !v.seats.includes(m.of) || markOf(v, m.of, m.cell)) return null;
    const answer = allows(s.tipOf[m.of], m.cell) ? 'yes' : 'no';
    const nv: KhazanaView = { ...v, jeeps, marks: [...v.marks, { cell: m.cell, playerId: m.of, kind: answer }], moves: v.moves + 1, last: { seq, playerId: who, auto: false, type: 'ask', cell: m.cell, of: m.of, answer } };
    return { ...s, v: answer === 'yes' ? nextTurn(nv, who) : toLeak(nv) };
  }
  if (v.marks.some((k) => k.cell === m.cell && k.kind === 'no') || !allows(s.tipOf[who], m.cell)) return null;
  const marks = markOf(v, who, m.cell) ? [...v.marks] : [...v.marks, { cell: m.cell, playerId: who, kind: 'yes' as const }];
  const at = v.seats.indexOf(who);
  const stopper = v.seats.map((_, k) => v.seats[(at + k) % v.seats.length]).slice(1).find((p) => !allows(s.tipOf[p], m.cell)) ?? null;
  if (stopper) marks.push({ cell: m.cell, playerId: stopper, kind: 'no' });
  const nv: KhazanaView = { ...v, jeeps, marks, moves: v.moves + 1, last: { seq, playerId: who, auto: false, type: 'dig', cell: m.cell, found: !stopper, stoppedBy: stopper } };
  if (!stopper) return { ...s, v: finish(s, nv, who) };
  return { ...s, v: toLeak({ ...nv, stuck: [...nv.stuck, who] }) };
}

const pick = <X,>(xs: X[]): X => xs[Math.floor(Math.random() * xs.length)];

/** a random bot: drive a little, ask a random rival about a random cell; leak anywhere allowed */
function botMove(s: Sim, allows: Allows): KhazanaMoveInput | null {
  const v = s.v;
  const who = v.turnId!;
  if (v.step === 'leak') {
    const cells = leakable(s, allows, who);
    return cells.length ? { type: 'leak', cell: pick(cells) } : null;
  }
  const rivals = v.seats.filter((id) => id !== who);
  for (let tries = 0; tries < 60; tries++) {
    const jeep = pick(around(v.jeeps[who], KHAZANA_DRIVE));
    const cell = pick(around(jeep, KHAZANA_REACH));
    const of = pick(rivals);
    if (!markOf(v, of, cell)) return { type: 'ask', cell, of, jeep };
  }
  return null;
}

function setup(ids: string[], hard: boolean, helper: boolean, mode: string, allows: Allows): Sim {
  const pool = allTips(hard).filter((id) => {
    const k = ALL.filter((c) => allows(id, c)).length;
    return k >= 12 && k <= 52;
  });
  const d = deal(pool, ids.length, allows);
  const tipOf = Object.fromEntries(ids.map((id, i) => [id, d.tips[i]]));
  const starts = [22, 27, 62, 66, 0, 9, 70, 79];
  const v: KhazanaView = {
    seats: ids, turnId: 'me', ...MAP, jeeps: Object.fromEntries(ids.map((id, i) => [id, starts[i]])), marks: [], tipPool: pool.map(tip), myTip: tip(tipOf.me),
    tips: null, step: 'act', stuck: [], possible: null, treasure: null, last: null, moves: 0, winner: null, over: false, places: {},
  };
  let s: Sim = { v, tipOf, treasure: d.treasure, helper };
  // a few random rounds so the map has discs and cubes
  for (let i = 0; i < 3 * ids.length; i++) {
    const m = botMove(s, allows);
    const next = m && apply(s, allows, m);
    if (!next || next.v.over) break;
    s = next;
  }
  s = { ...s, v: { ...s.v, turnId: 'me', step: 'act', stuck: ids.length > 2 ? [ids[2]] : [] } };
  if (mode === 'leak') {
    // my ask got a no: now I give away a cube
    const near = around(s.v.jeeps.me, KHAZANA_REACH);
    for (const cell of near) {
      const of = ids.slice(1).find((r) => !markOf(s.v, r, cell) && !allows(tipOf[r], cell));
      const next = of ? apply(s, allows, { type: 'ask', cell, of }) : null;
      if (next && next.v.step === 'leak') return next;
    }
  }
  if (mode === 'over') {
    const t = d.treasure;
    const marks = markOf(s.v, 'me', t) ? s.v.marks : [...s.v.marks, { cell: t, playerId: 'me', kind: 'yes' as const }];
    const nv: KhazanaView = { ...s.v, jeeps: { ...s.v.jeeps, me: t }, marks, moves: s.v.moves + 1, last: { seq: (s.v.last?.seq ?? 0) + 1, playerId: 'me', auto: false, type: 'dig', cell: t, found: true, stoppedBy: null } };
    return { ...s, v: finish(s, nv, 'me') };
  }
  return s;
}

export function KhazanaPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('khazanaPreview') ?? '1';
  const n = fakeCount();
  const hard = q.get('hard') === '1';
  const helper = q.get('helper') !== '0';
  const allows = useMemo(() => makeAllows(MAP), []);
  const [s, setS] = useState<Sim>(() => setup(FAKE_IDS.slice(0, n), hard, helper, mode, allows));
  const ref = useRef(s);
  ref.current = s;

  // bots move after a short think
  useEffect(() => {
    const v = s.v;
    if (v.over || !v.turnId || v.turnId === 'me') return;
    const t = window.setTimeout(() => setS((cur) => {
      if (!cur.v.turnId) return cur;
      const m = botMove(cur, allows);
      return (m && apply(cur, allows, m)) || { ...cur, v: nextTurn(cur.v, cur.v.turnId) };
    }), 1100 + Math.random() * 600);
    return () => window.clearTimeout(t);
  }, [s.v.moves, s.v.turnId, s.v.step]);

  const kv = useMemo(() => withPossible(s, allows), [s]);
  const view = useMemo(() => fakeView('khazana', { helper, tips: hard ? 'hard' : 'normal' }, n, { kind: 'khazana', khazana: kv }, kv.over, kv.winner ? [kv.winner] : [], 30_000), [kv]);
  const actions = useMemo(
    () =>
      fakeActions((m) => {
        if (m.kind !== 'khazana' || ref.current.v.turnId !== 'me') return false;
        const next = apply(ref.current, allows, m.move);
        if (!next) return false;
        setS(next);
        return true;
      }),
    [],
  );
  return <KhazanaTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
