// Kartu dan aturan adu jurus Duel Pendekar. Dipakai server, bot, dan client, supaya teks kartu tidak pernah beda dengan aturannya.

export const SERANG = 0,
  TANGKIS = 1,
  SIASAT = 2;
export type CardType = 0 | 1 | 2;
export const TYPE_NAME = ["Serang", "Tangkis", "Siasat"];
export type SchoolId = 0 | 1 | 2 | 3;
export const MACAN = 0,
  PENYU = 1,
  WELANG = 2,
  ELANG = 3;
export const SCHOOLS: {
  id: SchoolId;
  name: string;
  short: string;
  style: string;
  passive: string;
  color: string;
  dark: string;
}[] = [
  {
    id: 0,
    name: "Macan Rimba",
    short: "Macan",
    style: "Menekan terus dengan serangan beruntun.",
    passive: "Serang yang menyusul Serang: +1 luka.",
    color: "#e07b1f",
    dark: "#8a4206",
  },
  {
    id: 1,
    name: "Penyu Karang",
    short: "Penyu",
    style: "Bertahan, membalas, dan menang pelan-pelan.",
    passive: "Tangkis yang menahan serangan memulihkan 2 nyawa.",
    color: "#1f8f86",
    dark: "#0b524c",
  },
  {
    id: 2,
    name: "Bisa Welang",
    short: "Welang",
    style: "Meracuni, lalu menunggu lawan tumbang.",
    passive: "Siasat yang berhasil menambah 1 racun.",
    color: "#7a4bb5",
    dark: "#462673",
  },
  {
    id: 3,
    name: "Angin Elang",
    short: "Elang",
    style: "Banyak tenaga dan kartu, jarang kehabisan akal.",
    passive: "Tarik napas: +1 tenaga lagi dan ambil 2 kartu.",
    color: "#2f6fbd",
    dark: "#17406f",
  },
];

export interface DuelCard {
  id: number;
  name: string;
  type: CardType;
  cost: number;
  /** -1 = jurus umum, boleh dipakai semua perguruan */
  school: -1 | SchoolId;
  art: string;
  dmg?: number;
  block?: number;
  reflect?: number;
  pierce?: number;
  heal?: number;
  draw?: number;
  energy?: number;
  drain?: number;
  discard?: number;
  poison?: number;
  focus?: number;
  /** Tambahan luka kalau kartu sebelumnya Serang */
  combo?: number;
  /** Tambahan luka kalau nyawamu tinggal separuh atau kurang */
  low?: number;
  cleanse?: boolean;
}
type Spec = Omit<DuelCard, "id" | "school">;
const of = (
  school: DuelCard["school"],
  list: Spec[],
  from: number,
): DuelCard[] => list.map((c, i) => ({ ...c, school, id: from + i }));
const S = SERANG,
  T = TANGKIS,
  A = SIASAT;

