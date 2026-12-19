// Coin sounds for the mind games, made with Web Audio: a pick, clinks, a slide, a split, a hop down a step, the win
import { audio, noise, tone } from '../turnkit/audio';

/** one bright metal clink */
function clink(c: AudioContext, at: number, pitch = 1) {
  tone(c, 2350 * pitch, at, 0.09, 'triangle', 0.05, 2100 * pitch, 0.004);
  tone(c, 3520 * pitch, at + 0.004, 0.07, 'sine', 0.025, undefined, 0.003);
  noise(c, at, 0.03, 0.08, 'highpass', 5200);
}

export const mindSfx = {
  /** a pile or coin picked: a soft tick */
  pick() {
    const c = audio();
    if (c) tone(c, 1250, 0, 0.05, 'sine', 0.04, 1500, 0.004);
  },
  /** coins taken: a clink per coin (up to five), then a short slide */
  take(n: number) {
    const c = audio();
    if (!c) return;
    const k = Math.min(5, Math.max(1, n));
    for (let i = 0; i < k; i++) clink(c, i * 0.065, 1 - i * 0.04);
    noise(c, k * 0.065, 0.18, 0.1, 'bandpass', 2400, 900);
  },
  /** a pile parts in two: a snap and two clinks */
  split() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.06, 0.2, 'bandpass', 3000, 1200);
    clink(c, 0.06, 0.92);
    clink(c, 0.14, 1.06);
  },
  /** coins step down a stair: a hop and a clink per coin (up to four) */
  step(n: number) {
    const c = audio();
    if (!c) return;
    const k = Math.min(4, Math.max(1, n));
    for (let i = 0; i < k; i++) {
      tone(c, 420 - i * 30, i * 0.09, 0.08, 'sine', 0.05, 260, 0.005);
      clink(c, i * 0.09 + 0.05, 0.95 - i * 0.05);
    }
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 190, 0, 0.13, 'sine', 0.06, 140);
  },
  /** knockout: someone is out, a falling pair of notes */
  out() {
    const c = audio();
    if (!c) return;
    tone(c, 520, 0, 0.16, 'triangle', 0.05, 390);
    tone(c, 330, 0.15, 0.24, 'triangle', 0.05, 220);
  },
  /** knockout: a fresh deal, a quick shuffle of clinks */
  deal() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.14, 0.08, 'bandpass', 2600, 1400);
    for (let i = 0; i < 3; i++) clink(c, 0.08 + i * 0.07, 0.9 + i * 0.06);
  },
  /** the last move of the game: a rising run with a ring */
  win() {
    const c = audio();
    if (!c) return;
    [659, 784, 988, 1319].forEach((f, i) => tone(c, f, i * 0.08, 0.24, 'triangle', 0.06));
    clink(c, 0.34, 1.1);
  },
};
