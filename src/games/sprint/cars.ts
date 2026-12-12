// Sadak Sprint's cars on the bent road: each turned with the road, nudged off a car it would sit right on (drawing only), its live place on a round badge
import { alpha, car } from './art';
import type { Bent, Geo, Look, PaintMem } from './paint';
import type { Frame, Racer } from './useRace';

type Ctx = CanvasRenderingContext2D;

/** where a car is drawn: centre on screen (the nudge it's heading for, and the eased one) and the road's angle there */
interface Spot {
  r: Racer;
  x: number;
  y: number;
  drawY: number;
  turn: number;
}

/** every car, me last on top; one within about a car length of another in the same lane is drawn a little to the side */
export function drawCars(c: Ctx, g: Geo, f: Frame, look: Look, b: Bent, mem: PaintMem, dt: number, now: number) {
  const gap = g.carW * 0.9;
  const edge = g.laneH * 1.5 - g.carW * 0.5;
  const spots: Spot[] = [];
  const clear = (x: number, y: number, reach: number) => spots.every((o) => Math.abs(o.x - x) >= g.carL * reach || Math.abs(o.y - y) >= gap * 0.95);
  // me first: my own car never moves for another
  for (const r of f.me ? [f.me, ...f.cars] : f.cars) {
    const x = b.sx(r.d) - g.carL / 2;
    const at = r.d - g.carL / 2 / g.scale;
    // across the road from its middle
    const off = (r.x / 100 - 1) * g.laneH;
    const y = g.top + g.laneH * 1.5 + off + b.yo(at);
    const turn = Math.atan(b.slope(at));
    if (r.id === look.meId) {
      spots.push({ r, x, y, drawY: y, turn });
      continue;
    }
    const was = mem.nudge.get(r.id);
    // a nudged car stays nudged a little longer, so it doesn't flicker
    const reach = was?.want ? 1.1 : 0.9;
    // the bottom lane moves up first, the others down
    const dir = r.x > 150 ? -1 : 1;
    const want = [0, dir, -dir, 2 * dir, -2 * dir].map((k) => k * gap).find((k) => Math.abs(off + k) <= edge && clear(x, y + k, reach)) ?? 0;
    const eased = was ? was.now + (want - was.now) * (1 - Math.exp(-dt / 0.12)) : want;
    mem.nudge.set(r.id, { now: eased, want });
    spots.push({ r, x, y: y + want, drawY: y + eased, turn });
  }
  const order = spots.filter((s) => s.r.id !== look.meId).sort((p, q) => p.r.d - q.r.d);
  const mine = spots.find((s) => s.r.id === look.meId);
  if (mine) order.push(mine);
  for (const s of order) drawOne(c, g, s, look, now);
  // the badges last, so no car covers another's number
  for (const s of order) if (s.x > -g.carL && s.x < g.w + g.carL && f.rank[s.r.id]) badge(c, g, s.x, s.drawY, f.rank[s.r.id], look.colorOf(s.r.id), s.r.id === look.meId);
}

/** one car: turned with the road, a wobble after a hit (a full spin on oil), see-through for ghosts */
function drawOne(c: Ctx, g: Geo, s: Spot, look: Look, now: number) {
  const { r, x, drawY: y } = s;
  if (x < -g.carL * 2 || x > g.w + g.carL * 2) return;
  const col = look.colorOf(r.id);
  const me = r.id === look.meId;
  const since = now - r.hitAt;
  let ang = 0;
  if (look.reduced) ang = r.spin > 0 ? 0.15 : 0;
  else if (r.hitKind === 'oil' && since < 1000) ang = (1 - (1 - since / 1000) ** 2) * Math.PI * 2;
  else if (since < 420) ang = Math.sin(since * 0.045) * 0.32 * (1 - since / 420);
  else if (r.ghost && r.spin > 0) ang = Math.sin(now * 0.02) * 0.25;
  c.save();
  c.translate(x, y);
  c.rotate(s.turn);
  if (me) {
    c.fillStyle = alpha(col, 0.35);
    c.beginPath();
    c.ellipse(0, 0, g.carL * 0.66, g.carW * 0.95, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.rotate(ang);
  if (r.ghost) c.globalAlpha = 0.45;
  car(c, g.carL, g.carW, col, { ghost: r.ghost, flame: r.boost ? 1 : 0, t: now / 1000 + r.id.length });
  c.restore();
  // a little burst over a ghost that hit something
  if (!me && since < 450) {
    const k = since / 450;
    c.save();
    c.translate(x + g.carL * 0.4, y - g.carW * 0.4);
    c.scale(0.6 + k * 0.6, 0.6 + k * 0.6);
    c.globalAlpha = 1 - k;
    c.fillStyle = '#ffd740';
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rr2 = i % 2 ? g.carW * 0.25 : g.carW * 0.6;
      c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
    }
    c.fill();
    c.restore();
  }
}

/** the car's live place on a round badge in its colour, upright on its roof; mine bigger with a gold ring */
function badge(c: Ctx, g: Geo, x: number, y: number, n: number, col: string, me: boolean) {
  const rad = Math.max(8, Math.min(me ? 17 : 14, g.carW * (me ? 0.42 : 0.34)));
  const ring = me ? 3.5 : 2;
  c.fillStyle = 'rgba(10,6,30,.6)';
  c.beginPath();
  c.arc(x, y, rad + ring + 1.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = me ? '#ffc531' : '#fff';
  c.beginPath();
  c.arc(x, y, rad + ring, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, rad, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#14102a';
  c.font = `900 ${Math.round(rad * 1.35)}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(n), x, y + rad * 0.08);
}
