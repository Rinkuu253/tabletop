// Gambar kotak bab di halaman Belajar. Bab Dasar dan Jagat memakai gambar gamenya sendiri.
import type { FC } from "react";
import { ART, At, INK, PAPER, RED, T, YELLOW, GREEN, BLUE } from "../Art";

const Peta = () => (
  <>
    <path
      d="M16 38l56-18 56 18 56-18v124l-56 18-56-18-56 18z"
      fill={PAPER}
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M72 20v124M128 38v124" stroke={INK} strokeWidth="3" opacity=".3" />
    <path d="M28 66q22-20 36 4t-12 36q-30 4-24-40z" fill={GREEN} />
    <path d="M140 84q30-18 34 14t-26 40q-26-6-8-54z" fill={GREEN} />
    <path d="M88 118q18-8 28 10l-12 20-22-8z" fill={BLUE} />
    <path
      d="M50 88C80 60 100 110 150 104"
      fill="none"
      stroke={RED}
      strokeWidth="6"
      strokeDasharray="10 10"
      strokeLinecap="round"
    />
    <path d="M142 96l18 18M160 96l-18 18" stroke={RED} strokeWidth="8" />
  </>
);

/** `name`: judul pendek di kotaknya */
export const CHAPTER_ART: Record<
  string,
  { name: string; g: string; b: string; t: string; Draw: FC }
> = {
  dasar: { ...ART.rempah, name: "Dasar Rempah" },
  jagat: { ...ART.jagat, name: "Jagat Rempah" },
  mahjong: { ...ART.mahjong, name: "Mahjong" },
  satu: { ...ART.satu, name: "Sikat" },
  truf: { ...ART.truf, name: "Truf" },
  catur: { ...ART.catur, name: "Catur" },
  juragan: { ...ART.juragan, name: "Tuan Tanah" },
  peta: {
    name: "Peta Jagat",
    g: "#3f9a8f",
    b: "#123f3a",
    t: "#fff",
    Draw: Peta,
  },
};
