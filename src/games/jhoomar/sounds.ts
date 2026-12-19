// Jhoomar sounds made with Web Audio: a scissor snip, beads falling into the basket, a soft bell for my turn
import { audio, noise, tone } from '../turnkit/audio';

export const jhoomarSfx = {
  /** the scissors: two quick bright scratches */
  snip() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.04, 0.22, 'highpass', 3200);
    noise(c, 0.06, 0.05, 0.18, 'highpass', 2600);
  },
  /** beads falling: a short run of glassy clicks, more for a bigger fall */
  fall(count: number) {
    const c = audio();
    if (!c) return;
    const n = Math.min(6, Math.max(1, count));
    for (let i = 0; i < n; i++) tone(c, 1400 + 220 * ((i * 3) % 5), 0.18 + i * 0.07, 0.09, 'triangle', 0.05);
  },
  /** gold in my basket: two warm notes */
  gold() {
    const c = audio();
    if (c) [988, 1319].forEach((f, i) => tone(c, f, 0.3 + i * 0.1, 0.25, 'sine', 0.07));
  },
  /** my turn: a little bell */
  turn() {
    const c = audio();
    if (c) tone(c, 1568, 0, 0.35, 'sine', 0.06, 1480);
  },
};