export const CARDS: DuelCard[] = [
  ...of(
    -1,
    [
      { name: "Tinju Lurus", type: S, cost: 1, art: "tinju", dmg: 3 },
      { name: "Sapuan Kaki", type: S, cost: 2, art: "kaki", dmg: 4, drain: 1 },
      { name: "Tendangan Terbang", type: S, cost: 3, art: "kaki", dmg: 7 },
      { name: "Hantaman Pamungkas", type: S, cost: 5, art: "tinju", dmg: 11 },
      { name: "Kuda-Kuda", type: T, cost: 0, art: "tameng", block: 3 },
      {
        name: "Tangkisan Silang",
        type: T,
        cost: 1,
        art: "tameng",
        block: 4,
        reflect: 3,
      },
      {
        name: "Benteng Diri",
        type: T,
        cost: 3,
        art: "benteng",
        block: 10,
        heal: 3,
      },
      { name: "Gertakan", type: A, cost: 1, art: "auman", pierce: 2, drain: 2 },
      { name: "Meditasi", type: A, cost: 1, art: "teratai", heal: 5 },
      { name: "Baca Gerak", type: A, cost: 0, art: "mata", draw: 2 },
      {
        name: "Pasir di Mata",
        type: A,
        cost: 2,
        art: "angin",
        pierce: 4,
        drain: 1,
      },
      {
        name: "Himpun Tenaga",
        type: A,
        cost: 1,
        art: "api",
        focus: 4,
        draw: 1,
      },
    ],
    0,
  ),
  ...of(
    MACAN,
    [
      { name: "Cakaran Kilat", type: S, cost: 0, art: "cakar", dmg: 3 },
      { name: "Cakar Ganda", type: S, cost: 2, art: "cakar", dmg: 4, combo: 2 },
      { name: "Terkaman", type: S, cost: 3, art: "taring", dmg: 6, draw: 1 },
      { name: "Taring Baja", type: S, cost: 4, art: "taring", dmg: 7, heal: 3 },
      { name: "Amukan Loreng", type: S, cost: 4, art: "api", dmg: 7, low: 4 },
      {
        name: "Kibasan Ekor",
        type: T,
        cost: 2,
        art: "angin",
        block: 4,
        reflect: 5,
      },
      {
        name: "Auman Rimba",
        type: A,
        cost: 2,
        art: "auman",
        focus: 5,
        drain: 1,
      },
    ],
    12,
  ),
  ...of(
    PENYU,
    [
      { name: "Tempurung", type: T, cost: 1, art: "tempurung", block: 7 },
      {
        name: "Balik Arus",
        type: T,
        cost: 2,
        art: "ombak",
        block: 5,
        reflect: 6,
      },
      {
        name: "Karang Tua",
        type: T,
        cost: 4,
        art: "benteng",
        block: 12,
        reflect: 5,
        heal: 2,
      },
      {
        name: "Dorongan Ombak",
        type: S,
        cost: 3,
        art: "ombak",
        dmg: 5,
        drain: 2,
      },
      {
        name: "Gelombang Pasang",
        type: S,
        cost: 5,
        art: "ombak",
        dmg: 9,
        heal: 4,
      },
      {
        name: "Tapa Laut",
        type: A,
        cost: 2,
        art: "teratai",
        heal: 6,
        draw: 1,
        cleanse: true,
      },
      { name: "Pusaran", type: A, cost: 3, art: "angin", pierce: 6 },
    ],
    19,
  ),
  ...of(
    WELANG,
    [
      { name: "Patukan", type: S, cost: 1, art: "taring", dmg: 3, poison: 1 },
      {
        name: "Sabetan Beracun",
        type: S,
        cost: 3,
        art: "cakar",
        dmg: 6,
        poison: 2,
      },
      {
        name: "Ganti Kulit",
        type: T,
        cost: 2,
        art: "sisik",
        block: 7,
        cleanse: true,
        heal: 4,
      },
      { name: "Bisa Pekat", type: A, cost: 2, art: "tetes", poison: 4 },
      {
        name: "Desisan",
        type: A,
        cost: 1,
        art: "auman",
        discard: 1,
        pierce: 3,
      },
      { name: "Lilitan", type: A, cost: 3, art: "sisik", drain: 2, pierce: 5 },
      {
        name: "Asap Racun",
        type: A,
        cost: 4,
        art: "asap",
        poison: 3,
        pierce: 5,
      },
    ],
    26,
  ),
  ...of(
    ELANG,
    [
      {
        name: "Paruh Kilat",
        type: S,
        cost: 1,
        art: "paruh",
        dmg: 4,
        energy: 1,
      },
      { name: "Sambaran", type: S, cost: 2, art: "bulu", dmg: 5, draw: 1 },
      { name: "Menukik", type: S, cost: 4, art: "paruh", dmg: 9, energy: 2 },
      {
        name: "Kepak Angin",
        type: T,
        cost: 1,
        art: "bulu",
        block: 5,
        energy: 2,
      },
      { name: "Mata Elang", type: A, cost: 0, art: "mata", draw: 1, focus: 2 },
      {
        name: "Angin Buritan",
        type: A,
        cost: 1,
        art: "angin",
        energy: 3,
        draw: 1,
      },
      {
        name: "Badai Bulu",
        type: A,
        cost: 3,
        art: "bulu",
        pierce: 6,
        discard: 1,
      },
    ],
    33,
  ),
];

