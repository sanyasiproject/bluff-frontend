// Khazana sounds made with Web Audio: the jeep's engine, a yes and a no, a cube set down, digging, a failed dig, the find
import { audio, noise, tone } from '../turnkit/audio';

export const khazanaSfx = {
  /** the jeep drives off: a low engine rumble rising */
  drive() {
    const c = audio();
    if (!c) return;
    tone(c, 70, 0, 0.5, 'sawtooth', 0.035, 120);
    noise(c, 0, 0.45, 0.12, 'lowpass', 300, 600);
  },
  /** a question: a knock on the rival's door */
  ask() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.25, 'bandpass', 900);
    noise(c, 0.12, 0.05, 0.22, 'bandpass', 900);
  },
  /** a yes disc goes down: two bright notes */
  yes() {
    const c = audio();
    if (c) [784, 1175].forEach((f, i) => tone(c, f, i * 0.09, 0.2, 'triangle', 0.06));
  },
  /** a no cube goes down: a wooden tock and a low note */
  no() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.06, 0.3, 'lowpass', 900, 400);
    tone(c, 220, 0.02, 0.22, 'sine', 0.07, 160);
  },
  /** my own cube set down after a no */
  leak() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.05, 0.25, 'lowpass', 1200, 500);
    tone(c, 330, 0, 0.12, 'triangle', 0.04, 280);
  },
  /** a spade into the ground: two scrapes */
  dig() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.14, 0.2, 'bandpass', 2200, 900);
    noise(c, 0.2, 0.14, 0.2, 'bandpass', 2000, 800);
  },
  /** the dig hits nothing: a thud, dust and a falling slide */
  fail() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.3, 0.3, 'lowpass', 500, 150);
    [392, 330, 262].forEach((f, i) => tone(c, f, 0.15 + i * 0.1, 0.16, 'triangle', 0.045));
  },
  /** a jeep stuck in the mud: wheels spinning */
  stuck() {
    const c = audio();
    if (!c) return;
    tone(c, 90, 0, 0.6, 'sawtooth', 0.03, 60);
    noise(c, 0.05, 0.5, 0.12, 'bandpass', 700, 300);
  },
  /** the khazana: a rising run and a shimmer */
  found() {
    const c = audio();
    if (!c) return;
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(c, f, i * 0.08, 0.28, 'triangle', 0.07));
    noise(c, 0.45, 0.6, 0.08, 'highpass', 6000);
  },
  /** a tap that isn't allowed */
  nope() {
    const c = audio();
    if (c) tone(c, 180, 0, 0.12, 'sine', 0.06, 140);
  },
};
