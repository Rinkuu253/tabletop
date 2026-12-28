import { useEffect, useRef, useState } from "react";
import { pacer, type Stage3D } from "./pace";

export interface Fits {
  resize(width: number, height: number, portrait: boolean): void;
  dispose(): void;
}

/** `key` berganti = panggung dibangun ulang. Memasang panggung 3D di kanvas. `flat` = true kalau browser tidak sanggup, supaya layar memakai versi datarnya. */
export function useStage<T extends Fits>(
  load: () => Promise<(canvas: HTMLCanvasElement, giveUp: () => void) => T>,
  key = "",
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<T | null>(null);
  const [state, setState] = useState<"wait" | "on" | "flat">("wait");
  useEffect(() => {
    if (state === "flat") return;
    setState("wait");
    let gone = false,
      watch: ResizeObserver | undefined;
    const giveUp = () => {
      if (gone) return;
      watch?.disconnect();
      stage.current?.dispose();
      stage.current = null;
      setState("flat");
    };
    import("./kit3d")
      .then((k) => {
        if (k.tooSlow()) throw new Error("perangkat terlalu lambat");
        return load();
      })
      .then((make) => {
        const el = canvas.current;
        if (gone || !el) return;
        const s = make(el, giveUp),
          box = el.parentElement!;
        const fit = () => {
          if (box.clientWidth && box.clientHeight)
            s.resize(
              box.clientWidth,
              box.clientHeight,
              innerHeight > innerWidth,
            );
        };
        stage.current = s;
        watch = new ResizeObserver(fit);
        watch.observe(box);
        fit();
        setState("on");
      })
      .catch((e) => {
        console.warn("Tampilan 3D tidak tersedia", e);
        if (!gone) setState("flat");
      });
    return () => {
      gone = true;
      watch?.disconnect();
      stage.current?.dispose();
      stage.current = null;
    };
  }, [key]);
  return { canvas, stage, on: state === "on", flat: state === "flat" };
}

/** Pemutar gerakan: run(f) memanggil f(ms) tiap frame sampai f mengembalikan true. Kalau dihentikan janjinya tetap ditepati, supaya antrean tidak macet. */
export function useReel(game: Stage3D, alive: () => boolean) {
  const stop = useRef(() => {});
  const run = (f: (ms: number) => boolean) =>
    new Promise<void>((done) => {
      stop.current();
      let id = 0;
      const end = () => {
        cancelAnimationFrame(id);
        stop.current = () => {};
        done();
      };
      stop.current = end;
      const t0 = performance.now(),
        due = pacer(game);
      const tick = () => {
        const now = performance.now();
        if (!due(now) && !document.hidden && alive()) {
          id = requestAnimationFrame(tick);
          return;
        }
        if (document.hidden || !alive() || f(now - t0)) return end();
        id = requestAnimationFrame(tick);
      };
      tick();
    });
  return { run, stop };
}
