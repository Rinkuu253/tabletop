// Dungeon: melawan naga di tengah papan. Angka dan hitungan murni; client memakainya juga untuk perkiraan luka.
// Jalannya pertarungan ada di juragan.ts bagian "naga".

export type CharmId = "api" | "petir" | "lintah" | "suci";
export type BuffId = "kuat" | "perisai";
export type GearId = "weapon" | "armor" | CharmId;
export type MoveId = "biasa" | "nekat" | "siaga";
export type HexId = "bakar" | "beku" | "kutuk";

/** Perlengkapan, buff, dan debuff satu pemain */
export interface Hero {
  /** Tingkat 0 sampai 3, nomor di WEAPONS dan ARMORS */
  weapon: number;
  armor: number;
  charm: CharmId | null;
  kuat: boolean;
  perisai: boolean;
  /** Sisa giliran terbakar dan terkutuk; beku habis di serangan berikutnya */
  bakar: number;
  beku: boolean;
  kutuk: number;
  /** Kupon belanja di pandai besi, didapat tiap lewat Start */
  coupon: number;
  /** Jumlah luka yang sudah dibuat ke naga */
  dealt: number;
}
export const newHero = (): Hero => ({
  weapon: 0,
  armor: 0,
  charm: null,
  kuat: false,
  perisai: false,
  bakar: 0,
  beku: false,
  kutuk: 0,
  coupon: 1,
  dealt: 0,
});

/** Harga adalah harga dari tingkat sebelumnya */
export const WEAPONS = [
  { name: "Tangan Kosong", hit: 0, price: 0 },
  { name: "Pedang Besi", hit: 40, price: 150 },
  { name: "Pedang Baja", hit: 80, price: 250 },
  { name: "Pedang Pembunuh Naga", hit: 130, price: 400 },
];
export const ARMORS = [
  { name: "Baju Biasa", take: 1, price: 0 },
  { name: "Zirah Kulit", take: 0.7, price: 120 },
  { name: "Zirah Besi", take: 0.45, price: 200 },
  { name: "Zirah Sisik Naga", take: 0.2, price: 300 },
];
export const CHARM_PRICE = 150,
  MAX_COUPON = 2,
  /** Potongan di petak Pandai Besi */ SMITH_CUT = 0.25;
export const CHARMS: Record<CharmId, { name: string; about: string }> = {
  api: { name: "Enchant Api", about: "Tiap serangan +40 luka." },
  petir: { name: "Enchant Petir", about: "30% peluang lukanya jadi 2x." },
  lintah: { name: "Enchant Lintah", about: "Gold dari luka naga jadi 2x." },
  suci: { name: "Enchant Suci", about: "Kebal bakar, beku, dan kutuk." },
};
export const BUFFS: Record<BuffId, { name: string; about: string }> = {
  kuat: { name: "Kuat", about: "Serangan berikutnya 1,5x." },
  perisai: {
    name: "Perisai",
    about: "Menahan satu balasan naga, semburan, atau jebakan.",
  },
};
export const BURN = 20,
  BURN_LAST = 3,
  HEX_LAST = 3;
export const HEXES: Record<HexId, { name: string; about: string }> = {
  bakar: {
    name: "Terbakar",
    about: `Bayar ${BURN} tiap giliran, ${BURN_LAST} giliran.`,
  },
  beku: { name: "Beku", about: "Serangan berikutnya cuma setengah." },
  kutuk: {
    name: "Kutuk",
    about: `Sewa petakmu cuma setengah, ${HEX_LAST} giliranmu.`,
  },
};
/** Empat petak serangan, nomor `kind` di petaknya */
export const SPOTS = [
  { name: "Balista", about: "+50 luka." },
  {
    name: "Altar Sihir",
    about: "Dapat enchant kalau belum punya; kalau sudah, dapat Kuat.",
  },
  { name: "Tebing", about: "Balasan naga cuma setengah." },
  { name: "Titik Lemah", about: "Luka 1,4x." },
];
export const MOVES: Record<
  MoveId,
  { name: string; about: string; hit: number; take: number; hex: number }
