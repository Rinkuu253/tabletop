// Meja latihan Jagat Rempah: aturan aslinya jalan di browser ini, kamu sendirian tanpa bot.
// Cheat-nya mengubah isi meja langsung dari luar, jadi aturan gamenya sendiri tidak berubah. Tanpa React, supaya bisa dites.
import { RuleError, say, type Rng } from "../../../server/src/game";
import { FLEET_ACT } from "../../../server/src/jagat-armada";
import { CLEAR_MIN, STORM_ACT } from "../../../server/src/jagat-alam";
import {
  JAGAT_GOALS,
  JAGAT_PURSE,
  WARE_MAX,
  type JagatSize,
} from "../../../server/src/jagat-data";
import { MUSIM, musimOf } from "../../../server/src/jagat-musim";
import { Jagat } from "../../../server/src/jagat";
import type { GameEvent } from "../../../server/src/protocol";
import {
  METALS,
  ORE,
  SEASON_IDS,
  WARE,
  WARE_NAMES,
} from "../../../server/src/rempah-map";

/** Banyak isi meja yang tertutup (protected) di kelasnya */
type Meja = any;
export const YOU = "kamu";
/** Target dinaikkan sebanyak ini kalau latihannya diteruskan setelah menang */
const MORE = 50;
const BACK = 40;

export const KEJADIAN = [
  "hujan",
  "badai",
  "cerah",
  "gempa",
  "pancaroba",
  "armada",
  "musim",
  "kabut",
] as const;
export type Kejadian = (typeof KEJADIAN)[number];

/** Semua isi meja selain fungsi acaknya. Petanya tidak pernah diubah di tempat, jadi cukup dirujuk */
type Isi = Record<string, unknown>;
const isi = (g: Meja): Isi => {
  const { rng: _, map, ...rest } = g;
  return { ...structuredClone(rest), map };
};

/** Sendirian tidak ada yang dikalahkan, jadi latihan tidak ditutup karena mentok atau petanya penuh */
class JagatSendiri extends Jagat {
  protected override get patience() {
    return 0;
  }
  protected override get full() {
    return false;
  }
}

export interface Simpanan {
  isi: Isi;
  cheat: boolean;
}

export class Latihan {
  g: Meja;
  events: { n: number; e: GameEvent }[] = [];
  cheat = false;
  /** Jumlah dadu yang dipilih untuk tiap lemparan, 0 = acak. Cuma berlaku selama cheat aktif */
  dadu = 0;
  private no = 0;
  private forced: number[] = [];
  private back: Isi[] = [];
  private readonly rng: Rng;
  constructor(
    readonly size: JagatSize,
    goal = JAGAT_GOALS[size][0],
    rng: Rng = Math.random,
    saved?: Simpanan,
  ) {
    this.rng = () => this.forced.shift() ?? rng();
    if (saved) {
      this.g = Object.assign(Object.create(JagatSendiri.prototype), saved.isi, {
        rng: this.rng,
      });
      this.g.mend();
      this.cheat = saved.cheat;
    } else {
      this.g = new JagatSendiri([YOU], goal, 0, this.rng, size);
      this.push([{ t: "start" }]);
    }
  }
  static lanjut(x: Simpanan) {
    return new Latihan(
      (x.isi.map as { size: JagatSize }).size,
      0,
      undefined,
      x,
    );
  }
  simpan(): Simpanan {
    return { isi: isi(this.g), cheat: this.cheat };
  }
  private push(es: GameEvent[]) {
    this.events = [
      ...this.events,
      ...es.map((e) => ({ n: ++this.no, e })),
    ].slice(-48);
  }
  private log(text: string) {
    this.push([say(text)]);
  }
  /** Menjalankan sesuatu yang bisa diurungkan. Kalau gagal, mejanya kembali seperti sebelumnya */
  private jalan(f: () => GameEvent[]) {
    const old = isi(this.g);
    try {
      const es = f();
      this.back = [...this.back, old].slice(-BACK);
      this.push(es);
    } catch (e) {
      Object.assign(this.g, old);
      throw e;
    } finally {
      this.forced = [];
    }
  }
  act(msg: { t: string }) {
    if (msg?.t === "offer")
      throw new RuleError("Di latihan tidak ada lawan untuk barter");
    this.jalan(() => {
      if (msg?.t === "roll" && this.cheat && this.dadu) {
        const d = Math.floor(this.dadu / 2);
        this.forced = [d, this.dadu - d].map((n) => (n - 0.5) / 6);
      }
      return this.g.act(YOU, msg);
    });
  }
  /** Sudah menang: targetnya dinaikkan supaya bisa main terus */
  terus() {
    this.jalan(() => {
      this.g.winner = null;
      this.g.goal = Math.max(this.g.goal, this.g.open(0)) + MORE;
      return [];
    });
  }

  // ---------- cheat ----------

