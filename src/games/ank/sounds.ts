// Ank Nishana sounds made with Web Audio: a wooden tile tap, chalk scratch for a step, lock clack, ticks, time up, exact chime
import { audio, noise, tone } from '../turnkit/audio';

export const ankSfx = {
  /** a tile picked: a short wooden knock */
  tile() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.035, 0.22, 'bandpass', 1400);
    tone(c, 520, 0, 0.07, 'triangle', 0.05);
  },
  /** an operator picked */
  op() {
    const c = audio();
    if (c) tone(c, 760, 0, 0.06, 'sine', 0.05);
  },
  /** a step written on the slate: a chalk scratch and a rising note */
  step() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.16, 0.12, 'highpass', 3200, 5200);
    tone(c, 587, 0.08, 0.14, 'triangle', 0.06, 784);
  },
  /** a refused step */
  nope() {
    const c = audio();
    if (c) tone(c, 196, 0, 0.18, 'square', 0.04, 150);
  },
  /** undo or clear: a soft wipe */
  wipe() {
    const c = audio();
    if (c) noise(c, 0, 0.18, 0.1, 'bandpass', 900, 500);
  },
  /** my answer locked: a heavy wooden clack */
  lock() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.07, 0.4, 'lowpass', 900);
    tone(c, 330, 0, 0.12, 'triangle', 0.08, 220);
    tone(c, 660, 0.09, 0.18, 'sine', 0.06);
  },
  /** each of the last 10 seconds */
  tick(last: boolean) {
    const c = audio();
    if (c) noise(c, 0, 0.04, last ? 0.35 : 0.22, 'bandpass', last ? 3000 : 2200);
  },
  /** time up: a low bell */
  bell() {
    const c = audio();
    if (!c) return;
    tone(c, 220, 0, 1.1, 'sine', 0.11, 200);
    tone(c, 440, 0, 0.7, 'triangle', 0.04);
  },
  /** the numbers show */
  deal() {
    const c = audio();
    if (!c) return;
    for (let i = 0; i < 6; i++) noise(c, i * 0.06, 0.04, 0.2, 'bandpass', 1200 + i * 90);
  },
  /** the round's answers turn over: a chalk swish and two notes */
  reveal() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.22, 0.12, 'highpass', 2600, 4800);
    tone(c, 523, 0.06, 0.16, 'triangle', 0.06);
    tone(c, 784, 0.16, 0.22, 'triangle', 0.06);
  },
  /** an exact answer at the reveal */
  exact() {
    const c = audio();
    if (c) [659, 784, 988, 1319].forEach((f, i) => tone(c, f, i * 0.07, 0.2, 'sine', 0.08));
  },
};