> = {
  biasa: {
    name: "Serang",
    about: "Luka dan balasan biasa.",
    hit: 1,
    take: 1,
    hex: 0.35,
  },
  nekat: {
    name: "Serang nekat",
    about: "Luka 1,5x, balasan 2x, lebih gampang kena debuff.",
    hit: 1.5,
    take: 2,
    hex: 0.6,
  },
  siaga: {
    name: "Siaga",
    about: "Tidak menyerang. Dapat Kuat dan Perisai.",
    hit: 0,
    take: 0,
    hex: 0,
  },
};
/** Lama satu adegan di papan */
export const SCENE_MS = 1400;
export const PIP = 8,
  CRIT = 0.3,
  BITE = 60,
  BREATH = 50,
  BREATH_EVERY = 4;

/** Nyawa naga: 2000 untuk 4 pemain dan 30 putaran */
export const dragonHp = (players: number, rounds: number | null) =>
  Math.round((500 * players * (rounds === null ? 1.5 : rounds / 30)) / 50) * 50;
/** Setengah nyawa ke bawah: naganya marah, balasannya 1,5x */
export const furious = (boss: { hp: number; max: number }) =>
  boss.hp * 2 <= boss.max;

export function damage(
  h: Hero,
  kind: number,
  move: MoveId,
  pips: number,
  crit = false,
) {
  const flat =
    pips * PIP +
    WEAPONS[h.weapon].hit +
    (h.charm === "api" ? 40 : 0) +
    (kind === 0 ? 50 : 0);
  return Math.round(
    flat *
      MOVES[move].hit *
      (kind === 3 ? 1.4 : 1) *
      (h.kuat ? 1.5 : 1) *
      (h.beku ? 0.5 : 1) *
      (crit ? 2 : 1),
  );
}
/** Yang harus dibayar kalau naganya masih hidup setelah dipukul */
export const bitten = (
  h: Hero,
  kind: number,
  move: MoveId,
  boss: { hp: number; max: number },
) =>
  h.perisai
    ? 0
    : Math.round(
        (BITE *
          MOVES[move].take *
          ARMORS[h.armor].take *
          (kind === 2 ? 0.5 : 1) *
          (furious(boss) ? 1.5 : 1)) /
          5,
      ) * 5;
export const bounty = (h: Hero, dealt: number) =>
  Math.round((dealt * (h.charm === "lintah" ? 1 : 0.5)) / 5) * 5;

const ROLLS = Array.from(
  { length: 36 },
  (_, i) => 2 + (i % 6) + Math.floor(i / 6),
);
/** Perkiraan sebelum menyerang: luka paling kecil dan besar, balasan, dan peluang jadi pukulan terakhir */
export function forecast(
  h: Hero,
  kind: number,
  move: MoveId,
  boss: { hp: number; max: number },
) {
  const kill = (crit: boolean) =>
      ROLLS.filter((n) => damage(h, kind, move, n, crit) >= boss.hp).length /
      ROLLS.length,
    storm = h.charm === "petir" ? CRIT : 0;
  return {
    min: damage(h, kind, move, 2),
    max: damage(h, kind, move, 12, storm > 0),
    hurt: bitten(h, kind, move, boss),
    kill: move === "siaga" ? 0 : kill(false) * (1 - storm) + kill(true) * storm,
  };
}
export type Forecast = ReturnType<typeof forecast>;

export const isCharm = (x: GearId): x is CharmId => x in CHARMS;
/** Harga alat berikutnya untuk pemain ini; null = sudah mentok atau sudah dipakai */
export function gearPrice(h: Hero, item: GearId, cut = 0): number | null {
  const n = isCharm(item)
    ? h.charm === item
      ? null
      : CHARM_PRICE
    : ((item === "weapon" ? WEAPONS : ARMORS)[h[item] + 1]?.price ?? null);
  return n === null ? null : Math.round((n * (1 - cut)) / 5) * 5;
}
export const gearName = (h: Hero, item: GearId) =>
  isCharm(item)
    ? CHARMS[item].name
    : ((item === "weapon" ? WEAPONS : ARMORS)[h[item] + 1]?.name ?? "");
export const GEAR: GearId[] = [
  "weapon",
  "armor",
  "api",
  "petir",
  "lintah",
  "suci",
];

/** Yang dikirim ke layar */
export interface NagaView {
  heroes: ({ id: string } & Hero)[];
  /** Pemain di giliran ini berdiri di petak serangan dan sedang memilih gerakan */
  fight: {
    tile: number;
    kind: number;
    moves: ({ id: MoveId } & Forecast)[];
  } | null;
  /** Yang bisa kamu beli sekarang; cut = harga miring di petak Pandai Besi */
  shop: { item: GearId; name: string; price: number }[] | null;
  /** Putaran semburan berikutnya */
  breath: number;
  slayer: string | null;
}
