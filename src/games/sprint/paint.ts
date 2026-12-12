// Sadak Sprint's road painted each frame: grass and bushes, then a road bent by the race's bends (kerbs, lanes, start and finish, the road items), the cars and my effects
import type { SprintItem } from '../../types';
import { bush, can, cone, oil, pit } from './art';
import { drawCars } from './cars';
import { nextItem } from './lib';
import type { Frame } from './useRace';

type Ctx = CanvasRenderingContext2D;

/** how much road shows ahead of my car's front (cm): about 1.6 s at cruise */
const AHEAD = 5200;
/** room kept over the road for the race map, and under it */
export const TOP_PAD = 36;
const BOT_PAD = 8;
/** bends drawn at this share of their lane widths: the view squeezes the road about 3× along its length, so full bends would tip it off the screen */
const BEND = 0.35;
/** spare height round the road for the bends to swing into (lane widths) */
const SWAY = 0.35;

export interface Look {
  items: readonly SprintItem[];
  length: number;
  colorOf: (id: string) => string;
  /** the road centre's sideways shift at d (lane widths; sprintBends) */
  bend: (d: number) => number;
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
  /** spare px above and below the road for the bends */
  room: number;
  carL: number;
  carW: number;
  front: number;
  scale: number;
}

/** the road's layout for a canvas w × h (css px) */
export function geoOf(w: number, h: number): Geo {
  const free = h - TOP_PAD - BOT_PAD;
  const laneH = Math.max(40, Math.min(free / (3 + SWAY), 130));
  const room = Math.max(0, (free - laneH * 3) / 2);
  const carL = laneH * 0.86;
  const front = w * 0.25 + carL / 2;
  return { w, h, laneH, top: TOP_PAD + room, room, carL, carW: laneH * 0.44, front, scale: Math.max(0.02, (w - front) / AHEAD) };
}

/** this frame's road: screen x of a distance, the road's sideways shift (px) and its slope there */
export interface Bent {
  sx: (r: number) => number;
  yo: (r: number) => number;
  slope: (r: number) => number;
}

/** what painting keeps between frames: the camera's sideways place, the cars' nudges, the centre line */
export interface PaintMem {
  /** the last paint (performance ms); 0 = start afresh */
  at: number;
  bend: ((d: number) => number) | null;
  /** camera sideways (bend lane widths), eased */
  side: number;
  /** each car's drawn sideways nudge (px), eased, and the one it's heading for */
  nudge: Map<string, { now: number; want: number }>;
  xs: Float32Array;
  ys: Float32Array;
}
export const paintMem = (): PaintMem => ({ at: 0, bend: null, side: 0, nudge: new Map(), xs: new Float32Array(0), ys: new Float32Array(0) });

