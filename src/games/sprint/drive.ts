// Sadak Sprint on this phone: my car stepped locally from my own inputs and checked against the server's replay, the others as ghosts eased between views
import { sprintCar, sprintStep, type SprintCar, type SprintCarView, type SprintInput, type SprintItem, type SprintItemKind } from '../../types';
import { ahead, fromView, sameCar } from './lib';

/** steps of my own history kept for checks (12 s) */
const KEEP = 240;
/** a view seen this soon after an input's answer may still be from before it (ms) */
const ACK_SLACK = 250;

export type HitKind = Exclude<SprintItemKind, 'nitro'>;

export interface DriveEvents {
  hit(kind: HitKind, item: number): void;
  can(item: number): void;
  finish(tick: number): void;
}

export type Send = (i: SprintInput) => Promise<boolean>;

export class Driver {
  /** my control changes, by step */
  inputs: SprintInput[] = [];
  car: SprintCar;
  /** my state at each recent step, oldest first, one per step */
  hist: SprintCar[];
  /** inputs sent lately, with when the server answered (null: not yet) */
  sent: { id: number; tick: number; ackedAt: number | null }[] = [];
  /** a drawn offset left by a correction, fading out */
  od = 0;
  ox = 0;
  /** the last thing my car ran into, for the shake and wobble */
  hit: { kind: HitKind; at: number } | null = null;
  /** road items my car took or knocked (by index), with when */
  took = new Map<number, number>();
  private seq = 0;

  constructor(
    readonly items: readonly SprintItem[],
    readonly length: number,
    /** my grid lane (sv.start): kept until my first input, like the server's replay */
    readonly start = 1,
  ) {
    this.car = sprintCar(start);
    this.hist = [sprintCar(start)];
  }

  /** the controls wanted now: the last input, else the start's */
  wanted(): { lane: number; boost: boolean } {
    const l = this.inputs[this.inputs.length - 1];
    return { lane: l?.lane ?? this.start, boost: l?.boost ?? false };
  }

  /** the input in force at a step (searched from the newest) */
  private ctl(tick: number): SprintInput | null {
    for (let i = this.inputs.length - 1; i >= 0; i--) if (this.inputs[i].tick <= tick) return this.inputs[i];
    return null;
  }

  private step(ev?: DriveEvents) {
    const c = this.car;
    const k = this.ctl(c.tick);
    const from = c.next;
    const hits = c.hits;
    const cans = c.cans;
    const fin = c.finish;
    sprintStep(this.items, this.length, c, k?.lane ?? this.start, k?.boost ?? false);
    this.hist.push({ ...c });
    if (this.hist.length > KEEP) this.hist.splice(0, this.hist.length - KEEP);
    if (!ev) return;
    if (c.hits > hits || c.cans > cans) {
      // the same lane rule as sprintStep: the lane the car sits in now
      const on = Math.floor((c.x + 50) / 100);
      for (let i = from; i < c.next; i++) {
        const it = this.items[i];
        if (it.lane !== on) continue;
        this.took.set(i, performance.now());
        if (it.kind === 'nitro') ev.can(i);
        else {
          this.hit = { kind: it.kind, at: performance.now() };
          ev.hit(it.kind, i);
        }
      }
    }
    if (fin === null && c.finish !== null) ev.finish(c.finish);
  }

  /** step on to `to` (the race step now) */
  advance(to: number, ev?: DriveEvents) {
    let n = 0;
    while (this.car.tick < to && n++ < 8000) this.step(ev);
  }

  /** my state at step `tick`, if still kept */
  at(tick: number): SprintCar | null {
    const i = tick - this.hist[0].tick;
    return i >= 0 && i < this.hist.length ? this.hist[i] : null;
  }

  /** start again from `base` (a kept step) and re-run my inputs up to where I was; the drawn car eases over */
  private rebase(base: SprintCar) {
    const to = this.car.tick;
    const old = this.car;
    this.hist = [...this.hist.filter((h) => h.tick < base.tick), { ...base }];
    this.car = { ...base };
    this.advance(to);
    const jump = Math.abs(old.d - this.car.d) + Math.abs(old.x - this.car.x);
    if (jump < 3000) {
      this.od += old.d - this.car.d;
      this.ox += old.x - this.car.x;
    } else {
      this.od = 0;
      this.ox = 0;
    }
  }

