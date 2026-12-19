// Domineering sounds made with Web Audio: a ghost tick, a domino clacked down, no room left, the win
import { audio, noise, tone } from '../turnkit/audio';

export const domSfx = {
  /** a ghost domino shown: a light tick */
  pick() {
    const c = audio();
    if (c) tone(c, 1300, 0, 0.04, 'triangle', 0.035, 1100);
  },
  /** a domino laid: a hard clack on slate */
  place() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.3, 'bandpass', 2600, 1800);
    tone(c, 620, 0, 0.07, 'triangle', 0.06, 420);
    tone(c, 240, 0.01, 0.09, 'sine', 0.05, 160);
  },
  /** no room left: a hollow fall */
  stuck() {
    const c = audio();
    if (c) [392, 330, 262, 196].forEach((f, i) => tone(c, f, i * 0.12, 0.2, 'triangle', 0.05));
  },
  win() {
    const c = audio();
    if (c) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, f, i * 0.08, 0.24, 'triangle', 0.07));
  },
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
