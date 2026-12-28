// Isi dek Juragan Pasar, dipakai server dan client. Nama, tema, angka, dan teksnya karangan sendiri; jangan menyalin dari game lain.
export type GoodsId =
  | "kopi"
  | "gorengan"
  | "sayur"
  | "ikan"
  | "sandal"
  | "daster"
  | "panci"
  | "akik";
export type PasarAct =
  | "tagih"
  | "keliling"
  | "ramai"
  | "iuran"
  | "utang"
  | "comot"
  | "tukar"
  | "borong"
  | "kulakan"
  | "ogah"
  | "gembok";
/** rent[n - 1] = tagihan kalau lapaknya berisi n barang; panjangnya = isi lapak yang lengkap */
export const GOODS: Record<
  GoodsId,
  { name: string; v: number; rent: number[]; c: string }
> = {
  kopi: { name: "Kopi Sachet", v: 1, rent: [1, 3], c: "#7a4a2b" },
  gorengan: { name: "Gorengan", v: 1, rent: [1, 2, 4], c: "#d08a12" },
  sayur: { name: "Sayur Segar", v: 2, rent: [1, 3, 5], c: "#2f8a3e" },
  ikan: { name: "Ikan Asin", v: 2, rent: [2, 3, 6], c: "#2577a8" },
  sandal: { name: "Sandal Jepit", v: 3, rent: [2, 4, 7], c: "#c9341f" },
  daster: { name: "Daster Batik", v: 3, rent: [2, 5, 8], c: "#8b3f9c" },
  panci: { name: "Panci", v: 2, rent: [1, 2, 4, 6], c: "#55647a" },
  akik: { name: "Batu Akik", v: 4, rent: [3, 7], c: "#0d8077" },
};
export const GOODS_IDS = Object.keys(GOODS) as GoodsId[];
export const needOf = (g: GoodsId) => GOODS[g].rent.length;
/** Tambahan tagihan untuk lapak yang digembok */
export const LOCK_RENT = 3;
export const HAND_MAX = 7,
  PLAYS = 3,
  DEAL = 5,
  IURAN = 2,
  UTANG = 5;

export interface PasarKind {
  type: "uang" | "barang" | "titip" | "aksi";
  name: string;
  /** Nilainya saat dipakai membayar; 0 = tidak laku */
  v: number;
  n: number;
  goods: GoodsId[];
  act?: PasarAct;
  about: string;
}
const ACTS: [PasarAct, string, number, number, string][] = [
  [
    "tagih",
    "Tagih Utang",
    2,
    6,
    "Pilih satu lapakmu dan satu lawan. Dia bayar sebesar tagihan lapak itu.",
  ],
  [
    "keliling",
    "Tagih Keliling",
    3,
    4,
    "Pilih satu lapakmu. Semua lawan bayar sebesar tagihan lapak itu.",
  ],
  [
    "ramai",
    "Pasar Ramai",
    1,
    3,
    "Tagih Utang atau Tagih Keliling berikutnya di giliran ini jadi dua kali lipat.",
  ],
  ["iuran", "Iuran Kebersihan", 2, 3, `Semua lawan bayar ${IURAN} ribu.`],
  ["utang", "Utang Lama", 3, 3, `Satu lawan bayar ${UTANG} ribu.`],
  [
    "comot",
    "Comot",
    3,
    3,
    "Ambil satu barang dari lapak lawan yang belum lengkap.",
  ],
  [
    "tukar",
    "Tukar Guling",
    3,
    3,
    "Tukar satu barangmu dengan satu barang lawan. Lapak yang sudah lengkap tidak bisa disentuh.",
  ],
  [
    "borong",
    "Borong Lapak",
    5,
    2,
    "Ambil satu lapak lawan yang sudah lengkap, seisinya. Tidak mempan kalau digembok.",
  ],
  ["kulakan", "Kulakan", 1, 8, "Ambil 2 kartu lagi dari tumpukan."],
  [
    "ogah",
    "Ogah!",
    4,
    5,
    "Tolak tagihan atau serangan yang kena kamu. Boleh dibalas Ogah lagi. Tidak memakan jatah main.",
  ],
  [
    "gembok",
    "Gembok Lapak",
    3,
    3,
    `Pasang di lapakmu yang lengkap: tagihannya naik ${LOCK_RENT} dan tidak bisa diborong.`,
  ],
];
/** Titipan: satu kartu yang boleh dianggap salah satu dari dua barang */
const MIXED: [GoodsId, GoodsId, number][] = [
  ["kopi", "akik", 2],
  ["gorengan", "sayur", 1],
  ["ikan", "sandal", 2],
  ["daster", "panci", 1],
  ["gorengan", "ikan", 1],
  ["sayur", "sandal", 1],
  ["panci", "kopi", 1],
];
const CASH: [number, number][] = [
  [1, 6],
  [2, 5],
  [3, 4],
  [4, 3],
  [5, 2],
  [10, 1],
];

