// Rasta Rok sounds made with Web Audio: a goti tap on stone, a hop, a wall dropping into its groove, a refusal, the win
import { audio, noise, tone } from '../turnkit/audio';

export const rastaSfx = {
  /** a goti set down on a paving tile */
  step() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.4, 'bandpass', 1500, 1000);
    tone(c, 1200, 0, 0.05, 'triangle', 0.06, 800);
  },
  /** a goti hops over another */
  hop() {
    const c = audio();
    if (!c) return;
    tone(c, 520, 0, 0.12, 'sine', 0.06, 900);
    noise(c, 0.14, 0.05, 0.4, 'bandpass', 1500, 1000);
  },
  /** a stone wall drops into its groove */
  wall() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.16, 0.6, 'lowpass', 380);
    tone(c, 140, 0, 0.18, 'triangle', 0.1, 90);
    noise(c, 0.03, 0.06, 0.2, 'bandpass', 2600, 1800);
  },
  /** a wall that can't go there */
  nope() {
    const c = audio();
    if (c) tone(c, 200, 0, 0.14, 'sine', 0.06, 150);
  },
  /** someone is one step away */
  near() {
    const c = audio();
    if (c) [700, 590].forEach((f, i) => tone(c, f, i * 0.12, 0.14, 'square', 0.035));
  },
  /** across the courtyard */
  win() {
    const c = audio();
    if (c) [523, 659, 784, 988, 1319].forEach((f, i) => tone(c, f, i * 0.08, 0.24, 'triangle', 0.08));
  },
};
