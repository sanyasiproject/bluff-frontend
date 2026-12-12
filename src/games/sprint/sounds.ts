// Sadak Sprint sounds made with Web Audio (no files): a soft engine hum, countdown beeps, hits, the oil skid, nitro, cans, the Power button's powers, the shield's ping and the finish
import type { SprintHeld } from '../../types';
import { audio, noise, tone } from '../fruit/sounds';

let eng: { c: AudioContext; a: OscillatorNode; b: OscillatorNode; gain: GainNode } | null = null;

export const sprintSfx = {
  /** 3-2-1 beeps, and a higher one for GO */
  count(go = false) {
    const c = audio();
    if (c) tone(c, go ? 1047 : 660, 0, go ? 0.4 : 0.16, 'square', 0.05);
  },
  /** a cone (plastic thwack) or a pothole (a heavy thud) */
  hit(kind: 'cone' | 'pit') {
    const c = audio();
    if (!c) return;
    if (kind === 'cone') {
      noise(c, 0, 0.14, 0.4, 'bandpass', 1400, 500);
      tone(c, 320, 0, 0.16, 'triangle', 0.07, 140);
    } else {
      noise(c, 0, 0.3, 0.8, 'lowpass', 500, 70);
      tone(c, 110, 0, 0.3, 'sine', 0.12, 45);
    }
  },
  /** oil: a tyre squeal sliding down */
  skid() {
    const c = audio();
    if (!c) return;
    noise(c, 0, 0.7, 0.3, 'bandpass', 2600, 900);
    tone(c, 950, 0, 0.6, 'square', 0.025, 620);
  },
  /** a can picked up: a rising sparkle */
  can() {
    const c = audio();
    if (c) [880, 1175, 1568].forEach((f, i) => tone(c, f, i * 0.05, 0.18, 'sine', 0.07));
  },
  /** the Power button: a shield hum, a jump boing or a turbo roar */
  use(kind: SprintHeld) {
    const c = audio();
    if (!c) return;
    if (kind === 'shield') {
      tone(c, 330, 0, 0.4, 'triangle', 0.07, 660);
      tone(c, 990, 0.05, 0.3, 'sine', 0.03);
    } else if (kind === 'jump') tone(c, 200, 0, 0.32, 'sine', 0.1, 900);
    else {
      noise(c, 0, 0.6, 0.4, 'bandpass', 250, 2800);
      tone(c, 90, 0, 0.5, 'sawtooth', 0.04, 220);
    }
  },
  /** my shield takes a knock: a glassy ping */
  block() {
    const c = audio();
    if (!c) return;
    tone(c, 1760, 0, 0.25, 'sine', 0.07, 1320);
    noise(c, 0, 0.12, 0.25, 'highpass', 3000, 3000);
  },
  /** nitro on: a whoosh */
  nitro() {
    const c = audio();
    if (c) noise(c, 0, 0.45, 0.35, 'bandpass', 500, 3200);
  },
  /** the last seconds of the race: a quiet tick */
  tick() {
    const c = audio();
    if (c) tone(c, 1400, 0, 0.04, 'square', 0.025);
  },
  /** over the line: a chime, a fanfare when first */
  finish(first: boolean) {
    const c = audio();
    if (!c) return;
    (first ? [523, 659, 784, 1047, 1319] : [659, 784, 1047]).forEach((f, i) => tone(c, f, i * 0.09, 0.45, 'triangle', 0.08));
  },
};

/** a soft engine hum whose pitch follows my speed; fades out when the sound is off */
export const engine = {
  set(speed: number) {
    const c = audio();
    if (!c || (speed <= 0 && !eng)) {
      if (eng) eng.gain.gain.setTargetAtTime(0, eng.c.currentTime, 0.08);
      return;
    }
    if (!eng || eng.c !== c) {
      engine.stop();
      const a = c.createOscillator();
      const b = c.createOscillator();
      const f = c.createBiquadFilter();
      const gain = c.createGain();
      a.type = 'sawtooth';
      b.type = 'triangle';
      f.type = 'lowpass';
      f.frequency.value = 420;
      gain.gain.value = 0;
      a.connect(f);
      b.connect(f);
      f.connect(gain).connect(c.destination);
      a.start();
      b.start();
      eng = { c, a, b, gain };
    }
    const hz = 34 + speed * 0.36;
    eng.a.frequency.setTargetAtTime(hz, c.currentTime, 0.12);
    eng.b.frequency.setTargetAtTime(hz * 2.02, c.currentTime, 0.12);
    eng.gain.gain.setTargetAtTime(speed > 0 ? 0.03 : 0, c.currentTime, 0.15);
  },
  stop() {
    if (!eng) return;
    const { c, a, b, gain } = eng;
    eng = null;
    try {
      gain.gain.setTargetAtTime(0, c.currentTime, 0.06);
      a.stop(c.currentTime + 0.3);
      b.stop(c.currentTime + 0.3);
    } catch {
      // already stopped
    }
  },
};