  /** the server's replay of my car (a view seen at `seenAt`): if it differs from mine at that step, take it and re-run my inputs after it; false = keep the view for a later frame */
  check(sc: SprintCarView, seenAt: number, send: Send): boolean {
    const s = sc.tick;
    if (s > this.car.tick) return false;
    // it may have been made before the server had an input of mine dated up to then
    if (this.sent.some((p) => p.tick <= s && (p.ackedAt === null || p.ackedAt > seenAt - ACK_SLACK))) return true;
    const mine = this.at(s);
    if (!mine || sameCar(mine, sc)) return true;
    // joined mid-race: carry on with the server's lane, and tell it so
    if (!this.inputs.length && s > 0) this.input(s, sc.lane, false, send);
    this.rebase(fromView(this.items, sc));
    return true;
  }

  /** a control change from step `tick` (now): kept, and sent */
  input(tick: number, lane: number, boost: boolean, send: Send) {
    const i: SprintInput = { tick, lane, boost };
    const last = this.inputs[this.inputs.length - 1];
    if (last && last.tick === tick) this.inputs[this.inputs.length - 1] = i;
    else this.inputs.push(i);
    const id = ++this.seq;
    const now = performance.now();
    this.sent = this.sent.filter((p) => p.ackedAt === null || p.ackedAt > now - 2000);
    const rec = { id, tick, ackedAt: null as number | null };
    this.sent.push(rec);
    void send(i).then((ok) => {
      rec.ackedAt = performance.now();
      if (!ok) this.drop(i);
    });
  }

  /** the server refused an input: forget it and re-run from its step */
  private drop(i: SprintInput) {
    const k = this.inputs.indexOf(i);
    if (k < 0) return;
    this.inputs.splice(k, 1);
    const base = this.at(i.tick);
    if (base) this.rebase({ ...base });
  }

  /** where to draw my car, `frac` of a step after the current one */
  drawn(frac: number): { d: number; x: number } {
    const p = ahead(this.car, Math.max(0, Math.min(1, frac)));
    return { d: p.d + this.od, x: p.x + this.ox };
  }

  /** fade any correction out (dt in seconds) */
  ease(dt: number) {
    const k = Math.exp(-dt / 0.15);
    this.od = Math.abs(this.od) < 1 ? 0 : this.od * k;
    this.ox = Math.abs(this.ox) < 0.5 ? 0 : this.ox * k;
  }
}

interface GhostState {
  base: SprintCarView;
  od: number;
  ox: number;
  hitAt: number;
}

/** the other cars: each server view moved on by its speed to now, a jump on new data fading out */
export class Ghosts {
  map = new Map<string, GhostState>();

  update(cars: Record<string, SprintCarView>, skip: string, tf: number) {
    for (const [id, c] of Object.entries(cars)) {
      if (id === skip) continue;
      const g = this.map.get(id);
      if (!g) {
        this.map.set(id, { base: c, od: 0, ox: 0, hitAt: -1e9 });
        continue;
      }
      if (c.tick < g.base.tick) continue;
      const was = this.pos(id, tf)!;
      const raw = ahead(c, tf - c.tick);
      if (c.hits > g.base.hits) g.hitAt = performance.now();
      g.base = c;
      const dd = was.d - raw.d;
      const dx = was.x - raw.x;
      const near = Math.abs(dd) < 4000;
      g.od = near ? dd : 0;
      g.ox = near ? dx : 0;
    }
  }

  pos(id: string, tf: number): { d: number; x: number; c: SprintCarView; hitAt: number } | null {
    const g = this.map.get(id);
    if (!g) return null;
    const p = ahead(g.base, tf - g.base.tick);
    return { d: p.d + g.od, x: p.x + g.ox, c: g.base, hitAt: g.hitAt };
  }

  ease(dt: number) {
    const k = Math.exp(-dt / 0.25);
    for (const g of this.map.values()) {
      g.od *= k;
      g.ox *= k;
    }
  }
}
