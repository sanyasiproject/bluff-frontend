// Aaina Mahal sounds made with Web Audio: a stone tile sliding, a mirror turning, light chiming on a mural, the end
import { audio, noise, tone } from '../turnkit/audio';

export const aainaSfx = {
  /** a row of stone tiles slides one place: a low scrape and a knock */
  slide() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.3, 0.16, 'bandpass', 520, 260);
    tone(c, 140, 0.27, 0.12, 'sine', 0.08, 90);
  },
  /** the spare mirror turns: a small glassy tick */
  flip() {
    const c = audio();
    if (!c) return;
    tone(c, 1760, 0, 0.07, 'triangle', 0.04, 2400);
    tone(c, 2640, 0.04, 0.09, 'sine', 0.025);
  },
  /** an arrow picked: a soft click */
  pick() {
    const c = audio();
    if (c) tone(c, 660, 0, 0.06, 'sine', 0.04, 880);
  },
  /** light lands on a mural: a bell, higher for bigger murals */
  chime(value: number, at = 0) {
    const c = audio();
    if (!c) return;
    const f = [0, 988, 1175, 1397][value] ?? 988;
    tone(c, f, at, 0.5, 'sine', 0.07);
    tone(c, f * 2, at + 0.03, 0.35, 'triangle', 0.025);
  },
  /** a light sweep with nothing lit: a faint shimmer */
  sweep() {
    const c = audio();
    if (c) noise(c, 0, 0.25, 0.05, 'highpass', 3000, 6000);
  },
  /** the last round ends: a rising run */
  win() {
    const c = audio();
    if (c) [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(c, f, i * 0.08, 0.28, 'triangle', 0.06));
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
