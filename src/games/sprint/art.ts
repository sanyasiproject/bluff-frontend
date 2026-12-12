// Sadak Sprint canvas drawings, seen from above and facing right: cars, cones, oil, potholes, power cans, bushes and flags (no images)
import type { SprintPower } from '../../types';

type Ctx = CanvasRenderingContext2D;

/** a rounded rectangle path */
export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

const hex = (s: string): [number, number, number] => {
  const h = s.replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
};

/** a colour lighter (k > 0, towards white) or darker (k < 0, towards black) */
export function shade(s: string, k: number): string {
  const [r, g, b] = hex(s);
  const m = (v: number) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

export const alpha = (s: string, a: number): string => {
  const [r, g, b] = hex(s);
  return `rgba(${r},${g},${b},${a})`;
};

export interface CarLook {
  ghost?: boolean;
  /** flame strength: 1 on nitro, a bit more on turbo */
  flame?: number;
  initial?: string;
  /** seconds, for the flicker */
  t: number;
}

/** a little race car centred on the origin, L long and W wide */
export function car(c: Ctx, L: number, W: number, color: string, o: CarLook) {
  const hl = L / 2;
  const hw = W / 2;
  if (o.flame) flame(c, -hl, W, o.flame, o.t);
  if (!o.ghost) {
    c.fillStyle = 'rgba(0,0,0,.32)';
    rr(c, -hl + 3, -hw + W * 0.16, L, W, W * 0.38);
    c.fill();
  }
  // wheels poking out at the sides
  c.fillStyle = '#14141a';
  const ww = L * 0.2;
  const wh = W * 0.2;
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
  rr(c, -hl, -hw, L, W, W * 0.4);
  c.fill();
  c.lineWidth = o.ghost ? 1.6 : 1.2;
  c.strokeStyle = o.ghost ? 'rgba(255,255,255,.95)' : 'rgba(0,0,0,.5)';
  if (o.ghost) c.setLineDash([5, 3]);
  c.stroke();
  c.setLineDash([]);
  // racing stripe
  c.fillStyle = 'rgba(255,255,255,.3)';
  c.fillRect(-hl + 3, -W * 0.08, L - 6, W * 0.16);
  // windscreen at the front, rear window, roof between
  c.fillStyle = '#1a2333';
  c.beginPath();
  c.moveTo(hl * 0.1, -hw * 0.78);
  c.quadraticCurveTo(hl * 0.66, 0, hl * 0.1, hw * 0.78);
  c.lineTo(-hl * 0.06, hw * 0.68);
  c.lineTo(-hl * 0.06, -hw * 0.68);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.28)';
  c.fillRect(hl * 0.18, -hw * 0.5, hl * 0.06, hw * 0.5);
  c.fillStyle = shade(color, 0.12);
  rr(c, -hl * 0.52, -hw * 0.64, hl * 0.48, W * 0.64, W * 0.16);
  c.fill();
  c.fillStyle = '#1a2333';
  rr(c, -hl * 0.76, -hw * 0.6, hl * 0.2, W * 0.6, 3);
  c.fill();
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

/** a traffic cone from above, s across */
export function cone(c: Ctx, s: number) {
  const r = s / 2;
  c.fillStyle = 'rgba(0,0,0,.3)';
  c.beginPath();
  c.arc(2, 3, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#c43d00';
  rr(c, -r, -r, s, s, s * 0.18);
  c.fill();
  c.fillStyle = '#ff6d00';
  c.beginPath();
  c.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = s * 0.12;
  c.beginPath();
  c.arc(0, 0, r * 0.52, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = '#ffab40';
  c.beginPath();
  c.arc(-r * 0.08, -r * 0.08, r * 0.22, 0, Math.PI * 2);
  c.fill();
}

/** an oil patch: a glossy black blob with a rainbow sheen */
export function oil(c: Ctx, w: number, h: number) {
  c.fillStyle = 'rgba(8,8,12,.92)';
  for (const [x, y, rx, ry] of [
    [0, 0, 0.5, 0.42],
    [-0.28, 0.12, 0.26, 0.3],
    [0.3, -0.1, 0.24, 0.28],
    [0.1, 0.3, 0.2, 0.2],
  ]) {
    c.beginPath();
    c.ellipse(x * w, y * h, rx * w, ry * h, 0, 0, Math.PI * 2);
    c.fill();
  }
  const g = c.createLinearGradient(-w * 0.3, -h * 0.3, w * 0.3, h * 0.2);
  g.addColorStop(0, 'rgba(140,90,255,.45)');
  g.addColorStop(0.5, 'rgba(0,230,200,.35)');
  g.addColorStop(1, 'rgba(255,220,0,.3)');
  c.strokeStyle = g;
  c.lineWidth = Math.max(2, h * 0.08);
  c.beginPath();
  c.ellipse(-w * 0.05, -h * 0.06, w * 0.26, h * 0.2, -0.3, Math.PI * 1.05, Math.PI * 1.85);
  c.stroke();
}

/** a pothole: a dark broken dip with a pale rim and cracks */
export function pit(c: Ctx, w: number, h: number) {
  const g = c.createRadialGradient(0, h * 0.06, 1, 0, 0, w * 0.5);
  g.addColorStop(0, '#0c0805');
  g.addColorStop(0.7, '#2a1f16');
  g.addColorStop(1, '#4a3b2e');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-w * 0.5, 0);
  c.quadraticCurveTo(-w * 0.45, -h * 0.5, 0, -h * 0.44);
  c.quadraticCurveTo(w * 0.5, -h * 0.5, w * 0.48, h * 0.04);
  c.quadraticCurveTo(w * 0.4, h * 0.5, -w * 0.06, h * 0.46);
  c.quadraticCurveTo(-w * 0.52, h * 0.42, -w * 0.5, 0);
  c.fill();
  c.strokeStyle = 'rgba(190,170,150,.55)';
  c.lineWidth = 1.5;
  c.stroke();
  c.beginPath();
  c.moveTo(w * 0.46, -h * 0.1);
  c.lineTo(w * 0.66, -h * 0.26);
  c.moveTo(-w * 0.48, h * 0.12);
  c.lineTo(-w * 0.68, h * 0.3);
  c.moveTo(0, -h * 0.44);
  c.lineTo(w * 0.06, -h * 0.62);
  c.stroke();
}

/** each power can's look: its icon, token colour and glow (r,g,b) */
const POWER: Record<SprintPower, { icon: string; col: string; glow: string }> = {
  nitro: { icon: '⛽', col: '#1565c0', glow: '64,196,255' },
  shield: { icon: '🛡️', col: '#00796b', glow: '100,255,218' },
  jump: { icon: '🦘', col: '#7b1fa2', glow: '234,128,252' },
  turbo: { icon: '🚀', col: '#d84315', glow: '255,171,64' },
};
const tokens = new Map<string, HTMLCanvasElement>();

/** a power token drawn once per size (3× for sharp screens): a round coin in its colour, white rim, its emoji */
function token(kind: SprintPower, s: number): HTMLCanvasElement {
  const k = 3;
  const pad = 3;
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.ceil((s + pad * 2) * k);
  const c = cv.getContext('2d')!;
  c.scale(k, k);
  c.translate(s / 2 + pad, s / 2 + pad);
  const p = POWER[kind];
  const r = s / 2;
  c.fillStyle = 'rgba(0,0,0,.35)';
  c.beginPath();
  c.arc(1.5, 2, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  const g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, shade(p.col, 0.35));
  g.addColorStop(1, p.col);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  c.fill();
  c.font = `${Math.round(r * 1.05)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(p.icon, 0, r * 0.06);
  return cv;
}

/** a power can on the road, s across, with a soft pulsing glow in its colour */
export function power(c: Ctx, kind: SprintPower, s: number, t: number, glow = true) {
  if (glow) {
    const p = 0.75 + 0.25 * Math.sin(t * 6);
    const g = c.createRadialGradient(0, 0, s * 0.1, 0, 0, s);
    g.addColorStop(0, `rgba(${POWER[kind].glow},${0.75 * p})`);
    g.addColorStop(1, `rgba(${POWER[kind].glow},0)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, s, 0, Math.PI * 2);
    c.fill();
  }
  const px = Math.max(8, Math.round(s));
  const key = `${kind}:${px}`;
  let img = tokens.get(key);
  if (!img) {
    if (tokens.size > 32) tokens.clear();
    img = token(kind, px);
    tokens.set(key, img);
  }
  const full = px + 6;
  c.drawImage(img, -full / 2, -full / 2, full, full);
}

/** a round roadside bush, r across */
export function bush(c: Ctx, r: number, tone: number) {
  c.fillStyle = 'rgba(0,0,0,.22)';
  c.beginPath();
  c.arc(r * 0.18, r * 0.22, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = tone ? '#2e7d32' : '#388e3c';
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = tone ? '#43a047' : '#66bb6a';
  c.beginPath();
  c.arc(-r * 0.3, -r * 0.28, r * 0.55, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.beginPath();
  c.arc(-r * 0.42, -r * 0.4, r * 0.2, 0, Math.PI * 2);
  c.fill();
}