export const PASAR: Record<string, PasarKind> = Object.fromEntries<PasarKind>([
  ...CASH.map(([v, n]): [string, PasarKind] => [
    `u${v}`,
    {
      type: "uang",
      name: `${v} ribu`,
      v,
      n,
      goods: [],
      about: "Masukkan ke laci untuk membayar tagihan.",
    },
  ]),
  ...GOODS_IDS.map((g): [string, PasarKind] => [
    g,
    {
      type: "barang",
      name: GOODS[g].name,
      v: GOODS[g].v,
      n: needOf(g) + 1,
      goods: [g],
      about: `Lapaknya lengkap kalau sudah ${needOf(g)} barang.`,
    },
  ]),
  ...MIXED.map(([a, b, n]): [string, PasarKind] => [
    `${a}-${b}`,
    {
      type: "titip",
      name: "Titipan",
      v: Math.min(GOODS[a].v, GOODS[b].v),
      n,
      goods: [a, b],
      about: `Boleh dianggap ${GOODS[a].name} atau ${GOODS[b].name}, dan boleh dipindah lagi di giliranmu.`,
    },
  ]),
  [
    "serba",
    {
      type: "titip",
      name: "Serba Ada",
      v: 0,
      n: 2,
      goods: GOODS_IDS,
      about:
        "Boleh jadi barang apa saja, dan boleh dipindah lagi di giliranmu. Tidak laku untuk membayar.",
    },
  ],
  ...ACTS.map(([act, name, v, n, about]): [string, PasarKind] => [
    act,
    { type: "aksi", name, v, n, goods: [], act, about },
  ]),
]);
export const PASAR_KINDS = Object.keys(PASAR);
export const rentOf = (g: GoodsId, n: number, lock = false) =>
  n ? GOODS[g].rent[Math.min(n, needOf(g)) - 1] + (lock ? LOCK_RENT : 0) : 0;
export const goalOfPasar = (mode: string) => (mode === "kilat" ? 2 : 3);

export interface PasarCard {
  id: string;
  kind: string;
}
export interface Stall {
  g: GoodsId;
  cards: PasarCard[];
  lock: boolean;
}
export const isFull = (s: Stall) => s.cards.length >= needOf(s.g);
export const worth = (cards: PasarCard[]) =>
  cards.reduce((a, c) => a + PASAR[c.kind].v, 0);

/** Kartu yang sebaiknya dipakai membayar n: kelebihannya sekecil mungkin, dan barang di lapak bagus dipakai belakangan */
export function payment(
  cash: PasarCard[],
  stalls: Stall[],
  n: number,
): string[] {
  const all = [
    ...cash.map((c) => ({ id: c.id, v: PASAR[c.kind].v, pain: 0 })),
    ...stalls.flatMap((s) =>
      s.cards.map((c) => ({
        id: c.id,
        v: PASAR[c.kind].v,
        pain: (isFull(s) ? 60 : 8) + (8 * s.cards.length) / needOf(s.g),
      })),
    ),
  ].filter((x) => x.v > 0);
  const total = all.reduce((a, x) => a + x.v, 0);
  if (total <= n) return all.map((x) => x.id);
  // best[t] = cara termurah mencapai jumlah t
  const best: ({ cost: number; ids: string[] } | null)[] = [
    { cost: 0, ids: [] },
    ...Array(total).fill(null),
  ];
  for (const x of all)
    for (let t = total - x.v; t >= 0; t--) {
      const from = best[t];
      if (!from) continue;
      const cost = from.cost + x.pain + 0.01,
        to = best[t + x.v];
      if (!to || cost < to.cost)
        best[t + x.v] = { cost, ids: [...from.ids, x.id] };
    }
  let pick: { cost: number; ids: string[] } | null = null;
  for (let t = n; t <= total; t++) {
    const b = best[t];
    if (b && (!pick || b.cost + (t - n) * 1.5 < pick.cost))
      pick = { cost: b.cost + (t - n) * 1.5, ids: b.ids };
  }
  return pick!.ids;
}
