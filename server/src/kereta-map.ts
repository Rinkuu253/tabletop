// Peta, kartu, dan hitungan Kereta Nusantara; dipakai server dan client. Petanya bergaya poster: letak kotanya digeser supaya muat di layar HP.

export type Wilayah =
  "sumatra" | "jawa" | "bali" | "kalimantan" | "sulawesi" | "maluku" | "papua";
export const WILAYAH: Record<Wilayah, string> = {
  sumatra: "Sumatra",
  jawa: "Jawa",
  bali: "Bali & Nusa Tenggara",
  kalimantan: "Kalimantan",
  sulawesi: "Sulawesi",
  maluku: "Maluku",
  papua: "Papua",
};

/** x, y dalam persen peta. side = letak nama kotanya */
export interface City {
  name: string;
  x: number;
  y: number;
  w: Wilayah;
  side: "u" | "d" | "l" | "r";
}
const city = (
  name: string,
  x: number,
  y: number,
  w: Wilayah,
  side: City["side"],
): City => ({ name, x, y, w, side });
export const CITIES: readonly City[] = Object.freeze([
  city("Banda Aceh", 8, 9, "sumatra", "u"),
  city("Medan", 19, 22, "sumatra", "r"),
  city("Padang", 10, 42, "sumatra", "d"),
  city("Palembang", 26, 47, "sumatra", "u"),
  city("Lampung", 23, 63, "sumatra", "l"),
  city("Jakarta", 21, 77, "jawa", "l"),
  city("Bandung", 31, 91, "jawa", "d"),
  city("Semarang", 39, 76, "jawa", "u"),
  city("Yogyakarta", 47, 91, "jawa", "d"),
  city("Surabaya", 56, 78, "jawa", "u"),
  city("Denpasar", 68, 89, "bali", "d"),
  city("Kupang", 87, 91, "bali", "d"),
  city("Pontianak", 38, 37, "kalimantan", "l"),
  city("Banjarmasin", 50, 56, "kalimantan", "l"),
  city("Samarinda", 55, 34, "kalimantan", "d"),
  city("Tarakan", 49, 12, "kalimantan", "u"),
  city("Manado", 74, 11, "sulawesi", "u"),
  city("Palu", 68, 34, "sulawesi", "r"),
  city("Makassar", 68, 62, "sulawesi", "r"),
  city("Ambon", 82, 47, "maluku", "u"),
  city("Sorong", 88, 24, "papua", "u"),
  city("Jayapura", 94, 41, "papua", "u"),
  city("Merauke", 93, 68, "papua", "d"),
]);

/** Muatan 0-5, dan 6 = Masinis yang bisa menggantikan muatan apa pun */
export const MUATAN = Object.freeze([
  { name: "Tomat", c: "#d8341f" },
  { name: "Jagung", c: "#f0aa00" },
  { name: "Teh", c: "#2e8b3d" },
  { name: "Garam", c: "#1f7fd0" },
  { name: "Manggis", c: "#8a3fa8" },
  { name: "Kopi", c: "#7a4a22" },
  { name: "Masinis", c: "#10141c" },
]);
export const MASINIS = 6,
  BEBAS = -1,
  LAUT = -2;
/** Isi tumpukan: 14 tiap muatan, 12 Masinis */
export const COPIES = Object.freeze([14, 14, 14, 14, 14, 14, 12]);

