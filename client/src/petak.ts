// Tampilan petak khusus papan hidup. Dipakai papan 3D, papan datar, dan lembar rincian petak.
import type { Tile } from "../../server/src/juragan-data";

export type Special =
  | "mini"
  | "gate"
  | "tour"
  | "fog"
  | "lava"
  | "monster"
  | "trap"
  | "chest"
  | "shop"
  | "boss";
/** bg = warna petak, ink = warna tulisannya, dot = warna lingkaran ikon, path = ikon 24x24 */
export const SPECIAL: Record<
  Special,
  { bg: string; ink: string; dot: string; path: string }
> = {
  mini: {
    bg: "#2a1650",
    ink: "#ffffff",
    dot: "#e0338b",
    path: "M7 9h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.500 1.700L14.500 14h-5l-1 1.700A3 3 0 0 1 3 14v-1a4 4 0 0 1 4-4zM8 10.500v3M6.500 12h3M16 11.500h.1M17.500 13h.1M12 9V5",
  },
  gate: {
    bg: "#cdf3e4",
    ink: "#172033",
    dot: "#0f8a62",
    path: "M5 6l6 6-6 6M13 6l6 6-6 6",
  },
  tour: {
    bg: "#cbe6ff",
    ink: "#172033",
    dot: "#1668c4",
    path: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  },
  fog: {
    bg: "#3a3f52",
    ink: "#c9cee0",
    dot: "#5a6178",
    path: "M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .6-1.500 1.200-1.500 2.300M12 18.500v.1",
  },
  lava: {
    bg: "#c8321e",
    ink: "#fff3c4",
    dot: "#ff9d1a",
    path: "M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4 0 2 1 3 2 3 0-4 1-6 2-10z",
  },
  monster: {
    bg: "#dcd2ee",
    ink: "#172033",
    dot: "#5c3d99",
    path: "M5 20V10a7 7 0 0 1 14 0v10l-2.300-2-2.300 2-2.400-2-2.400 2-2.300-2zM9 10h.1M15 10h.1",
  },
  trap: {
    bg: "#f3dcc0",
    ink: "#172033",
    dot: "#b5531a",
    path: "M12 4l9 16H3zM12 10v4M12 17v.1",
  },
  chest: {
    bg: "#ffe9a8",
    ink: "#172033",
    dot: "#9a6b00",
    path: "M4 11h16v8H4zM4 11a8 5 0 0 1 16 0M12 11v4",
  },
  shop: {
    bg: "#d6ecd0",
    ink: "#172033",
    dot: "#2b7a3f",
    path: "M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2",
  },
  boss: {
    bg: "#4a0f18",
    ink: "#ffd9c2",
    dot: "#d9381e",
    path: "M5 4l3 5h8l3-5v8l-2 4-3 1-2 3-2-3-3-1-2-4zM9 12h.1M15 12h.1",
  },
};
export const isSpecial = (t: Tile["t"]): t is Special => t in SPECIAL;
export const ABOUT: Record<Special, string> = {
  mini: "Main mesinnya. Makin jago, makin banyak uang dan tiket.",
  gate: "Jalan pintas: langsung maju jauh.",
  tour: "Berhenti di sini: giliran berikutnya kamu boleh pergi ke petak mana saja.",
  fog: "Belum ada yang membukanya. Bisa lahan, monster, jebakan, peti, atau pandai besi. Waktu membuka lahan, 30% kamu disergap.",
  lava: "Kena lava kalau berhenti di sini. Nanti mendingin jadi tanah baru yang lebih mahal.",
  monster:
    "Lempar satu dadu, ditambah tingkat pedangmu. Kalau cukup tinggi kamu dapat hadiah dan buff Kuat, kalau tidak kamu bayar.",
  trap: "Jebakan acak: bayar, mundur, atau kehilangan satu giliran. Perisai menahannya.",
  chest: "Peti berisi uang, alat, ramuan, atau kartu aksi.",
  shop: "Beli pedang, zirah, atau enchant dengan diskon 25%, atau satu kartu aksi acak.",
  boss: "Petak serangan: pilih gerakanmu melawan naga di tengah papan.",
};
