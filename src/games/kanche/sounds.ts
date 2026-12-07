// Kanche Jhatka sounds made with Web Audio: a marble dropped, the tray rolling, glass clicks, a lock chime, a gift buzz
import { audio, noise, tone } from '../turnkit/audio';

export const kancheSfx = {
  /** a glass marble set on the wooden tray */
  drop() {
    const c = audio();
    if (!c) return;
    tone(c, 2600, 0, 0.05, 'sine', 0.07, 1800);
    tone(c, 2200, 0.09, 0.04, 'sine', 0.04, 1700);
    noise(c, 0, 0.04, 0.2, 'bandpass', 3000);
  },
  /** marbles rolling across the tray, then clicking together */
  roll(clicks: number) {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.3, 0.16, 'lowpass', 900, 300);
    for (let i = 0; i < Math.min(4, clicks); i++) tone(c, 3000 + i * 260, 0.22 + i * 0.05, 0.04, 'sine', 0.05, 2400);
  },
  /** a group locks: a bright chime */
  lock() {
    const c = audio();
    if (c) [784, 988, 1175, 1568].forEach((f, i) => tone(c, f, 0.35 + i * 0.07, 0.25, 'triangle', 0.07));
  },
  /** someone else's marbles locked by this tilt: a low two-note buzz */
  gift() {
    const c = audio();
    if (c) [392, 311].forEach((f, i) => tone(c, f, 0.35 + i * 0.13, 0.16, 'square', 0.035));
  },
  /** the last round starts */
  lastRound() {
    const c = audio();
    if (c) [523, 659, 523, 784].forEach((f, i) => tone(c, f, i * 0.1, 0.14, 'triangle', 0.06));
  },
};
