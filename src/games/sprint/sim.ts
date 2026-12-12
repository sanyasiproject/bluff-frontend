// Dev only: a tiny local Sadak Sprint server for the preview: every car replayed from its inputs on the shared simulation, bots that drive by looking ahead
import { SPRINT_BACKDATE, SPRINT_GRACE_MS, SPRINT_HZ, SPRINT_LANES, SPRINT_LENGTHS, sprintCar, sprintRun, sprintStartLane, sprintStep, sprintTickAt, sprintTrack, type SprintCar, type SprintCarView, type SprintInput, type SprintItem, type SprintLength, type SprintView } from '../../types';

interface Bot {
  car: SprintCar;
  /** chance to look at the road on a step (the rest: hands off) */
  skill: number;
  lane: number;
  boost: boolean;
  /** steps left not watching the road (so bots hit things now and then) */
  blind: number;
}

export interface SimRace {
  ids: string[];
  seed: number;
  length: number;
  heavy: boolean;
  items: SprintItem[];
  startsAt: number;
  inputs: Record<string, SprintInput[]>;
  /** each car's grid lane by seat, like the server */
  start: Record<string, number>;
  bots: Record<string, Bot>;
  endsAt: number | null;
  /** the step the race ended on */
  overTick: number | null;
}

/** a race starting at `startsAt`; `botIds` drive themselves */
export function newRace(ids: string[], len: SprintLength, heavy: boolean, startsAt: number, botIds: string[]): SimRace {
  const seed = (Math.random() * 2 ** 32) >>> 0;
  const length = SPRINT_LENGTHS[len];
  const skills = [0.55, 0.8, 0.95, 0.7];
  const start = Object.fromEntries(ids.map((id, i) => [id, sprintStartLane(i, ids.length)]));
  return {
    ids,
    seed,
    length,
    heavy,
    items: sprintTrack(seed, length, heavy),
    startsAt,
    inputs: Object.fromEntries(ids.map((id) => [id, []])),
    start,
    bots: Object.fromEntries(botIds.map((id, i) => [id, { car: sprintCar(start[id]), skill: skills[i % skills.length], lane: start[id], boost: false, blind: 0 }])),
    endsAt: null,
    overTick: null,
  };
}

/** a player's control change, dated back at most SPRINT_BACKDATE steps like the server */
export function input(r: SimRace, id: string, i: SprintInput, now: number): boolean {
  if (r.overTick !== null || !r.inputs[id]) return false;
  const tick = Math.max(i.tick, sprintTickAt(r.startsAt, now) - SPRINT_BACKDATE, 0);
  const list = r.inputs[id];
  let k = list.length;
  while (k > 0 && list[k - 1].tick > tick) k--;
  list.splice(k, 0, { tick, lane: i.lane, boost: i.boost });
  return true;
}

/** what a bot wants: out of a lane with something ahead, towards a can, nitro while the road is clear */
function pick(r: SimRace, b: Bot): { lane: number; boost: boolean } {
  const c = b.car;
  const reach = c.d + c.speed * 14 + 300;
  const ahead = (l: number, nitro: boolean) => {
    for (let i = c.next; i < r.items.length && r.items[i].at <= reach; i++) {
      const it = r.items[i];
      if (it.lane === l && (it.kind === 'nitro') === nitro) return true;
    }
    return false;
  };
  const side = [c.lane - 1, c.lane + 1].filter((l) => l >= 0 && l < SPRINT_LANES && !ahead(l, false));
  let lane = b.lane;
  if (ahead(c.lane, false)) lane = side.find((l) => ahead(l, true)) ?? side[Math.floor(Math.random() * side.length)] ?? c.lane;
  else if (!ahead(c.lane, true)) lane = side.find((l) => ahead(l, true)) ?? c.lane;
  return { lane, boost: c.fuel > 8 && !ahead(lane, false) };
}

/** drive every bot on to step `to`, recording an input whenever it changes its mind */
export function drive(r: SimRace, to: number) {
  const end = r.overTick ?? to;
  for (const [id, b] of Object.entries(r.bots)) {
    while (b.car.tick < Math.min(to, end)) {
      if (b.blind > 0) b.blind--;
      else if (Math.random() < (1 - b.skill) * 0.03) b.blind = 10 + Math.floor(Math.random() * 12);
      else if (b.car.finish === null && Math.random() < b.skill) {
        const p = pick(r, b);
        if (p.lane !== b.lane || p.boost !== b.boost) {
          b.lane = p.lane;
          b.boost = p.boost;
          r.inputs[id].push({ tick: b.car.tick, lane: b.lane, boost: b.boost });
        }
      }
      sprintStep(r.items, r.length, b.car, b.lane, b.boost);
    }
  }
}

const strip = (c: SprintCar): SprintCarView => {
  const { next, ...v } = c;
  void next;
  return v;
};

/** the server's view now: every car replayed, finishers placed, the grace and the end */
export function viewOf(r: SimRace, now: number): SprintView {
  let tick = r.overTick ?? sprintTickAt(r.startsAt, now);
  const run = (id: string, to: number) => sprintRun(r.items, r.length, r.inputs[id], to, sprintCar(r.start[id]));
  let cars = Object.fromEntries(r.ids.map((id) => [id, run(id, tick)]));
  const fins = r.ids.map((id) => cars[id].finish).filter((f): f is number => f !== null);
  if (fins.length && r.endsAt === null) r.endsAt = r.startsAt + Math.ceil((Math.min(...fins) * 1000) / SPRINT_HZ) + SPRINT_GRACE_MS;
  const allIn = fins.length === r.ids.length;
  if (r.overTick === null && (allIn || (r.endsAt !== null && now >= r.endsAt))) {
    r.overTick = Math.min(tick, sprintTickAt(r.startsAt, r.endsAt!), allIn ? Math.max(...fins) : Infinity);
    tick = r.overTick;
    cars = Object.fromEntries(r.ids.map((id) => [id, run(id, tick)]));
  }
  const over = r.overTick !== null;
  // finished first by step, then (once over) the rest by distance; equal shares a place
  const key = (id: string) => (cars[id].finish !== null ? -1e12 + cars[id].finish! : over ? -cars[id].d : null);
  const ranked = r.ids.filter((id) => key(id) !== null).sort((a, b) => key(a)! - key(b)!);
  const places: Record<string, number> = {};
  ranked.forEach((id, i) => (places[id] = i > 0 && key(ranked[i - 1]) === key(id) ? places[ranked[i - 1]] : i + 1));
  return {
    phase: over ? 'over' : now < r.startsAt ? 'countdown' : 'race',
    seed: r.seed,
    length: r.length,
    traffic: r.heavy ? 'heavy' : 'normal',
    startsAt: r.startsAt,
    tick,
    cars: Object.fromEntries(Object.entries(cars).map(([id, c]) => [id, strip(c)])),
    start: r.start,
    places,
    endsAt: r.endsAt,
    now,
  };
}

/** a race already run to its end (me driven by a bot too), for ?sprintPreview=over */
export function finishedRace(ids: string[], len: SprintLength, heavy: boolean, now: number): SimRace {
  const r = newRace(ids, len, heavy, now - 200_000, ids);
  drive(r, 200 * SPRINT_HZ);
  viewOf(r, now);
  return r;
}
