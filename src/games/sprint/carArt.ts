// Sadak Sprint cars from above, facing right: four bodies (hatchback, sedan, jeep, sports), always in the seat colour, and stickers on top
// (racing stripes in white, flames in gold, stars in white, each with a dark edge); a design never changes the car's colour
import { rr, shade } from './art';

type Ctx = CanvasRenderingContext2D;

export interface CarLook {
  ghost?: boolean;
  /** flame strength: 1 on nitro, a bit more on turbo */
  flame?: number;
  initial?: string;
  /** seconds, for the flicker */
  t: number;
  /** GAME_LOOKS sprint: car hatch | sedan | jeep | sports, decal plain | stripes | flames | stars */
  body?: string;
  decal?: string;
}

const GLASS = '#1a2333';
const EDGE = 'rgba(0,0,0,.4)';

/** the body's outline */
function hull(c: Ctx, body: string, L: number, W: number) {
  const hl = L / 2;
  const hw = W / 2;
  if (body === 'jeep') return rr(c, -hl, -hw, L, W, W * 0.14);
  if (body !== 'sports') return rr(c, -hl, -hw, L, W, W * (body === 'sedan' ? 0.3 : 0.4));
  // sports: a low wedge with a sloped nose
  c.beginPath();
  c.moveTo(-hl + W * 0.2, -hw * 0.92);
  c.lineTo(hl * 0.42, -hw);
  c.quadraticCurveTo(hl, -hw * 0.75, hl, -hw * 0.2);
  c.lineTo(hl, hw * 0.2);
  c.quadraticCurveTo(hl, hw * 0.75, hl * 0.42, hw);
  c.lineTo(-hl + W * 0.2, hw * 0.92);
  c.quadraticCurveTo(-hl, hw * 0.92, -hl, hw * 0.55);
  c.lineTo(-hl, -hw * 0.55);
  c.quadraticCurveTo(-hl, -hw * 0.92, -hl + W * 0.2, -hw * 0.92);
  c.closePath();
}

/** the roof panel (a lighter shade of the car's own colour) */
function roof(c: Ctx, body: string, L: number, W: number, color: string) {
  const hl = L / 2;
  const hw = W / 2;
  c.fillStyle = shade(color, 0.12);
  if (body === 'jeep') rr(c, -hl * 0.84, -hw * 0.8, hl * 0.94, W * 0.8, W * 0.08);
  else if (body === 'sedan') rr(c, -hl * 0.44, -hw * 0.64, hl * 0.46, W * 0.64, W * 0.16);
  else if (body === 'hatch') rr(c, -hl * 0.7, -hw * 0.66, hl * 0.66, W * 0.66, W * 0.16);
  else return;
  c.fill();
}

/** windows (and the jeep's rack and spare wheel, the sports car's canopy and spoiler) */
function glass(c: Ctx, body: string, L: number, W: number) {
  const hl = L / 2;
  const hw = W / 2;
  c.fillStyle = GLASS;
  if (body === 'sports') {
    c.beginPath();
    c.ellipse(-hl * 0.06, 0, hl * 0.36, hw * 0.6, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)';
    c.beginPath();
    c.ellipse(hl * 0.06, -hw * 0.22, hl * 0.14, hw * 0.12, -0.3, 0, Math.PI * 2);
    c.fill();
    // the spoiler across the tail
    c.fillStyle = '#16161c';
    c.fillRect(-hl - 1, -hw * 1.04, L * 0.07, W * 1.04);
    return;
  }
  if (body === 'jeep') {
    // a flat windscreen, a roof rack, the spare wheel on the back
    c.fillRect(hl * 0.12, -hw * 0.78, hl * 0.16, W * 0.78);
    c.fillStyle = 'rgba(0,0,0,.35)';
    for (const k of [-0.62, -0.38, -0.14]) c.fillRect(hl * k, -hw * 0.74, 2, W * 0.74);
    c.fillStyle = '#16161c';
    c.beginPath();
    c.arc(-hl - W * 0.04, 0, W * 0.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#6b7280';
    c.beginPath();
    c.arc(-hl - W * 0.04, 0, W * 0.08, 0, Math.PI * 2);
    c.fill();
    return;
  }
  // a curved windscreen at the front
  c.beginPath();
  c.moveTo(hl * 0.1, -hw * 0.78);
  c.quadraticCurveTo(hl * 0.66, 0, hl * 0.1, hw * 0.78);
  c.lineTo(-hl * 0.04, hw * 0.68);
  c.lineTo(-hl * 0.04, -hw * 0.68);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.28)';
  c.fillRect(hl * 0.18, -hw * 0.5, hl * 0.06, hw * 0.5);
  c.fillStyle = GLASS;
  // the rear window: at the very back on a hatchback, before the boot on a sedan
  if (body === 'hatch') rr(c, -hl * 0.94, -hw * 0.6, hl * 0.2, W * 0.6, 3);
  else rr(c, -hl * 0.64, -hw * 0.6, hl * 0.18, W * 0.6, 3);
  c.fill();
  if (body === 'sedan') {
    c.strokeStyle = 'rgba(0,0,0,.3)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-hl * 0.74, -hw * 0.7);
    c.lineTo(-hl * 0.74, hw * 0.7);
    c.stroke();
  }
}

