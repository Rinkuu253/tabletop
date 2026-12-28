// Lapangan kanvas untuk game arkade sendirian: ukurannya pas di layar, dan digambar tiap bingkai.
import { useEffect, useRef } from "react";
import { useSize } from "./ukuran";

/** `W`×`H`: ukuran lapangan dalam satuan game. `frame` dipanggil tiap bingkai dengan detik yang lewat (0 selama tab ditinggal) */
export function useField(
  W: number,
  H: number,
  frame: (g: CanvasRenderingContext2D, dt: number) => void,
) {
  const canvas = useRef<HTMLCanvasElement>(null),
    fn = useRef(frame);
  fn.current = frame;
  const { ref, w, h } = useSize(),
    s = Math.max(0, Math.min((w - 12) / W, (h - 8) / H)),
    dpr = Math.min(2, devicePixelRatio);
  useEffect(() => {
    let raf = 0,
      last = performance.now();
    const loop = (now: number) => {
      const dt = document.hidden ? 0 : Math.min(0.04, (now - last) / 1000);
      last = now;
      const el = canvas.current,
        g = el?.width ? el.getContext("2d") : null;
      if (el && g) {
        g.setTransform(el.width / W, 0, 0, el.width / W, 0, 0);
        fn.current(g, dt);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return {
    ref,
    canvas: {
      ref: canvas,
      width: Math.round(W * s * dpr),
      height: Math.round(H * s * dpr),
      style: { width: W * s, height: H * s, borderRadius: 14 },
    },
  };
}
