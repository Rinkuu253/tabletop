// Daftar game berdua di satu HP. Game baru: satu baris di sini; yang jalannya serentak taruh layarnya di langsung/.
import type { FC } from "react";
import { ART, At, INK, T } from "../Art";

export interface Duel {
  id: string;
  name: string;
  /** Dua atau tiga kata di kotaknya */
  about: string;
  /** Satu dua kalimat di layar persiapan */
  how: string;
  g: string;
  b: string;
  t: string;
  Draw: FC;
  /** Kedua pemain bergerak serentak; layarnya di langsung/<id>.tsx */
  live?: boolean;
}

const Puck = () => (
  <>
    <rect
      x="34"
      y="10"
      width="132"
      height="180"
      rx="26"
      fill="#e9f4ff"
      stroke={INK}
      strokeWidth="6"
    />
    <path d="M34 100h132" stroke="#d9381e" strokeWidth="5" />
    <circle
      cx="100"
      cy="100"
      r="28"
      fill="none"
      stroke="#2b5c9e"
      strokeWidth="4"
    />
    <path d="M72 13h56M72 187h56" stroke={INK} strokeWidth="11" />
    <At x={80} y={150}>
      <circle r="24" fill="#2b5c9e" stroke={INK} strokeWidth="5" />
      <circle r="10" fill="#8fb6ec" />
    </At>
    <At x={124} y={52}>
      <circle r="24" fill="#d9381e" stroke={INK} strokeWidth="5" />
      <circle r="10" fill="#f7a08f" />
    </At>
    <circle cx="112" cy="104" r="13" fill={INK} />
  </>
);
const Tank = ({ c }: { c: string }) => (
  <>
    <rect x="-30" y="-25" width="60" height="13" rx="5" fill={INK} />
    <rect x="-30" y="12" width="60" height="13" rx="5" fill={INK} />
    <rect
      x="-24"
      y="-18"
      width="48"
      height="36"
      rx="9"
      fill={c}
      stroke={INK}
      strokeWidth="4"
    />
    <rect
      x="4"
      y="-5"
      width="38"
      height="10"
      rx="4"
      fill={c}
      stroke={INK}
      strokeWidth="4"
    />
    <circle r="11" fill={c} stroke={INK} strokeWidth="4" />
  </>
);
const Tanks = () => (
  <>
    <At x={62} y={136} r={-38}>
      <Tank c="#3d8ae0" />
    </At>
    <At x={142} y={60} r={140}>
      <Tank c="#e8553a" />
    </At>
    <circle
      cx="103"
      cy="104"
      r="8"
      fill="#f2b01e"
      stroke={INK}
      strokeWidth="4"
    />
    <rect
      x="128"
      y="120"
      width="44"
      height="22"
      rx="5"
      fill="#8a6a45"
      stroke={INK}
      strokeWidth="4"
    />
    <rect
      x="30"
      y="48"
      width="22"
      height="44"
      rx="5"
      fill="#8a6a45"
      stroke={INK}
      strokeWidth="4"
    />
  </>
);
const Fast = () => (
  <>
    <rect
      x="20"
      y="16"
      width="160"
      height="80"
      rx="18"
      fill="#e8553a"
      stroke={INK}
      strokeWidth="5"
    />
    <rect
      x="20"
      y="104"
      width="160"
      height="80"
      rx="18"
      fill="#3d8ae0"
      stroke={INK}
      strokeWidth="5"
    />
    <At x={100} y={56} r={180}>
      <T size={44} fill="#fff">
        7+5?
      </T>
    </At>
    <path
      d="M112 108l-34 40h22l-12 32 40-46h-24z"
      fill="#ffd34d"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
  </>
);

const table = (
  id: keyof typeof ART,
  name: string,
  about: string,
  how: string,
): Duel => ({
  id,
  name,
  about,
  how,
  g: ART[id].g,
  b: ART[id].b,
  t: ART[id].t,
  Draw: ART[id].Draw,
});

export const DUELS: Duel[] = [
  table(
    "pool",
    "Billiard",
    "8-Ball dan 9-Ball",
    "Menyodok bergantian di satu layar.",
  ),
  table(
    "bola",
    "Mini Soccer",
    "Sentil pion, cetak gol",
    "Susun formasi satu per satu, lalu bergantian menyentil pion.",
  ),
  {
    id: "hoki",
    name: "Hoki Meja",
    about: "Adu cepat jari",
    how: "Taruh HP di antara kalian. Geser pemukul di paruh lapanganmu. Duluan 7 gol menang.",
    g: "#4a8fd0",
    b: "#16345c",
    t: "#fff",
    Draw: Puck,
    live: true,
  },
  {
    id: "tank",
    name: "Adu Tank",
    about: "Satu tombol",
    how: "Tankmu berputar sendiri. Tahan tombol untuk maju ke arah moncongnya, tiap tekan juga menembak. Duluan 5 kena menang.",
    g: "#8fb96a",
    b: "#2d4a22",
    t: "#fff",
    Draw: Tanks,
    live: true,
  },
  {
    id: "cepat",
    name: "Adu Cepat",
    about: "Refleks dan hitungan",
    how: "Duduk berhadapan, satu pegang atas satu pegang bawah. Tantangannya berganti-ganti. Duluan 7 poin menang.",
    g: "#f2b01e",
    b: "#5a3d05",
    t: "#fff",
    Draw: Fast,
    live: true,
  },
  table(
    "gundu",
    "Gundu",
    "Sentil kelereng",
    "Menyentil bergantian. Gundu yang keluar lingkaran jadi milikmu.",
  ),
  table(
    "catur",
    "Catur",
    "Tanpa jam",
    "Putih di bawah, hitam di atas. Duduk berhadapan atau oper HP-nya.",
  ),
  table("xox", "XOX", "Tiga atau lima", "Bergantian menaruh tanda."),
  table("congklak", "Congklak", "Sebar biji", "Bergantian memilih lubang."),
  table(
    "balik",
    "Balik Warna",
    "Jepit dan balik",
    "Jepit keping lawan supaya jadi warnamu.",
  ),
  table(
    "labirin",
    "Pagar Labirin",
    "Balapan berpagar",
    "Sampai ke seberang duluan, sambil memagari jalan lawan.",
  ),
  table(
    "macanan",
    "Macanan",
    "Macan lawan orang",
    "Satu jadi macan, satu mengepung. Perannya diundi.",
  ),
  table(
    "surakarta",
    "Surakarta",
    "Makan lewat lingkaran",
    "Permainan Jawa di papan 6×6.",
  ),
  table(
    "halma",
    "Halma",
    "Lompat beruntun",
    "Pindahkan semua pionmu ke seberang.",
  ),
];
export const duelOf = (id: string) => DUELS.find((d) => d.id === id);