export const DECK = 20,
  COPIES = 2,
  HAND = 5,
  HAND_MAX = 7,
  ENERGY_START = 3,
  ENERGY_MAX = 8,
  REGEN = 2,
  REST = 2,
  MAX_ROUNDS = 40;
export const hpOf = (mode: string) => (mode === "kilat" ? 20 : 32);
/** Kartu yang boleh masuk dek perguruan ini */
export const poolOf = (school: SchoolId) =>
  CARDS.filter((c) => c.school === -1 || c.school === school);

const twice = (...ids: number[]) => ids.flatMap((id) => [id, id]);
/** Dek siap pakai tiap perguruan */
export const PRESETS: number[][] = [
  twice(0, 2, 5, 9, 12, 13, 14, 16, 17, 18),
  twice(0, 2, 8, 19, 20, 21, 22, 23, 24, 25),
  twice(2, 5, 6, 26, 27, 28, 29, 30, 31, 32),
  twice(2, 3, 5, 33, 34, 35, 36, 37, 38, 39),
];
/** Alasan dek ditolak; "" kalau sah */
export function deckProblem(school: unknown, cards: unknown): string {
  if (!SCHOOLS.some((s) => s.id === school)) return "Pilih perguruan dulu";
  if (!Array.isArray(cards) || cards.length !== DECK)
    return `Dek harus ${DECK} kartu`;
  for (const id of cards) {
    const c = CARDS[id as number];
    if (!Number.isInteger(id) || !c || (c.school !== -1 && c.school !== school))
      return "Ada kartu yang bukan milik perguruan ini";
    if (cards.filter((x) => x === id).length > COPIES)
      return `Paling banyak ${COPIES} kartu yang sama`;
  }
  return "";
}

/** Isi kartu dalam kalimat pendek */
export function cardText(c: DuelCard): string[] {
  const out: string[] = [];
  if (c.dmg) out.push(`${c.dmg} luka`);
  if (c.combo) out.push(`+${c.combo} kalau kartumu sebelumnya Serang`);
  if (c.low) out.push(`+${c.low} kalau nyawamu tinggal separuh`);
  if (c.block) out.push(`Tahan ${c.block}`);
  if (c.reflect) out.push(`Balas ${c.reflect} luka`);
  if (c.pierce) out.push(`${c.pierce} luka tembus`);
  if (c.poison) out.push(`Racun ${c.poison}`);
  if (c.heal) out.push(`Pulih ${c.heal}`);
  if (c.cleanse) out.push("Racunmu hilang");
  if (c.drain) out.push(`Tenaga lawan -${c.drain}`);
  if (c.discard) out.push(`Lawan buang ${c.discard} kartu`);
  if (c.energy) out.push(`Tenaga +${c.energy}`);
  if (c.focus) out.push(`Serang berikutnya +${c.focus}`);
  if (c.draw) out.push(`Ambil ${c.draw} kartu`);
  return out;
}

/** Keadaan satu pendekar yang ikut menentukan hasil adu jurus */
export interface Fighter {
  school: SchoolId;
  hp: number;
  max: number;
  energy: number;
  poison: number;
  focus: number;
  chain: boolean;
}
export interface Outcome {
  /** false = siasatnya dipotong serangan, atau tangkisannya tidak bertemu serangan */
  worked: boolean;
  hurt: number;
  blocked: number;
  poisonHurt: number;
  heal: number;
  draw: number;
  discard: number;
}
/** Luka serangan ini sebelum ditahan */
export function strike(c: DuelCard | null, f: Fighter): number {
  if (!c || c.type !== SERANG) return 0;
  return (
    (c.dmg ?? 0) +
    f.focus +
    (f.chain ? (c.combo ?? 0) + (f.school === MACAN ? 1 : 0) : 0) +
    (f.hp * 2 <= f.max ? (c.low ?? 0) : 0)
  );
}

