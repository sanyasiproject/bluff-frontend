// Sadak Sprint helpers for the table, the road and the preview: the next road item, start lanes, live places, the race map, times and the ghost easing
import { SPRINT_HZ, type SprintCar, type SprintCarView, type SprintItem, type SprintView } from '../../types';

/** the first road item a car with its front at d hasn't reached (sprintStep takes every item at or before d) */
export function nextItem(items: readonly SprintItem[], d: number): number {
  let lo = 0;
  let hi = items.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (items[m].at <= d) lo = m + 1;
    else hi = m;
  }
  return lo;
}

/** a car's grid lane (sv.start); replays of it begin from sprintCar(this) */
export const startOf = (sv: SprintView, id: string): number => sv.start?.[id] ?? 1;

/** live race places 1..n: cars home first by their finish step, the rest by distance; ties keep seat order */
export function liveRanks(order: readonly string[], posOf: (id: string) => { d: number; finish: number | null } | null): Record<string, number> {
  const seat = new Map(order.map((id, i) => [id, i]));
  const at = new Map(order.map((id) => [id, posOf(id) ?? { d: 0, finish: null }]));
  const ids = [...order].sort((a, b) => {
    const A = at.get(a)!;
    const B = at.get(b)!;
    const by = A.finish !== null || B.finish !== null ? (A.finish ?? Infinity) - (B.finish ?? Infinity) : B.d - A.d;
    return by || seat.get(a)! - seat.get(b)!;
  });
  return Object.fromEntries(ids.map((id, i) => [id, i + 1]));
}

/** the race map: the course with its bends as an SVG path in a 1000 × 100 box, and where distance d sits in it (% across, % down) */
export function courseOf(bend: (d: number) => number, length: number): { path: string; at: (d: number) => [number, number] } {
  const N = 120;
  let big = 0.01;
  for (let i = 0; i <= N; i++) big = Math.max(big, Math.abs(bend((i / N) * length)));
  const at = (d: number): [number, number] => {
    const k = Math.max(0, Math.min(length, d));
    return [(k / length) * 100, 50 + (bend(k) / big) * 30];
  };
  let path = '';
  for (let i = 0; i <= N; i++) {
    const [x, y] = at((i / N) * length);
    path += `${i ? 'L' : 'M'}${(x * 10).toFixed(1)} ${y.toFixed(1)}`;
  }
  return { path, at };
}

/** a car from a server view, ready to step on */
export const fromView = (items: readonly SprintItem[], c: SprintCarView): SprintCar => ({ ...c, next: nextItem(items, c.d) });

/** my state and the server's at the same step agree */
export const sameCar = (a: SprintCar, b: SprintCarView): boolean =>
  a.d === b.d && a.x === b.x && a.lane === b.lane && a.speed === b.speed && a.fuel === b.fuel && a.spin === b.spin && a.hits === b.hits && a.cans === b.cans && a.finish === b.finish;

/** a finish step as race time, e.g. "41.2 s" */
export const raceTime = (finish: number): string => `${(finish / SPRINT_HZ).toFixed(2)} s`;

export const ordinal = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** km/h from cm per step */
export const kmh = (speed: number): number => Math.round((speed * SPRINT_HZ * 3.6) / 100);

/** everyone's place: the server's when it has one, else finished first (by step), then by distance; ties share */
export function placesOf(sv: SprintView, ids: string[]): Record<string, number> {
  const key = (id: string) => {
    const c = sv.cars[id];
    return c ? (c.finish !== null ? -1e12 + c.finish : -c.d) : 1e12;
  };
  const sorted = [...ids].sort((a, b) => key(a) - key(b));
  const out: Record<string, number> = {};
  sorted.forEach((id, i) => {
    const prev = sorted[i - 1];
    out[id] = sv.places[id] ?? (prev !== undefined && key(prev) === key(id) ? out[prev] : i + 1);
  });
  return out;
}

/** a ghost's drawn place: the server's car moved on by its speed, with a correction that fades out */
export interface Ghost {
  d: number;
  x: number;
  speed: number;
  /** offsets left from the last jump, fading to 0 */
  od: number;
  ox: number;
  hits: number;
  hitAt: number;
  finish: number | null;
}

/** where a server car is `e` steps after its view (sideways it settles into its lane at the usual rate) */
export function ahead(c: SprintCarView, e: number): { d: number; x: number } {
  const k = Math.max(0, Math.min(e, 12));
  const tx = c.lane * 100;
  const dx = Math.min(Math.abs(tx - c.x), 25 * k) * Math.sign(tx - c.x);
  return { d: c.d + c.speed * k, x: c.x + dx };
}
