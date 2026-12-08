// Bingo sounds made with Web Audio: placing a number, the caller's stamp, a line, a letter, BINGO, the last seconds
import { audio, noise, tone } from '../turnkit/audio';

export const bingoSfx = {
  /** a number placed on my grid: a soft wooden tap */
  place() {
    const c = audio();
    if (!c) return;
    tone(c, 880, 0, 0.07, 'triangle', 0.05, 760);
    noise(c, 0, 0.03, 0.12, 'bandpass', 2400);
  },
  /** a number taken back */
  unplace() {
    const c = audio();
    if (c) tone(c, 520, 0, 0.08, 'sine', 0.05, 380);
  },
  /** a number is called: an ink stamp thump */
  stamp() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.09, 0.4, 'lowpass', 700, 220);
    tone(c, 150, 0, 0.12, 'sine', 0.08, 90);
  },
  /** one of my lines is complete: a rising chime */
  line() {
    const c = audio();
    if (c) [660, 880, 1320].forEach((f, i) => tone(c, f, 0.12 + i * 0.07, 0.22, 'triangle', 0.06));
  },
  /** BINGO: a run up the scale */
  bingo() {
    const c = audio();
    if (c) [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(c, f, i * 0.08, 0.3, 'triangle', 0.07));
  },
  /** someone else got BINGO */
  lose() {
    const c = audio();
    if (c) [494, 392, 330].forEach((f, i) => tone(c, f, i * 0.12, 0.2, 'sine', 0.05));
  },
  /** setup over: a bell */
  start() {
    const c = audio();
    if (!c) return;
    tone(c, 1046, 0, 0.6, 'sine', 0.06);
    tone(c, 1568, 0, 0.4, 'sine', 0.025);
  },
  /** last seconds of my call or my setup */
  tick() {
    const c = audio();
    if (c) tone(c, 1500, 0, 0.04, 'square', 0.025);
  },
};
