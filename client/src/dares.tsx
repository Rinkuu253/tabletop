// Tantangan acak Tebak Gambar: nama, aturan, dan gambarnya. Dipakai lobby, meja, dan panduan.
import type { ReactNode } from "react";
import type { DareId } from "../../server/src/gambar-data";
import "./gambar.css";

const INK = {
  stroke: "#1b1512",
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
export const DARES: Record<
  DareId,
  { name: string; about: string; tint: string; art: ReactNode }
> = {
  warna: {
    name: "Satu warna",
    tint: "#ffd9cf",
    about:
      "Warnanya diundi, dan cuma itu yang boleh dipakai. Penghapus tetap ada.",
    art: (
      <>
        <path
          d="M24 5C12 5 4 13 4 24s9 19 18 19c5 0 5-4 3-7-2-4 1-7 5-7h6c5 0 8-3 8-8C44 11 35 5 24 5z"
          fill="#f3dcb4"
          {...INK}
        />
        <circle cx="14" cy="17" r="3.600" fill="#fff" {...INK} />
        <circle cx="12" cy="28" r="3.600" fill="#fff" {...INK} />
        <circle cx="35" cy="19" r="3.600" fill="#fff" {...INK} />
        <circle cx="25" cy="13" r="5.200" fill="#d9381e" {...INK} />
      </>
    ),
  },
  tinta: {
    name: "Irit tinta",
    tint: "#d7e6fb",
    about:
      "Panjang garisnya dibatasi, dan pena tebal lebih boros. Goresan yang dibatalkan mengembalikan tintanya.",
    art: (
      <>
        <path
          d="M17 5h14v7l5 5c3 3 4 5 4 9v13c0 3-2 5-5 5H13c-3 0-5-2-5-5V26c0-4 1-6 4-9l5-5z"
          fill="#fff"
          {...INK}
        />
        <path
          d="M8.900 35h30.200v4c0 3-2 4.100-4.100 4.100H13c-2.100 0-4.100-1.100-4.100-4.100z"
          fill="#2f6fd0"
        />
        <path d="M15 5h18v6H15z" fill="#1b1512" {...INK} />
        <path d="M32 20v5M32 28v3" fill="none" {...INK} strokeWidth="2.400" />
      </>
    ),
  },
  sekali: {
    name: "Sekali tarik",
    tint: "#d5efdc",
    about:
      "Seluruh gambar harus jadi satu garis tanpa mengangkat pena. Salah? Batalkan, lalu ulang dari awal.",
    art: (
      <>
        <path
          d="M5 40c10 4 18 0 14-8s-13-4-10 3 20 4 23-8"
          fill="none"
          {...INK}
          strokeWidth="3.400"
          stroke="#2f9a57"
        />
        <path d="M32 27l-1-8L41 5l6 4.500L37 23z" fill="#f2b92e" {...INK} />
        <path d="M32 27l-1-8 6 4z" fill="#f3dcb4" {...INK} />
      </>
    ),
  },
};
export const DarePic = ({ id }: { id: DareId }) => (
  <svg
    className="tg-darepic"
    viewBox="0 0 48 48"
    aria-hidden="true"
    style={{ background: DARES[id].tint }}
  >
    {DARES[id].art}
  </svg>
);
