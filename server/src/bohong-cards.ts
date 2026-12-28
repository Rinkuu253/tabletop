// Isi kotak bekal di Bohong Dong, dipakai server dan client.
export type Bekal =
  | "tempe"
  | "telur"
  | "sosis"
  | "lemper"
  | "pisang"
  | "cabai"
  | "jengkol"
  | "kerupuk"
  | "semangka"
  | "udang"
  | "campur";
export const BEKAL: Record<Bekal, { name: string; c: string }> = {
  tempe: { name: "Tempe", c: "#f3d9a4" },
  telur: { name: "Telur", c: "#ffd2c2" },
  sosis: { name: "Sosis", c: "#ffe07a" },
  lemper: { name: "Lemper", c: "#cfeeb4" },
  pisang: { name: "Pisang", c: "#bfe3ff" },
  cabai: { name: "Cabai", c: "#d5f0df" },
  jengkol: { name: "Jengkol", c: "#e2d4f5" },
  kerupuk: { name: "Kerupuk", c: "#ffc48f" },
  semangka: { name: "Semangka", c: "#c8f3ec" },
  udang: { name: "Udang", c: "#d3dcf7" },
  campur: { name: "Nasi Campur", c: "#10141c" },
};
export const BEKAL_KINDS = (Object.keys(BEKAL) as Bekal[]).filter(
  (k) => k !== "campur",
);
/** Nasi Campur dianggap jujur, apa pun yang diakui */
export const WILDS = 2,
  MAX_PLAY = 4;
export const honest = (kind: Bekal, claim: Bekal) =>
  kind === claim || kind === "campur";
/** Banyaknya jenis makanan, lembar tiap jenis, dan kartu per orang */
export const boxOf = (players: number, mode: string) => {
  const deal = mode === "kilat" ? 6 : 8,
    copies = players > 5 ? 5 : 4;
  return {
    deal,
    copies,
    kinds: Math.min(
      BEKAL_KINDS.length,
      Math.max(4, Math.ceil((players * deal - WILDS) / copies)),
    ),
  };
};
