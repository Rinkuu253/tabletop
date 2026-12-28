// Turun Gua: jelajahi enam lantai gua acak dengan obor yang makin habis, bertarung pakai kartu, kumpulkan yang lebih kuat.
// Seluruh permainan ada di satu objek Run yang bisa langsung disimpan sebagai JSON, termasuk keadaan acaknya.
import {
  CARDS,
  FOES,
  JIMAT,
  LANTAI,
  RAMUAN,
  TOKOH,
  WILAYAH,
  type AcaraId,
  type CardDef,
  type CardId,
  type FoeId,
  type Fx,
  type JimatId,
  type Move,
  type Per,
  type Power,
  type RamuanId,
  type Rare,
  type TokohId,
} from "./data";

export interface Card {
  id: number;
  k: CardId;
  plus?: boolean;
}
export interface Foe {
  id: number;
  k: FoeId;
  hp: number;
  max: number;
  tameng: number;
  racun: number;
  rapuh: number;
  lemah: number;
  otot: number;
  bius: number;
  next: number;
  last: number;
}
export interface Fight {
  foes: Foe[];
  pile: Card[];
  hand: Card[];
  out: Card[];
  gone: Card[];
  tenaga: number;
  giliran: number;
  tameng: number;
  otot: number;
  duri: number;
  racun: number;
  rapuh: number;
  lemah: number;
  kuat: Partial<Record<Power, number>>;
  luka: number;
  dimainkan: number;
  hemat: boolean;
  serang: boolean;
  kena: boolean;
  jenis: "biasa" | "besar" | "raja";
}
export type Isi =
  | "kosong"
  | "mulai"
  | "dinding"
  | "lawan"
  | "besar"
  | "harta"
  | "acara"
  | "warung"
  | "unggun"
  | "tangga"
  | "minyak"
  | "koin";
export interface Petak {
  isi: Isi;
  buka: boolean;
  lihat: boolean;
}
export type Hadiah = (
  | { t: "koin"; n: number }
  | { t: "minyak"; n: number }
  | { t: "kartu"; k: Card[] }
  | { t: "jimat"; k: JimatId }
  | { t: "pilihjimat"; k: JimatId[] }
  | { t: "ramuan"; k: RamuanId }
) & { got?: boolean };
export type Barang = (
  | { t: "kartu"; k: Card }
  | { t: "jimat"; k: JimatId }
  | { t: "ramuan"; k: RamuanId }
  | { t: "minyak" }
  | { t: "buang" }
) & { harga: number; sold?: boolean };
export interface Run {
  v: 1;
  rng: number;
  ids: number;
  tokoh: TokohId;
  dalam: number;
  phase:
    | "jelajah"
    | "tarung"
    | "hadiah"
    | "acara"
    | "warung"
    | "unggun"
    | "pilih"
    | "menang"
    | "mati";
  lantai: number;
  hp: number;
  max: number;
  koin: number;
  minyak: number;
  deck: Card[];
  jimat: JimatId[];
  ramuan: RamuanId[];
  peta: Petak[];
  di: number;
  fight: Fight | null;
  hadiah: Hadiah[];
  warung: Barang[];
  buang: number;
  acara: AcaraId | null;
  cerita: string;
  /** Memilih kartu dari dek: untuk diasah atau dibuang */
  pilih: "asah" | "buang" | "salin" | null;
  tumbang: number;
  menangan: number;
  langkah: number;
  bangun: boolean;
  dibunuh: string;
  rombongan: string[];
  lewat: AcaraId[];
  sepi: number;
}
/** Kejadian selama bertarung, untuk dianimasikan. `foe` = id musuh, tanpa itu berarti kamu */
export type Ev =
  | {
      t: "luka" | "tangkis" | "tameng" | "racun" | "sembuh";
      foe?: number;
      n: number;
    }
  | {
      t:
        | "status"
        | "bentur"
        | "tumbang"
        | "muncul"
        | "geser"
        | "tertahan"
        | "bius";
      foe?: number;
      text?: string;
    }
  | { t: "gerak"; foe: number; text: string };

export const W = 5,
  H = 6;
const DIRS = [-1, 1, -W, W];
export const near = (i: number) =>
  DIRS.map((d) => i + d).filter(
    (j) =>
      j >= 0 &&
      j < W * H &&
      (Math.abs(j - i) === W || Math.floor(i / W) === Math.floor(j / W)),
  );

