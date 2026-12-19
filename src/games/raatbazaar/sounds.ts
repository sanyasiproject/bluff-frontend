// Raat Bazaar sounds made with Web Audio: an order, Done, footsteps, a stall opening, a split, a new market, the clock
import { audio, noise, tone } from '../turnkit/audio';

export const raatSfx = {
  /** an order set: a soft tap */
  order() {
    const c = audio();
    if (c) tone(c, 660, 0, 0.08, 'triangle', 0.04, 760);
  },
  /** Done this minute: a latch */
  lock() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.22, 'bandpass', 1800);
    tone(c, 523, 0.03, 0.14, 'triangle', 0.05);
  },
  /** runners walk a lane: soft steps */
  step() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.04, 0.12, 'lowpass', 700, 300);
    noise(c, 0.12, 0.04, 0.1, 'lowpass', 650, 300);
  },
  /** a stall opens: coins in a tin */
  open(big = false) {
    const c = audio();
    if (!c) return;
    (big ? [784, 1047, 1319] : [880, 1175]).forEach((f, i) => tone(c, f, i * 0.07, 0.16, 'triangle', 0.05));
    noise(c, 0.02, 0.08, 0.12, 'highpass', 5000);
  },
  /** someone else opened it: a short low note */
  rival() {
    const c = audio();
    if (c) tone(c, 330, 0, 0.16, 'sine', 0.05, 260);
  },
  /** a split stall: two notes meeting */
  split() {
    const c = audio();
    if (c) [659, 659].forEach((f, i) => tone(c, f * (i ? 1.25 : 1), i * 0.05, 0.18, 'triangle', 0.05));
  },
  /** a new market: a low gong */
  market() {
    const c = audio();
    if (!c) return;
    tone(c, 196, 0, 0.9, 'sine', 0.08, 180);
    tone(c, 392, 0.02, 0.6, 'triangle', 0.03);
  },
  /** the last seconds of a minute */
  tick(high = false) {
    const c = audio();
    if (c) tone(c, high ? 1320 : 990, 0, 0.05, 'square', 0.025);
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
