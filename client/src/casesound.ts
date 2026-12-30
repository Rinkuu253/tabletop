// Bunyi koleksi: peti, pita yang berputar, hasil tiap tier, serpihan, dan item yang dipasang.
import type { Slot, Tier } from "../../server/src/kosmetik-data";
import { fx, play, type SoundId } from "./sound";

/** Kait peti terlepas, tutupnya berderit, lalu pitanya mulai jalan */
export const unlock = () =>
  fx((tone, noise) => {
    for (const t of [0, 0.11]) {
      noise(t, 2600, 0.03, 0.6, 3);
      tone(t, 340, 0.05, 0.25, "square", 180);
    }
    tone(0.2, 90, 0.28, 0.12, "sawtooth", 170);
    noise(0.22, 900, 0.4, 0.3, 0.7);
  });

/** Ketukan tiap kotak lewat. `gap` = jeda dari ketukan sebelumnya (ms): makin pelan pitanya, makin berat bunyinya.
    Bunyinya sama untuk semua hasil, supaya tidak membocorkan isinya */
export const tick = (gap: number) =>
  fx((tone, noise) => {
    const slow = Math.min(1, gap / 450);
    tone(
      0,
      980 - slow * 380,
      0.03 + slow * 0.04,
      0.1 + slow * 0.16,
      "square",
      620 - slow * 260,
    );
    noise(0, 2800 - slow * 900, 0.02 + slow * 0.02, 0.15 + slow * 0.35, 2.5);
  });

/** Pita berhenti: ketukan berat, lalu hening sebentar sebelum hasilnya */
export const stop = () =>
  fx((tone, noise) => {
    noise(0, 500, 0.08, 0.8, 1.4);
    tone(0, 180, 0.16, 0.45, "sine", 70);
  });

const SPARKLE = [2093, 2637, 3136, 3951, 2349, 3520, 2794, 4186];
/** Lagu pendek saat hasilnya terbuka. Makin langka, makin panjang dan ramai */
export const reveal = (tier: Tier) =>
  fx((tone, noise) => {
    const run = (
      from: number,
      gap: number,
      vol: number,
      notes: number[],
      end = 0.5,
    ) =>
      notes.forEach((f, i) =>
        tone(
          from + i * gap,
          f,
          i === notes.length - 1 ? end : gap * 1.6,
          vol,
          "triangle",
        ),
      );
    const chord = (at: number, notes: number[], len: number, vol: number) => {
      for (const f of notes) {
        tone(at, f, len, vol, "triangle");
        tone(at, f * 1.004, len, vol * 0.5, "sawtooth");
      }
    };
    const glitter = (from: number, n: number, gap: number) => {
      for (let i = 0; i < n; i++)
        tone(from + i * gap, SPARKLE[i % SPARKLE.length], 0.16, 0.055);
    };
    switch (tier) {
      case "common":
        run(0, 0.09, 0.2, [523, 659], 0.25);
        break;
      case "uncommon":
        run(0, 0.09, 0.2, [523, 659, 784], 0.35);
        break;
      case "rare":
        run(0, 0.08, 0.2, [587, 740, 880, 1175], 0.6);
        glitter(0.36, 5, 0.07);
        break;
      case "epic":
        noise(0, 220, 0.5, 0.8, 0.6);
        tone(0, 150, 0.5, 0.45, "sine", 45);
        run(0.12, 0.085, 0.18, [440, 554, 659, 880, 1109], 0.3);
        chord(0.56, [440, 659, 880, 1109], 1.1, 0.09);
        glitter(0.62, 10, 0.075);
        break;
      case "legendary": // gemuruh naik, dentuman, terompet, lalu gemerlap panjang
        noise(0, 500, 0.6, 0.3, 0.5);
        tone(0, 110, 0.55, 0.22, "sawtooth", 440);
        tone(0, 220, 0.55, 0.12, "triangle", 880);
        noise(0.56, 170, 1, 1, 0.5);
        tone(0.56, 140, 0.9, 0.6, "sine", 34);
        run(0.6, 0.13, 0.22, [523, 523, 523, 698, 880], 0.3);
        chord(1.25, [349, 523, 698, 880, 1047], 0.5, 0.075);
        chord(1.72, [392, 587, 784, 988, 1175], 0.45, 0.075);
        chord(2.15, [523, 659, 784, 1047, 1319], 1.7, 0.08);
        noise(2.15, 6000, 0.9, 0.22, 0.5);
        glitter(2.2, 20, 0.08);
    }
  });

/** Item dobel pecah jadi serpihan; dibunyikan setelah hasilnya */
export const shatter = (wait: number) =>
  fx((tone, noise) => {
    noise(wait, 4200, 0.2, 0.4, 0.8);
    [2960, 2489, 3322, 2217, 2794, 1976].forEach((f, i) =>
      tone(wait + 0.03 + i * 0.055, f, 0.12, 0.09, "sine", f * 0.94),
    );
  });
/** Serpihan berkumpul naik, sebelum bunyi hasil tukarannya */
export const forge = () =>
  fx((tone) => {
    for (let i = 0; i < 9; i++)
      tone(i * 0.05, 700 * 1.13 ** i, 0.09, 0.08 + i * 0.008, "sine");
  });
export const FORGE = 0.5;

const WEAR: Record<Slot, SoundId> = {
  punggung: "flip",
  uno: "flip",
  rumah: "build",
  pion: "step",
  dadu: "dice",
  bingkai: "sticker",
  warga: "step",
  piring: "coin",
  alas: "flip",
  catur: "step",
  stik: "dice",
  kampung: "build",
  kapal: "splash",
  karavan: "step",
};
/** Memasang item memakai bunyi bendanya di game; melepasnya satu gesekan pelan */
export const worn = (slot: Slot, on: boolean) => play(on ? WEAR[slot] : "card");

/** Poin masuk di halaman hasil, setelah lagu menang atau kalah. Makin banyak poinnya, makin lama gemerincingnya */
export const points = (n: number) =>
  fx((tone) => {
    const coins = Math.min(12, 3 + Math.floor(n / 15));
    for (let i = 0; i < coins; i++)
      tone(1.3 + i * 0.07, 1175 + i * 55, 0.06, 0.07, "square");
    tone(1.3 + coins * 0.07, 1976, 0.3, 0.1, "square");
  });
