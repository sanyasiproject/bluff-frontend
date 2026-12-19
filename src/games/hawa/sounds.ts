// Hawa Ka Rukh sounds made with Web Audio: a pick, a set, the lock, the wind's drift, villages won, a jam, a balloon lost, the clock
import { audio, noise, tone } from '../turnkit/audio';

export const hawaSfx = {
  /** a balloon picked */
  pick() {
    const c = audio();
    if (c) tone(c, 700, 0, 0.07, 'triangle', 0.035);
  },
  /** up, hold or down set: a rising, flat or falling puff */
  set(d: number) {
    const c = audio();
    if (!c) return;
    const f = 520;
    tone(c, f, 0, 0.14, 'sine', 0.05, d > 0 ? f * 1.5 : d < 0 ? f / 1.5 : undefined);
  },
  /** locked in: a latch */
  lock() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.22, 'bandpass', 1800);
    tone(c, 587, 0.03, 0.14, 'triangle', 0.05);
  },
  /** every balloon drifts: a gust */
  drift() {
    const c = audio();
    if (c) noise(c, 0, 0.7, 0.18, 'bandpass', 400, 1400);
  },
  /** I won village points: a little chime */
  score() {
    const c = audio();
    if (c) [784, 988, 1175].forEach((f, i) => tone(c, f, 0.05 + i * 0.07, 0.16, 'sine', 0.045));
  },
  /** a village jammed: a dull buzz */
  jam() {
    const c = audio();
    if (c) tone(c, 140, 0, 0.22, 'sawtooth', 0.03, 110);
  },
  /** my balloon blown off the edge: a falling whistle */
  lost() {
    const c = audio();
    if (c) tone(c, 900, 0, 0.5, 'sine', 0.05, 220);
  },
  /** the monsoon shift: a long gust */
  shift() {
    const c = audio();
    if (c) noise(c, 0, 1.2, 0.22, 'bandpass', 1600, 300);
  },
  /** the last seconds of a round */
  tick(high = false) {
    const c = audio();
    if (c) tone(c, high ? 1320 : 990, 0, 0.05, 'square', 0.025);
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 220, 0, 0.12, 'triangle', 0.04, 180);
  },
};
