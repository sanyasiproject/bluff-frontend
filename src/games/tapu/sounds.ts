// Tapu sounds made with Web Audio: a soft step on sand, a tile sinking with a splash, a player stuck, the win
import { audio, noise, tone } from '../turnkit/audio';

export const tapuSfx = {
  /** a goti steps onto a sand tile: a soft thud */
  step() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.08, 0.22, 'lowpass', 700, 300);
    tone(c, 210, 0, 0.09, 'sine', 0.06, 150);
  },
  /** a tile sinks: a gulp, a splash and two bubbles */
  sink() {
    const c = audio();
    if (!c) return;
    tone(c, 320, 0, 0.22, 'sine', 0.07, 110);
    noise(c, 0.08, 0.35, 0.2, 'bandpass', 1800, 500);
    tone(c, 900, 0.3, 0.06, 'sine', 0.03, 1300);
    tone(c, 1100, 0.4, 0.05, 'sine', 0.025, 1600);
  },
  /** someone is stuck and out: a falling slide */
  out() {
    const c = audio();
    if (c) [523, 440, 349, 262].forEach((f, i) => tone(c, f, i * 0.11, 0.16, 'triangle', 0.05));
  },
  /** the last one who can move: a rising run */
  win() {
    const c = audio();
    if (c) [659, 784, 988, 1319, 1568].forEach((f, i) => tone(c, f, i * 0.08, 0.24, 'triangle', 0.07));
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
