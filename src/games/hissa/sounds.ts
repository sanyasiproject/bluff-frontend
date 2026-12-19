// Hissa sounds made with Web Audio: a knife tapping into a gap, a cut, tiles laid out, a piece picked up, a no, the end
import { audio, noise, tone } from '../turnkit/audio';

export const hissaSfx = {
  /** a knife set in a gap: a short wooden tap */
  knife() {
    const c = audio();
    if (!c) return;
    tone(c, 880, 0, 0.05, 'triangle', 0.05, 660);
    noise(c, 0, 0.05, 0.05, 'highpass', 2400);
  },
  /** the strip cut: a quick slice */
  cut() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.22, 0.12, 'bandpass', 3200, 900);
    tone(c, 1320, 0.02, 0.12, 'sine', 0.03, 1760);
  },
  /** a new strip laid out: soft thuds */
  deal() {
    const c = audio();
    if (!c) return;
    for (let i = 0; i < 4; i++) tone(c, 220 + i * 30, i * 0.07, 0.08, 'sine', 0.05, 160);
  },
  /** a piece taken into a basket */
  take() {
    const c = audio();
    if (!c) return;
    tone(c, 523, 0, 0.1, 'triangle', 0.06);
    tone(c, 784, 0.07, 0.14, 'sine', 0.05);
  },
  nope() {
    const c = audio();
    if (c) tone(c, 220, 0, 0.16, 'square', 0.03, 160);
  },
  win() {
    const c = audio();
    if (!c) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(c, f, i * 0.1, 0.3, 'triangle', 0.06));
  },
};