  /** Masih menaruh dua kampung pertama: belum ada putaran */
  get awal(): boolean {
    return this.g.phase === "town" || this.g.phase === "route";
  }
  get bisaUrung() {
    return this.back.length > 0;
  }
  private boleh() {
    if (!this.cheat) throw new RuleError("Cheat sedang mati");
  }
  urung() {
    this.boleh();
    const old = this.back.pop();
    if (!old) return;
    Object.assign(this.g, old);
    this.log("Langkah terakhir diurungkan");
  }
  /** Menambah satu barang: nomor barang mentah, logam, barang jadi, atau "koin" */
  beri(what: number | "koin", n = 1) {
    this.boleh();
    this.jalan(() => {
      const me = this.g.players[0],
        kit = this.g.kits[0];
      if (what === "koin") me.coins = Math.min(JAGAT_PURSE, me.coins + n);
      else if (what < ORE) me.goods[what] += n;
      else if (what < WARE) kit.metals[what - ORE] += n;
      else
        kit.wares[what - WARE] = Math.min(WARE_MAX, kit.wares[what - WARE] + n);
      return [];
    });
  }
  /** Sepuluh tiap barang mentah dan logam, dompet dan barang jadi penuh */
  penuh() {
    this.boleh();
    this.jalan(() => {
      const me = this.g.players[0],
        kit = this.g.kits[0];
      me.goods = me.goods.map((n: number) => Math.max(10, n));
      kit.metals = METALS.map((_, i) => Math.max(10, kit.metals[i]));
      kit.wares = WARE_NAMES.map(() => WARE_MAX);
      me.coins = JAGAT_PURSE;
      return [];
    });
  }
  /** Kenapa kejadian ini tidak bisa dimunculkan sekarang; null = bisa */
  halang(id: Kejadian): string | null {
    const g = this.g;
    if (g.winner) return "Permainannya sudah selesai";
    if (id === "kabut") return g.fog?.size ? null : "Kabutnya sudah habis";
    if (this.awal) return "Taruh dua kampung pertamamu dulu";
    if (id === "musim")
      return g.yearFrom < 0 || !g.musim?.left
        ? "Musim di peta ini tidak berganti"
        : null;
    if (id === "cerah" && (g.fog?.size ?? 0) < CLEAR_MIN)
      return "Kabutnya tinggal sedikit";
    if ((id === "armada" || id === "badai") && !g.ocean)
      return "Peta ini tidak punya laut";
    if (id === "armada" && g.fleet) return "Armadanya sudah terlihat";
    return null;
  }
  /** Memunculkan kejadian sekarang juga, lewat jalur yang sama dengan kejadian aslinya */
  munculkan(id: Kejadian) {
    this.boleh();
    const no = this.halang(id);
    if (no) throw new RuleError(no);
    this.jalan(() => {
      const g = this.g,
        ev: GameEvent[] = [],
        { stage, late, inflates } = g;
      if (id === "kabut") {
        g.fog.clear();
        return [say("Semua kabut dibuka")];
      }
      if (id === "musim") {
        g.yearFrom = (g.yearFrom + 1) % SEASON_IDS.length;
        const x = musimOf(g.map.size, g.musim.id);
        return [
          say(`Musim ${x.name.toLowerCase()} tiba. ${x.land}: ${x.perk}`),
        ];
      }
      if (id === "armada") {
        g.stage = Math.max(stage, FLEET_ACT);
        g.fleetAt = 0;
        g.invade(ev);
        g.stage = stage;
        return ev;
      }
      this.reda(ev);
      if (id === "gempa" || id === "pancaroba") {
        g.late = true;
        g.shiftAt = g.round;
        g.lastAlam = id === "gempa" ? "pancaroba" : "gempa";
        // Kadang undiannya tidak menemukan pasangan angka yang adil: di meja biasa ditunda, di sini diundi lagi
        for (let k = 0; k < 20 && !g.shift; k++) {
          this.forced = id === "gempa" ? [] : [0];
          g.shiftAt = g.round;
          g.stir(ev);
        }
        g.late = late;
      } else {
        g.skyAt = g.round;
        g.stage = Math.max(stage, STORM_ACT);
        g.inflates = false;
        g.lastSky = id === "badai" ? "hujan" : "badai";
        // Undian badai, atau undian langit cerah kalau badainya dilewati
        this.forced = id === "hujan" ? [0.99] : [0];
        g.heavens(ev);
        g.stage = stage;
        g.inflates = inflates;
      }
      return ev;
    });
  }
  /** Cuaca atau gempa yang sedang berjalan dihentikan dulu: aturannya cuma satu sekaligus */
  private reda(ev: GameEvent[]) {
    const g = this.g;
    if (g.shift?.swaps.length) {
      g.shift.at = -99;
      g.stir(ev);
    }
    g.shift = null;
    if (g.sky) {
      g.sky.at = -99;
      g.heavens(ev);
    }
  }
}