/** Satu babak: kedua kartu dibuka bersamaan (null = tarik napas). Keadaan kedua pendekar diubah di tempat.
 *  Kartu di tangan tidak diurus di sini; banyaknya yang diambil dan dibuang ada di hasilnya. */
export function clash(
  f: [Fighter, Fighter],
  c: [DuelCard | null, DuelCard | null],
): [Outcome, Outcome] {
  const out: [Outcome, Outcome] = [0, 1].map(() => ({
    worked: false,
    hurt: 0,
    blocked: 0,
    poisonHurt: 0,
    heal: 0,
    draw: 1,
    discard: 0,
  })) as [Outcome, Outcome];
  const hit = [strike(c[0], f[0]), strike(c[1], f[1])];
  const taken = [0, 0],
    heal = [0, 0],
    energy = [0, 0],
    drain = [0, 0],
    poison = [0, 0];
  for (const i of [0, 1]) {
    const k = c[i],
      o = out[i],
      j = 1 - i,
      other = c[j];
    f[i].energy -= k?.cost ?? 0;
    if (!k) {
      energy[i] += REST + (f[i].school === ELANG ? 1 : 0);
      o.draw = f[i].school === ELANG ? 2 : 1;
      o.worked = true;
      continue;
    }
    o.draw = 0;
    o.worked =
      k.type === SERANG ||
      (k.type === TANGKIS ? other?.type === SERANG : other?.type !== SERANG);
    // Yang tidak berhasil tidak memberi apa-apa, tapi tenaganya tetap terpakai
    if (!o.worked) continue;
    if (k.type === SERANG) {
      const stopped =
        other?.type === TANGKIS ? Math.min(hit[i], other.block ?? 0) : 0;
      out[j].blocked += stopped;
      taken[j] += hit[i] - stopped;
      // Efek serangan hanya kena kalau ada luka yang masuk
      if (hit[i] - stopped <= 0) continue;
    }
    if (k.type === TANGKIS) {
      taken[j] += k.reflect ?? 0;
      if (f[i].school === PENYU) heal[i] += 2;
    }
    taken[j] += k.pierce ?? 0;
    heal[i] += k.heal ?? 0;
    energy[i] += k.energy ?? 0;
    drain[j] += k.drain ?? 0;
    poison[j] +=
      (k.poison ?? 0) + (k.type === SIASAT && f[i].school === WELANG ? 1 : 0);
    o.draw += k.draw ?? 0;
    out[j].discard += k.discard ?? 0;
  }
  for (const i of [0, 1]) {
    const x = f[i],
      k = c[i],
      o = out[i];
    // Setiap babak satu kartu pengganti untuk yang dimainkan
    if (k) o.draw += 1;
    if (k?.type === SERANG) x.focus = 0;
    if (k && k.type === SIASAT && o.worked) x.focus += k.focus ?? 0;
    x.chain = k?.type === SERANG;
    if (k?.cleanse && o.worked) x.poison = 0;
    o.hurt = taken[i];
    o.poisonHurt = x.poison;
    if (x.poison) x.poison--;
    x.poison = Math.min(8, x.poison + poison[i]);
    o.heal = Math.min(heal[i], x.max - (x.hp - o.hurt - o.poisonHurt));
    x.hp += Math.max(0, o.heal) - o.hurt - o.poisonHurt;
    x.energy = Math.max(
      0,
      Math.min(ENERGY_MAX, x.energy + energy[i] - drain[i] + REGEN),
    );
  }
  return out;
}
