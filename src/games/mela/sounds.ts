// Mela Maidan sounds made with Web Audio: a stall going up, coins, a swap, a skipped turn, the fair's end
import { audio, noise, tone } from '../turnkit/audio';

export const melaSfx = {
  /** a plot picked: a soft wooden tick */
  pick() {
    const c = audio();
    if (c) tone(c, 620, 0, 0.06, 'triangle', 0.05, 760);
  },
  /** a stall goes up: a wooden knock and a coin ring, higher for richer plots */
  stall(coin: number) {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.12, 0.14, 'lowpass', 900, 300);
    tone(c, 150, 0, 0.16, 'sine', 0.1, 95);
    const f = [0, 1320, 1480, 1660, 1860][coin] ?? 1320;
    tone(c, f, 0.08, 0.32, 'sine', 0.06);
    tone(c, f * 1.5, 0.11, 0.22, 'triangle', 0.02);
  },
  /** the pie-rule swap: a quick whoosh and two notes */
  swap() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.28, 0.08, 'bandpass', 600, 2400);
    tone(c, 523, 0.05, 0.16, 'triangle', 0.06);
    tone(c, 784, 0.16, 0.22, 'triangle', 0.06);
  },
  /** a player with no open plot is passed: a low hum */
  pass() {
    const c = audio();
    if (c) tone(c, 260, 0, 0.2, 'sine', 0.05, 200);
  },
  /** the fair ends: a rising run of bells */
  win() {
    const c = audio();
    if (c) [659, 784, 988, 1319, 1568].forEach((f, i) => tone(c, f, i * 0.08, 0.3, 'triangle', 0.06));
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
