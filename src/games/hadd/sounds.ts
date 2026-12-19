// Hadd sounds made with Web Audio: a pick, the lock, pieces hopping, a claim, a chip, a capture, a bounce, the clock
import { audio, noise, tone } from '../turnkit/audio';

export const haddSfx = {
  /** a cell picked: a soft tap */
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
  /** everyone's pieces hop together */
  hop() {
    const c = audio();
    if (c) [392, 523].forEach((f, i) => tone(c, f, i * 0.07, 0.12, 'sine', 0.05, f * 1.2));
  },
  /** an empty cell claimed or a cell fortified: a stake knocked in */
  claim() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.06, 0.28, 'lowpass', 900, 400);
    tone(c, 784, 0.04, 0.18, 'triangle', 0.05);
  },
  /** a rival's fence chipped: a wooden crack */
  chip() {
    const c = audio();
    if (c) noise(c, 0, 0.09, 0.3, 'bandpass', 1400, 700);
  },
  /** a cell taken from a rival: a rising pair */
  capture() {
    const c = audio();
    if (c) [523, 784, 1047].forEach((f, i) => tone(c, f, i * 0.08, 0.2, 'triangle', 0.06));
  },
  /** a bounce or a block: a dull thud */
  thud() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.18, 0.3, 'lowpass', 400, 120);
    tone(c, 140, 0, 0.18, 'sine', 0.07, 90);
  },
  /** my cell taken: a falling pair */
  lost() {
    const c = audio();
    if (c) [440, 330].forEach((f, i) => tone(c, f, i * 0.1, 0.18, 'triangle', 0.05));
  },
  /** the last seconds of a turn */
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
