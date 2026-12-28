// Isi dek dan hitungan harga Juragan Permata, dipakai server dan client. Nama, angka, dan aturannya karangan sendiri; jangan menyalin dari game lain.

/** Lima permata, disebut dengan nomornya: 0 intan, 1 kecubung, 2 bacan, 3 delima, 4 ambar */
export const GEMS = [
  { name: "Intan", c: "#d9f1fb", d: "#5fa9c8", t: "#10141c" },
  { name: "Kecubung", c: "#8b4fc4", d: "#54258a", t: "#fff" },
  { name: "Bacan", c: "#17a673", d: "#0a5f42", t: "#fff" },
  { name: "Delima", c: "#e03a3f", d: "#8f1220", t: "#fff" },
  { name: "Ambar", c: "#f5a81c", d: "#a55a00", t: "#10141c" },
] as const;
/** Banyaknya tiap permata, urut nomornya */
export type Pile = number[];
export const KINDS = [0, 1, 2, 3, 4],
  none = (): Pile => [0, 0, 0, 0, 0],
  total = (x: Pile) => x[0] + x[1] + x[2] + x[3] + x[4];

export const TYPES = ["Cincin", "Kalung", "Gelang", "Anting"] as const;
export type Perk = "pendulang" | "penawar" | "peti" | "penukar";
export const PERKS: Record<
  Perk,
  { name: string; about: string; points: number }
> = {
  pendulang: {
    name: "Pendulang",
    about: "Tiap mengambil nampan, kamu dapat 1 butir acak lagi.",
    points: 1,
  },
  penawar: {
    name: "Penawar",
    about: "Semua perhiasan 1 butir lebih murah untukmu.",
    points: 0,
  },
  peti: {
    name: "Peti Jati",
    about: "Kotakmu muat 4 butir lebih banyak.",
    points: 2,
  },
  penukar: {
    name: "Penukar",
    about:
      "Tiap membeli, satu butir yang kurang cukup diganti 1 butir apa saja.",
    points: 1,
  },
};
/** 0 = perajin (potongan harga atau keahlian), 1 = perhiasan (poin) */
export type Row = 0 | 1;
export interface PermataCard {
  id: number;
  row: Row;
  name: string;
  cost: Pile;
  points: number;
  /** Perajin: permata yang jadi lebih murah. Perhiasan: permata utamanya */ gem: number;
  perk: Perk | null;
  /** Nomor di TYPES, -1 untuk perajin */ type: number;
}

const at = (g: number, ...xs: [number, number][]) => {
  const c = none();
  for (const [d, n] of xs) c[(g + d) % 5] += n;
  return c;
};
const SKILL = ["Penggosok", "Pengasah", "Pemahat", "Pemoles", "Penatah"];
const list: Omit<PermataCard, "id">[] = [
  ...KINDS.flatMap((g) =>
    (
      [
        [at(g, [1, 1], [2, 1]), 0],
        [at(g, [2, 1], [3, 1], [4, 1]), 0],
        [at(g, [1, 2], [3, 1]), 0],
        [at(g, [4, 2], [2, 2]), 1],
        [at(g, [3, 3], [1, 2]), 2],
      ] as [Pile, number][]
    ).map(([cost, points], i) => ({
      row: 0 as Row,
      name: `${SKILL[i]} ${GEMS[g].name}`,
      cost,
      points,
      gem: g,
      perk: null,
      type: -1,
    })),
  ),
  ...(Object.keys(PERKS) as Perk[]).flatMap((perk, i) =>
    [0, 2].map((k) => ({
      row: 0 as Row,
      name: PERKS[perk].name,
      cost: at(i + k, [0, 2], [1, 1], [3, 1]),
      points: PERKS[perk].points,
      gem: -1,
      perk,
      type: -1,
    })),
  ),
  ...KINDS.flatMap((g) =>
    (
      [
        [at(g, [0, 3], [1, 1]), 2],
        [at(g, [0, 2], [2, 2], [3, 1]), 3],
        [at(g, [0, 4], [4, 1]), 3],
        [at(g, [0, 3], [1, 3]), 4],
        [at(g, [0, 2], [1, 2], [3, 2]), 3],
        [at(g, [0, 5], [2, 2]), 5],
        [at(g, [0, 3], [2, 3], [4, 2]), 5],
        [at(g, [0, 6], [3, 3]), 7],
      ] as [Pile, number][]
    ).map(([cost, points], i) => ({
      row: 1 as Row,
      name: `${TYPES[(g + i) % 4]} ${GEMS[g].name}`,
      cost,
      points,
      gem: g,
      perk: null,
      type: (g + i) % 4,
    })),
  ),
];
/** Semua kartu; nomornya sama dengan letaknya di sini */
export const CARDS: readonly PermataCard[] = Object.freeze(
  list.map((c, id) =>
    Object.freeze({ ...c, cost: Object.freeze(c.cost) as Pile, id }),
  ),
);