/** the camera's sideways aim (bend units): the road at my car, moved just enough to keep the road ahead in the spare room (the middle of the swing when it can't) */
function aim(g: Geo, cam: number, bend: (d: number) => number): number {
  const from = cam - g.carL / g.scale;
  const span = AHEAD + g.carL / g.scale;
  let lo = Infinity;
  let hi = -Infinity;
  for (let k = 0; k <= 12; k++) {
    const v = bend(from + (span * k) / 12);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const room = g.room / (g.laneH * BEND);
  return hi - lo > room * 2 ? (lo + hi) / 2 : Math.max(hi - room, Math.min(lo + room, bend(cam)));
}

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
  // the camera eases sideways after the road (a new race starts it afresh)
  if (mem.bend !== look.bend) Object.assign(mem, { at: 0, bend: look.bend, nudge: new Map() });
  const dt = mem.at ? Math.min(0.1, Math.max(0, (now - mem.at) / 1000)) : 0;
  const want = aim(g, f.cam, look.bend);
  mem.side = mem.at ? mem.side + (want - mem.side) * (1 - Math.exp(-dt / 0.2)) : want;
  mem.at = now;
  // a hit shakes the camera a moment
  const since = me ? now - me.hitAt : 1e9;
  const shake = me && !look.reduced && since < 320 && me.hitKind !== 'oil' ? (1 - since / 320) * (me.hitKind === 'pit' ? 7 : 5) : 0;
  c.save();
  if (shake) c.translate(Math.sin(now * 0.11) * shake, Math.cos(now * 0.093) * shake * 0.7);
  const sx = (r: number) => g.front + (r - f.cam) * g.scale;
  const L = laneH * BEND;
  const side = mem.side;
  const yo = (r: number) => (look.bend(r) - side) * L;
  const slope = (r: number) => (yo(r + 100) - yo(r - 100)) / (200 * g.scale);
  const bent: Bent = { sx, yo, slope };
  const from = f.cam - g.front / g.scale - 600;
  const to = f.cam + (w - g.front) / g.scale + 600;
  // the road's sideways shift sampled every few px across the screen (for its edges and long lines)
  const n = Math.ceil((w + 32) / 8) + 1;
  if (mem.xs.length !== n) Object.assign(mem, { xs: new Float32Array(n), ys: new Float32Array(n) });
  const { xs, ys } = mem;
  for (let i = 0; i < n; i++) {
    xs[i] = i * 8 - 16;
    ys[i] = yo(f.cam + (xs[i] - g.front) / g.scale);
  }
  /** a line along the road, `dy` px below its top edge */
  const along = (dy: number) => {
    c.moveTo(xs[0], top + dy + ys[0]);
    for (let i = 1; i < n; i++) c.lineTo(xs[i], top + dy + ys[i]);
  };

  // grass with mowing stripes
  c.fillStyle = '#4caf50';
  c.fillRect(-10, -10, w + 20, h + 20);
  c.fillStyle = 'rgba(255,255,255,.07)';
  const band = 700;
  for (let k = Math.floor(from / band); k * band < to; k++) if (k % 2 === 0) c.fillRect(sx(k * band), -10, band * g.scale + 0.5, h + 20);
  // bushes on the verges, following the road
  const verge = top - 8;
  if (verge > 22) {
    const step = 1100;
    for (let k = Math.floor(from / step); k * step < to; k++) {
      const r = hash(k);
      const up = r < 0.5;
      const at = k * step + r * 700;
      const size = Math.min(verge * 0.34, laneH * 0.3) * (0.7 + hash(k + 99) * 0.5);
      const y = (up ? top - 10 - size - hash(k + 7) * Math.max(0, verge - 2 * size - 12) : bottom + 10 + size + hash(k + 7) * Math.max(0, h - bottom - 2 * size - 12)) + yo(at);
      if (y < TOP_PAD - size || y > h + size) continue;
      c.save();
      c.translate(sx(at), y);
      bush(c, size, k % 3 === 0 ? 1 : 0);
      c.restore();
    }
  }

  // asphalt along the bends, lighter at the top and darker at the bottom, with worn tyre tracks in each lane
  c.beginPath();
  for (let i = 0; i < n; i++) c.lineTo(xs[i], top + ys[i]);
  for (let i = n - 1; i >= 0; i--) c.lineTo(xs[i], bottom + ys[i]);
  c.closePath();
  c.fillStyle = '#34373f';
  c.fill();
  c.lineJoin = 'round';
  c.lineWidth = laneH * 1.2;
  c.strokeStyle = 'rgba(255,255,255,.04)';
  c.beginPath();
  along(laneH * 0.6);
  c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.1)';
  c.beginPath();
  along(laneH * 2.4);
  c.stroke();
  c.lineWidth = 6;
  c.strokeStyle = 'rgba(0,0,0,.12)';
  c.beginPath();
  for (let l = 0; l < 3; l++) {
    along(laneH * (l + 0.3));
    along(laneH * (l + 0.7));
  }
  c.stroke();
  // red and white kerbs, each block leaning with the road
  const kerb = Math.max(5, laneH * 0.08);
  const kl = 320;
  const red = new Path2D();
  const white = new Path2D();
  const quad = (p: Path2D, x0: number, x1: number, y0: number, y1: number, hh: number) => {
    p.moveTo(x0, y0);
    p.lineTo(x1, y1);
    p.lineTo(x1, y1 + hh);
    p.lineTo(x0, y0 + hh);
    p.closePath();
  };
  let ya = yo(Math.floor(from / kl) * kl);
  for (let k = Math.floor(from / kl); k * kl < to; k++) {
    const yb = yo((k + 1) * kl);
    const x0 = sx(k * kl);
    const x1 = sx((k + 1) * kl) + 0.5;
    const p = k % 2 ? white : red;
    quad(p, x0, x1, top - kerb + ya, top - kerb + yb, kerb);
    quad(p, x0, x1, bottom + ya, bottom + yb, kerb);
    ya = yb;
  }
  c.fillStyle = '#e53935';
  c.fill(red);
  c.fillStyle = '#f5f5f5';
  c.fill(white);
  // edge lines and dashed lane lines that scroll with the road
  c.strokeStyle = 'rgba(255,255,255,.85)';
  c.lineWidth = 2;
  c.beginPath();
  along(4);
  along(laneH * 3 - 4);
  c.stroke();
  const dash = 450;
  c.lineWidth = Math.max(2, laneH * 0.04);
  c.lineCap = 'butt';
  c.beginPath();
  for (let k = Math.floor(from / (dash * 2)); k * dash * 2 < to; k++) {
    const a = k * dash * 2;
    const y0 = yo(a);
    const y1 = yo(a + dash);
    for (const l of [1, 2]) {
      c.moveTo(sx(a), top + laneH * l + y0);
      c.lineTo(sx(a + dash), top + laneH * l + y1);
    }
  }
  c.stroke();
  // things lying across the road: moved to it and leaned with it
  const across = (r: number, pad: number, draw: () => void) => {
    const x = sx(r);
    if (x < -pad || x > w + pad) return;
    c.save();
    c.translate(x, yo(r));
    c.transform(1, slope(r), 0, 1, 0, 0);
    draw();
    c.restore();
  };
  across(0, g.carL * 2 + 20, () => startLine(c, g, top, bottom));
  across(look.length, laneH, () => finishLine(c, g, top, bottom, kerb, t));
  items(c, g, look, bent, from, to, now);

  // the others, then me on top, each with its place
  drawCars(c, g, f, look, bent, mem, dt, now);
  c.restore();

  if (me?.boost && !look.reduced) speedLines(c, w, top, bottom, now);
  // a red flash when I hit something
  if (me && since < 260) {
    c.fillStyle = `rgba(255,40,60,${(look.reduced ? 0.14 : 0.26) * (1 - since / 260)})`;
    c.fillRect(0, 0, w, h);
  }
}

