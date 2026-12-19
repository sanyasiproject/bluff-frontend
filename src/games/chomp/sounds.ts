// Chomp sounds made with Web Audio: a crunchy bite, a tick when picking, the poison sting, the escape
import { audio, noise, tone } from '../turnkit/audio';

export const chompSfx = {
  /** a square picked: a soft tap */
  pick() {
    const c = audio();
    if (c) tone(c, 900, 0, 0.05, 'triangle', 0.04, 700);
  },
  /** a bite: crunches, more for a bigger bite */
  bite(squares = 1) {
    const c = audio();
    if (!c) return;
    const n = Math.min(5, 1 + Math.floor(squares / 3));
    for (let i = 0; i < n; i++) noise(c, i * 0.07, 0.07, 0.22, 'bandpass', 1400 + ((i * 433) % 900), 600);
    tone(c, 140, 0, 0.12, 'sine', 0.05, 90);
  },
  /** only the poison is left: a low warning */
  warn() {
    const c = audio();
    if (c) [220, 208].forEach((f, i) => tone(c, f, i * 0.22, 0.24, 'sawtooth', 0.035));
  },
  /** the poison is eaten: a boom and a falling sting */
  poison() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.5, 0.35, 'lowpass', 400, 80);
    tone(c, 110, 0, 0.6, 'sawtooth', 0.06, 55);
    [622, 587, 466, 370].forEach((f, i) => tone(c, f, 0.1 + i * 0.13, 0.22, 'square', 0.03));
  },
  /** the ones who kept clear: a bright run */
  win() {
    const c = audio();
    if (c) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, f, i * 0.08, 0.24, 'triangle', 0.07));
  },
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
