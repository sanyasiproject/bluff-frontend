// Barsaat sounds made with Web Audio: a spade in mud, a lock-in thunk, the rain, water reaching your coast, the end
import { audio, noise, tone } from '../turnkit/audio';

export const barsaatSfx = {
  /** a square picked: a soft tap */
  pick() {
    const c = audio();
    if (c) tone(c, 520, 0, 0.06, 'sine', 0.04, 700);
  },
  /** an action or a block chosen: a wet thud of mud */
  mud() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.14, 0.14, 'lowpass', 600, 180);
    tone(c, 150, 0, 0.12, 'sine', 0.06, 90);
  },
  /** locked in: a wooden knock */
  lock() {
    const c = audio();
    if (!c) return;
    tone(c, 330, 0, 0.09, 'triangle', 0.07, 220);
    tone(c, 220, 0.07, 0.12, 'triangle', 0.05, 160);
  },
  /** the rain falls: a soft hiss rising and fading */
  rain() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 1.2, 0.09, 'highpass', 2500, 5000);
    noise(c, 0.2, 1.0, 0.06, 'bandpass', 1800, 900);
  },
  /** water reaches your coast or fields: drips, more for bigger gains */
  drip(n: number) {
    const c = audio();
    if (!c) return;
    const k = Math.min(4, Math.max(1, Math.round(n / 3)));
    for (let i = 0; i < k; i++) tone(c, 1300 + i * 180, i * 0.11, 0.12, 'sine', 0.05, 700);
  },
  /** a big monsoon: thunder */
  thunder() {
    const c = audio();
    if (c) noise(c, 0, 1.4, 0.22, 'lowpass', 300, 60);
  },
  /** not allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 200, 0, 0.16, 'square', 0.04, 150);
  },
  /** game over: a little rising tune */
  win() {
    const c = audio();
    if (!c) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(c, f, i * 0.12, 0.3, 'triangle', 0.06));
  },
};
