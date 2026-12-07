// Sikka Line sounds made with Web Audio: a coin rattling down, the clink as it lands, a block, the winning line
import { audio, noise, tone } from '../turnkit/audio';

export const sikkaSfx = {
  /** a coin slides down the slot: a short metal rattle, longer for a deeper drop */
  fall(rows: number) {
    const c = audio();
    if (!c) return;
    const dur = Math.min(0.45, 0.06 * rows);
    noise(c, 0, dur, 0.12, 'bandpass', 3800, 2400);
  },
  /** the coin lands: a clink, then a small bounce clink */
  land() {
    const c = audio();
    if (!c) return;
    tone(c, 2350, 0, 0.12, 'triangle', 0.07, 2100);
    tone(c, 3520, 0, 0.08, 'sine', 0.03);
    noise(c, 0, 0.05, 0.2, 'lowpass', 900);
    tone(c, 2500, 0.11, 0.07, 'triangle', 0.03, 2300);
  },
  /** a rival's line was blocked */
  block() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.12, 0.35, 'lowpass', 400);
    tone(c, 220, 0, 0.18, 'square', 0.04, 160);
  },
  /** someone can line up next turn: a short warning */
  threat() {
    const c = audio();
    if (c) [740, 622].forEach((f, i) => tone(c, f, i * 0.12, 0.14, 'square', 0.035));
  },
  /** a line is made: a run of coin chimes */
  win() {
    const c = audio();
    if (c) [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(c, f, i * 0.07, 0.25, 'triangle', 0.07));
  },
  /** a tap on a full column */
  full() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