/** the start (drawn at x 0, already moved onto the road): a white line where every car's front begins, and grid boxes behind it */
function startLine(c: Ctx, g: Geo, top: number, bottom: number) {
  const x = 0;
  c.fillStyle = '#fff';
  c.fillRect(x - 3, top, 6, bottom - top);
  c.strokeStyle = 'rgba(255,255,255,.45)';
  c.lineWidth = 2;
  for (let l = 0; l < 3; l++) c.strokeRect(x - g.carL - 8, top + g.laneH * (l + 0.5) - g.carW * 0.75, g.carL + 4, g.carW * 1.5);
}

/** the finish (drawn at x 0, already moved onto the road): a chequered band across the road and a flag on each side */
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

/** cones, oil, potholes and cans in view, on the bent road; the cans I took pop away, the cones I hit fly off */
function items(c: Ctx, g: Geo, look: Look, b: Bent, from: number, to: number, now: number) {
  const its = look.items;
  const t = now / 1000;
  for (let i = nextItem(its, from - 1); i < its.length && its[i].at < to; i++) {
    const it = its[i];
    const took = look.took.get(i);
    const age = took === undefined ? -1 : now - took;
    if ((it.kind === 'cone' && age > 650) || (it.kind === 'nitro' && age > 320)) continue;
    c.save();
    c.translate(b.sx(it.at), g.top + g.laneH * (it.lane + 0.5) + b.yo(it.at));
    c.rotate(Math.atan(b.slope(it.at)));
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
      const s = g.laneH * 0.36;
      c.translate(s / 2, 0);
      if (age >= 0) {
        const k = age / 320;
        c.globalAlpha = 1 - k;
        c.scale(1 + k * 0.8, 1 + k * 0.8);
      }
      can(c, s, t + i * 0.37, age < 0 && !look.reduced);
    }
    c.restore();
  }
}

/** white streaks rushing past while my nitro burns */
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