/** k = muatan yang diminta; BEBAS = satu muatan pilihan sendiri; LAUT = campur, tapi satu kartu lebih banyak. bend = lengkungnya, persen peta */
export interface Line {
  a: number;
  b: number;
  n: number;
  k: number;
  bend: number;
}
const at = (name: string) => {
  const i = CITIES.findIndex((c) => c.name === name);
  if (i < 0) throw new Error(name);
  return i;
};
const line = (a: string, b: string, n: number, k: number, bend = 0): Line => ({
  a: at(a),
  b: at(b),
  n,
  k,
  bend,
});
export const LINES: readonly Line[] = Object.freeze([
  line("Banda Aceh", "Medan", 2, 0),
  line("Banda Aceh", "Padang", 4, 5, 3),
  line("Medan", "Padang", 3, 1),
  line("Medan", "Palembang", 3, 3),
  line("Padang", "Palembang", 2, 2),
  line("Palembang", "Lampung", 2, 4),
  line("Padang", "Lampung", 3, 0, 3),
  line("Jakarta", "Bandung", 1, BEBAS),
  line("Jakarta", "Semarang", 2, 5),
  line("Bandung", "Yogyakarta", 2, 1),
  line("Semarang", "Yogyakarta", 1, BEBAS),
  line("Semarang", "Surabaya", 2, 3),
  line("Yogyakarta", "Surabaya", 2, 2),
  line("Pontianak", "Banjarmasin", 3, 4),
  line("Pontianak", "Samarinda", 2, 5),
  line("Banjarmasin", "Samarinda", 3, 0),
  line("Samarinda", "Tarakan", 3, 1),
  line("Pontianak", "Tarakan", 4, 2, -2),
  line("Manado", "Palu", 3, 4),
  line("Palu", "Makassar", 4, 3),
  line("Sorong", "Jayapura", 2, BEBAS),
  line("Jayapura", "Merauke", 4, 4),
  line("Sorong", "Merauke", 5, BEBAS, 4),
  line("Lampung", "Jakarta", 1, LAUT),
  line("Palembang", "Pontianak", 2, LAUT),
  line("Medan", "Pontianak", 3, LAUT),
  line("Medan", "Tarakan", 5, LAUT, -3),
  line("Lampung", "Banjarmasin", 4, LAUT),
  line("Semarang", "Banjarmasin", 3, LAUT),
  line("Surabaya", "Banjarmasin", 3, LAUT),
  line("Surabaya", "Denpasar", 2, LAUT),
  line("Surabaya", "Makassar", 3, LAUT),
  line("Denpasar", "Makassar", 4, LAUT),
  line("Denpasar", "Kupang", 3, LAUT),
  line("Banjarmasin", "Makassar", 2, LAUT),
  line("Samarinda", "Palu", 1, LAUT),
  line("Tarakan", "Manado", 4, LAUT),
  line("Tarakan", "Palu", 4, LAUT),
  line("Makassar", "Kupang", 4, LAUT),
  line("Makassar", "Ambon", 3, LAUT),
  line("Palu", "Ambon", 2, LAUT),
  line("Manado", "Sorong", 2, LAUT),
  line("Ambon", "Sorong", 3, LAUT),
  line("Ambon", "Merauke", 3, LAUT),
  line("Kupang", "Merauke", 3, LAUT),
]);

/** Poin tiap jalur menurut panjangnya */
export const LINE_POINTS = Object.freeze([0, 1, 2, 4, 6, 9]);
/** Poin menurut banyaknya wilayah di jaringan terbesar */
export const WILAYAH_POINTS = Object.freeze([0, 0, 2, 5, 8, 12, 16, 20]);
/** Biaya menumpang satu jalur lawan di akhir permainan, dibayar ke pemiliknya */
export const NUMPANG = 3;
/** Rel tiap pemain menurut jumlah pemain, dan banyaknya pesanan kilat */
export const KERETA = Object.freeze({
  normal: { rel: [0, 0, 28, 26, 24, 22], orders: 10, deal: 4 },
  kilat: { rel: [0, 0, 18, 17, 16, 15], orders: 6, deal: 3 },
});
export type KeretaMode = keyof typeof KERETA;
export const keretaMode = (mode: string): KeretaMode =>
  mode === "kilat" ? "kilat" : "normal";
/** Rute yang wajib disimpan di awal, dan banyaknya yang dilihat saat mengambil rute baru */
export const KEEP = 2,
  LOOK = 3;
export const PERON = 3,
  PERON_MAX = 3,
  DECK_TAKE = 2,
  HAND_START = 4;
/** Kartu tambahan di awal untuk yang jalan ke-1, ke-2, dan seterusnya */
export const LATE = Object.freeze([0, 0, 1, 1, 1]);
/** Sisa rel yang membunyikan peluit terakhir */
export const LAST_REL = 2;
/** Berempat atau lebih, tiap jalur muat dua pemain; yang kedua membayar satu kartu lebih */
export const ownersMax = (players: number) => (players >= 4 ? 2 : 1);

