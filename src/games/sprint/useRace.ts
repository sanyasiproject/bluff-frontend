// Sadak Sprint's race on this phone: the road and its bends from the seed, my driver and the ghosts fed by each view; frame() moves everything on (and ranks it) for the next paint
import { useMemo, useRef } from 'react';
import { SPRINT_CRUISE, SPRINT_HZ, SPRINT_LANES, sprintBends, sprintTickAt, sprintTrack, type SprintItem, type SprintView } from '../../types';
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
}

export interface Frame {
  /** race steps since the start (fractional), 0 during the countdown */
  tf: number;
  /** the road distance the camera follows */
  cam: number;
  me: Racer | null;
  /** everyone else */
  cars: Racer[];
  fuel: number;
  /** everyone's live place 1..n (the badges, the map and the seats all show this) */
  rank: Record<string, number>;
}

export interface Race {
  items: SprintItem[];
  /** the road centre's sideways shift at d (lane widths; drawing only) */
  bend: (d: number) => number;
  driver: Driver;
  frame(dt: number): Frame;
  /** change my controls now (null keeps one); false when nothing changed or I can't drive */
  control(lane: number | null, boost: boolean | null): boolean;
}

/** `mine`: I have a car in this race; `order`: the seats, for ties in the live places */
export function useRace(sv: SprintView, meId: string, mine: boolean, clock: ServerClock, send: Send, ev: DriveEvents, order: string[]): Race {
  const items = useMemo(() => sprintTrack(sv.seed, sv.length, sv.traffic === 'heavy'), [sv.seed, sv.length, sv.traffic]);
  const bend = useMemo(() => sprintBends(sv.seed, sv.length), [sv.seed, sv.length]);
  const key = `${sv.seed}:${sv.length}:${sv.traffic}:${sv.startsAt}`;
  const box = useRef<{ key: string; driver: Driver; ghosts: Ghosts; check: SprintView | null; checkAt: number; seen: number; settled: boolean } | null>(null);
  if (!box.current || box.current.key !== key) box.current = { key, driver: new Driver(items, sv.length, startOf(sv, meId)), ghosts: new Ghosts(), check: null, checkAt: 0, seen: -1, settled: false };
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
      me = {
        id: meId,
        d: p.d,
        x: p.x,
        speed: c.speed,
        boost: v.phase !== 'over' && tf > 0 && w.boost && c.fuel > 0 && c.spin === 0 && c.finish === null,
        spin: c.spin,
        hitAt: d.hit?.at ?? -1e9,
        hitKind: d.hit?.kind ?? null,
        finish: c.finish,
        ghost: false,
      };
    }
    const cars: Racer[] = [];
    for (const id of Object.keys(v.cars)) {
      if (me && id === meId) continue;
      const g = b.ghosts.pos(id, tf);
      if (!g) continue;
      cars.push({ id, d: g.d, x: g.x, speed: g.c.speed, boost: g.c.speed > SPRINT_CRUISE + 6, spin: g.c.spin, hitAt: g.hitAt, hitKind: null, finish: g.c.finish, ghost: !!me });
    }
    b.ghosts.ease(dt);
    const cam = me ? me.d : cars.reduce((m, c) => Math.max(m, c.d), 0);
    const all = me ? [me, ...cars] : cars;
    const rank = liveRanks(seats, (id) => all.find((r) => r.id === id) ?? v.cars[id] ?? null);
    return { tf, cam, me, cars, fuel: me ? d.car.fuel : 0, rank };
  };

  const control = (lane: number | null, boost: boolean | null): boolean => {
    const { sv: v, mine: on, send: post, ev: events } = st.current;
    const d = b.driver;
    if (!on || !v.cars[meId] || v.phase === 'over' || d.car.finish !== null) return false;
    const t = Math.max(d.car.tick, sprintTickAt(v.startsAt, clock.now()));
    d.advance(t, t - d.car.tick > QUIET_GAP ? undefined : events);
    if (d.car.finish !== null) return false;
    const w = d.wanted();
    const nl = Math.max(0, Math.min(SPRINT_LANES - 1, lane ?? w.lane));
    const nb = boost ?? w.boost;
    if (nl === w.lane && nb === w.boost) return false;
    d.input(t, nl, nb, post);
    return true;
  };

  return { items, bend, driver: b.driver, frame, control };
}
