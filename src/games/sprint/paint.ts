// Sadak Sprint's road painted each frame: grass and bushes, then a straight three-lane road (kerbs, lanes, start and finish, the road items), the cars and my effects
import { isSprintPower, type SprintItem } from '../../types';
import { bush, cone, oil, pit, power } from './art';
import { drawCars } from './cars';
import { nextItem } from './lib';
import type { Frame } from './useRace';

type Ctx = CanvasRenderingContext2D;

/** how much road shows ahead of my car's front (cm): about 1.6 s at cruise */
const AHEAD = 5200;
/** grass kept over the road for the race path, and under it (kerbs and the finish flags) */
const PAD_TOP = 28;
const PAD = 14;
/** the tallest a lane gets (px): bigger screens show more grass round it */
const LANE_MAX = 160;
/** room at the left for the standings list: my car's tail stays right of it */
const dock = (h: number) => (h > 480 ? 176 : 136);

export interface Look {
  items: readonly SprintItem[];
  length: number;
  colorOf: (id: string) => string;
  /** each player's car design (GAME_LOOKS sprint: car and decal) */
  lookOf: (id: string) => { car?: string; decal?: string };
  meId: string;
  reduced: boolean;
  /** road items my car took or knocked, with when (performance ms) */
  took: Map<number, number>;
}

export interface Geo {
  w: number;
  h: number;
  laneH: number;
  top: number;
  carL: number;
  carW: number;
  front: number;
  scale: number;
}

/** the road's layout for a canvas w × h (css px): as tall as fits under the race path, in the middle of the room left */
export function geoOf(w: number, h: number): Geo {
  const laneH = Math.max(40, Math.min((h - PAD_TOP - PAD) / 3, LANE_MAX));
  const top = PAD_TOP + Math.round((h - PAD_TOP - PAD - laneH * 3) / 2);
  const carL = laneH * 0.86;
  const front = Math.max(w * 0.25 + carL / 2, Math.min(w * 0.45, dock(h) + carL));
  return { w, h, laneH, top, carL, carW: laneH * 0.44, front, scale: Math.max(0.02, (w - front) / AHEAD) };
}

/** what painting keeps between frames: the race it's for and the cars' nudges */
export interface PaintMem {
  /** the last paint (performance ms); 0 = start afresh */
  at: number;
  items: readonly SprintItem[] | null;
  /** each car's drawn sideways nudge (px), eased, and the one it's heading for */
  nudge: Map<string, { now: number; want: number }>;
}
export const paintMem = (): PaintMem => ({ at: 0, items: null, nudge: new Map() });

/** a small repeatable random number for road decorations */
const hash = (n: number) => {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822507) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};