const NEAR: readonly (readonly { l: number; to: number }[])[] = Object.freeze(
  CITIES.map((_, c) =>
    LINES.flatMap((x, l) =>
      x.a === c ? [{ l, to: x.b }] : x.b === c ? [{ l, to: x.a }] : [],
    ),
  ),
);

/** Jalan termurah dari satu kota ke kota lain. cost(l) = biaya jalurnya, Infinity = tidak bisa. null = tidak ada jalan */
export function route(
  from: number,
  to: number,
  cost: (l: number) => number,
): { cost: number; lines: number[] } | null {
  const best = CITIES.map(() => Infinity),
    via = CITIES.map(() => -1),
    done = new Set<number>();
  best[from] = 0;
  for (;;) {
    let c = -1;
    for (let i = 0; i < best.length; i++)
      if (!done.has(i) && best[i] < Infinity && (c < 0 || best[i] < best[c]))
        c = i;
    if (c < 0) return null;
    if (c === to) break;
    done.add(c);
    for (const { l, to: d } of NEAR[c]) {
      const v = best[c] + cost(l);
      if (v < best[d]) {
        best[d] = v;
        via[d] = l;
      }
    }
  }
  const lines: number[] = [];
  for (let c = to; c !== from;) {
    const l = via[c];
    lines.unshift(l);
    c = LINES[l].a === c ? LINES[l].b : LINES[l].a;
  }
  return { cost: best[to], lines };
}
/** Kota yang tersambung ke `from` lewat jalur-jalur ini */
export function reach(from: number, has: (l: number) => boolean): Set<number> {
  const got = new Set([from]),
    todo = [from];
  for (let c = todo.pop(); c !== undefined; c = todo.pop())
    for (const { l, to } of NEAR[c])
      if (!got.has(to) && has(l)) {
        got.add(to);
        todo.push(to);
      }
  return got;
}
/** Wilayah terbanyak yang disinggahi satu jaringan yang tersambung */
export function widest(has: (l: number) => boolean): Set<Wilayah> {
  let best = new Set<Wilayah>();
  const seen = new Set<number>();
  LINES.forEach((x, l) => {
    if (!has(l) || seen.has(x.a)) return;
    const net = reach(x.a, has);
    net.forEach((c) => seen.add(c));
    const w = new Set([...net].map((c) => CITIES[c].w));
    if (w.size > best.size) best = w;
  });
  return best;
}

export interface Rute {
  a: number;
  b: number;
  /** Poin kalau tersambung, dan yang hilang kalau tidak */ v: number;
}
const rute = (s: string): Rute[] =>
  s.split(",").map((x) => {
    const [a, b] = x.split("-").map((n) => at(n.trim()));
    return { a, b, v: route(a, b, (l) => LINES[l].n)!.cost };
  });
