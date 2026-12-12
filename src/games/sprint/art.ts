// Sadak Sprint canvas drawings, seen from above and facing right: cones, oil, potholes, power cans and bushes (no images; cars in carArt.ts)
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
