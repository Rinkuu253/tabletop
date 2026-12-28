// Pilihan billiard di lobby dan daftar bola kacau. Dipakai server dan client.
import type { MagicId } from "./protocol.js";

export interface PoolMode {
  nine: boolean;
  magic: boolean;
  bestOf: number;
}
/** "bo3" = 8-ball biasa; di depannya boleh ada "9" (9-ball) dan "k" (bola kacau), misalnya "9k-bo3" */
export const poolMode = ({ nine, magic, bestOf }: PoolMode) =>
  `${nine ? "9" : ""}${magic ? "k" : ""}${nine || magic ? "-" : ""}bo${bestOf}`;
export const BEST = [1, 3, 5];
export const POOL_MODES = [false, true].flatMap((nine) =>
  [false, true].flatMap((magic) =>
    BEST.map((bestOf) => poolMode({ nine, magic, bestOf })),
  ),
);
export const readPool = (mode: string): PoolMode => {
  const [kind, best] = mode.includes("-") ? mode.split("-") : ["", mode];
  return {
    nine: kind.includes("9"),
    magic: kind.includes("k"),
    bestOf: Number(best.slice(2)) || 1,
  };
};
export const poolName = ({ nine, magic }: Pick<PoolMode, "nine" | "magic">) =>
  `${nine ? "9-Ball" : "8-Ball"}${magic ? " Kacau" : ""}`;

export const MAGIC: Record<
  MagicId,
  { name: string; about: string; color: string }
> = {
  bom: {
    name: "Bom",
    about:
      "Meledak waktu tersenggol cukup keras dan melempar semua bola di dekatnya. Sekali meledak, jadi bola biasa. Aman selama break.",
    color: "#ff4b33",
  },
  berat: {
    name: "Besi",
    about:
      "Tiga kali lebih berat. Susah digeser, dan bola yang menabraknya terpental.",
    color: "#9fb0c8",
  },
  licin: {
    name: "Es",
    about: "Meluncur jauh lebih lama sebelum berhenti.",
    color: "#63d6ff",
  },
  karet: {
    name: "Karet",
    about: "Memantul dari bantalan tanpa kehilangan tenaga.",
    color: "#ff7ad1",
  },
  hantu: {
    name: "Hantu",
    about: "Pindah ke tempat acak setiap habis sodokan.",
    color: "#b48cff",
  },
  emas: {
    name: "Emas",
    about:
      "Yang memasukkannya dengan sah boleh menaruh bola putih di mana saja untuk sodokan berikutnya.",
    color: "#ffc52e",
  },
};
