// Dev only (?dartsPreview=1, =finish, =bulloff, =over; &n=2..8, &start=301|501, &darts=1|2|3, &look=0..3): Darts on a fake room with the real
// scoring and bots, whole rounds and bull-offs like the server; each seat throws a different flight design (seat i gets design i + look);
// &extra=1: my last dart can be bought back once (4 s at the turn's end)
import { useEffect, useMemo, useRef, useState } from 'react';
import { dartScore, DART_NUMBERS, DART_RINGS, type DartsView, type DartThrow, type PluggedMove } from '../../types';
import { FAKE_IDS, fakeActions, fakeAuth, fakeCount, fakeView } from '../turnkit/fakeRoom';
import { SaleRoom, selling, useSale } from '../bomb/previewSale';
import { DartsTable } from './DartsTable';
import { FLIGHT_LOOKS } from './flights';

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** the turn has finished (its darts, a bust or zero; in a bull-off the thrower's one dart); the server moves on 1.6 s later */
function turnDone(v: DartsView): boolean {
  if (!v.turnId) return false;
  if (v.bullOff) return v.bullOff.thrown.some((d) => d.playerId === v.turnId);
  return v.thrown.length > 0 && (v.thrown.length >= v.perTurn || !!v.last?.bust || v.left[v.turnId] === 0);
}

let seqs = 0;
function throwAt(v: DartsView, x: number, y: number): DartsView {
  const who = v.turnId;
  if (!who || turnDone(v)) return v;
  // no hand shake (DART_SHAKE 0 on the server): a dart lands where the sweep locked; bots add their own aim noise
  const s = dartScore(x, y);
  const seq = ++seqs;
  if (v.bullOff) {
    const d: DartThrow = { seq, playerId: who, x, y, ...s, dart: 1, bust: false, dist: r3(Math.hypot(x, y)) };
    return { ...v, bullOff: { ...v.bullOff, thrown: [...v.bullOff.thrown, d] }, last: d };
  }
  const after = v.left[who] - s.score;
  const bust = after < 0;
  const d: DartThrow = { seq, playerId: who, x, y, ...s, dart: v.thrown.length + 1, bust };
  return { ...v, left: { ...v.left, [who]: bust ? v.turnStart : after }, thrown: [...v.thrown, d], last: d };
}

/** a new round from the first seat still in, or the end when one is left */
function startRound(v: DartsView, ids: string[]): DartsView {
  const still = ids.filter((id) => !v.places[id]);
  if (still.length <= 1) return { ...v, turnId: null, places: still[0] ? { ...v.places, [still[0]]: ids.length } : v.places };
  return { ...v, round: v.round + 1, turnId: still[0], thrown: [], turnStart: v.left[still[0]] };
}

/** after a finished turn: the next thrower this round; at the round's end one zero is placed, two or more have a bull-off */
function nextTurn(v: DartsView, ids: string[]): DartsView {
  const placed = Object.keys(v.places).length;
  const bo = v.bullOff;
  if (bo) {
    const next = bo.ids.find((id) => !bo.thrown.some((d) => d.playerId === id));
    if (next) return { ...v, turnId: next, thrown: [] };
    // closest first; an exact tie for the closest throws again
    const by = [...bo.thrown].sort((a, b) => (a.dist ?? 0) - (b.dist ?? 0));
    const tied = by.filter((d) => d.dist === by[0].dist).map((d) => d.playerId);
    if (tied.length > 1) return { ...v, bullOff: { ...bo, ids: tied, thrown: [], round: bo.round + 1 }, turnId: tied[0], thrown: [] };
    const places = { ...v.places };
    by.forEach((d, i) => (places[d.playerId] = bo.place + i));
    return startRound({ ...v, places, bullOff: null }, ids);
  }
  const who = v.turnId!;
  const waiting = v.left[who] === 0 && !v.waiting.includes(who) ? [...v.waiting, who] : v.waiting;
  const at = ids.indexOf(who);
  const next = ids.slice(at + 1).find((id) => !v.places[id] && !waiting.includes(id));
  if (next) return { ...v, waiting, turnId: next, thrown: [], turnStart: v.left[next] };
  // the round is over
  if (waiting.length === 1) return startRound({ ...v, waiting: [], places: { ...v.places, [waiting[0]]: placed + 1 } }, ids);
  if (waiting.length > 1) {
    const tied = ids.filter((id) => waiting.includes(id));
    return { ...v, waiting: [], bullOff: { ids: tied, thrown: [], place: placed + 1, round: 1 }, turnId: tied[0], thrown: [] };
  }
  return startRound({ ...v, waiting }, ids);
}

/** where a bot aims: treble 20, a finish on what's left, the bull in a bull-off */
function botAim(v: DartsView): [number, number] {
  if (v.bullOff) return [0, 0];
  const left = v.left[v.turnId!];
  const at = (n: number, r: number): [number, number] => {
    const a = (DART_NUMBERS.indexOf(n as (typeof DART_NUMBERS)[number]) * 18 * Math.PI) / 180;
    return [Math.sin(a) * r, Math.cos(a) * r];
  };
  const mid = (DART_RINGS.trebleIn + DART_RINGS.trebleOut) / 2;
  if (left === 50) return [0, 0];
  if (left <= 20) return at(left, 0.4);
  if (left <= 40 && left % 2 === 0) return at(left / 2, (DART_RINGS.doubleIn + 1) / 2);
  if (left <= 60 && left % 3 === 0) return at(left / 3, mid);
  if (left < 60) return at(Math.min(20, left - 20 > 0 ? left - 20 : left), 0.4);
  return at(20, mid);
}

export function DartsPreview() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('dartsPreview') ?? '1';
  const n = fakeCount();
  const ids = FAKE_IDS.slice(0, n);
  const start = q.get('start') === '501' ? 501 : 301;
  const perTurn = [1, 2, 3].includes(Number(q.get('darts'))) ? Number(q.get('darts')) : 1;
  const [v, setV] = useState<DartsView>(() => {
    const left = Object.fromEntries(ids.map((id, i) => [id, mode === 'finish' ? [40, 57, 120, 88, 32, 96, 141, 60][i] : start]));
    const s: DartsView = { start, perTurn, round: 1, waiting: [], bullOff: null, left, turnId: 'me', thrown: [], turnStart: left.me, last: null, places: {} };
    // two players hit zero in round 7: a bull-off for 1st, me to throw
    if (mode === 'bulloff') return { ...s, round: 7, left: Object.fromEntries(ids.map((id, i) => [id, [0, 0, 64, 121, 85, 40, 150, 99][i]])), bullOff: { ids: ids.slice(0, 2), thrown: [], place: 1, round: 1 } };
    if (mode !== 'over') return s;
    return { ...s, turnId: null, round: 12, left: Object.fromEntries(ids.map((id, i) => [id, i === 0 ? 0 : i * 37])), places: Object.fromEntries(ids.map((id, i) => [id, i + 1])) };
  });
  const extra = selling();
  useSale('rethrow');
  const [again, setAgain] = useState(false);
  /** my last dart is on offer: not a winning one, not in a bull-off */
  const onOffer = extra && !again && v.turnId === 'me' && !v.bullOff && v.thrown.length > 0 && v.left.me > 0;
  const ref = useRef(v);
  ref.current = v;

  // the fake server: after a finished turn wait 1.6 s, bots throw 1.1–1.8 s apart
  useEffect(() => {
    if (!v.turnId) return;
    if (turnDone(v)) {
      const t = window.setTimeout(() => setV((s) => nextTurn(s, ids)), onOffer ? 4000 : 1600);
      return () => window.clearTimeout(t);
    }
    if (v.turnId === 'me') return;
    const t = window.setTimeout(() => {
      setV((s) => {
        const [ax, ay] = botAim(s);
        const spread = s.bullOff ? 0.1 : 0.14;
        return throwAt(s, ax + gauss() * spread, ay + gauss() * spread);
      });
    }, 1100 + Math.random() * 700);
    return () => window.clearTimeout(t);
  }, [v.last?.seq, v.turnId, v.thrown.length, v.bullOff?.round, onOffer]);

  const over = !v.turnId;
  const view = useMemo(() => {
    const room = fakeView('darts', { start, darts: perTurn }, n, { kind: 'darts', darts: v }, over, ids.filter((id) => v.places[id] === 1), 30_000);
    const shift = Math.abs(Number(q.get('look')) || 0);
    return { ...room, players: room.players.map((p, i) => ({ ...p, look: { flights: FLIGHT_LOOKS[(i + shift) % FLIGHT_LOOKS.length] } })) };
  }, [v]);
  const actions = useMemo(() => {
    const fake = fakeActions((m) => {
      if (m.kind !== 'darts' || ref.current.turnId !== 'me' || turnDone(ref.current)) return false;
      setV((s) => throwAt(s, m.move.x, m.move.y));
      return true;
    });
    // a moment, like a server: the aim starts afresh once a throw is answered
    const slow = async (m: PluggedMove) => (await new Promise((done) => window.setTimeout(done, 80)), fake.gameMove(m));
    return new Proxy(fake, { get: (t, k) => (k === 'gameMove' ? slow : t[k as keyof typeof t]) });
  }, []);
  const offer = useMemo(() => (onOffer ? { kind: 'rethrow' as const, ms: turnDone(v) ? 3300 : null } : null), [v, onOffer]);
  /** paid: like the server, that dart never happened and there's no last one */
  const takeBack = () => {
    if (ref.current.turnId !== 'me' || !ref.current.thrown.length) return;
    setAgain(true);
    setV((s) => {
      const thrown = s.thrown.slice(0, -1);
      return { ...s, thrown, left: { ...s.left, me: s.turnStart - thrown.reduce((a, d) => a + d.score, 0) }, last: null };
    });
  };
  return (
    <SaleRoom view={view} offer={offer} onBuy={takeBack} actions={actions}>
      <DartsTable view={offer ? { ...view, extra: offer } : view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />
    </SaleRoom>
  );
}
