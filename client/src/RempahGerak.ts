// Gerak kecil di Jalur Rempah dan Jagat Rempah: barang terbang, angka naik turun di tanganmu, dan debu bangunan.
// Semuanya sebentar, di tempatnya saja, dan mati kalau perangkatnya minta gerak dikurangi.
import { useLayoutEffect, useRef } from "react";
import { calm } from "./parts";

const last = new WeakMap<Element, number>();
/** Sentakan kecil di tempat barangnya mendarat */
export const bump = (el: Element | null) => {
  const now = performance.now();
  // Banyak barang yang mendarat hampir bersamaan cukup satu sentakan
  if (!el || now - (last.get(el) ?? -1e9) < 250) return;
  last.set(el, now);
  el.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.14)" },
      { transform: "scale(1)" },
    ],
    { duration: 320, easing: "ease-out" },
  );
};
const still = () => document.hidden || calm();
const chip = (g: number) =>
  document.querySelector(`.rp-hand [data-good="${g}"]`);
export const seatEl = (id: string) =>
  document.querySelector(`[data-seat="${id}"]`);

interface Lemparan {
  good: number;
  from: Element | null;
  to: Element | null;
  delay?: number;
  shift?: number;
  onLand?: () => void;
}
/** Satu ikon barang terbang dari satu tempat ke tempat lain. Gambarnya disalin dari kotak barang di tanganmu */
export const lempar = (
  good: number,
  from: Element | null,
  to: Element | null,
  rest: Pick<Lemparan, "delay" | "shift" | "onLand"> = {},
) => lemparSemua([{ good, from, to, ...rest }]);

/** Banyak barang sekaligus. Semua letaknya diukur dulu, baru ikonnya dipasang: mengukur dan memasang bergantian memaksa browser menata ulang halaman tiap barang */
export function lemparSemua(list: Lemparan[]) {
  if (still()) return;
  const boxes = new Map<Element, DOMRect>(),
    box = (el: Element | null) => {
      if (!el) return;
      if (!boxes.has(el)) boxes.set(el, el.getBoundingClientRect());
      return boxes.get(el)!;
    };
  const ready = list.flatMap((x) => {
    const a = box(x.from),
      b = box(x.to),
      art = chip(x.good)?.querySelector("svg");
    if (!a || !b || !art) return [];
    const el = document.createElement("div");
    el.className = "rp-fly";
    el.setAttribute("aria-hidden", "true");
    el.append(art.cloneNode(true));
    return [{ ...x, a, b, el }];
  });
  document.body.append(...ready.map((r) => r.el));
  for (const { a, b, el, delay = 0, shift = 0, onLand } of ready) {
    const x = a.left + a.width / 2 - 18 + shift,
      y = a.top + a.height / 2 - 18,
      tx = b.left + b.width / 2 - 18,
      ty = b.top + b.height / 2 - 18;
    el.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(.5)`, opacity: 0 },
        {
          transform: `translate(${x}px, ${y - 16}px) scale(1.25)`,
          opacity: 1,
          offset: 0.25,
        },
        {
          transform: `translate(${tx}px, ${ty}px) scale(.7)`,
          opacity: 1,
          offset: 0.92,
        },
        { transform: `translate(${tx}px, ${ty}px) scale(.4)`, opacity: 0 },
      ],
      {
        duration: 850,
        delay,
        easing: "cubic-bezier(.4, .1, .4, 1)",
        fill: "both",
      },
    ).onfinish = () => {
      el.remove();
      onLand?.();
    };
  }
}

/** Selisih yang mengambang di atas kotak barangnya: +2 atau −1 */
function selisih(good: number, d: number) {
  const box = chip(good)?.getBoundingClientRect();
  if (!box || !box.width) return;
  const el = document.createElement("div");
  el.className = `rp-selisih${d < 0 ? " kurang" : ""}`;
  el.setAttribute("aria-hidden", "true");
  el.textContent = d < 0 ? `−${-d}` : `+${d}`;
  document.body.append(el);
  const x = box.left + box.width / 2,
    y = box.top;
  el.animate(
    [
      {
        transform: `translate(${x}px, ${y}px) translate(-50%, 0) scale(.6)`,
        opacity: 0,
      },
      {
        transform: `translate(${x}px, ${y - 14}px) translate(-50%, 0) scale(1.1)`,
        opacity: 1,
        offset: 0.2,
      },
      {
        transform: `translate(${x}px, ${y - 18}px) translate(-50%, 0)`,
        opacity: 1,
        offset: 0.7,
      },
      {
        transform: `translate(${x}px, ${y - 26}px) translate(-50%, 0)`,
        opacity: 0,
      },
    ],
    { duration: 1200, easing: "ease-out", fill: "both" },
  ).onfinish = () => el.remove();
}

/** Mengikuti isi tangan (nomor barang ke banyaknya). Yang dipakai membangun terbang ke bangunan barunya, sisanya cuma ditandai +/− */
export function useTangan(counts: number[]) {
  const was = useRef(counts),
    seen = useRef<WeakSet<Element> | null>(null),
    key = counts.join();
  useLayoutEffect(() => {
    const spots = [
        ...document.querySelectorAll(".rp-town.fresh, .rp-route.fresh"),
      ],
      old = was.current,
      first = !seen.current,
      done = (seen.current ??= new WeakSet());
    const built = first
      ? null
      : (spots.filter((x) => !done.has(x)).at(-1) ?? null);
    spots.forEach((x) => done.add(x));
    was.current = counts;
    if (old.join() === key || old.length !== counts.length || still()) return;
    let k = 0;
    counts.forEach((n, g) => {
      const d = n - old[g];
      if (!d) return;
      selisih(g, d);
      bump(chip(g));
      if (d < 0 && built)
        for (let i = 0; i < Math.min(3, -d); i++)
          lempar(g, chip(g), built, { delay: k++ * 70 });
    });
  });
}
