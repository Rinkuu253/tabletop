// Tantangan Adu Cepat. Murni tanpa DOM supaya bisa dites.
export type Rnd = () => number;
export interface Soal {
  kind: "hijau" | "hitung" | "warna" | "besar" | "beda";
  ask: string;
  /** Teks besar di atas tombol; "" kalau tidak perlu */
  show: string;
  /** Warna tulisan `show` */
  ink?: string;
  options: string[];
  answer: number;
  /** "hijau": jeda sebelum boleh ditekan, milidetik */
  after?: number;
}
export const WARNA = [
  ["MERAH", "#d9381e"],
  ["BIRU", "#257de0"],
  ["HIJAU", "#1f8a45"],
  ["KUNING", "#d08700"],
] as const;
const int = (rnd: Rnd, a: number, b: number) =>
  a + Math.floor(rnd() * (b - a + 1));
const mix = <T>(xs: T[], rnd: Rnd) => {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
};
const PAIRS = [
  ["O", "Q"],
  ["E", "F"],
  ["8", "B"],
  ["6", "9"],
  ["M", "W"],
  ["P", "R"],
];

const MAKE: Record<Soal["kind"], (rnd: Rnd) => Soal> = {
  hijau: (rnd) => ({
    kind: "hijau",
    ask: "Tekan begitu HIJAU",
    show: "",
    options: ["TEKAN"],
    answer: 0,
    after: int(rnd, 1200, 4000),
  }),
  hitung: (rnd) => {
    const op = int(rnd, 0, 2),
      a = int(rnd, op === 2 ? 2 : 6, op === 2 ? 9 : 19),
      b = int(rnd, 2, op === 2 ? 9 : 12);
    const r = op === 0 ? a + b : op === 1 ? a - b : a * b;
    const options = mix([r, r + int(rnd, 1, 3), r - int(rnd, 1, 3)], rnd);
    return {
      kind: "hitung",
      ask: "Berapa hasilnya?",
      show: `${a} ${"+−×"[op]} ${b}`,
      options: options.map(String),
      answer: options.indexOf(r),
    };
  },
  warna: (rnd) => {
    const word = int(rnd, 0, 3),
      ink = (word + int(rnd, 1, 3)) % 4;
    return {
      kind: "warna",
      ask: "Warna tulisannya apa?",
      show: WARNA[word][0],
      ink: WARNA[ink][1],
      options: WARNA.map((w) => w[0]),
      answer: ink,
    };
  },
  besar: (rnd) => {
    const set = new Set<number>();
    while (set.size < 4) set.add(int(rnd, 10, 99));
    const xs = [...set];
    return {
      kind: "besar",
      ask: "Tekan angka paling BESAR",
      show: "",
      options: xs.map(String),
      answer: xs.indexOf(Math.max(...xs)),
    };
  },
  beda: (rnd) => {
    const [a, b] = PAIRS[int(rnd, 0, PAIRS.length - 1)],
      at = int(rnd, 0, 11);
    return {
      kind: "beda",
      ask: "Tekan yang BEDA sendiri",
      show: "",
      options: Array.from({ length: 12 }, (_, i) => (i === at ? b : a)),
      answer: at,
    };
  },
};
/** Jenis yang sama tidak muncul dua kali berurutan */
export function soal(rnd: Rnd, before?: Soal["kind"]): Soal {
  const kinds = (Object.keys(MAKE) as Soal["kind"][]).filter(
    (k) => k !== before,
  );
  return MAKE[kinds[int(rnd, 0, kinds.length - 1)]](rnd);
}
