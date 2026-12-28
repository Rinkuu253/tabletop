// Menara Kartu: susun kombinasi poker jadi lantai menara, kejar target tinggi, belanja kartu sakti.
// Seluruh permainan ada di satu objek Run yang bisa langsung disimpan sebagai JSON, termasuk keadaan acaknya.
import {
  ALAT,
  BADAI,
  COMBOS,
  DEK,
  FONDASI,
  IZIN,
  KOKOH,
  RARE,
  SAKTI,
  TINGKAT,
  worth,
  type AlatId,
  type BadaiId,
  type DekId,
  type IzinId,
  type Mat,
  type Rare,
  type SaktiId,
  type Suit,
} from "./data";

export interface Card {
  id: number;
  r: number;
  s: Suit;
  m?: Mat;
}
export interface Sakti {
  id: number;
  k: SaktiId;
  n: number;
  paid: number;
}
export interface Floor {
  combo: number;
  tinggi: number;
  kokoh: number;
  goyah: boolean;
}
export type Ware = { sold?: boolean } & (
  | { t: "sakti"; k: SaktiId }
  | { t: "alat"; k: AlatId }
  | { t: "denah"; k: number }
  | { t: "kartu"; r: number; s: Suit; m: Mat }
  | { t: "izin"; k: IzinId }
);
export interface Pay {
  hadiah: number;
  susun: number;
  bunga: number;
  lain: number;
}
export interface Run {
  v: 1;
  rng: number;
  ids: number;
  dek: DekId;
  cuaca: number;
  phase: "badai" | "main" | "pasar" | "menang" | "kalah";
  tingkat: number;
  babak: number;
  koin: number;
  target: number;
  tinggi: number;
  deck: Card[];
  pile: number[];
  hand: number[];
  susun: number;
  tukar: number;
  swapped: boolean;
  floors: Floor[];
  sakti: Sakti[];
  alat: AlatId[];
  izin: IzinId[];
  denah: number[];
  played: number[];
  badai: BadaiId | null;
  choice: BadaiId[];
  past: BadaiId[];
  shop: Ware[];
  reroll: number;
  pay: Pay | null;
  endless: boolean;
  best: { combo: number; tinggi: number } | null;
  built: number;
  /** Tali Pengaman baru saja menyelamatkan babak ini */
  saved?: boolean;
}
/** Satu langkah hitungan untuk dianimasikan. `at`: kartu (id) atau kartu sakti (id) yang memberinya */
export interface Step {
  at: { card?: number; sakti?: number; kokoh?: boolean };
  poin?: number;
  kali?: number;
  x?: number;
  koin?: number;
}
export interface Score {
  combo: number;
  kokoh: number;
  goyah: boolean;
  base: [number, number];
  steps: Step[];
  counted: number[];
  poin: number;
  kali: number;
  tinggi: number;
  koin: number;
  broken: number[];
}