/** Rute rahasia. Poinnya sama dengan jarak terpendeknya */
export const RUTE: readonly Rute[] = Object.freeze(
  rute(`Banda Aceh-Lampung,Banda Aceh-Jakarta,Banda Aceh-Pontianak,Banda Aceh-Surabaya,Banda Aceh-Samarinda,Medan-Semarang,Medan-Bandung,Medan-Palu,Medan-Banjarmasin,Padang-Pontianak,Padang-Yogyakarta,Padang-Samarinda,
  Palembang-Surabaya,Palembang-Makassar,Palembang-Tarakan,Lampung-Denpasar,Lampung-Samarinda,Jakarta-Makassar,Jakarta-Ambon,Jakarta-Kupang,Jakarta-Banjarmasin,Bandung-Denpasar,Bandung-Palu,Bandung-Kupang,Semarang-Pontianak,Semarang-Merauke,Yogyakarta-Makassar,Yogyakarta-Samarinda,Yogyakarta-Ambon,
  Surabaya-Manado,Surabaya-Sorong,Denpasar-Palu,Denpasar-Jayapura,Denpasar-Ambon,Kupang-Banjarmasin,Kupang-Jayapura,Pontianak-Manado,Pontianak-Sorong,Banjarmasin-Ambon,Banjarmasin-Merauke,Samarinda-Merauke,Samarinda-Manado,Tarakan-Makassar,Tarakan-Jayapura,Tarakan-Surabaya,Manado-Makassar,Manado-Merauke,Palu-Jayapura,Makassar-Sorong`),
);
/** Pesanan kilat, terbuka untuk semua: yang duluan menyambung dapat poinnya */
export const PESANAN: readonly Rute[] = Object.freeze(
  rute(`Banda Aceh-Palembang,Medan-Lampung,Medan-Samarinda,Padang-Jakarta,Palembang-Banjarmasin,Lampung-Semarang,Jakarta-Yogyakarta,Jakarta-Surabaya,Bandung-Surabaya,Semarang-Denpasar,Semarang-Makassar,Yogyakarta-Banjarmasin,Surabaya-Samarinda,Denpasar-Banjarmasin,Denpasar-Merauke,Kupang-Ambon,Kupang-Palu,
  Pontianak-Makassar,Pontianak-Palu,Banjarmasin-Palu,Samarinda-Makassar,Samarinda-Ambon,Tarakan-Sorong,Tarakan-Banjarmasin,Manado-Ambon,Manado-Jayapura,Palu-Sorong,Makassar-Merauke,Ambon-Jayapura`),
);

/** Kartu yang dibutuhkan. second = jalurnya sudah dipakai satu pemain lain */
export const priceOf = (l: number, second: boolean) =>
  LINES[l].n + Number(LINES[l].k === LAUT) + Number(second);
export const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** Apakah bayaran ini pas untuk jalurnya. "" = pas */
export function wrongPay(
  l: number,
  pay: readonly number[],
  second: boolean,
): string {
  const n = priceOf(l, second),
    { k } = LINES[l],
    kinds = pay.flatMap((x, i) => (x && i !== MASINIS ? [i] : []));
  if (total(pay) !== n) return `Jalur ini butuh ${n} kartu`;
  if (k === LAUT) return "";
  if (k >= 0 && kinds.some((x) => x !== k))
    return `Jalur ini butuh kartu ${MUATAN[k].name}`;
  return kinds.length > 1 ? "Pakai satu jenis muatan saja" : "";
}
/** Semua cara membayar yang masuk akal, yang paling hemat dulu. love[i] = seberapa sayang muatan itu dilepas */
export function payments(
  hand: readonly number[],
  l: number,
  second: boolean,
  love: readonly number[] = [],
): number[][] {
  const n = priceOf(l, second),
    { k } = LINES[l],
    joker = hand[MASINIS];
  if (k === LAUT) {
    if (total(hand) < n) return [];
    const pay = Array<number>(7).fill(0),
      left = [...hand],
      order = [0, 1, 2, 3, 4, 5].sort(
        (a, b) => (love[a] ?? 0) - (love[b] ?? 0) || hand[a] - hand[b],
      );
    let need = n;
    for (const i of [...order, MASINIS]) {
      const x = Math.min(need, left[i]);
      pay[i] += x;
      need -= x;
    }
    return [pay];
  }
  const can = (k >= 0 ? [k] : [0, 1, 2, 3, 4, 5]).filter(
    (i) => hand[i] + joker >= n && (hand[i] || joker >= n),
  );
  const ways = can.map((i) => {
    const pay = Array<number>(7).fill(0);
    pay[i] = Math.min(n, hand[i]);
    pay[MASINIS] = n - pay[i];
    return pay;
  });
  const cost = (p: number[]) =>
    p[MASINIS] * 10 +
    total(p.map((x, i) => x * (love[i] ?? 0))) +
    total(p.map((x, i) => (i < MASINIS && x ? hand[i] - x : 0))) * 0.1;
  return ways
    .sort((a, b) => cost(a) - cost(b))
    .filter((p, i, all) => all.findIndex((q) => q.join() === p.join()) === i);
}
