// Sadak Sprint's race on this phone: the straight road from the seed, my driver and the ghosts fed by each view; frame() moves everything on (and ranks it) for the next paint
import { useMemo, useRef } from 'react';
import { SPRINT_GAS, SPRINT_HZ, SPRINT_JUMP_STEPS, SPRINT_LANES, SPRINT_SHIELD_STEPS, sprintTickAt, sprintTrack, type SprintCarView, type SprintHeld, type SprintItem, type SprintView } from '../../types';
import type { ServerClock } from '../fruit/clock';
import { Driver, Ghosts, type DriveEvents, type HitKind, type Send } from './drive';
import { fromView, liveRanks, startOf } from './lib';

/** more steps than this to catch up in one go: no sounds or effects for them */
const QUIET_GAP = 10;

export interface Racer {
  id: string;
  /** front of the car along the road (cm) and sideways (0..200) as drawn now */
  d: number;
  x: number;
  speed: number;
  boost: boolean;
  spin: number;
  hitAt: number;
  /** what it ran into last (mine only) */
  hitKind: HitKind | null;
  finish: number | null;
  ghost: boolean;
  /** powers on now: the shield's time left (0..1, 0 = none), height in the air (0..1, Jump), free top speed (Turbo) */
  shield: number;
  air: number;
  turbo: boolean;
}

/** a car's powers `e` steps after its state: the Jump's height follows an arc over its steps, the shield runs down */
const powersOf = (c: Pick<SprintCarView, 'shield' | 'jump' | 'turbo' | 'spin' | 'finish'>, e: number) => {
  const k = Math.max(0, e);
  const left = Math.min(SPRINT_JUMP_STEPS, c.jump - k);
  return {
    shield: c.shield > 0 ? Math.max(0.02, Math.min(1, (c.shield - k) / SPRINT_SHIELD_STEPS)) : 0,
    air: left > 0 ? Math.sin(Math.PI * (1 - left / SPRINT_JUMP_STEPS)) : 0,
    turbo: c.turbo - k > 0 && c.spin === 0 && c.finish === null,
  };
};

export interface Frame {
  /** race steps since the start (fractional), 0 during the countdown */
  tf: number;
  /** the road distance the camera follows */
  cam: number;
  me: Racer | null;
  /** everyone else */
  cars: Racer[];
  fuel: number;
  /** my kept power for the Power button, and Gas held */
  held: SprintHeld | null;
  gas: boolean;
  /** everyone's live place 1..n (the car badges and the standings list both show this) */
  rank: Record<string, number>;
}

export interface Race {
  items: SprintItem[];
  driver: Driver;
  frame(dt: number): Frame;
  /** change my controls now (left out: kept; use: press Power); false when nothing changed or I can't drive */
  control(ch: { lane?: number; boost?: boolean; gas?: boolean; use?: boolean }): boolean;
}

