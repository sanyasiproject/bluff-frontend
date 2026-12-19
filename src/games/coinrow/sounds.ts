// Coins in a Row and Row of Piles sounds made with Web Audio: a pick tick, coins clinking into a tray, the win
import { audio, noise, tone } from '../turnkit/audio';

export const coinSfx = {
  /** a coin picked up: a light metal tick */
  pick() {
    const c = audio();
    if (!c) return;
    tone(c, 2400, 0, 0.05, 'triangle', 0.035, 2100);
  },
  /** coins land in the taker's tray: one bright clink each, more for a pile */
  take(count = 1) {
    const c = audio();
    if (!c) return;
    const n = Math.min(6, Math.max(1, count));
    for (let i = 0; i < n; i++) {
      const at = 0.62 + i * 0.07;
      tone(c, 2600 + ((i * 377) % 900), at, 0.12, 'triangle', 0.05, 2200);
      tone(c, 5200 + ((i * 613) % 1200), at, 0.06, 'sine', 0.02);
      noise(c, at, 0.04, 0.08, 'highpass', 5000);
    }
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
  /** the biggest total: a bright run of coins */
  win() {
    const c = audio();
    if (c) [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(c, f, i * 0.08, 0.26, 'triangle', 0.07));
  },
};
