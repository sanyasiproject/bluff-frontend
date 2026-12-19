// Imli Daana sounds made with Web Audio: seeds clicking into pits, a toll, a capture, a stray seed, the end
import { audio, noise, tone } from '../turnkit/audio';

export const imliSfx = {
  /** a pit picked: a soft wooden knock */
  pick() {
    const c = audio();
    if (c) tone(c, 520, 0, 0.07, 'triangle', 0.05, 420);
  },
  /** seeds dropping one by one along the ring */
  sow(steps: number, gap = 0.11) {
    const c = audio();
    if (!c) return;
    for (let i = 0; i < Math.min(steps, 14); i++) {
      noise(c, i * gap, 0.05, 0.12, 'bandpass', 2400 + (i % 3) * 300, 1600);
      tone(c, 900 + (i % 4) * 60, i * gap, 0.05, 'sine', 0.025);
    }
  },
  /** a full pit pays a seed to the sower */
  toll(at = 0) {
    const c = audio();
    if (c) tone(c, 1320, at, 0.12, 'triangle', 0.04, 1760);
  },
  /** the last seed captures: a rattle of seeds into the bank */
  capture(at = 0) {
    const c = audio();
    if (!c) return;
    for (let i = 0; i < 5; i++) noise(c, at + i * 0.035, 0.06, 0.1, 'bandpass', 1800 + i * 200, 1200);
    tone(c, 660, at + 0.05, 0.22, 'sine', 0.06, 990);
  },
  /** the last seed strays: a dull thud */
  stray(at = 0) {
    const c = audio();
    if (!c) return;
    noise(c, at, 0.12, 0.12, 'lowpass', 400, 200);
    tone(c, 160, at, 0.14, 'sine', 0.05, 110);
  },
  /** the match ends: a rising run */
  win() {
    const c = audio();
    if (c) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, f, i * 0.08, 0.28, 'triangle', 0.06));
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
