// Sadak Sprint's cars on the straight road, each in its seat colour with its owner's design (carArt.ts): each nudged off a car it would sit right on (drawing only), its powers shown (a shield bubble whose rim runs down, lifted on a jump, turbo flames), its live place on a small badge
import { alpha } from './art';
import { car } from './carArt';
import type { Geo, Look, PaintMem } from './paint';
import type { Frame, Racer } from './useRace';

type Ctx = CanvasRenderingContext2D;

/** where a car is drawn: centre on screen (the nudge it's heading for, and the eased one) and how high it is (Jump) */
interface Spot {
  r: Racer;
  x: number;
  y: number;
  drawY: number;
  lift: number;
}

/** every car, me last on top; one within about a car length of another in the same lane is drawn a little to the side */
export function drawCars(c: Ctx, g: Geo, f: Frame, look: Look, sx: (r: number) => number, mem: PaintMem, dt: number, now: number) {
  const gap = g.carW * 0.9;
  const edge = g.laneH * 1.5 - g.carW * 0.5;
  const spots: Spot[] = [];
  const clear = (x: number, y: number, reach: number) => spots.every((o) => Math.abs(o.x - x) >= g.carL * reach || Math.abs(o.y - y) >= gap * 0.95);
  // me first: my own car never moves for another
  for (const r of f.me ? [f.me, ...f.cars] : f.cars) {
    const x = sx(r.d) - g.carL / 2;
    // across the road from its middle
    const off = (r.x / 100 - 1) * g.laneH;
    const y = g.top + g.laneH * 1.5 + off;
    const lift = look.reduced ? 0 : r.air * g.laneH * 0.3;
    if (r.id === look.meId) {
      spots.push({ r, x, y, drawY: y, lift });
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
    spots.push({ r, x, y: y + want, drawY: y + eased, lift });
  }
  // cars in the air go over the ones on the road
  const order = spots.filter((s) => s.r.id !== look.meId).sort((p, q) => (p.r.air > 0 ? 1 : 0) - (q.r.air > 0 ? 1 : 0) || p.r.d - q.r.d);
  const mine = spots.find((s) => s.r.id === look.meId);
  if (mine) order.push(mine);
  for (const s of order) drawOne(c, g, s, look, now);
  // the badges last, so no car covers another's number
  for (const s of order) if (s.x > -g.carL && s.x < g.w + g.carL && f.rank[s.r.id]) badge(c, g, s.x, s.drawY - s.lift, f.rank[s.r.id], look.colorOf(s.r.id), s.r.id === look.meId);
}

/** one car: a wobble after a hit (a full spin on oil), see-through for ghosts, lifted with its shadow left on the road on a jump */
function drawOne(c: Ctx, g: Geo, s: Spot, look: Look, now: number) {
  const { r, x, drawY: y, lift } = s;
  if (x < -g.carL * 2 || x > g.w + g.carL * 2) return;
  const col = look.colorOf(r.id);
  const me = r.id === look.meId;
  const since = now - r.hitAt;
  const t = now / 1000 + r.id.length;
  let ang = 0;
  if (look.reduced) ang = r.spin > 0 ? 0.15 : 0;
  else if (r.hitKind === 'oil' && since < 1000) ang = (1 - (1 - since / 1000) ** 2) * Math.PI * 2;
  else if (since < 420) ang = Math.sin(since * 0.045) * 0.32 * (1 - since / 420);
  else if (r.ghost && r.spin > 0) ang = Math.sin(now * 0.02) * 0.25;
  // in the air: a shadow on the road, the car up and a little bigger
  if (r.air > 0) {
    c.save();
    c.globalAlpha = (r.ghost ? 0.2 : 0.38) * (1 - r.air * 0.4);
    c.fillStyle = '#000';
    c.beginPath();
    c.ellipse(x + lift * 0.3, y + 2, g.carL * (0.5 - r.air * 0.1), g.carW * (0.5 - r.air * 0.1), 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.save();
  c.translate(x, y - lift);
  if (r.air > 0) c.scale(1 + r.air * 0.22, 1 + r.air * 0.22);
  if (me && r.air === 0) {
    c.fillStyle = alpha(col, 0.35);
    c.beginPath();
    c.ellipse(0, 0, g.carL * 0.66, g.carW * 0.95, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (r.turbo && !look.reduced) streaks(c, g.carL, g.carW, t, r.ghost ? 0.5 : 1);
  c.save();
  c.rotate(ang);
  if (r.ghost) c.globalAlpha = 0.45;
  const lk = look.lookOf(r.id);
  car(c, g.carL, g.carW, col, { ghost: r.ghost, flame: r.turbo ? 1.35 : r.boost ? 1 : 0, t, body: lk.car, decal: lk.decal });
  c.restore();
  if (r.shield > 0) bubble(c, g.carL, g.carW, t, r.ghost ? 0.5 : 1, r.shield);
  c.restore();
  // a little burst over a ghost that hit something
  if (!me && since < 450) {
    const k = since / 450;
    c.save();
    c.translate(x + g.carL * 0.4, y - lift - g.carW * 0.4);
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

/** a shield: a see-through cyan bubble round the car; its bright rim is the time left (`left` 0..1) and it blinks in the last quarter */
function bubble(c: Ctx, L: number, W: number, t: number, k: number, left: number) {
  const rx = L * 0.66;
  const ry = W * 1.05;
  if (left < 0.25) k *= 0.55 + 0.45 * Math.sin(t * 22);
  const g = c.createRadialGradient(0, 0, ry * 0.3, 0, 0, rx);
  g.addColorStop(0, 'rgba(100,255,218,0)');
  g.addColorStop(1, `rgba(100,255,218,${0.3 * k})`);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = `rgba(167,255,235,${0.3 * k})`;
  c.stroke();
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.strokeStyle = `rgba(167,255,235,${(0.75 + 0.25 * Math.sin(t * 8)) * k})`;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
  c.stroke();
  c.strokeStyle = `rgba(255,255,255,${0.7 * k})`;
  c.beginPath();
  c.ellipse(0, 0, rx * 0.8, ry * 0.78, 0, Math.PI * 1.15, Math.PI * 1.45);
  c.stroke();
}

/** turbo: hot streaks trailing behind the car */
function streaks(c: Ctx, L: number, W: number, t: number, k: number) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const ph = (t * 3.2 + i * 0.37) % 1;
    const len = L * (0.45 + ((i * 7) % 5) * 0.08);
    c.fillStyle = `rgba(255,${150 + i * 20},60,${0.55 * (1 - ph) * k})`;
    c.fillRect(-L / 2 - len - ph * L * 0.5, (i / 4 - 0.5) * W * 0.9 - 1, len, 2.5);
  }
  c.restore();
}

/** the car's live place on a small round badge in its colour, on its roof; mine with a gold ring */
function badge(c: Ctx, g: Geo, x: number, y: number, n: number, col: string, me: boolean) {
  const rad = Math.max(7, Math.min(me ? 13 : 11, g.carW * (me ? 0.3 : 0.26)));
  const ring = me ? 2.5 : 1.5;
  c.fillStyle = 'rgba(10,6,30,.55)';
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
