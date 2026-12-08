// Navakankari sounds made with Web Audio: a goti set down, a slide, a line of three, a take, the win
import { audio, noise, tone } from '../turnkit/audio';

export const navaSfx = {
  /** a goti set into a hole */
  place() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.45, 'bandpass', 1600, 1100);
    tone(c, 1300, 0, 0.05, 'triangle', 0.07, 800);
  },
  /** a goti slid (or flown) to a new point */
  slide() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.14, 0.25, 'bandpass', 900, 1500);
    tone(c, 1100, 0.12, 0.05, 'triangle', 0.06, 700);
  },
  /** a line of three */
  mill() {
    const c = audio();
    if (c) [659, 784, 988].forEach((f, i) => tone(c, f, i * 0.07, 0.26, 'sine', 0.07));
  },
  /** a goti lifted off the board */
  take() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.12, 0.5, 'lowpass', 520);
    tone(c, 330, 0, 0.16, 'triangle', 0.08, 180);
  },
  /** the game is won */
  win() {
    const c = audio();
    if (c) [523, 659, 784, 1047].forEach((f, i) => tone(c, f, i * 0.1, 0.26, 'triangle', 0.09));
  },
};
