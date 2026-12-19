// Bandar Aaya! sounds made with Web Audio: a pick, the lock, kids hopping, a mango, a monkey's chatter, a squabble, a banana, the clock
import { audio, noise, tone } from '../turnkit/audio';

export const bandarSfx = {
  /** a move picked: a soft tap */
  pick() {
    const c = audio();
    if (c) tone(c, 660, 0, 0.08, 'triangle', 0.04);
  },
  /** locked in: a latch */
  lock() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.25, 'bandpass', 1800);
    tone(c, 523, 0.03, 0.14, 'triangle', 0.05);
  },
  /** everyone hops at once */
  hop() {
    const c = audio();
    if (c) [392, 523].forEach((f, i) => tone(c, f, i * 0.07, 0.12, 'sine', 0.05, f * 1.2));
  },
  /** a mango picked: a bright pluck */
  mango() {
    const c = audio();
    if (c) [784, 1046].forEach((f, i) => tone(c, f, i * 0.06, 0.14, 'triangle', 0.06));
  },
  /** a monkey snatches: quick chatter */
  snatch() {
    const c = audio();
    if (!c) return;
    [880, 1180, 940, 1240].forEach((f, i) => tone(c, f, i * 0.06, 0.06, 'square', 0.025, f * 0.8));
    noise(c, 0.05, 0.18, 0.2, 'bandpass', 2400, 900);
  },
  /** two monkeys squabble */
  squabble() {
    const c = audio();
    if (c) [700, 980, 760, 1040, 720].forEach((f, i) => tone(c, f, i * 0.05, 0.05, 'sawtooth', 0.02));
  },
  /** a banana thrown: a whoosh and a plop */
  banana() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.25, 0.18, 'bandpass', 900, 2600);
    tone(c, 330, 0.24, 0.12, 'sine', 0.06, 220);
  },
  /** one more monkey joins */
  newMonkey() {
    const c = audio();
    if (c) [523, 659, 784].forEach((f, i) => tone(c, f, i * 0.08, 0.12, 'triangle', 0.05));
  },
  /** the last seconds of a round */
  tick(high = false) {
    const c = audio();
    if (c) tone(c, high ? 1320 : 990, 0, 0.05, 'square', 0.03);
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 196, 0, 0.12, 'sine', 0.05, 150);
  },
};