/** need = banyaknya tiap jenis perhiasan (urut TYPES); crew = jumlah perajin; mix = perajin untuk sekian permata berbeda */
export interface Order {
  name: string;
  need: Pile;
  crew: number;
  mix: number;
}
const order = (name: string, need: number[], crew = 0, mix = 0): Order =>
  Object.freeze({ name, need, crew, mix });
export const ORDERS: readonly Order[] = Object.freeze([
  order("Pengantin", [1, 1, 0, 1]),
  order("Penari", [0, 0, 2, 1]),
  order("Kolektor", [2, 0, 1, 0]),
  order("Biduan", [0, 2, 0, 1]),
  order("Bangsawan", [1, 1, 1, 0]),
  order("Si Kembar", [1, 0, 0, 2]),
  order("Nakhoda", [0, 1, 2, 0]),
  order("Nenek Gaul", [0, 0, 1, 2]),
  order("Juru Lelang", [2, 1, 0, 0]),
  order("Balai Latihan", [0, 0, 0, 0], 6),
  order("Sanggar", [0, 0, 0, 0], 0, 4),
]);
export const orderText = (o: Order) =>
  o.crew
    ? `${o.crew} perajin`
    : o.mix
      ? `Perajin ${o.mix} permata berbeda`
      : o.need
          .flatMap((n, i) => (n ? [`${n} ${TYPES[i].toLowerCase()}`] : []))
          .join(", ");
/** Yang pertama, dan semua yang menyusul */
export const FIRST = 4,
  LATER = 2;

export const goalOfPermata = (mode: string) => (mode === "kilat" ? 20 : 36);
export const ROW = 4,
  TRAY_MAX = 5,
  REFILL = 2,
  BOX = 9,
  CHEST = 4,
  SALE_MAX = 3,
  EACH = 17;
export const traysFor = (players: number) => players + 1;

/** Yang dimiliki satu pemain, sejauh dibutuhkan untuk menghitung harga dan pesanan */
export interface Purse {
  gems: Pile;
  cut: Pile;
  perks: Perk[];
  types: Pile;
  crew: number;
}
export const boxOf = (p: Pick<Purse, "perks">) =>
  BOX + (p.perks.includes("peti") ? CHEST : 0);
export const fits = (o: Order, p: Purse) =>
  p.crew >= o.crew &&
  (!o.mix || p.cut.filter((n) => n > 0).length >= o.mix) &&
  o.need.every((n, i) => p.types[i] >= n);

export const needOfCard = (c: PermataCard, p: Purse): Pile =>
  c.cost.map((n, i) => Math.max(0, n - p.cut[i]));
/** Butir yang dibebaskan: obral di ujung kanan, ditambah Penawar untuk perhiasan */
export const freeOf = (c: PermataCard, p: Purse, sale: number) =>
  sale + (c.row === 1 && p.perks.includes("penawar") ? 1 : 0);
/** Pengganti untuk `miss` butir yang kurang */
const extraFor = (miss: number, p: Purse) =>
  miss > 0 ? miss * 2 - (p.perks.includes("penukar") ? 1 : 0) : 0;
export interface Quote {
  /** Usulan pembayaran */ pay: Pile;
  ok: boolean;
  /** Butir yang masih kurang kalau belum mampu */ lack: number;
  /** Butir pengganti di dalam pay */ extra: number;
}
export function quote(c: PermataCard, p: Purse, sale: number): Quote {
  const need = needOfCard(c, p),
    pay = need.map((n, i) => Math.min(n, p.gems[i]));
  let free = freeOf(c, p, sale);
  const miss = Math.max(0, total(need) - total(pay) - free);
  free = Math.max(0, free - (total(need) - total(pay)));
  // Potongan yang tersisa menghemat permata yang paling sedikit tersisa di kotak
  for (; free > 0 && total(pay) > 0; free--) {
    let k = -1;
    for (const i of KINDS)
      if (pay[i] && (k < 0 || p.gems[i] - pay[i] < p.gems[k] - pay[k])) k = i;
    pay[k]--;
  }
  const extra = extraFor(miss, p),
    spare = total(p.gems) - total(pay);
  if (spare < extra)
    return { pay, ok: false, lack: Math.ceil((extra - spare) / 2), extra: 0 };
  if (miss)
    for (let n = extra; n > 0; n--) {
      let k = -1;
      for (const i of KINDS)
        if (
          p.gems[i] > pay[i] &&
          (k < 0 || p.gems[i] - pay[i] > p.gems[k] - pay[k])
        )
          k = i;
      pay[k]++;
    }
  return { pay, ok: true, lack: 0, extra };
}
/** Bayaran pilihan pemain: butir pengganti harus pas, tidak kurang dan tidak lebih. Hasilnya selisihnya; 0 = sah */
export function payGap(
  c: PermataCard,
  p: Purse,
  sale: number,
  pay: Pile,
): number {
  const need = needOfCard(c, p);
  let under = 0,
    over = 0;
  for (const i of KINDS) {
    under += Math.max(0, need[i] - pay[i]);
    over += Math.max(0, pay[i] - need[i]);
  }
  return extraFor(under - freeOf(c, p, sale), p) - over;
}