/** Mulberry32; keadaannya ikut tersimpan di run */
export function rand(run: { rng: number }): number {
  run.rng = (run.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(run.rng ^ (run.rng >>> 15), 1 | run.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(run: Run, xs: readonly T[]): T =>
  xs[Math.floor(rand(run) * xs.length)];
function shuffle<T>(run: Run, xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(rand(run) * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];

/** Tinggi dasar tiap tingkat. Sesudah tingkat terakhir (tanpa batas) naiknya makin curam */
const BASE = [450, 1300, 3600, 9000, 20000, 42000];
export function targetOf(
  run: Pick<Run, "cuaca">,
  tingkat: number,
  babak: number,
  badai: BadaiId | null,
): number {
  const over = Math.max(0, tingkat - TINGKAT);
  let t =
    BASE[Math.min(tingkat, TINGKAT) - 1] *
    2.6 ** over *
    1.25 ** ((over * (over + 1)) / 2);
  if (run.cuaca >= 2) t *= 1.025 ** tingkat;
  t *= [1, 1.5, 2.1][babak];
  if (babak === 2 && run.cuaca >= 5) t *= 1.1;
  if (badai === "tinggi") t *= 1.4;
  const step = 10 ** Math.max(1, Math.floor(Math.log10(t)) - 1);
  return Math.round(t / step) * step;
}

export const has = (run: Run, k: SaktiId) => run.sakti.some((x) => x.k === k);
const count = (run: Run, k: SaktiId) =>
  run.sakti.filter((x) => x.k === k).length;
const licensed = (run: Run, k: IzinId) => run.izin.includes(k);
export const slots = (run: Run) =>
  (run.dek === "tipis" ? 4 : 5) + (licensed(run, "slot") ? 1 : 0);
export const bag = (run: Run) => 2 + (licensed(run, "tas") ? 1 : 0);
export const handSize = (run: Run) =>
  8 +
  count(run, "rak") +
  (licensed(run, "tangan") ? 1 : 0) -
  (run.dek === "dua" ? 1 : 0) -
  (run.phase === "main" && run.badai === "sempit" ? 2 : 0);
const plays = (run: Run) =>
  Math.max(
    1,
    4 +
      count(run, "lembur") +
      (licensed(run, "susun") ? 1 : 0) -
      count(run, "naga") -
      (run.badai === "mogok" ? 1 : 0),
  );
const swaps = (run: Run) =>
  run.badai === "macet"
    ? 1
    : Math.max(
        0,
        3 +
          count(run, "kopi") +
          (licensed(run, "tukar") ? 1 : 0) +
          (run.dek === "biasa" ? 1 : 0) -
          (run.dek === "kaca" ? 1 : 0),
      );
export const cardOf = (run: Run, id: number) =>
  run.deck.find((c) => c.id === id)!;
/** Tingkat kombinasi yang berlaku sekarang; Revisi Denah menurunkannya sementara */
export const levelOf = (run: Run, combo: number) =>
  run.badai === "revisi" && run.phase === "main"
    ? Math.max(1, run.denah[combo] - 2)
    : run.denah[combo];
export const baseOf = (combo: number, level: number): [number, number] => [
  COMBOS[combo].poin + COMBOS[combo].up[0] * (level - 1),
  COMBOS[combo].kali + COMBOS[combo].up[1] * (level - 1),
];
export const kokohStep = (run: Run) =>
  KOKOH + run.denah[FONDASI] - 1 - (run.dek === "miring" ? 1 : 0);
export const favourite = (run: Run) =>
  run.played.reduce((b, n, i) => (n >= run.played[b] && n > 0 ? i : b), 1);

/* ---------- kombinasi ---------- */
const suited = (c: Card, s: Suit) => c.m === "karet" || c.s === s;
/** Kartu terpanjang yang membentuk urutan; `gap` 2 = boleh bolong satu angka */
function straight(cards: Card[], need: number, gap: number): Card[] | null {
  if (cards.length < need) return null;
  const by = new Map<number, Card>();
  for (const c of cards) {
    if (!by.has(c.r)) by.set(c.r, c);
    if (c.r === 14 && !by.has(1)) by.set(1, c);
  }
  const ranks = [...by.keys()].sort((a, b) => a - b);
  let best: number[] = [],
    run: number[] = [];
  for (const r of ranks) {
    run = run.length && r - run.at(-1)! <= gap ? [...run, r] : [r];
    // As tidak boleh dipakai di dua ujung sekaligus
    if (run.at(-1) === 14 && run[0] === 1) run = run.slice(1);
    if (run.length >= best.length) best = run;
  }
  return best.length >= need ? best.map((r) => by.get(r)!) : null;
}
export interface Shape {
  combo: number;
  cards: Card[];
  pair: boolean;
  tris: boolean;
  straight: boolean;
  flush: boolean;
}
export function shapeOf(run: Run, cards: Card[]): Shape {
  const need = has(run, "pintas") ? 4 : 5,
    gap = has(run, "loncat") ? 2 : 1;
  const groups = new Map<number, Card[]>();
  for (const c of cards) groups.set(c.r, [...(groups.get(c.r) ?? []), c]);
  const sets = [...groups.values()].sort(
    (a, b) => b.length - a.length || b[0].r - a[0].r,
  );
  const line = straight(cards, need, gap);
  let flush: Card[] | null = null;
  for (const s of [0, 1, 2, 3] as Suit[]) {
    const f = cards.filter((c) => suited(c, s));
    if (f.length >= need && f.length > (flush?.length ?? 0)) flush = f;
  }
  const [a, b] = sets,
    n = a?.length ?? 0,
    m = b?.length ?? 0;
  const info = { pair: n >= 2, tris: n >= 3, straight: !!line, flush: !!flush };
  const make = (combo: number, used: Card[]): Shape => ({
    combo,
    cards: cards.filter((c) => used.includes(c)),
    ...info,
  });
  if (n >= 5) return make(9, a);
  if (line && flush) return make(8, [...line, ...flush]);
  if (n === 4) return make(7, a);
  if (n === 3 && m >= 2) return make(6, [...a, ...b]);
  if (flush) return make(5, flush);
  if (line) return make(4, line);
  if (n === 3) return make(3, a);
  if (n === 2 && m === 2) return make(2, [...a, ...b]);
  if (n === 2) return make(1, a);
  return make(0, a ?? []);
}

/** Kenapa susunan ini tidak boleh; "" kalau boleh */
export function blocked(run: Run, ids: number[]): string {
  if (!ids.length) return "Pilih kartu dulu";
  if (ids.length > 5) return "Paling banyak 5 kartu";
  if (run.badai === "inspeksi" && ids.length < 5)
    return "Inspeksi: harus 5 kartu sekaligus";
  if (run.badai === "bawel") {
    const { combo } = shapeOf(
      run,
      ids.map((id) => cardOf(run, id)),
    );
    if (run.floors.some((f) => f.combo === combo))
      return `Klien Bawel: ${COMBOS[combo].name} sudah dipakai`;
  }
  return "";
}

/** Menghitung satu lantai tanpa mengubah run. `dice`: sumber acaknya, bawaan nilai tengah */
export function score(
  run: Run,
  ids: number[],
  dice: () => number = () => 0.5,
): Score {
  const cards = ids.map((id) => cardOf(run, id));
  const shape = shapeOf(run, cards),
    { combo } = shape;
  const under = run.floors.at(-1),
    goyah = !!under && combo > under.combo;
  const kokoh = !under
    ? 0
    : goyah
      ? run.dek === "miring"
        ? under.kokoh
        : 0
      : under.kokoh + 1;
  const base = baseOf(combo, levelOf(run, combo));
  let [poin, kali] = base,
    koin = 0;
  const steps: Step[] = [],
    broken: number[] = [];
  const give = (at: Step["at"], g: Omit<Step, "at">) => {
    if (!g.poin && !g.kali && !g.koin && (!g.x || g.x === 1)) return;
    poin += g.poin ?? 0;
    kali += g.kali ?? 0;
    if (g.x) kali *= g.x;
    koin += g.koin ?? 0;
    steps.push({ at, ...g });
  };
  const live = run.sakti.filter((_, i) => !(run.badai === "razia" && i === 0));
  // Murid Teladan meniru kartu di kanannya, dan boleh berantai
  const acts = live.map((x, i) => {
    let j = i;
    while (live[j]?.k === "murid") j++;
    return { id: x.id, as: live[j] ?? null };
  });
  const wet = (c: Card) =>
    (run.badai === "hujan" && c.m !== "karet" && (c.s === 1 || c.s === 3)) ||
    (run.badai === "kabut" && c.m !== "karet" && (c.s === 0 || c.s === 2)) ||
    (run.badai === "mati" && c.r >= 11 && c.r <= 13);

  if (kokoh && run.badai !== "ribut")
    give(
      { kokoh: true },
      {
        kali:
          kokoh *
          kokohStep(run) *
          2 ** acts.filter((x) => x.as?.k === "waterpas").length,
      },
    );

  const counted = (
    has(run, "ikut") && !(run.badai === "razia" && run.sakti[0]?.k === "ikut")
      ? cards
      : shape.cards
  ).filter((c) => !wet(c));
  const glassSafe = live.some((x) => x.k === "bolakaca");
  counted.forEach((c, i) => {
    let times = 1;
    for (const { as } of acts) {
      if (as?.k === "gema" && i === 0) times += 2;
      if (as?.k === "semut" && c.r <= 5) times++;
    }
    for (let t = 0; t < times; t++) {
      const at = { card: c.id };
      give(at, {
        poin: worth(c.r) + (c.m === "beton" ? 45 : 0),
        kali: c.m === "baja" ? 5 : 0,
        x: c.m === "kaca" ? 1.5 : 1,
        koin: c.m === "emas" ? 2 : 0,
      });
      for (const { id, as } of acts) {
        const by = { card: c.id, sakti: id };
        switch (as?.k) {
          case "genteng":
            if (suited(c, 1)) give(by, { kali: 3 });
            break;
          case "aspal":
            if (suited(c, 0)) give(by, { poin: 35 });
            break;
          case "rumput":
            if (suited(c, 2) && dice() < 1 / 3) give(by, { x: 1.5 });
            break;
          case "ubin":
            if (suited(c, 3))
              give(by, { poin: 12, koin: dice() < 0.5 ? 1 : 0 });
            break;
          case "ganjil":
            if (c.r === 14 || (c.r < 10 && c.r % 2)) give(by, { poin: 30 });
            break;
          case "genap":
            if (c.r <= 10 && c.r % 2 === 0) give(by, { kali: 3 });
            break;
          case "arisan":
            if (c.r >= 11 && c.r <= 13) give(by, { poin: 18, kali: 1 });
            break;
          case "ratu":
            if (c.r === 12) give(by, { x: 1.4 });
            break;
          case "bolakaca":
            if (c.m === "kaca") give(by, { kali: 4 });
            break;
        }
      }
    }
    if (c.m === "kaca" && !glassSafe && dice() < 0.2) broken.push(c.id);
  });
  for (const id of run.hand) {
    if (ids.includes(id)) continue;
    const c = cardOf(run, id);
    if (wet(c)) continue;
    if (c.m === "akar") give({ card: id }, { kali: 6 });
    if (c.r === 13)
      for (const a of acts)
        if (a.as?.k === "kos") give({ card: id, sakti: a.id }, { x: 1.4 });
  }
  const floor = run.floors.length + 1;
  for (const { id, as } of acts) {
    if (!as) continue;
    const at = { sakti: id },
      x = (n: number, ok = true) => {
        if (ok) give(at, { x: n });
      },
      k = (n: number, ok = true) => {
        if (ok) give(at, { kali: n });
      };
    switch (as.k) {
      case "mandor":
        k(5);
        break;
      case "batako":
        give(at, { poin: 70 });
        break;
      case "kembar":
        k(7, shape.pair);
        break;
      case "sekawan":
        k(13, shape.tris);
        break;
      case "bambu":
        k(15, shape.straight);
        break;
      case "seragam":
        k(11, shape.flush);
        break;
      case "akrobat":
        x(2, goyah);
        break;
      case "fondasi":
        x(1.75, floor === 1);
        break;
      case "pakuakhir":
        x(2.25, run.susun === 1);
        break;
      case "celengan":
        k(Math.min(15, Math.floor(run.koin / 3)));
        break;
      case "pemulung":
        give(at, { poin: as.n });
        break;
      case "mungil":
        x(1.75, ids.length <= 3);
        break;
      case "kopi":
      case "ikut":
        k(2);
        break;
      case "pantang":
        k(12, !run.swapped);
        break;
      case "sisa":
        give(at, { poin: run.pile.length * 2 });
        break;
      case "tipis":
        k(3 * Math.max(0, 52 - run.deck.length));
        break;
      case "lumbung":
        k(4 * Math.max(0, run.deck.length - 52));
        break;
      case "toko":
        k(2 * run.deck.filter((c) => c.m).length);
        break;
      case "rayap":
      case "kontrak":
        k(as.n);
        break;
      case "monumen":
        x(goyah ? 1 : 1 + 0.1 * (as.n + (kokoh ? 1 : 0)));
        break;
      case "arsip":
        k(run.played[combo] + 1);
        break;
      case "serba":
        x(1.75, !run.floors.some((f) => f.combo === combo));
        break;
      case "setia":
        x(1.75, under?.combo === combo);
        break;
      case "pelangi":
        x(2, rainbow(cards));
        break;
      case "dadu":
        k(Math.floor(dice() * 21));
        break;
      case "menara2":
        x(2.5, floor % 2 === 0);
        break;
      case "bertuah":
        x(1 + 0.5 * as.n);
        break;
      case "naga":
        x(3);
        break;
    }
  }
  let tinggi = Math.round(poin * kali);
  if (goyah && run.badai === "gempa") tinggi = Math.round(tinggi / 4);
  return {
    combo,
    kokoh,
    goyah,
    base,
    steps,
    counted: counted.map((c) => c.id),
    poin,
    kali,
    tinggi,
    koin,
    broken,
  };
}
/** Keempat lambang terwakili; Karet mengisi yang kurang */
function rainbow(cards: Card[]): boolean {
  const own = new Set(cards.filter((c) => c.m !== "karet").map((c) => c.s));
  return own.size + cards.filter((c) => c.m === "karet").length >= 4;
}

/* ---------- jalannya permainan ---------- */
export function newRun(seed: number, dek: DekId = "biasa", cuaca = 0): Run {
  const run: Run = {
    v: 1,
    rng: seed | 0,
    ids: 0,
    dek,
    cuaca,
    phase: "main",
    tingkat: 1,
    babak: 0,
    koin: dek === "juragan" ? 12 : 4,
    target: 0,
    tinggi: 0,
    deck: [],
    pile: [],
    hand: [],
    susun: 0,
    tukar: 0,
    swapped: false,
    floors: [],
    sakti: [],
    alat: [],
    izin: [],
    denah: Array(COMBOS.length + 1).fill(1),
    played: Array(COMBOS.length).fill(0),
    badai: null,
    choice: [],
    past: [],
    shop: [],
    reroll: 0,
    pay: null,
    endless: false,
    best: null,
    built: 0,
  };
  for (let s = 0; s < 4; s++)
    for (let r = dek === "tipis" ? 5 : 2; r <= 14; r++)
      run.deck.push({
        id: ++run.ids,
        r,
        s: (dek === "dua" ? s % 2 : s) as Suit,
      });
  if (dek === "kaca")
    for (const c of shuffle(run, [...run.deck]).slice(0, 10)) c.m = "kaca";
  if (dek === "juragan")
    run.izin.push(
      pick(
        run,
        keys(IZIN).filter((k) => k !== "bunga"),
      ),
    );
  begin(run);
  return run;
}

function begin(run: Run) {
  Object.assign(run, {
    phase: "main",
    tinggi: 0,
    floors: [],
    swapped: false,
    pay: null,
    saved: false,
    shop: [],
  });
  run.target = targetOf(run, run.tingkat, run.babak, run.badai);
  for (const x of run.sakti)
    if (x.k === "rayap" && run.deck.length > 20) {
      const low = [...run.deck].sort(
        (a, b) => (a.m ? 1 : 0) - (b.m ? 1 : 0) || a.r - b.r,
      )[0];
      run.deck = run.deck.filter((c) => c !== low);
      x.n += 2;
    }
  for (let i = count(run, "sulap"); i > 0 && run.alat.length < bag(run); i--)
    run.alat.push(pick(run, keys(ALAT)));
  run.susun = plays(run);
  run.tukar = swaps(run);
  run.pile = shuffle(
    run,
    run.deck.map((c) => c.id),
  );
  run.hand = [];
  fill(run);
}
function fill(run: Run) {
  while (run.hand.length < handSize(run) && run.pile.length)
    run.hand.push(run.pile.pop()!);
}

const must = (ok: unknown, msg: string) => {
  if (!ok) throw new Error(msg);
};
const inHand = (run: Run, ids: number[]) => {
  must(run.phase === "main", "Bukan waktunya menyusun");
  must(
    new Set(ids).size === ids.length && ids.every((i) => run.hand.includes(i)),
    "Kartunya tidak ada di tangan",
  );
};

export function play(run: Run, ids: number[]): Score {
  inHand(run, ids);
  const why = blocked(run, ids);
  must(!why, why);
  const got = score(run, ids, () => rand(run));
  run.susun--;
  run.koin += got.koin;
  run.tinggi += got.tinggi;
  run.built++;
  run.played[got.combo]++;
  run.floors.push({
    combo: got.combo,
    tinggi: got.tinggi,
    kokoh: got.kokoh,
    goyah: got.goyah,
  });
  for (const x of run.sakti)
    if (x.k === "monumen") x.n = got.goyah ? 0 : x.n + (got.kokoh ? 1 : 0);
  if (!run.best || got.tinggi > run.best.tinggi)
    run.best = { combo: got.combo, tinggi: got.tinggi };
  run.hand = run.hand.filter((i) => !ids.includes(i));
  if (got.broken.length)
    run.deck = run.deck.filter((c) => !got.broken.includes(c.id));
  if (run.tinggi >= run.target) {
    finish(run);
    return got;
  }
  if (run.badai === "petir")
    for (let i = 0; i < 2 && run.hand.length; i++)
      run.hand.splice(Math.floor(rand(run) * run.hand.length), 1);
  fill(run);
  if (run.susun <= 0 || !run.hand.length || stuck(run)) fail(run);
  return got;
}
/** Badai bisa membuat tidak ada susunan yang boleh sama sekali */
function stuck(run: Run): boolean {
  if (run.badai === "inspeksi") return run.hand.length < 5 && !run.pile.length;
  if (run.badai === "bawel" && run.tukar <= 0)
    return !combosOf(run.hand).some((ids) => !blocked(run, ids));
  return false;
}
/** Semua pilihan 1 sampai 5 kartu */
export function combosOf(ids: number[]): number[][] {
  const out: number[][] = [];
  const go = (from: number, acc: number[]) => {
    if (acc.length) out.push(acc);
    if (acc.length < 5)
      for (let i = from; i < ids.length; i++) go(i + 1, [...acc, ids[i]]);
  };
  go(0, []);
  return out;
}
function fail(run: Run) {
  const rope = run.sakti.find((x) => x.k === "undur");
  if (rope && run.tinggi * 2 >= run.target) {
    run.sakti = run.sakti.filter((x) => x !== rope);
    run.saved = true;
    finish(run);
  } else run.phase = "kalah";
}

export function swap(run: Run, ids: number[]) {
  inHand(run, ids);
  must(ids.length >= 1 && ids.length <= 5, "Tukar 1 sampai 5 kartu");
  must(run.tukar > 0, "Jatah tukar habis");
  run.tukar--;
  run.swapped = true;
  for (const x of run.sakti) if (x.k === "pemulung") x.n += 4 * ids.length;
  run.hand = run.hand.filter((i) => !ids.includes(i));
  fill(run);
  if (!run.hand.length || stuck(run)) fail(run);
}

export const REWARD = [4, 5, 7];
function finish(run: Run) {
  const hadiah = run.babak === 0 && run.cuaca >= 1 ? 2 : REWARD[run.babak];
  const bunga =
    run.dek === "juragan"
      ? 0
      : Math.min(
          (licensed(run, "bunga") ? 10 : 5) - (run.cuaca >= 3 ? 2 : 0),
          Math.floor(run.koin / 5),
        );
  const pay: Pay = {
    hadiah,
    susun: run.susun,
    bunga,
    lain: 3 * count(run, "bukukas"),
  };
  for (const x of run.sakti) {
    if (x.k === "kontrak") x.n += 2 * run.susun;
    if (x.k === "bertuah" && run.babak === 2) x.n++;
  }
  run.koin += pay.hadiah + pay.susun + pay.bunga + pay.lain;
  run.pay = pay;
  run.pile = [];
  run.hand = [];
  if (run.babak === 2) {
    if (licensed(run, "denah")) run.denah[favourite(run)]++;
    if (run.tingkat === TINGKAT && !run.endless) {
      run.phase = "menang";
      return;
    }
  }
  market(run);
}
/** Lanjut tanpa batas sesudah menang */
export function onward(run: Run) {
  must(run.phase === "menang", "Belum menang");
  run.endless = true;
  market(run);
}

/* ---------- pasar ---------- */
function rarity(run: Run): Rare {
  let r = rand(run) * 100;
  for (const k of keys(RARE)) if ((r -= RARE[k].odds) < 0) return k;
  return "biasa";
}
function anySakti(run: Run): SaktiId {
  const taken = new Set([
    ...run.sakti.map((x) => x.k),
    ...run.shop.flatMap((w) => (w.t === "sakti" ? [w.k] : [])),
  ]);
  const want = rarity(run),
    free = keys(SAKTI).filter((k) => !taken.has(k));
  const pool = free.filter((k) => SAKTI[k].rare === want);
  return pick(run, pool.length ? pool : free);
}
function anyDenah(run: Run): number {
  // Lima Kembar baru ditawarkan setelah pernah disusun
  const pool = [...COMBOS.keys(), FONDASI].filter(
    (k) => k !== 9 || run.played[9],
  );
  return pick(run, pool);
}
function stock(run: Run) {
  const izin = run.shop.filter((w) => w.t === "izin");
  run.shop = [];
  for (let i = 0; i < 2; i++) run.shop.push({ t: "sakti", k: anySakti(run) });
  const alat = shuffle(run, keys(ALAT));
  run.shop.push({ t: "alat", k: alat[0] }, { t: "alat", k: alat[1] });
  const a = anyDenah(run);
  let b = a;
  while (b === a) b = anyDenah(run);
  run.shop.push({ t: "denah", k: a }, { t: "denah", k: b });
  run.shop.push({
    t: "kartu",
    r: 2 + Math.floor(rand(run) * 13),
    s: Math.floor(rand(run) * 4) as Suit,
    m: pick(run, ["beton", "baja", "kaca", "emas", "karet", "akar"] as Mat[]),
  });
  run.shop.push(...izin);
}
function market(run: Run) {
  run.phase = "pasar";
  run.reroll = 0;
  run.shop = [];
  // Izin baru muncul di pasar pertama tiap tingkat, sesudah badai tingkat sebelumnya
  const left = keys(IZIN).filter(
    (k) => !run.izin.includes(k) && !(k === "bunga" && run.dek === "juragan"),
  );
  if (run.babak === 2 && left.length)
    run.shop.push({ t: "izin", k: pick(run, left) });
  stock(run);
}
export function price(run: Run, w: Ware): number {
  const raw =
    w.t === "sakti"
      ? RARE[SAKTI[w.k].rare].cost
      : w.t === "alat"
        ? 3 - (licensed(run, "tas") ? 1 : 0)
        : w.t === "denah"
          ? 3
          : w.t === "kartu"
            ? 3
            : 10;
  return Math.max(1, Math.ceil(raw * (licensed(run, "diskon") ? 0.75 : 1)));
}
export const rerollCost = (run: Run) =>
  2 + run.reroll + (run.cuaca >= 4 ? 1 : 0);
/** Kenapa barang ini tidak bisa dibeli; "" kalau bisa */
export function cannotBuy(run: Run, w: Ware): string {
  if (w.sold) return "Sudah terjual";
  if (w.t === "sakti" && run.sakti.length >= slots(run))
    return "Tempat kartu sakti penuh, jual dulu satu";
  if (w.t === "alat" && run.alat.length >= bag(run)) return "Tas alat penuh";
  if (run.koin < price(run, w)) return "Koinnya kurang";
  return "";
}
export function buy(run: Run, i: number) {
  must(run.phase === "pasar", "Pasarnya tutup");
  const w = run.shop[i];
  must(w, "Barangnya tidak ada");
  const why = cannotBuy(run, w);
  must(!why, why);
  const cost = price(run, w);
  run.koin -= cost;
  w.sold = true;
  if (w.t === "sakti") gain(run, w.k, cost);
  else if (w.t === "alat") run.alat.push(w.k);
  else if (w.t === "denah") run.denah[w.k]++;
  else if (w.t === "izin") run.izin.push(w.k);
  else run.deck.push({ id: ++run.ids, r: w.r, s: w.s, m: w.m });
}
const gain = (run: Run, k: SaktiId, paid: number) => {
  run.sakti.push({ id: ++run.ids, k, n: SAKTI[k].n ?? 0, paid });
};
export function reroll(run: Run) {
  must(run.phase === "pasar", "Pasarnya tutup");
  must(run.koin >= rerollCost(run), "Koinnya kurang");
  run.koin -= rerollCost(run);
  run.reroll++;
  stock(run);
}
export const resale = (x: Sakti) => Math.max(1, Math.floor(x.paid / 2));
export function sell(run: Run, id: number) {
  must(run.phase === "pasar" || run.phase === "main", "Belum bisa menjual");
  const x = run.sakti.find((s) => s.id === id);
  must(x, "Kartunya tidak ada");
  run.koin += resale(x!);
  run.sakti = run.sakti.filter((s) => s !== x);
}
export function sellAlat(run: Run, i: number) {
  must(run.alat[i], "Alatnya tidak ada");
  run.alat.splice(i, 1);
  run.koin++;
}
/** Geser kartu sakti; urutannya berpengaruh karena dihitung dari kiri */
export function move(run: Run, id: number, by: number) {
  const i = run.sakti.findIndex((x) => x.id === id),
    j = i + by;
  if (i < 0 || j < 0 || j >= run.sakti.length) return;
  [run.sakti[i], run.sakti[j]] = [run.sakti[j], run.sakti[i]];
}
/** Keluar dari pasar, ke babak berikutnya */
export function next(run: Run) {
  must(run.phase === "pasar", "Belum selesai");
  run.badai = null;
  if (++run.babak > 2) {
    run.babak = 0;
    run.tingkat++;
  }
  if (run.babak < 2) return begin(run);
  const pool = keys(BADAI).filter((k) => !run.past.slice(-6).includes(k));
  run.choice = shuffle(run, pool).slice(0, 2);
  run.phase = "badai";
}
export function brave(run: Run, k: BadaiId) {
  must(run.phase === "badai" && run.choice.includes(k), "Badai itu tidak ada");
  run.badai = k;
  run.past.push(k);
  run.choice = [];
  begin(run);
}

/* ---------- alat ---------- */
export function cannotUse(run: Run, k: AlatId, ids: number[]): string {
  const need = ALAT[k].pick;
  if (run.phase !== "main" && (need || k === "lakban" || k === "kocok"))
    return "Dipakai saat menyusun menara";
  if (run.phase !== "main" && run.phase !== "pasar")
    return "Belum bisa dipakai";
  if (need && (ids.length < need[0] || ids.length > need[1]))
    return need[0] === need[1]
      ? `Pilih ${need[0]} kartu di tanganmu`
      : `Pilih ${need[0]} sampai ${need[1]} kartu di tanganmu`;
  if (k === "undian" && run.sakti.length >= slots(run))
    return "Tempat kartu sakti penuh";
  if (k === "palu" && run.deck.length - ids.length < 12)
    return "Dekmu sudah terlalu tipis";
  return "";
}
/** `ids` berurutan sesuai pilihan; yang pertama jadi contoh untuk Kuas dan Cetakan */
export function use(run: Run, i: number, ids: number[] = []) {
  const k = run.alat[i];
  must(k, "Alatnya tidak ada");
  const def: { pick?: [number, number]; mat?: Mat } = ALAT[k];
  if (def.pick) inHand(run, ids);
  const why = cannotUse(run, k, ids);
  must(!why, why);
  const cards = def.pick ? ids.map((id) => cardOf(run, id)) : [];
  run.alat.splice(i, 1);
  if (def.mat) for (const c of cards) c.m = def.mat;
  switch (k) {
    case "palu":
      run.deck = run.deck.filter((c) => !ids.includes(c.id));
      run.hand = run.hand.filter((x) => !ids.includes(x));
      fill(run);
      break;
    case "kuas":
      for (const c of cards) c.s = cards[0].s;
      break;
    case "dongkrak":
      for (const c of cards) c.r = c.r === 14 ? 2 : c.r + 1;
      break;
    case "fotokopi": {
      const c = { ...cards[0], id: ++run.ids };
      run.deck.push(c);
      run.hand.push(c.id);
      break;
    }
    case "cetakan": {
      const [a, b] = cards;
      b.r = a.r;
      b.s = a.s;
      if (a.m) b.m = a.m;
      else delete b.m;
      break;
    }
    case "brankas":
      run.koin += Math.min(15, Math.max(0, run.koin));
      break;
    case "undian":
      gain(run, anySakti(run), 4);
      break;
    case "konsultan":
      run.denah[favourite(run)]++;
      break;
    case "lakban":
      run.susun++;
      break;
    case "kocok":
      run.pile = shuffle(run, [...run.pile, ...run.hand]);
      run.hand = [];
      fill(run);
      break;
  }
}