export function paint(c: Ctx, g: Geo, f: Frame, look: Look, now: number, mem: PaintMem) {
  const { w, h, laneH, top } = g;
  const bottom = top + laneH * 3;
  const t = now / 1000;
  const me = f.me;
  // a new race starts afresh
  if (mem.items !== look.items) Object.assign(mem, { at: 0, items: look.items, nudge: new Map() });
  const dt = mem.at ? Math.min(0.1, Math.max(0, (now - mem.at) / 1000)) : 0;
  mem.at = now;
  // a hit shakes the camera a moment
  const since = me ? now - me.hitAt : 1e9;
  const shake = me && !look.reduced && since < 320 && me.hitKind !== 'oil' ? (1 - since / 320) * (me.hitKind === 'pit' ? 7 : 5) : 0;
  c.save();
  if (shake) c.translate(Math.sin(now * 0.11) * shake, Math.cos(now * 0.093) * shake * 0.7);
  const sx = (r: number) => g.front + (r - f.cam) * g.scale;
  const from = f.cam - g.front / g.scale - 600;
  const to = f.cam + (w - g.front) / g.scale + 600;
  const W = w + 20;

  // grass with mowing stripes
  c.fillStyle = '#4caf50';
  c.fillRect(-10, -10, W, h + 20);
  c.fillStyle = 'rgba(255,255,255,.07)';
  const band = 700;
  for (let k = Math.floor(from / band); k * band < to; k++) if (k % 2 === 0) c.fillRect(sx(k * band), -10, band * g.scale + 0.5, h + 20);
  // bushes on the verges, where there's room (bigger screens)
  const verge = top - 8;
  if (verge > 22) {
    const step = 1100;
    for (let k = Math.floor(from / step); k * step < to; k++) {
      const r = hash(k);
      const up = r < 0.5;
      const at = k * step + r * 700;
      const size = Math.min(verge * 0.34, laneH * 0.3) * (0.7 + hash(k + 99) * 0.5);
      const y = up ? top - 10 - size - hash(k + 7) * Math.max(0, verge - 2 * size - 12) : bottom + 10 + size + hash(k + 7) * Math.max(0, h - bottom - 2 * size - 12);
      c.save();
      c.translate(sx(at), y);
      bush(c, size, k % 3 === 0 ? 1 : 0);
      c.restore();
    }
  }

  // asphalt, lighter at the top and darker at the bottom, with worn tyre tracks in each lane
  c.fillStyle = '#34373f';
  c.fillRect(-10, top, W, laneH * 3);
  c.fillStyle = 'rgba(255,255,255,.04)';
  c.fillRect(-10, top, W, laneH * 1.2);
  c.fillStyle = 'rgba(0,0,0,.1)';
  c.fillRect(-10, top + laneH * 1.8, W, laneH * 1.2);
  c.fillStyle = 'rgba(0,0,0,.12)';
  for (let l = 0; l < 3; l++) for (const k of [0.3, 0.7]) c.fillRect(-10, top + laneH * (l + k) - 3, W, 6);
  // red and white kerbs that scroll with the road
  const kerb = Math.max(5, laneH * 0.08);
  const kl = 320;
  for (let k = Math.floor(from / kl); k * kl < to; k++) {
    const x0 = sx(k * kl);
    const kw = kl * g.scale + 0.5;
    c.fillStyle = k % 2 ? '#f5f5f5' : '#e53935';
    c.fillRect(x0, top - kerb, kw, kerb);
    c.fillRect(x0, bottom, kw, kerb);
  }
  // edge lines and dashed lane lines
  c.fillStyle = 'rgba(255,255,255,.85)';
  c.fillRect(-10, top + 3, W, 2);
  c.fillRect(-10, bottom - 5, W, 2);
  const dash = 450;
  const lw = Math.max(2, laneH * 0.04);
  for (let k = Math.floor(from / (dash * 2)); k * dash * 2 < to; k++) {
    const a = sx(k * dash * 2);
    for (const l of [1, 2]) c.fillRect(a, top + laneH * l - lw / 2, dash * g.scale, lw);
  }
  // the start and the finish across the road
  const atX = (r: number, pad: number, draw: () => void) => {
    const x = sx(r);
    if (x < -pad || x > w + pad) return;
    c.save();
    c.translate(x, 0);
    draw();
    c.restore();
  };
  atX(0, g.carL * 2 + 20, () => startLine(c, g, top, bottom));
  atX(look.length, laneH, () => finishLine(c, g, top, bottom, kerb, t));
  items(c, g, look, sx, from, to, now);

  // the others, then me on top, each with its place
  drawCars(c, g, f, look, sx, mem, dt, now);
  c.restore();

  if ((me?.boost || me?.turbo) && !look.reduced) speedLines(c, w, top, bottom, now);
  // a red flash when I hit something
  if (me && since < 260) {
    c.fillStyle = `rgba(255,40,60,${(look.reduced ? 0.14 : 0.26) * (1 - since / 260)})`;
    c.fillRect(0, 0, w, h);
  }
}

/** the start (drawn at x 0, already moved there): a white line where every car's front begins, and grid boxes behind it */
function startLine(c: Ctx, g: Geo, top: number, bottom: number) {
  const x = 0;
  c.fillStyle = '#fff';
  c.fillRect(x - 3, top, 6, bottom - top);
  c.strokeStyle = 'rgba(255,255,255,.45)';
  c.lineWidth = 2;
  for (let l = 0; l < 3; l++) c.strokeRect(x - g.carL - 8, top + g.laneH * (l + 0.5) - g.carW * 0.75, g.carL + 4, g.carW * 1.5);
}