/** a five-pointed star */
function star(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
  c.fill();
  c.stroke();
}

/** stickers under the windows: racing stripes or flames */
function sticker(c: Ctx, decal: string, L: number, W: number) {
  const hl = L / 2;
  const hw = W / 2;
  c.lineWidth = 1;
  c.strokeStyle = EDGE;
  if (decal === 'stripes') {
    c.fillStyle = 'rgba(255,255,255,.92)';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.rect(-hl + 2, s * W * 0.12 - W * 0.05, L - 4, W * 0.1);
      c.fill();
      c.stroke();
    }
  } else if (decal === 'flames') {
    c.fillStyle = '#ffc531';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(hl * 0.9, s * hw * 0.12);
      c.quadraticCurveTo(hl * 0.62, s * hw * 0.92, hl * 0.12, s * hw * 0.74);
      c.lineTo(hl * 0.34, s * hw * 0.54);
      c.quadraticCurveTo(hl * 0.02, s * hw * 0.8, -hl * 0.3, s * hw * 0.86);
      c.lineTo(-hl * 0.02, s * hw * 0.44);
      c.quadraticCurveTo(hl * 0.42, s * hw * 0.3, hl * 0.9, s * hw * 0.12);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
}

/** a little race car centred on the origin, L long and W wide, in its seat colour with its owner's design */
export function car(c: Ctx, L: number, W: number, color: string, o: CarLook) {
  const hl = L / 2;
  const hw = W / 2;
  const body = o.body ?? 'hatch';
  const decal = o.decal ?? 'plain';
  if (o.flame) flame(c, -hl, W, o.flame, o.t);
  if (!o.ghost) {
    c.save();
    c.translate(3, W * 0.16);
    hull(c, body, L, W);
    c.fillStyle = 'rgba(0,0,0,.32)';
    c.fill();
    c.restore();
  }
  // wheels poking out at the sides: big on the jeep, low on the sports car
  c.fillStyle = '#14141a';
  const ww = L * (body === 'jeep' ? 0.22 : 0.2);
  const wh = W * (body === 'jeep' ? 0.27 : body === 'sports' ? 0.16 : 0.2);
  for (const x of [-hl + L * 0.13, hl - L * 0.34]) {
    rr(c, x, -hw - wh * 0.3, ww, wh, wh * 0.45);
    c.fill();
    rr(c, x, hw - wh * 0.7, ww, wh, wh * 0.45);
    c.fill();
  }
  const g = c.createLinearGradient(0, -hw, 0, hw);
  g.addColorStop(0, shade(color, 0.38));
  g.addColorStop(0.5, color);
  g.addColorStop(1, shade(color, -0.38));
  c.fillStyle = g;
  hull(c, body, L, W);
  c.fill();
  c.lineWidth = o.ghost ? 1.6 : 1.2;
  c.strokeStyle = o.ghost ? 'rgba(255,255,255,.95)' : 'rgba(0,0,0,.5)';
  if (o.ghost) c.setLineDash([5, 3]);
  c.stroke();
  c.setLineDash([]);
  roof(c, body, L, W, color);
  sticker(c, decal, L, W);
  glass(c, body, L, W);
  if (decal === 'stars') {
    c.fillStyle = '#fff';
    c.strokeStyle = EDGE;
    c.lineWidth = 1;
    star(c, hl * 0.68, 0, W * 0.16);
    star(c, -hl * 0.5, -hw * 0.52, W * 0.1);
    star(c, -hl * 0.5, hw * 0.52, W * 0.1);
  }
  // headlights and tail lights
  c.fillStyle = '#fff7c2';
  rr(c, hl - L * 0.07, -hw * 0.86, L * 0.06, W * 0.22, 2);
  c.fill();
  rr(c, hl - L * 0.07, hw * 0.86 - W * 0.22, L * 0.06, W * 0.22, 2);
  c.fill();
  c.fillStyle = '#ff3d3d';
  c.fillRect(-hl + 1, -hw * 0.8, L * 0.035, W * 0.2);
  c.fillRect(-hl + 1, hw * 0.8 - W * 0.2, L * 0.035, W * 0.2);
  if (o.initial) {
    c.fillStyle = '#fff';
    c.font = `900 ${Math.max(9, Math.round(W * 0.42))}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(0,0,0,.45)';
    c.strokeText(o.initial, -hl * 0.28, 1);
    c.fillText(o.initial, -hl * 0.28, 1);
  }
}

/** a flickering nitro flame behind a car's tail at x */
function flame(c: Ctx, x: number, W: number, k: number, t: number) {
  const len = W * (1.1 + 0.35 * Math.sin(t * 47) + 0.2 * Math.sin(t * 83)) * k;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [s, col] of [
    [1, 'rgba(255,90,30,.75)'],
    [0.7, 'rgba(255,200,60,.85)'],
    [0.4, 'rgba(150,220,255,.95)'],
  ] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x + 2, -W * 0.3 * s);
    c.quadraticCurveTo(x - len * s * 0.6, -W * 0.22 * s, x - len * s, 0);
    c.quadraticCurveTo(x - len * s * 0.6, W * 0.22 * s, x + 2, W * 0.3 * s);
    c.closePath();
    c.fill();
  }
  c.restore();
}
