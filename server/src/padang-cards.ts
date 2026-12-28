// Kartu dan hitungan poin Nasi Padang; dipakai server dan client. Layar, panduan, dan bot membaca angka yang sama dari sini.

export type Dish =
  | "nasi"
  | "dendeng"
  | "rendang"
  | "ayam"
  | "kakap"
  | "sambal"
  | "esteh"
  | "singkong"
  | "nangka"
  | "timun"
  | "perkedel"
  | "kerupuk";
export interface DishCard {
  id: string;
  kind: Dish;
}
/** Lauk butuh nasi, sayur dicari yang beda, sisanya pelengkap */
export type DishSort = "nasi" | "lauk" | "sayur" | "lain";
interface Info {
  name: string;
  /** Nama di kartu yang sempit */ short: string;
  sort: DishSort;
  /** Lembar di tumpukan */ n: number;
  /** Nilai lauk yang kebagian nasi */ v: number;
  /** Cabai; minus = mendinginkan */ hot: number;
  /** Warna kartu */ c: string;
}

export const DISHES: Record<Dish, Info> = {
  nasi: {
    name: "Nasi",
    short: "Nasi",
    sort: "nasi",
    n: 10,
    v: 0,
    hot: 0,
    c: "#f6efdc",
  },
  dendeng: {
    name: "Dendeng Balado",
    short: "Dendeng",
    sort: "lauk",
    n: 8,
    v: 7,
    hot: 2,
    c: "#f0a08c",
  },
  rendang: {
    name: "Rendang",
    short: "Rendang",
    sort: "lauk",
    n: 9,
    v: 5,
    hot: 1,
    c: "#e6bd90",
  },
  ayam: {
    name: "Ayam Pop",
    short: "Ayam Pop",
    sort: "lauk",
    n: 9,
    v: 4,
    hot: 0,
    c: "#f7d774",
  },
  kakap: {
    name: "Kepala Kakap",
    short: "Kakap",
    sort: "lauk",
    n: 5,
    v: 9,
    hot: 1,
    c: "#f7b45c",
  },
  sambal: {
    name: "Sambal Ijo",
    short: "Sambal",
    sort: "lain",
    n: 6,
    v: 0,
    hot: 1,
    c: "#b9dc7a",
  },
  esteh: {
    name: "Es Teh",
    short: "Es Teh",
    sort: "lain",
    n: 7,
    v: 0,
    hot: -2,
    c: "#a9dcea",
  },
  singkong: {
    name: "Daun Singkong",
    short: "Singkong",
    sort: "sayur",
    n: 6,
    v: 0,
    hot: 0,
    c: "#a5d6a0",
  },
  nangka: {
    name: "Gulai Nangka",
    short: "Nangka",
    sort: "sayur",
    n: 6,
    v: 0,
    hot: 0,
    c: "#f3d58c",
  },
  timun: {
    name: "Timun",
    short: "Timun",
    sort: "sayur",
    n: 6,
    v: 0,
    hot: 0,
    c: "#cdeab0",
  },
  perkedel: {
    name: "Perkedel",
    short: "Perkedel",
    sort: "lain",
    n: 9,
    v: 0,
    hot: 0,
    c: "#f2c98d",
  },
  kerupuk: {
    name: "Kerupuk",
    short: "Kerupuk",
    sort: "lain",
    n: 7,
    v: 0,
    hot: 0,
    c: "#f7dfe3",
  },
};
export const DISH_IDS = Object.keys(DISHES) as Dish[];

/** Lauk yang muat di satu nasi. Semua orang mulai dengan satu nasi */
export const PER_RICE = 2,
  FREE_RICE = 1;
/** Lauk yang tidak kebagian nasi */
export const DRY = 1;
/** Kepala kakap kalau ada orang lain yang juga mengambilnya */
export const KAKAP_SHARED = 3;
/** Tambahan tiap sambal untuk tiap lauk yang kebagian nasi */
export const SAMBAL_PLUS = 1;
/** Nilai 1, 2, atau 3 sayur yang berbeda */
export const VEG = [0, 1, 4, 9];
/** Nilai 0, 1, 2, 3 perkedel; yang keempat memulai tumpukan baru */
export const STACK = [0, 1, 4, 9];
export const ESTEH = 1;
/** Cabai sebanyak ini masih kuat; tiap lebihnya mengurangi poin */
export const HOT_OK = 3,
  HOT_COST = 2;

/** Isi baki menurut jumlah pemain */
export const TRAY: Record<number, number> = { 2: 9, 3: 9, 4: 8, 5: 8, 6: 7 };
export const PADANG_MODES = ["3", "2"];

export interface Bill {
  total: number;
  /** Cabai setelah didinginkan */ hot: number;
  /** Poin yang hilang karena kepedasan */ burn: number;
  /** Tempat lauk di atas nasi */ seats: number;
  /** Lauk yang kebagian nasi, dari kartu ke berapa di piring */ seated: number[];
  lines: { kind: Dish | "sayur" | "pedas"; n: number; v: number }[];
}

/** Hitungan satu piring. `shared`: ada orang lain yang punya Kepala Kakap */
export function billOf(plate: Dish[], shared: boolean): Bill {
  const has = (k: Dish) => plate.reduce((a, x) => a + Number(x === k), 0);
  const seats = (FREE_RICE + has("nasi")) * PER_RICE,
    worth = (k: Dish) => (k === "kakap" && shared ? KAKAP_SHARED : DISHES[k].v);
  // Nasi selalu dipakai lauk yang paling mahal dulu
  const mains = plate
      .map((k, i) => ({ k, i }))
      .filter((x) => DISHES[x.k].sort === "lauk")
      .sort((a, b) => worth(b.k) - worth(a.k) || a.i - b.i),
    eaten = mains.slice(0, seats),
    dry = mains.slice(seats);
  const lines: Bill["lines"] = [],
    add = (kind: Bill["lines"][number]["kind"], n: number, v: number) => {
      if (n) lines.push({ kind, n, v });
    };
  for (const k of ["dendeng", "rendang", "ayam", "kakap"] as const)
    add(
      k,
      has(k),
      eaten.filter((x) => x.k === k).length * worth(k) +
        dry.filter((x) => x.k === k).length * DRY,
    );
  add("sambal", has("sambal"), has("sambal") * SAMBAL_PLUS * eaten.length);
  const veg = [has("singkong"), has("nangka"), has("timun")].sort(
      (a, b) => b - a,
    ),
    sets = Array.from(
      { length: veg[0] },
      (_, i) => VEG[veg.filter((n) => n > i).length],
    );
  add(
    "sayur",
    veg[0] + veg[1] + veg[2],
    sets.reduce((a, b) => a + b, 0),
  );
  const pk = has("perkedel");
  add("perkedel", pk, Math.floor(pk / 3) * STACK[3] + STACK[pk % 3]);
  add(
    "kerupuk",
    has("kerupuk"),
    has("kerupuk") * new Set(eaten.map((x) => x.k)).size,
  );
  add("esteh", has("esteh"), has("esteh") * ESTEH);
  const hot = Math.max(
      0,
      plate.reduce((a, k) => a + DISHES[k].hot, 0),
    ),
    burn = Math.max(0, hot - HOT_OK) * HOT_COST;
  add("pedas", burn && hot, -burn);
  return {
    total: lines.reduce((a, l) => a + l.v, 0),
    hot,
    burn,
    seats,
    seated: eaten.map((x) => x.i),
    lines,
  };
}