/** the finish (drawn at x 0, already moved there): a chequered band across the road and a flag on each side */
function finishLine(c: Ctx, g: Geo, top: number, bottom: number, kerb: number, t: number) {
  const x = 0;
  const q = g.laneH / 4;
  for (let r = 0; r < 12; r++)
    for (let k = 0; k < 2; k++) {
      c.fillStyle = (r + k) % 2 ? '#111' : '#fafafa';
      c.fillRect(x + k * q, top + r * q, q + 0.5, q + 0.5);
    }
  for (const [y, dir] of [
    [top - kerb - 3, -1],
    [bottom + kerb + 3, 1],
  ] as const) {
    c.fillStyle = '#546e7a';
    c.beginPath();
    c.arc(x + q, y, 4, 0, Math.PI * 2);
    c.fill();
    const wave = Math.sin(t * 6) * 3;
    c.fillStyle = '#ffd740';
    c.beginPath();
    c.moveTo(x + q, y);
    c.lineTo(x + q + 22, y + dir * 6 + wave);
    c.lineTo(x + q, y + dir * 14);
    c.closePath();
    c.fill();
  }
}

/** cones, oil, potholes and power cans in view; the cans I took pop away, the cones I hit (or my shield knocked) fly off */
function items(c: Ctx, g: Geo, look: Look, sx: (r: number) => number, from: number, to: number, now: number) {
  const its = look.items;
  const t = now / 1000;
  for (let i = nextItem(its, from - 1); i < its.length && its[i].at < to; i++) {
    const it = its[i];
    const took = look.took.get(i);
    const age = took === undefined ? -1 : now - took;
    const can = isSprintPower(it.kind);
    if ((it.kind === 'cone' && age > 650) || (can && age > 320)) continue;
    c.save();
    c.translate(sx(it.at), g.top + g.laneH * (it.lane + 0.5));
    if (it.kind === 'cone') {
      const s = g.laneH * 0.34;
      c.translate(s / 2, 0);
      if (age >= 0) {
        const k = age / 650;
        if (!look.reduced) {
          c.translate(k * g.laneH, -k * g.laneH * 1.1 + k * k * g.laneH * 0.7);
          c.rotate(k * 7);
        }
        c.globalAlpha = 1 - k;
      }
      cone(c, s);
    } else if (it.kind === 'oil') {
      c.translate(g.laneH * 0.45, 0);
      oil(c, g.laneH * 0.9, g.laneH * 0.56);
    } else if (it.kind === 'pit') {
      c.translate(g.laneH * 0.33, 0);
      pit(c, g.laneH * 0.66, g.laneH * 0.48);
    } else {
      const s = g.laneH * 0.44;
      c.translate(s / 2, 0);
      if (age >= 0) {
        const k = age / 320;
        c.globalAlpha = 1 - k;
        c.scale(1 + k * 0.8, 1 + k * 0.8);
      }
      power(c, it.kind, s, t + i * 0.37, age < 0 && !look.reduced);
    }
    c.restore();
  }
}

/** white streaks rushing past while my nitro or turbo burns */
function speedLines(c: Ctx, w: number, top: number, bottom: number, now: number) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  const t = now / 1000;
  for (let i = 0; i < 14; i++) {
    const len = 50 + hash(i + 50) * 130;
    const span = w + len * 2;
    const run = t * w * (1.4 + hash(i) * 1.2) + hash(i + 9) * span;
    const pass = Math.floor(run / span);
    const x = w + len - (run % span);
    const y = top + hash(i * 31 + pass) * (bottom - top);
    c.fillStyle = `rgba(255,255,255,${0.16 + hash(i + 3) * 0.24})`;
    c.fillRect(x, y, len, 2);
  }
  c.restore();
}
