// The Sadak Sprint road: one canvas the size of the stage, moved on and painted every frame (my car predicted here, the others as ghosts)
import { useEffect, useRef } from 'react';
import { geoOf, paint, paintMem, type Geo, type Look } from './paint';
import type { Frame } from './useRace';

interface Props {
  frame: (dt: number) => Frame;
  look: Look;
  /** after each paint: the gauge, the race map and the seats follow */
  onFrame?: (f: Frame, g: Geo) => void;
}

export function Road({ frame, look, onFrame }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ frame, look, onFrame });
  cb.current = { frame, look, onFrame };

  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    let raf = 0;
    let last = performance.now();
    let geo = geoOf(1, 1);
    let dpr = 1;
    // the camera and the cars' nudges, kept between frames
    const mem = paintMem();
    // layout size (not the bounding box: the shell may turn the page)
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, cv.clientWidth);
      const h = Math.max(1, cv.clientHeight);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      geo = geoOf(w, h);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
      last = t;
      const { frame: step, look: lk, onFrame: after } = cb.current;
      const f = step(dt);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(c, geo, f, lk, t, mem);
      after?.(f, geo);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="sr-canvas" aria-hidden />;
}