export function rand(run: { rng: number }): number {
  run.rng = (run.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(run.rng ^ (run.rng >>> 15), 1 | run.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
type Rng = { rng: number };
const between = (run: Rng, a: number, b: number) =>
  a + Math.floor(rand(run) * (b - a + 1));
const pick = <T>(run: Rng, xs: readonly T[]): T =>
  xs[Math.floor(rand(run) * xs.length)];
function shuffle<T>(run: Rng, xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(rand(run) * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];
const must = (ok: unknown, msg: string) => {
  if (!ok) throw new Error(msg);
};
export const has = (run: Run, k: JimatId) => run.jimat.includes(k);
export const wilayah = (run: Run) =>
  Math.min(2, Math.floor((run.lantai - 1) / 2));
export const maxMinyak = (run: Run) => 20 + (has(run, "lentera") ? 6 : 0);
export const saku = (run: Run) => 3 + (has(run, "saku") ? 2 : 0);
/** Luka tiap petak baru saat minyak habis */
export const gelapnya = (run: Run) => 4 + 2 * wilayah(run);

/* ---------- kartu ---------- */
export const defOf = (k: CardId): CardDef => CARDS[k];
export function spec(c: Pick<Card, "k" | "plus">) {
  const d = defOf(c.k),
    p = c.plus ? d.plus : {};
  return {
    ...d,
    name: d.name + (c.plus ? "+" : ""),
    tenaga: p.tenaga ?? d.tenaga,
    minyak: p.minyak ?? d.minyak ?? 0,
    fx: p.fx ?? d.fx,
    habis: d.habis ?? false,
  };
}
export const canPlus = (c: Card) => !c.plus && defOf(c.k).kelas !== "sial";
/** Minyak yang benar-benar terpakai kalau kartu ini dimainkan sekarang */
export function oilOf(run: Run, c: Card): number {
  const s = spec(c);
  if (!s.minyak) return 0;
  if (s.minyak < 0) return run.minyak;
  return run.fight?.kuat.hemat && !run.fight.hemat ? 0 : s.minyak;
}
export const needsTarget = (c: Card) =>
  spec(c).fx.some((f) => f.t === "tarik" || ("to" in f && f.to === "pilih"));

const PER: Record<Per, string> = {
  tameng: "tamengmu",
  racun: "racunnya",
  racunsemua: "racun di semua musuh",
  minyak: "sisa minyakmu",
  luka: "darah yang hilang di pertarungan ini",
};
const TO = {
  depan: "ke musuh terdepan",
  pilih: "",
  semua: "ke semua musuh",
  belakang: "ke musuh paling belakang",
  acak: "ke musuh acak",
};
export const POWER: Record<Power, (n: number) => string> = {
  penyangga: (n) => `Tiap akhir giliranmu: +${n} tameng.`,
  awet: () => "Tamengmu tidak hilang lagi di awal giliran.",
  lorong: (n) =>
    `Tiap dorongan selalu membentur dinding, dan benturan +${n} luka.`,
  spora: (n) => `Awal tiap giliranmu: ${n} racun ke semua musuh.`,
  wabah: () => "Racun musuh yang tumbang pindah ke musuh berikutnya.",
  hemat: () => "Kartu berminyak pertama tiap giliran tidak memakan minyak.",
  matagelap: (n) => `Selama minyakmu 4 atau kurang: serangan +${n} luka.`,
  nafas: (n) => `Ambil ${n} kartu lebih banyak tiap giliran.`,
  tekad: (n) => `+${n} tenaga tiap giliran.`,
  dendam: (n) => `Tiap kali darahmu berkurang: +${n} otot.`,
};
const part = (n: number, per?: Per, q = 1) =>
  !per
    ? String(n)
    : `${n ? `${n} + ` : ""}${q === 1 ? "" : q < 1 ? (q === 0.5 ? "separuh " : "tiga perempat ") : `${String(q).replace(".", ",")}x `}${PER[per]}`;
/** Kalimat kartu, langsung dari efeknya */
export function words(c: Pick<Card, "k" | "plus">): string {
  const s = spec(c),
    out: string[] = [];
  if (c.k === "lumpur")
    return "Memenuhi tanganmu. Mainkan untuk membuangnya. Hilang setelah pertarungan.";
  if (c.k === "sial") return "Tidak bisa dimainkan. Cuma memenuhi tangan.";
  if (s.minyak)
    out.push(
      s.minyak < 0 ? "Pakai semua minyak." : `Pakai ${s.minyak} minyak.`,
    );
  for (const f of s.fx)
    switch (f.t) {
      case "hit":
        out.push(
          `${part(f.n, f.per, f.q)} luka${f.x ? ` x${f.x}` : ""}${TO[f.to] ? ` ${TO[f.to]}` : ""}${f.racun ? `, tiap kena +${f.racun} racun` : ""}.${f.gelap ? " Dobel kalau minyakmu 4 atau kurang." : ""}`,
        );
        break;
      case "tameng":
        out.push(`+${part(f.n, f.per, f.q)} tameng.`);
        break;
      case "racun":
      case "rapuh":
      case "lemah":
        out.push(`${f.n} ${f.t}${TO[f.to] ? ` ${TO[f.to]}` : ""}.`);
        break;
      case "bius":
        out.push("Satu musuh melewatkan giliran berikutnya.");
        break;
      case "lipat":
        out.push(`Racun satu musuh jadi ${f.n} kali lipat.`);
        break;
      case "dorong":
        out.push(
          `Dorong yang terdepan ke belakang. Kalau tidak ada tempat, ia terbentur: ${f.n} luka.`,
        );
        break;
      case "tarik":
        out.push("Seret satu musuh ke paling depan.");
        break;
      case "ambil":
        out.push(`Ambil ${f.n} kartu.`);
        break;
      case "tenaga":
        out.push(`+${f.n} tenaga.`);
        break;
      case "otot":
        out.push(`+${f.n} otot.`);
        break;
      case "duri":
        out.push(`+${f.n} duri.`);
        break;
      case "minyak":
        out.push(`+${f.n} minyak.`);
        break;
      case "sembuh":
        out.push(`Sembuh ${f.n}.`);
        break;
      case "luka":
        out.push(`Kamu kehilangan ${f.n} darah.`);
        break;
      case "kuat":
        out.push(POWER[f.k](f.n));
        break;
    }
  if (s.habis) out.push("Habis.");
  if (c.k === "gencet")
    return `Dorong yang terdepan ke belakang, dua kali. Tiap terbentur: ${(s.fx[0] as { n: number }).n} luka.`;
  return out.join(" ");
}

/* ---------- mulai ---------- */
export function newRun(
  seed: number,
  tokoh: TokohId = "tambang",
  dalam = 0,
): Run {
  const t = TOKOH[tokoh];
  const run: Run = {
    v: 1,
    rng: seed | 0,
    ids: 0,
    tokoh,
    dalam,
    phase: "jelajah",
    lantai: 0,
    hp: t.hp,
    max: t.hp,
    koin: 40,
    minyak: 3,
    deck: [],
    jimat: [t.jimat],
    ramuan: [],
    peta: [],
    di: 0,
    fight: null,
    hadiah: [],
    warung: [],
    buang: 50,
    acara: null,
    cerita: "",
    pilih: null,
    tumbang: 0,
    menangan: 0,
    langkah: 0,
    bangun: false,
    dibunuh: "",
    rombongan: [],
    lewat: [],
    sepi: 0,
  };
  run.deck = t.deck.map((k) => card(run, k));
  if (dalam >= 4) run.deck.push(card(run, "sial"));
  descend(run);
  return run;
}
const card = (run: Run, k: CardId, plus = false): Card =>
  plus ? { id: ++run.ids, k, plus } : { id: ++run.ids, k };

/* ---------- peta ---------- */
export function descend(run: Run) {
  run.lantai++;
  run.phase = "jelajah";
  run.menangan = 0;
  run.minyak = Math.min(
    maxMinyak(run),
    run.minyak +
      9 +
      (has(run, "jerigen") ? 3 : 0) +
      (has(run, "lentera") ? 2 : 0) -
      (has(run, "mataketiga") ? 4 : 0) -
      (run.dalam >= 2 ? 2 : 0),
  );
  for (let guard = 0; ; guard++) {
    const start = Math.floor(rand(run) * W),
      stairs = W * (H - 1) + Math.floor(rand(run) * W);
    const all = Array.from({ length: W * H }, (_, i) => i).filter(
      (i) => i !== start && i !== stairs,
    );
    const spots = shuffle(run, all),
      walls = new Set(spots.splice(0, 5));
    const reach = new Set([start]),
      queue = [start];
    while (queue.length)
      for (const j of near(queue.pop()!))
        if (!walls.has(j) && !reach.has(j)) {
          reach.add(j);
          if (j !== stairs) queue.push(j);
        }
    if (reach.size !== W * H - walls.size && guard < 200) continue;
    const peta: Petak[] = Array.from({ length: W * H }, (_, i) => ({
      isi: walls.has(i)
        ? "dinding"
        : i === start
          ? "mulai"
          : i === stairs
            ? "tangga"
            : "kosong",
      buka: false,
      lihat: false,
    }));
    const fill: Isi[] = [
      "lawan",
      "lawan",
      "lawan",
      "lawan",
      "besar",
      "harta",
      "acara",
      "acara",
      "acara",
      "unggun",
      "minyak",
      "koin",
      "koin",
      run.lantai % 2 === 0 || run.lantai === 1 ? "warung" : "acara",
    ];
    const step = (i: number) =>
      Math.abs((i % W) - (start % W)) + Math.floor(i / W);
    // Penjaga besar dan api unggun tidak tepat di sebelah tempat mulai
    const far = spots.filter((i) => step(i) > 2),
      rest = spots.filter((i) => step(i) <= 2);
    for (const isi of ["besar", "unggun"] as Isi[]) {
      peta[far.pop()!].isi = isi;
      fill.splice(fill.indexOf(isi), 1);
    }
    const left = shuffle(run, [...far, ...rest]);
    for (const isi of fill) {
      const at = left.pop();
      if (at !== undefined) peta[at].isi = isi;
    }
    run.peta = peta;
    run.di = start;
    peta[start].buka = peta[start].lihat = true;
    if (has(run, "peta"))
      for (const p of peta)
        if (p.isi === "tangga" || p.isi === "harta") p.lihat = true;
    look(run);
    return;
  }
}
function look(run: Run) {
  if (run.minyak > 0) for (const j of near(run.di)) run.peta[j].lihat = true;
}
/** Petak yang bisa ditekan: belum dibuka, bukan dinding, dan bersebelahan dengan yang sudah dibuka */
export const canStep = (run: Run, i: number) =>
  run.phase === "jelajah" &&
  !!run.peta[i] &&
  !run.peta[i].buka &&
  !(run.peta[i].isi === "dinding" && run.peta[i].lihat) &&
  near(i).some((j) => run.peta[j].buka && run.peta[j].isi !== "dinding");

/** Melangkah ke petak baru. Jalan di petak yang sudah dibuka gratis */
export function step(run: Run, i: number) {
  must(canStep(run, i), "Tidak bisa ke sana");
  const p = run.peta[i];
  p.lihat = true;
  if (p.isi === "dinding") {
    p.buka = false;
    run.cerita = "Terbentur dinding di kegelapan.";
    return;
  }
  run.cerita = "";
  run.langkah++;
  if (run.minyak > 0) run.minyak--;
  else {
    hurtOutside(run, gelapnya(run), "gelapnya gua");
    if (over(run)) return;
    run.cerita = `Gelap gulita. Kamu tersandung: -${gelapnya(run)} darah.`;
  }
  p.buka = true;
  run.di = i;
  look(run);
  switch (p.isi) {
    case "lawan":
      battle(run, "biasa");
      break;
    case "besar":
      battle(run, "besar");
      break;
    case "tangga":
      battle(run, run.lantai % 2 === 0 ? "raja" : "biasa", true);
      break;
    case "harta": {
      const k = anyJimat(run);
      run.hadiah = [
        { t: "koin", n: between(run, 18, 30) },
        ...(k ? [{ t: "jimat", k } as Hadiah] : []),
      ];
      run.phase = "hadiah";
      break;
    }
    case "koin": {
      const n = between(run, 10, 20);
      run.koin += n;
      run.cerita = `Ada yang menjatuhkan ${n} koin.`;
      break;
    }
    case "minyak": {
      const n = Math.min(4, maxMinyak(run) - run.minyak);
      run.minyak += n;
      run.cerita = `Kaleng minyak! +${n} minyak.`;
      break;
    }
    case "warung":
      stock(run);
      run.phase = "warung";
      break;
    case "unggun":
      run.phase = "unggun";
      break;
    case "acara":
      event(run);
      break;
  }
}
/** Warung dan api unggun yang sudah ditemukan bisa didatangi lagi selama masih di lantai ini */
export function revisit(run: Run, i: number) {
  const p = run.peta[i];
  if (run.phase !== "jelajah" || !p?.buka) return;
  run.di = i;
  run.cerita = "";
  if (p.isi === "warung") run.phase = "warung";
  else if (p.isi === "tangga") leave(run);
}
function hurtOutside(run: Run, n: number, why: string) {
  run.hp -= n;
  if (run.hp <= 0) dying(run, why);
}
function dying(run: Run, why: string) {
  if (has(run, "kucing") && !run.bangun) {
    run.bangun = true;
    run.hp = Math.floor(run.max / 3);
    run.cerita = "Kucing Belang membangunkanmu!";
    return;
  }
  run.hp = 0;
  run.phase = "mati";
  run.dibunuh = why;
}
const over = (run: Run) => run.phase === "mati";
export function heal(run: Run, n: number) {
  const was = run.hp;
  run.hp = Math.min(run.max, run.hp + n);
  return run.hp - was;
}
export const restHeal = (run: Run) =>
  has(run, "jantung") ? 0 : Math.ceil(run.max * (run.dalam >= 4 ? 0.2 : 0.3));
export function rest(run: Run, how: "tidur" | "asah") {
  must(run.phase === "unggun", "Tidak ada api unggun");
  if (how === "tidur") {
    const n = heal(run, restHeal(run));
    run.cerita = `Tidur sebentar. +${n} darah.`;
    douse(run);
  } else {
    must(run.deck.some(canPlus), "Semua kartumu sudah diasah");
    run.pilih = "asah";
    run.phase = "pilih";
  }
}
const douse = (run: Run) => {
  if (run.peta[run.di].isi === "unggun") run.peta[run.di].isi = "kosong";
  run.phase = "jelajah";
};

/** Memilih satu kartu dari dek untuk diasah, dibuang, atau disalin */
export function choose(run: Run, id: number) {
  const c = run.deck.find((x) => x.id === id);
  must(run.phase === "pilih" && c, "Kartunya tidak ada");
  const at = run.peta[run.di].isi;
  if (run.pilih === "asah") {
    must(canPlus(c!), "Kartu ini tidak bisa diasah");
    c!.plus = true;
    run.cerita = `${spec(c!).name} sudah diasah.`;
  } else if (run.pilih === "salin") {
    run.deck.push(card(run, c!.k, !!c!.plus));
    run.cerita = `${spec(c!).name} jadi dua.`;
  } else {
    run.deck = run.deck.filter((x) => x !== c);
    run.cerita = `${spec(c!).name} dibuang dari dekmu.`;
    if (at === "warung") {
      const w = run.warung.find((x) => x.t === "buang")!;
      run.koin -= w.harga;
      w.sold = true;
      run.buang += 25;
    }
  }
  run.pilih = null;
  if (at === "warung") run.phase = "warung";
  else if (at === "unggun") douse(run);
  else run.phase = "jelajah";
}
/** Batal memilih; hanya kalau pilihannya belum dibayar dengan sesuatu */
export function unchoose(run: Run) {
  const at = run.peta[run.di].isi;
  if (run.phase !== "pilih" || !["warung", "unggun"].includes(at)) return;
  run.pilih = null;
  run.phase = at as "warung" | "unggun";
}

/* ---------- pertarungan ---------- */
function battle(run: Run, jenis: Fight["jenis"], stairs = false) {
  const w = WILAYAH[wilayah(run)],
    first = run.lantai % 2 === 1 && run.menangan < 2 && !stairs;
  const pool = jenis === "biasa" ? (first ? w.mudah : w.biasa) : w[jenis];
  const fresh = pool.filter((g) => !run.rombongan.includes(g.join()));
  const group = pick(run, fresh.length ? fresh : pool);
  run.rombongan.push(group.join());
  start(run, group, jenis);
}
export function start(
  run: Run,
  group: FoeId[],
  jenis: Fight["jenis"] = "biasa",
  ev: Ev[] = [],
) {
  const g: Fight = {
    foes: [],
    pile: shuffle(
      run,
      run.deck.map((c) => ({ ...c })),
    ),
    hand: [],
    out: [],
    gone: [],
    tenaga: 0,
    giliran: 0,
    tameng: (has(run, "helmtua") ? 8 : 0) + (has(run, "batok") ? 9 : 0),
    otot: has(run, "akik") ? 1 : 0,
    duri: 0,
    racun: 0,
    rapuh: 0,
    lemah: 0,
    kuat: {},
    luka: 0,
    dimainkan: 0,
    hemat: false,
    serang: false,
    kena: false,
    jenis,
  };
  run.fight = g;
  run.phase = "tarung";
  g.foes = group.map((k) => foe(run, k));
  turn(run, ev);
}
/** Pengali darah dan serangan musuh tiap wilayah, dari simulasi */
const KEKAR = [1.05, 1.15, 1.25],
  GALAK = [1.05, 1.15, 1.28];
function foe(run: Run, k: FoeId): Foe {
  const d = FOES[k],
    big = run.fight!.jenis !== "biasa";
  const hp = Math.round(
    between(run, d.hp[0], d.hp[1]) *
      KEKAR[wilayah(run)] *
      (run.dalam >= 1 ? 1.1 : 1) *
      (run.dalam >= 5 && big ? 1.2 : 1),
  );
  const x: Foe = {
    id: ++run.ids,
    k,
    hp,
    max: hp,
    tameng: 0,
    racun: has(run, "keris") ? 3 : 0,
    rapuh: has(run, "bubuk") ? 2 : 0,
    lemah: 0,
    otot: has(run, "topeng") ? 1 : 0,
    bius: 0,
    next: 0,
    last: -1,
  };
  x.next = d.urut ? 0 : Math.floor(rand(run) * d.moves.length);
  return x;
}
export const moveOf = (x: Foe): Move => FOES[x.k].moves[x.next];
/** Luka tiap pukulan dari gerakan berikutnya, setelah semua tambahan */
export function threat(run: Run, x: Foe): number {
  const m = moveOf(x);
  if (!m.n) return 0;
  let n =
    m.n * GALAK[wilayah(run)] +
    x.otot +
    (run.dalam >= 3 ? (run.lantai >= 5 ? 2 : 1) : 0);
  if (x.lemah) n *= 0.75;
  if (run.fight!.rapuh) n *= 1.5;
  return Math.floor(n);
}
/** Musuh ini berniat menyerang jarak dekat, tapi tidak paling depan */
export const blockedFoe = (run: Run, x: Foe) => {
  const m = moveOf(x);
  return !!m.dekat && !m.maju && run.fight!.foes[0] !== x;
};

function draw(run: Run, n: number) {
  const g = run.fight!;
  for (; n > 0 && g.hand.length < 10; n--) {
    if (!g.pile.length) {
      if (!g.out.length) return;
      g.pile = shuffle(run, g.out);
      g.out = [];
    }
    g.hand.push(g.pile.pop()!);
  }
}
function turn(run: Run, ev: Ev[]) {
  const g = run.fight!;
  g.giliran++;
  if (g.giliran > 1 && !g.kuat.awet) g.tameng = 0;
  const kept = has(run, "jam") ? g.tenaga : 0;
  g.tenaga =
    3 +
    kept +
    (g.kuat.tekad ?? 0) +
    (has(run, "jantung") ? 1 : 0) +
    (has(run, "topeng") ? 1 : 0) +
    (g.giliran === 1 && has(run, "termos") ? 1 : 0);
  g.hemat = false;
  if (g.racun) {
    loseHp(run, g.racun, ev, "racun");
    g.racun--;
    if (done(run)) return;
  }
  if (g.kuat.spora)
    for (const x of [...g.foes]) poison(run, x, g.kuat.spora, ev);
  if (has(run, "ketapel") && g.foes.length)
    damage(run, pick(run, g.foes), 3, ev);
  if (has(run, "kentongan") && g.giliran % 3 === 0)
    for (const x of [...g.foes]) damage(run, x, 9, ev);
  if (done(run)) return;
  draw(
    run,
    5 +
      (g.kuat.nafas ?? 0) +
      (has(run, "mataketiga") ? 1 : 0) +
      (g.giliran === 1 && has(run, "sandal") ? 2 : 0),
  );
}
/** true kalau pertarungannya sudah selesai, entah menang atau kalah */
function done(run: Run): boolean {
  if (run.phase !== "tarung") return true;
  if (!run.fight!.foes.length) {
    win(run);
    return true;
  }
  return false;
}
function loseHp(run: Run, n: number, ev: Ev[], why: string) {
  const g = run.fight!;
  if (n <= 0) return;
  run.hp -= n;
  g.luka += n;
  ev.push({ t: why === "racun" ? "racun" : "luka", n });
  if (g.kuat.dendam) g.otot += g.kuat.dendam;
  if (run.hp <= 0) dying(run, why === "racun" ? "racun" : why);
}
function damage(run: Run, x: Foe, n: number, ev: Ev[], through = false) {
  const g = run.fight!;
  if (!g.foes.includes(x)) return;
  const soak = through ? 0 : Math.min(x.tameng, n);
  x.tameng -= soak;
  n -= soak;
  if (soak) ev.push({ t: "tangkis", foe: x.id, n: soak });
  if (n > 0) {
    x.hp -= n;
    ev.push({ t: through ? "racun" : "luka", foe: x.id, n });
  }
  if (x.hp <= 0) fall(run, x, ev);
}
function fall(run: Run, x: Foe, ev: Ev[]) {
  const g = run.fight!;
  g.foes = g.foes.filter((y) => y !== x);
  run.tumbang++;
  ev.push({ t: "tumbang", foe: x.id });
  if (g.kuat.wabah && x.racun && g.foes.length)
    poison(run, g.foes[0], x.racun, ev);
  if (has(run, "tulang") && g.foes.length) {
    g.tenaga++;
    draw(run, 1);
  }
  // Raja tumbang: pengikutnya kabur
  if (FOES[x.k].raja) {
    for (const y of g.foes) ev.push({ t: "tumbang", foe: y.id });
    g.foes = [];
  }
}
function poison(run: Run, x: Foe, n: number, ev: Ev[]) {
  if (!run.fight!.foes.includes(x)) return;
  x.racun += n;
  ev.push({ t: "status", foe: x.id, text: `+${n} racun` });
}

/** Luka satu pukulan kartumu ke musuh x, termasuk otot, lemah, dan rapuh */
export function strike(
  run: Run,
  f: Extract<Fx, { t: "hit" }>,
  x: Foe | null,
  oil = run.minyak,
): number {
  const g = run.fight!;
  let n =
    f.n +
    (f.per ? Math.floor(amount(run, f.per, x, oil) * (f.q ?? 1)) : 0) +
    g.otot;
  if (g.kuat.matagelap && run.minyak <= 4) n += g.kuat.matagelap;
  if (!g.serang && has(run, "asah")) n += 10;
  if (f.gelap && run.minyak <= 4) n *= 2;
  if (g.lemah) n *= 0.75;
  if (x?.rapuh) n *= 1.5;
  return Math.max(0, Math.floor(n));
}
function amount(run: Run, per: Per, x: Foe | null, oil: number): number {
  const g = run.fight!;
  switch (per) {
    case "tameng":
      return g.tameng;
    case "racun":
      return x?.racun ?? 0;
    case "racunsemua":
      return g.foes.reduce((a, y) => a + y.racun, 0);
    case "minyak":
      return oil;
    case "luka":
      return g.luka;
  }
}
export const bump = (run: Run, n: number) =>
  n + (run.fight!.kuat.lorong ?? 0) + (has(run, "bantal") ? 5 : 0);

/** Kenapa kartu ini tidak bisa dimainkan; "" kalau bisa */
export function cannotPlay(run: Run, c: Card): string {
  const g = run.fight;
  if (!g || run.phase !== "tarung") return "Tidak sedang bertarung";
  if (c.k === "sial") return "Kartu ini tidak bisa dimainkan";
  const s = spec(c);
  if (s.tenaga > g.tenaga) return "Tenagamu kurang";
  if (oilOf(run, c) > run.minyak || (s.minyak < 0 && !run.minyak))
    return "Minyakmu kurang";
  return "";
}
export function playCard(run: Run, id: number, target?: number): Ev[] {
  const g = run.fight!,
    c = g?.hand.find((x) => x.id === id);
  must(c, "Kartunya tidak ada di tangan");
  const why = cannotPlay(run, c!);
  must(!why, why);
  const s = spec(c!),
    ev: Ev[] = [];
  let aim = g.foes.find((x) => x.id === target) ?? null;
  if (needsTarget(c!)) {
    if (!aim && g.foes.length === 1) aim = g.foes[0];
    must(aim, "Pilih musuhnya dulu");
  }
  const oil = run.minyak,
    used = oilOf(run, c!);
  g.tenaga -= s.tenaga;
  run.minyak -= used;
  if (s.minyak > 0 && !used) g.hemat = true;
  if (s.minyak && has(run, "sumbu")) shield(run, 4, ev);
  if (s.minyak > 0) g.hemat = true;
  g.hand = g.hand.filter((x) => x !== c);
  const targets = (to: string): Foe[] =>
    to === "semua"
      ? [...g.foes]
      : to === "pilih"
        ? aim && g.foes.includes(aim)
          ? [aim]
          : []
        : to === "belakang"
          ? g.foes.slice(-1)
          : to === "acak"
            ? g.foes.length
              ? [pick(run, g.foes)]
              : []
            : g.foes.slice(0, 1);
  for (const f of s.fx) {
    if (run.phase !== "tarung") break;
    switch (f.t) {
      case "hit": {
        // Yang terdepan dikunci di pukulan pertama, supaya pukulan beruntun tidak bocor ke musuh di belakangnya
        let lock = targets(f.to);
        for (let i = 0; i < (f.x ?? 1); i++) {
          if (f.to === "acak" && i) lock = targets("acak");
          for (const x of lock) {
            damage(run, x, strike(run, f, x, oil), ev);
            if (f.racun) poison(run, x, f.racun, ev);
          }
        }
        g.serang = true;
        break;
      }
      case "tameng":
        shield(
          run,
          f.n +
            (f.per
              ? Math.floor(amount(run, f.per, null, run.minyak) * (f.q ?? 1))
              : 0),
          ev,
        );
        break;
      case "racun":
        for (const x of targets(f.to)) poison(run, x, f.n, ev);
        break;
      case "rapuh":
      case "lemah":
        for (const x of targets(f.to)) {
          x[f.t] += f.n;
          ev.push({ t: "status", foe: x.id, text: `+${f.n} ${f.t}` });
        }
        break;
      case "bius":
        for (const x of targets(f.to)) {
          x.bius = Math.max(x.bius, 1);
          ev.push({ t: "status", foe: x.id, text: "terjerat" });
        }
        break;
      case "lipat":
        for (const x of targets(f.to)) poison(run, x, x.racun * (f.n - 1), ev);
        break;
      case "dorong":
        push(run, f.n, ev);
        break;
      case "tarik":
        if (aim && g.foes.includes(aim)) {
          g.foes = [aim, ...g.foes.filter((x) => x !== aim)];
          ev.push({ t: "geser", foe: aim.id });
        }
        break;
      case "ambil":
        draw(run, f.n);
        break;
      case "tenaga":
        g.tenaga += f.n;
        break;
      case "otot":
        g.otot += f.n;
        ev.push({ t: "status", text: `+${f.n} otot` });
        break;
      case "duri":
        g.duri += f.n;
        ev.push({ t: "status", text: `+${f.n} duri` });
        break;
      case "minyak":
        run.minyak = Math.min(maxMinyak(run), run.minyak + f.n);
        ev.push({ t: "status", text: `+${f.n} minyak` });
        break;
      case "sembuh":
        ev.push({ t: "sembuh", n: heal(run, f.n) });
        break;
      case "luka":
        loseHp(run, f.n, ev, "nekatmu sendiri");
        break;
      case "kuat":
        g.kuat[f.k] = (g.kuat[f.k] ?? 0) + f.n;
        ev.push({ t: "status", text: s.name });
        break;
    }
  }
  if (s.tipe !== "kekuatan") (s.habis ? g.gone : g.out).push(c!);
  g.dimainkan++;
  if (has(run, "tasbih") && g.dimainkan % 8 === 0 && g.foes.length) {
    g.tenaga++;
    draw(run, 1);
  }
  done(run);
  return ev;
}
function shield(run: Run, n: number, ev: Ev[]) {
  if (n > 0) {
    run.fight!.tameng += n;
    ev.push({ t: "tameng", n });
  }
}
/** Yang terdepan pindah ke paling belakang. Sendirian, atau di Lorong Sempit: terbentur dinding */
function push(run: Run, n: number, ev: Ev[]) {
  const g = run.fight!,
    x = g.foes[0];
  if (!x) return;
  const alone = g.foes.length === 1;
  if (!alone) {
    g.foes = [...g.foes.slice(1), x];
    ev.push({ t: "geser", foe: x.id });
  }
  if (alone || g.kuat.lorong) {
    ev.push({ t: "bentur", foe: x.id });
    damage(run, x, Math.floor(bump(run, n) * (x.rapuh ? 1.5 : 1)), ev);
  }
}

export function endTurn(run: Run): Ev[] {
  must(run.phase === "tarung", "Tidak sedang bertarung");
  const g = run.fight!,
    ev: Ev[] = [];
  if (g.kuat.penyangga) shield(run, g.kuat.penyangga, ev);
  g.out.push(...g.hand);
  g.hand = [];
  if (g.rapuh) g.rapuh--;
  if (g.lemah) g.lemah--;
  for (const x of [...g.foes]) {
    if (!g.foes.includes(x)) continue;
    x.tameng = 0;
    if (x.racun) {
      damage(run, x, x.racun, ev, true);
      x.racun--;
      if (!g.foes.includes(x)) {
        if (done(run)) return ev;
        continue;
      }
    }
    act(run, x, ev);
    if (done(run)) return ev;
    if (!g.foes.includes(x)) continue;
    if (x.rapuh) x.rapuh--;
    if (x.lemah) x.lemah--;
    plan(run, x);
  }
  if (!done(run)) turn(run, ev);
  return ev;
}
function plan(run: Run, x: Foe) {
  const d = FOES[x.k],
    was = x.next;
  x.last = was;
  if (d.urut) {
    x.next = (was + 1) % d.moves.length;
  } else
    do x.next = Math.floor(rand(run) * d.moves.length);
    while (d.moves.length > 1 && x.next === was && rand(run) < 0.75);
  // Barisan penuh: tidak memanggil lagi
  if (moveOf(x).panggil && run.fight!.foes.length >= 4)
    x.next = (x.next + 1) % d.moves.length;
}
function act(run: Run, x: Foe, ev: Ev[]) {
  const g = run.fight!,
    m = moveOf(x);
  if (x.bius) {
    x.bius--;
    ev.push({ t: "bius", foe: x.id, text: "Terjerat" });
    return;
  }
  if (blockedFoe(run, x)) {
    ev.push({ t: "tertahan", foe: x.id, text: "Tertahan di belakang" });
    return;
  }
  ev.push({ t: "gerak", foe: x.id, text: m.name });
  if (m.maju && g.foes[0] !== x) {
    g.foes = [x, ...g.foes.filter((y) => y !== x)];
    ev.push({ t: "geser", foe: x.id });
  }
  if (m.n)
    for (let i = 0; i < (m.x ?? 1); i++) {
      let n = threat(run, x);
      if (!g.kena && has(run, "akar")) n = Math.min(n, 1);
      g.kena = true;
      const soak = Math.min(g.tameng, n);
      g.tameng -= soak;
      n -= soak;
      if (soak) ev.push({ t: "tangkis", n: soak });
      loseHp(run, n, ev, FOES[x.k].name);
      if (over(run)) return;
      if (g.duri) {
        damage(run, x, g.duri, ev);
        if (!g.foes.includes(x)) return;
      }
    }
  if (m.tameng) {
    x.tameng += m.tameng;
    ev.push({ t: "tameng", foe: x.id, n: m.tameng });
  }
  if (m.lindungi)
    for (const y of g.foes) {
      y.tameng += m.lindungi;
      ev.push({ t: "tameng", foe: y.id, n: m.lindungi });
    }
  if (m.otot) {
    x.otot += m.otot;
    ev.push({ t: "status", foe: x.id, text: `+${m.otot} otot` });
  }
  if (m.semangati)
    for (const y of g.foes) {
      y.otot += m.semangati;
      ev.push({ t: "status", foe: y.id, text: `+${m.semangati} otot` });
    }
  if (m.sembuh) {
    x.hp = Math.min(x.max, x.hp + m.sembuh);
    ev.push({ t: "sembuh", foe: x.id, n: m.sembuh });
  }
  if (m.beri)
    for (const k of ["racun", "rapuh", "lemah"] as const)
      if (m.beri[k]) {
        g[k] += m.beri[k]!;
        ev.push({ t: "status", text: `+${m.beri[k]} ${k}` });
      }
  for (let i = 0; i < (m.lumpur ?? 0); i++) g.out.push(card(run, "lumpur"));
  if (m.lumpur) ev.push({ t: "status", text: `+${m.lumpur} Lumpur` });
  if (m.panggil && g.foes.length < 4) {
    const y = foe(run, m.panggil);
    g.foes = [y, ...g.foes];
    ev.push({ t: "muncul", foe: y.id });
  }
}

export function drink(run: Run, i: number): Ev[] {
  const k = run.ramuan[i],
    ev: Ev[] = [];
  must(k, "Ramuannya tidak ada");
  const g = run.fight,
    inside = run.phase === "tarung" && !!g;
  must(
    inside || (run.phase !== "mati" && run.phase !== "menang"),
    "Sudah selesai",
  );
  must(inside || !RAMUAN[k].fight, "Diminum saat bertarung");
  run.ramuan.splice(i, 1);
  switch (k) {
    case "merah":
      ev.push({ t: "sembuh", n: heal(run, 22) });
      break;
    case "minyak":
      run.minyak = Math.min(maxMinyak(run), run.minyak + 5);
      break;
    case "api":
      for (const x of [...g!.foes]) damage(run, x, 18, ev);
      break;
    case "hijau":
      poison(run, g!.foes[0], 9, ev);
      break;
    case "batu":
      shield(run, 16, ev);
      break;
    case "petir":
      g!.tenaga += 2;
      draw(run, 2);
      break;
    case "otot":
      g!.otot += 3;
      ev.push({ t: "status", text: "+3 otot" });
      break;
    case "kabut":
      for (const x of g!.foes) {
        x.lemah += 3;
        x.rapuh += 2;
        ev.push({ t: "status", foe: x.id, text: "+3 lemah, +2 rapuh" });
      }
      break;
    case "tidur":
      for (const x of g!.foes) {
        x.bius = Math.max(1, x.bius);
        ev.push({ t: "status", foe: x.id, text: "mengantuk" });
      }
      break;
  }
  if (inside) done(run);
  return ev;
}

/* ---------- hadiah ---------- */
function win(run: Run) {
  const g = run.fight!;
  run.fight = null;
  run.menangan++;
  if (has(run, "jerigen"))
    run.minyak = Math.min(maxMinyak(run), run.minyak + 2);
  heal(run, (has(run, "kendi") ? 3 : 0) + (has(run, "bawang") ? 3 : 0));
  if (g.jenis === "raja" && run.lantai >= LANTAI) {
    run.phase = "menang";
    return;
  }
  const coin = Math.round(
    (g.jenis === "raja"
      ? between(run, 55, 70)
      : g.jenis === "besar"
        ? between(run, 28, 38)
        : between(run, 11, 18)) * (has(run, "dompet") ? 1.5 : 1),
  );
  const out: Hadiah[] = [
    { t: "koin", n: coin },
    { t: "kartu", k: offer(run, 3 + (has(run, "buku") ? 1 : 0), g.jenis) },
  ];
  if (rand(run) < (g.jenis === "biasa" ? 0.35 : 0.6))
    out.push({ t: "ramuan", k: pick(run, keys(RAMUAN)) });
  if (g.jenis === "besar") {
    const k = anyJimat(run);
    if (k) out.push({ t: "jimat", k });
  }
  if (g.jenis === "raja") {
    out.push({
      t: "pilihjimat",
      k: shuffle(
        run,
        keys(JIMAT).filter((k) => JIMAT[k].asal === "raja" && !has(run, k)),
      ).slice(0, 3),
    });
    heal(run, Math.ceil((run.max - run.hp) * 0.6));
  }
  run.hadiah = out;
  run.phase = "hadiah";
}
/** Kartu tawaran: kartu tokohmu lebih sering muncul daripada kartu umum dan kartu tokoh lain */
export function offer(
  run: Run,
  n: number,
  jenis: Fight["jenis"] = "biasa",
): Card[] {
  const out: Card[] = [];
  while (out.length < n) {
    const roll = rand(run) * 100 - (jenis === "besar" ? 12 : 0) - run.sepi;
    const rare: Rare =
      jenis === "raja"
        ? "pusaka"
        : roll < 5
          ? "pusaka"
          : roll < 38
            ? "langka"
            : "biasa";
    if (rare === "biasa") run.sepi += 1;
    else if (rare === "pusaka") run.sepi = 0;
    const pool = keys(CARDS).filter(
      (k) => defOf(k).rare === rare && !out.some((c) => c.k === k),
    );
    const side = rand(run),
      mine = pool.filter(
        (k) =>
          defOf(k).kelas ===
          (side < 0.6 ? run.tokoh : side < 0.95 ? "umum" : defOf(k).kelas),
      );
    const k = pick(run, mine.length ? mine : pool);
    out.push(card(run, k, jenis !== "raja" && rand(run) < 0.12 * wilayah(run)));
  }
  return out;
}
function anyJimat(run: Run): JimatId | null {
  const pool = keys(JIMAT).filter(
    (k) =>
      JIMAT[k].asal === "biasa" &&
      !has(run, k) &&
      !run.hadiah.some((h) => h.t === "jimat" && h.k === k) &&
      !run.warung.some((w) => w.t === "jimat" && w.k === k && !w.sold),
  );
  return pool.length ? pick(run, pool) : null;
}
export function gain(run: Run, k: JimatId) {
  run.jimat.push(k);
  if (k === "gabus") {
    run.max += 14;
    run.hp += 14;
  }
  if (k === "saku")
    for (let i = 0; i < 2 && run.ramuan.length < saku(run); i++)
      run.ramuan.push(pick(run, keys(RAMUAN)));
  if (k === "karung") {
    run.koin += 150;
    for (let i = 0; i < 2; i++) {
      const x = anyJimat(run);
      if (x) gain(run, x);
    }
  }
  if (k === "kitab") {
    run.max += 10;
    run.hp += 10;
    for (const c of run.deck)
      if (c.k === "pukul" || c.k === "tangkis") c.plus = true;
  }
  if (k === "peta")
    for (const p of run.peta)
      if (p.isi === "tangga" || p.isi === "harta") p.lihat = true;
}
/** `which`: kartu atau jimat keberapa yang diambil dari pilihannya */
export function take(run: Run, i: number, which = 0) {
  const h = run.hadiah[i];
  must(run.phase === "hadiah" && h && !h.got, "Sudah diambil");
  if (h.t === "koin") run.koin += h.n;
  else if (h.t === "minyak")
    run.minyak = Math.min(maxMinyak(run), run.minyak + h.n);
  else if (h.t === "kartu") {
    must(h.k[which], "Kartunya tidak ada");
    run.deck.push(h.k[which]);
  } else if (h.t === "jimat") gain(run, h.k);
  else if (h.t === "pilihjimat") {
    must(h.k[which], "Jimatnya tidak ada");
    gain(run, h.k[which]);
  } else {
    must(run.ramuan.length < saku(run), "Tempat ramuan penuh");
    run.ramuan.push(h.k);
  }
  h.got = true;
}
/** Selesai mengambil hadiah, belanja, atau membaca kejadian */
export function leave(run: Run) {
  must(
    ["hadiah", "warung", "unggun", "jelajah"].includes(run.phase),
    "Belum selesai",
  );
  const at = run.peta[run.di]?.isi;
  run.hadiah = [];
  run.acara = null;
  if (at === "tangga" && (run.phase === "hadiah" || run.phase === "jelajah")) {
    run.cerita = "";
    descend(run);
    return;
  }
  if (run.phase === "unggun") {
    run.peta[run.di].buka = false;
    const back = near(run.di).find((j) => run.peta[j].buka);
    if (back !== undefined) run.di = back;
    run.minyak = Math.min(maxMinyak(run), run.minyak + 1);
  }
  run.phase = "jelajah";
}

/* ---------- warung ---------- */
function stock(run: Run) {
  run.warung = [];
  const cost = (n: number) => Math.round(n * (0.9 + rand(run) * 0.2));
  const PRICE = { awal: 40, biasa: 45, langka: 70, pusaka: 130 };
  for (const c of offer(run, 5))
    run.warung.push({
      t: "kartu",
      k: c,
      harga: cost(PRICE[defOf(c.k).rare] + (c.plus ? 15 : 0)),
    });
  for (let i = 0; i < 2; i++) {
    const k = anyJimat(run);
    if (k) run.warung.push({ t: "jimat", k, harga: cost(140) });
  }
  for (const k of shuffle(run, keys(RAMUAN)).slice(0, 2))
    run.warung.push({ t: "ramuan", k, harga: cost(38) });
  run.warung.push({ t: "minyak", harga: 25 }, { t: "buang", harga: run.buang });
}
export function cannotBuy(run: Run, w: Barang): string {
  if (w.sold) return "Sudah terjual";
  if (run.koin < w.harga) return "Koinmu kurang";
  if (w.t === "ramuan" && run.ramuan.length >= saku(run))
    return "Tempat ramuan penuh";
  if (w.t === "minyak" && run.minyak >= maxMinyak(run))
    return "Minyakmu masih penuh";
  if (w.t === "buang" && run.deck.length < 6)
    return "Dekmu sudah terlalu tipis";
  return "";
}
export function buy(run: Run, i: number) {
  const w = run.warung[i];
  must(run.phase === "warung" && w, "Barangnya tidak ada");
  const why = cannotBuy(run, w);
  must(!why, why);
  if (w.t === "buang") {
    run.pilih = "buang";
    run.phase = "pilih";
    return;
  }
  run.koin -= w.harga;
  w.sold = true;
  if (w.t === "kartu") run.deck.push(w.k);
  else if (w.t === "jimat") gain(run, w.k);
  else if (w.t === "ramuan") run.ramuan.push(w.k);
  else run.minyak = Math.min(maxMinyak(run), run.minyak + 5);
}

/* ---------- kejadian ---------- */
export interface Opsi {
  label: string;
  hint: string;
  bad?: boolean;
  can?: (run: Run) => boolean;
  go: (run: Run) => string | void;
}
const loot = (run: Run, ...h: (Hadiah | null)[]) => {
  run.hadiah = h.filter((x) => !!x);
  run.phase = "hadiah";
};
const jimatLoot = (run: Run): Hadiah | null => {
  const k = anyJimat(run);
  return k ? { t: "jimat", k } : { t: "koin", n: 40 };
};
const deckPick = (run: Run, how: NonNullable<Run["pilih"]>) => {
  run.pilih = how;
  run.phase = "pilih";
};
export const ACARA: Record<
  AcaraId,
  { title: string; text: string; opsi: Opsi[] }
> = {
  sumur: {
    title: "Sumur Tua",
    text: "Ada sumur dengan ember yang masih bagus. Airnya bening, tapi dari bawah terdengar ada yang bersenandung.",
    opsi: [
      {
        label: "Minum airnya",
        hint: "Sembuh 18",
        go: (r) => {
          const n = heal(r, 18);
          return `Segar sekali. +${n} darah.`;
        },
      },
      {
        label: "Turunkan ember",
        hint: "Kehilangan 8 darah, dapat jimat",
        bad: true,
        go: (r) => {
          hurtOutside(r, 8, "sumur tua");
          if (over(r)) return;
          loot(r, jimatLoot(r));
          return "Ember balik dengan isi, dan tanganmu lecet kena tali.";
        },
      },
    ],
  },
  gerobak: {
    title: "Gerobak Terguling",
    text: "Gerobak bakso terguling di tengah gua. Entah bagaimana caranya sampai ke sini. Penjualnya tidak kelihatan.",
    opsi: [
      {
        label: "Makan baksonya",
        hint: "Darah maksimal +5",
        go: (r) => {
          r.max += 5;
          r.hp += 5;
          return "Masih hangat. Darah maksimal +5.";
        },
      },
      {
        label: "Ambil laci uangnya",
        hint: "+60 koin, dan kartu Sial Melulu",
        bad: true,
        go: (r) => {
          r.koin += 60;
          r.deck.push(card(r, "sial"));
          return "+60 koin. Rasanya ada yang mencatat.";
        },
      },
      {
        label: "Ambil minyak gorengnya",
        hint: "+5 minyak",
        go: (r) => {
          r.minyak = Math.min(maxMinyak(r), r.minyak + 5);
          return "Lumayan buat obor. +5 minyak.";
        },
      },
    ],
  },
  arca: {
    title: "Arca Penunggu Pintu",
    text: "Arca tua mengulurkan telapak tangan. Di dadanya tertulis: BAYAR DULU BARU TANYA.",
    opsi: [
      {
        label: "Bayar 50 koin",
        hint: "Asah satu kartu",
        can: (r) => r.koin >= 50 && r.deck.some(canPlus),
        go: (r) => {
          r.koin -= 50;
          deckPick(r, "asah");
        },
      },
      {
        label: "Tos telapaknya",
        hint: "Dapat pilihan kartu langka",
        go: (r) => {
          loot(r, { t: "kartu", k: offer(r, 3, "besar") });
          return "Arcanya diam saja, tapi laci di kakinya terbuka.";
        },
      },
    ],
  },
  jamur: {
    title: "Kebun Jamur",
    text: "Ratusan jamur menyala biru. Salah satunya lebih besar dari kepalamu dan baunya seperti martabak.",
    opsi: [
      {
        label: "Cicipi",
        hint: "Separuh kemungkinan sembuh 25, separuh lagi hilang 9 darah",
        bad: true,
        go: (r) => {
          if (rand(r) < 0.5)
            return `Rasanya memang martabak. +${heal(r, 25)} darah.`;
          hurtOutside(r, 9, "jamur biru");
          return "Bukan martabak. -9 darah.";
        },
      },
      {
        label: "Panen buat bekal",
        hint: "Dapat 2 ramuan",
        go: (r) => {
          loot(
            r,
            { t: "ramuan", k: pick(r, keys(RAMUAN)) },
            { t: "ramuan", k: pick(r, keys(RAMUAN)) },
          );
        },
      },
    ],
  },
  tidur: {
    title: "Raksasa Ketiduran",
    text: "Raksasa mendengkur memeluk peti. Tiap dengkuran menggoyangkan langit-langit.",
    opsi: [
      {
        label: "Tarik petinya pelan-pelan",
        hint: "Dapat jimat, 40% kemungkinan ia bangun dan kamu kehilangan 14 darah",
        bad: true,
        go: (r) => {
          const woke = rand(r) < 0.4;
          if (woke) hurtOutside(r, 14, "raksasa ketiduran");
          if (over(r)) return;
          loot(r, jimatLoot(r));
          return woke
            ? "Ia bangun, menampar, lalu tidur lagi. -14 darah."
            : "Ia cuma menggeliat. Aman.";
        },
      },
      {
        label: "Ikut tidur sebentar",
        hint: "Sembuh 12",
        go: (r) => `Dengkurannya malah bikin nyenyak. +${heal(r, 12)} darah.`,
      },
    ],
  },
  peti: {
    title: "Dua Peti",
    text: "Dua peti bersebelahan. Yang kiri bertuliskan ISINYA KOIN. Yang kanan bertuliskan JANGAN PERCAYA YANG KIRI.",
    opsi: [
      {
        label: "Buka yang kiri",
        hint: "Kayaknya koin",
        go: (r) => {
          if (rand(r) < 0.7) {
            const n = between(r, 35, 55);
            r.koin += n;
            return `Ternyata jujur. +${n} koin.`;
          }
          hurtOutside(r, 6, "peti jebakan");
          return "Isinya per. Tepat di hidung. -6 darah.";
        },
      },
      {
        label: "Buka yang kanan",
        hint: "Dapat pilihan kartu",
        go: (r) => {
          loot(r, { t: "kartu", k: offer(r, 3) });
        },
      },
    ],
  },
  kakek: {
    title: "Kakek Pencari Akik",
    text: '"Dekmu ketebalan, Nak," katanya tanpa menoleh. "Sini, kakek buangkan satu."',
    opsi: [
      {
        label: "Kasih satu kartu",
        hint: "Buang 1 kartu dari dek",
        can: (r) => r.deck.length > 5,
        go: (r) => deckPick(r, "buang"),
      },
      {
        label: "Beli akiknya, 90 koin",
        hint: "Dapat jimat acak",
        can: (r) => r.koin >= 90,
        go: (r) => {
          r.koin -= 90;
          loot(r, jimatLoot(r));
        },
      },
      {
        label: "Numpang ngobrol",
        hint: "Sembuh 8",
        go: (r) => `Ceritanya panjang sekali. +${heal(r, 8)} darah.`,
      },
    ],
  },
  cermin: {
    title: "Kolam Cermin",
    text: "Bayanganmu di air memegang kartu yang sama, tapi senyumnya beda.",
    opsi: [
      {
        label: "Celupkan satu kartu",
        hint: "Salin 1 kartu di dekmu",
        go: (r) => deckPick(r, "salin"),
      },
      {
        label: "Lempar koin",
        hint: "Bayar 20 koin, sembuh 20",
        can: (r) => r.koin >= 20,
        go: (r) => {
          r.koin -= 20;
          return `Bayanganmu mengacungkan jempol. +${heal(r, 20)} darah.`;
        },
      },
    ],
  },
  lubang: {
    title: "Lubang Seukuran Badan",
    text: "Ada lubang sempit. Dari dalam tercium bau minyak tanah, dan sesuatu yang bernapas.",
    opsi: [
      {
        label: "Masuk merangkak",
        hint: "Kehilangan 6 darah, dapat 6 minyak dan 25 koin",
        bad: true,
        go: (r) => {
          hurtOutside(r, 6, "lubang sempit");
          if (over(r)) return;
          r.minyak = Math.min(maxMinyak(r), r.minyak + 6);
          r.koin += 25;
          return "Lecet semua, tapi sepadan.";
        },
      },
      {
        label: "Tutup pakai batu",
        hint: "Tidak terjadi apa-apa",
        go: () => "Napasnya berhenti. Lalu mengetuk.",
      },
    ],
  },
  bengkel: {
    title: "Bengkel Kurcaci",
    text: 'Kurcaci sedang tutup toko. "Satu lagi deh, habis itu saya pulang."',
    opsi: [
      {
        label: "Asah satu kartu",
        hint: "Gratis",
        can: (r) => r.deck.some(canPlus),
        go: (r) => deckPick(r, "asah"),
      },
      {
        label: "Minta minyak",
        hint: "+4 minyak",
        go: (r) => {
          r.minyak = Math.min(maxMinyak(r), r.minyak + 4);
          return "+4 minyak, plus ceramah soal api.";
        },
      },
    ],
  },
  kucing: {
    title: "Kucing di Atas Batu",
    text: "Kucing oren menatapmu. Di belakangnya ada tas pendaki yang sudah ditinggal lama.",
    opsi: [
      {
        label: "Elus dulu",
        hint: "Sembuh 10",
        go: (r) => `Ia mendengkur. +${heal(r, 10)} darah.`,
      },
      {
        label: "Ambil tasnya",
        hint: "Kehilangan 5 darah, dapat ramuan dan 30 koin",
        bad: true,
        go: (r) => {
          hurtOutside(r, 5, "kucing oren");
          if (over(r)) return;
          loot(
            r,
            { t: "koin", n: 30 },
            { t: "ramuan", k: pick(r, keys(RAMUAN)) },
          );
          return "Dicakar. Sudah diduga.";
        },
      },
    ],
  },
  judi: {
    title: "Tengkorak Main Dadu",
    text: 'Dua tengkorak main dadu. "Pas banget, kurang satu orang."',
    opsi: [
      {
        label: "Taruhan 30 koin",
        hint: "Separuh kemungkinan balik jadi 75",
        can: (r) => r.koin >= 30,
        go: (r) => {
          r.koin -= 30;
          if (rand(r) < 0.5) {
            r.koin += 75;
            return "Menang! Rahang mereka copot.";
          }
          return "Kalah. Mereka tertawa sampai tulangnya gemeletuk.";
        },
      },
      {
        label: "Taruhan darah",
        hint: "Kehilangan 10 darah, dapat pilihan kartu langka",
        bad: true,
        go: (r) => {
          hurtOutside(r, 10, "taruhan darah");
          if (over(r)) return;
          loot(r, { t: "kartu", k: offer(r, 3, "besar") });
        },
      },
      {
        label: "Nonton saja",
        hint: "Tidak terjadi apa-apa",
        go: () => "Seru juga. Yang kiri curang.",
      },
    ],
  },
};
function event(run: Run) {
  let pool = keys(ACARA).filter((k) => !run.lewat.includes(k));
  if (!pool.length) {
    run.lewat = [];
    pool = keys(ACARA);
  }
  run.acara = pick(run, pool);
  run.lewat.push(run.acara);
  run.phase = "acara";
}
export function answer(run: Run, i: number) {
  must(run.phase === "acara" && run.acara, "Tidak ada kejadian");
  const o = ACARA[run.acara!].opsi[i];
  must(o && (o.can?.(run) ?? true), "Tidak bisa memilih itu");
  run.phase = "jelajah";
  run.acara = null;
  run.cerita = o.go(run) || run.cerita;
}