/** `mine`: I have a car in this race; `order`: the seats, for ties in the live places */
export function useRace(sv: SprintView, meId: string, mine: boolean, clock: ServerClock, send: Send, ev: DriveEvents, order: string[]): Race {
  // Normal races have no cans
  const items = useMemo(() => sprintTrack(sv.seed, sv.length, sv.traffic === 'heavy', sv.mode === 'powers'), [sv.seed, sv.length, sv.traffic, sv.mode]);
  const key = `${sv.seed}:${sv.length}:${sv.traffic}:${sv.mode}:${sv.startsAt}`;
  const box = useRef<{ key: string; driver: Driver; ghosts: Ghosts; check: SprintView | null; checkAt: number; seen: number; settled: boolean } | null>(null);
  if (!box.current || box.current.key !== key) box.current = { key, driver: new Driver(items, sv.length, startOf(sv, meId), sv.mode), ghosts: new Ghosts(), check: null, checkAt: 0, seen: -1, settled: false };
  const b = box.current;
  const st = useRef({ sv, mine, send, ev, order });
  st.current = { sv, mine, send, ev, order };
  const tfOf = (v: SprintView) => (v.phase === 'over' ? v.tick : Math.max(0, ((clock.now() - v.startsAt) * SPRINT_HZ) / 1000));

  // a new view: the ghosts take it at once, my own car's check waits for the next frame
  if (sv.now !== b.seen) {
    b.seen = sv.now;
    b.ghosts.update(sv.cars, mine ? meId : '', tfOf(sv));
    b.check = sv;
    b.checkAt = performance.now();
  }

  const frame = (dt: number): Frame => {
    const { sv: v, mine: on, send: post, ev: events, order: seats } = st.current;
    const d = b.driver;
    const tf = tfOf(v);
    let me: Racer | null = null;
    const sc = v.cars[meId];
    if (on && sc) {
      if (v.phase === 'over') {
        // the race is over: settle on the server's final place
        if (!b.settled) {
          const was = d.drawn(0);
          d.car = fromView(items, sc);
          d.od = was.d - sc.d;
          d.ox = was.x - sc.x;
          b.settled = true;
        }
      } else {
        // a long gap (joined mid-race, tab hidden) catches up quietly
        const to = Math.floor(tf);
        d.advance(to, to - d.car.tick > QUIET_GAP ? undefined : events);
        const c = b.check?.cars[meId];
        if (!c || d.check(c, b.checkAt, post)) b.check = null;
      }
      d.ease(dt);
      const p = d.drawn(v.phase === 'over' ? 0 : tf - d.car.tick);
      const w = d.wanted();
      const c = d.car;
      const live = v.phase !== 'over' && tf > 0;
      me = {
        id: meId,
        d: p.d,
        x: p.x,
        speed: c.speed,
        boost: live && w.boost && c.fuel > 0 && c.spin === 0 && c.finish === null && c.turbo === 0,
        spin: c.spin,
        hitAt: d.hit?.at ?? -1e9,
        hitKind: d.hit?.kind ?? null,
        finish: c.finish,
        ghost: false,
        ...powersOf(c, live ? tf - c.tick : 0),
      };
    }
    const cars: Racer[] = [];
    for (const id of Object.keys(v.cars)) {
      if (me && id === meId) continue;
      const g = b.ghosts.pos(id, tf);
      if (!g) continue;
      const pw = powersOf(g.c, v.phase === 'over' ? 0 : tf - g.c.tick);
      cars.push({ id, d: g.d, x: g.x, speed: g.c.speed, boost: !pw.turbo && g.c.speed > SPRINT_GAS + 6, spin: g.c.spin, hitAt: g.hitAt, hitKind: null, finish: g.c.finish, ghost: !!me, ...pw });
    }
    b.ghosts.ease(dt);
    const cam = me ? me.d : cars.reduce((m, c) => Math.max(m, c.d), 0);
    const all = me ? [me, ...cars] : cars;
    const rank = liveRanks(seats, (id) => all.find((r) => r.id === id) ?? v.cars[id] ?? null);
    const driving = !!me && v.phase !== 'over' && tf > 0 && me.finish === null;
    return { tf, cam, me, cars, fuel: me ? d.car.fuel : 0, held: me ? d.car.power : null, gas: driving && d.wanted().gas, rank };
  };

  const control = (ch: { lane?: number; boost?: boolean; gas?: boolean; use?: boolean }): boolean => {
    const { sv: v, mine: on, send: post, ev: events } = st.current;
    const d = b.driver;
    if (!on || !v.cars[meId] || v.phase === 'over' || d.car.finish !== null) return false;
    const t = Math.max(d.car.tick, sprintTickAt(v.startsAt, clock.now()));
    d.advance(t, t - d.car.tick > QUIET_GAP ? undefined : events);
    if (d.car.finish !== null) return false;
    const w = d.wanted();
    const lane = Math.max(0, Math.min(SPRINT_LANES - 1, ch.lane ?? w.lane));
    const boost = ch.boost ?? w.boost;
    const gas = ch.gas ?? w.gas;
    // Power only does something with a power kept
    const use = !!ch.use && d.car.power !== null;
    if (lane === w.lane && boost === w.boost && gas === w.gas && !use) return false;
    d.input({ tick: t, lane, boost, gas, use }, post);
    return true;
  };

  return { items, driver: b.driver, frame, control };
}
