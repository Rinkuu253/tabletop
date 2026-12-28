// Alat bersama game yang jalannya serentak: kanvas sebesar layar dan putaran gambarnya.
import { useEffect, useRef, type RefObject } from "react";

/** `step` maju dalam detik; `draw` menggambar di koordinat lapangan W×H yang sudah dipasang pas di tengah kanvas */
export function useStageLoop(
  ref: RefObject<HTMLCanvasElement | null>,
  W: number,
  H: number,
  step: (dt: number) => void,
  draw: (g: CanvasRenderingContext2D) => void,
) {
  const fn = useRef({ step, draw });
  fn.current = { step, draw };
  useEffect(() => {
    const el = ref.current!,
      g = el.getContext("2d")!;
    let raf = 0,
      last = performance.now();
    const loop = (now: number) => {
      // Tab yang ditinggal tidak meloncatkan permainan
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = Math.min(2, devicePixelRatio),
        w = Math.round(el.clientWidth * dpr),
        h = Math.round(el.clientHeight * dpr);
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      fn.current.step(dt);
      const s = Math.min(w / W, h / H);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      g.setTransform(s, 0, 0, s, (w - W * s) / 2, (h - H * s) / 2);
      fn.current.draw(g);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ref, W, H]);
  /** Titik layar ke koordinat lapangan */
  return (x: number, y: number): [number, number] => {
    const r = ref.current!.getBoundingClientRect(),
      s = Math.min(r.width / W, r.height / H);
    return [
      (x - r.left - (r.width - W * s) / 2) / s,
      (y - r.top - (r.height - H * s) / 2) / s,
    ];
  };
}
