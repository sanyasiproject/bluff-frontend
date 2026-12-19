// Dhoop Chhaon sounds made with Web Audio: a seed in sand, a click up, a lock-in knock, the sun moving, a till for a sale, the end
import { audio, noise, tone } from '../turnkit/audio';

export const dhoopSfx = {
  /** a cell planned: plant (soft sand), grow (a rising click), sell (a coin) */
  pick(kind: 'plant' | 'grow' | 'sell') {
    const c = audio();
    if (!c) return;
    if (kind === 'plant') noise(c, 0, 0.1, 0.1, 'lowpass', 900, 300);
    else if (kind === 'grow') tone(c, 520, 0, 0.09, 'triangle', 0.05, 780);
    else tone(c, 1320, 0, 0.12, 'triangle', 0.05, 1760);
  },
  /** a planned action taken back */
  undo() {
    const c = audio();
    if (c) tone(c, 600, 0, 0.08, 'sine', 0.04, 420);
  },
  /** locked in: a wooden knock */
  lock() {
    const c = audio();
    if (!c) return;
    tone(c, 330, 0, 0.09, 'triangle', 0.07, 220);
    tone(c, 220, 0.07, 0.12, 'triangle', 0.05, 160);
  },
  /** the phase plays out: a warm shimmer as the sun moves */
  sunMove() {
    const c = audio();
    if (!c) return;
    [660, 880, 1100].forEach((f, i) => tone(c, f, i * 0.07, 0.35, 'sine', 0.035));
  },
  /** a tower sold: a till ring (louder when it is mine) */
  sale(mine: boolean) {
    const c = audio();
    if (!c) return;
    tone(c, 1568, 0, 0.18, 'triangle', mine ? 0.08 : 0.04);
    tone(c, 2093, 0.08, 0.3, 'triangle', mine ? 0.07 : 0.03);
  },
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
  /** sunset: a rising run */
  win() {
    const c = audio();
    if (c) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, f, i * 0.08, 0.28, 'triangle', 0.06));
  },
};
