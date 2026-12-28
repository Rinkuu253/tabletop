// Bunyi billiard: stik, bola kena bola, bantalan, dan bola masuk lubang. Kerasnya mengikuti kerasnya benturan.
import type { Roll } from "../../server/src/table8";
import { ringsOf, type Ring } from "./poolrings";
import { fx, play } from "./sound";

const strike = (loud: number) =>
  fx((tone, noise) => {
    noise(0, 1500, 0.035, 0.35 + loud * 0.6, 1.5);
    tone(0, 620, 0.05, 0.12 + loud * 0.2, "triangle", 300);
  });
const ring = ({ kind, loud }: Ring, wait: number) =>
  fx((tone, noise) => {
    if (kind === "ledak") {
      play("boom");
      return;
    }
    if (kind === "bola") {
      // klik resin yang pendek dan tinggi; makin keras makin terang
      noise(wait, 3600 + loud * 1400, 0.018, 0.9 * loud, 1.6);
      tone(
        wait,
        2100 + loud * 500 + Math.random() * 160,
        0.045,
        0.34 * loud,
        "sine",
        1700,
      );
      if (loud > 0.6) {
        noise(wait, 1300, 0.05, 0.8 * loud, 0.8);
        tone(wait, 840, 0.07, 0.3 * loud, "triangle", 520);
      }
    } else if (kind === "bantalan") {
      // karet: redup dan rendah
      noise(wait, 380, 0.07, 0.75 * loud, 1.2);
      tone(wait, 210, 0.09, 0.4 * loud, "sine", 120);
    } else {
      // jatuh ke lubang, lalu berguling di dalamnya
      noise(wait, 520, 0.09, 0.8, 1.4);
      tone(wait, 260, 0.14, 0.5, "sine", 105);
      [0.13, 0.2, 0.26, 0.31].forEach((t, i) =>
        noise(wait + t, 900 - i * 90, 0.05, 0.34 - i * 0.07, 3),
      );
      tone(wait + 0.13, 1500, 0.03, 0.1, "sine", 1200);
    }
  });

/** Dipanggil tiap gambar dengan nomor frame yang sedang terlihat; bunyi dijadwalkan sedikit di depan supaya tepat waktu */
export function poolSounds(roll: Roll, power: number) {
  const rings = ringsOf(roll),
    AHEAD = 3,
    LATE = 8;
  let next = -1;
  return (f: number) => {
    if (next < 0) {
      strike(Math.min(1, power));
      next = 0;
    }
    for (; next < rings.length && rings[next].at <= f + AHEAD; next++)
      if (f - rings[next].at < LATE)
        ring(rings[next], Math.max(0, (rings[next].at - f) / 60));
  };
}
