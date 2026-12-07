// Goti Kood sounds made with Web Audio: a wooden hop, a capture knock, a king's chime, the win
import { audio, noise, tone } from '../turnkit/audio';

export const gotiSfx = {
  /** a goti set down on the wooden board */
  hop() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.45, 'bandpass', 1800, 1200);
    tone(c, 1500, 0, 0.05, 'triangle', 0.07, 900);
  },
  /** a rival goti knocked off */
  take() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.12, 0.55, 'lowpass', 520);
    tone(c, 220, 0, 0.14, 'triangle', 0.08, 140);
  },
  /** crowned a king */
  king() {
    const c = audio();
    if (c) [784, 988, 1319].forEach((f, i) => tone(c, f, i * 0.08, 0.3, 'sine', 0.07));
  },
  /** a draw offer arrives */
  offer() {
    const c = audio();
    if (c) [523, 659].forEach((f, i) => tone(c, f, i * 0.12, 0.2, 'sine', 0.06));
  },
  /** the game is won */
  win() {
    const c = audio();
    if (c) [523, 659, 784, 1047].forEach((f, i) => tone(c, f, i * 0.1, 0.26, 'triangle', 0.09));
  },
};
