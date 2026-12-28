// Mesin quest: aturan game yang asli jalan di browser ini, kamu melawan bot, dan tiap langkah dicek dari isi mejanya.
// Murni TypeScript tanpa React, supaya tiap quest bisa dites sampai tamat (client/test/quest.test.ts).
import { RuleError, type Rng } from "../../../server/src/game";
import type { GameEvent } from "../../../server/src/protocol";
import type { Rempah } from "../../../server/src/rempah";
import type { SizeId } from "../../../server/src/rempah-map";

/** Isi meja yang diubah atau dibaca quest banyak yang tertutup (protected) di kelasnya */
export type Meja = any;

export const YOU = "kamu";

export interface Step {
  say: string;
  /** Awalan tulisan tombol di layar yang disorot */
  point?: string;
  /** Aksi yang boleh di langkah ini; kosong = semua */
  allow?: string[];
  /** Angka dadu lemparanmu di langkah ini; fungsi kalau tergantung pilihanmu sebelumnya */
  dice?: [number, number] | ((g: Meja) => [number, number]);
  /** Selesai kalau ini benar; `ev` = kejadian sejak langkahnya mulai. Tanpa `done`, langkahnya cuma bacaan dan lanjut lewat tombol */
  done?: (g: Meja, ev: GameEvent[]) => boolean;
  /** Langkah yang benar, dipakai tes. "bot" = biarkan bot yang memilih */
  solve?: (g: Meja) => object | "bot";
}

export interface Built {
  g: Rempah;
  steps: Step[];
}

export interface Quest {
  id: string;
  name: string;
  /** Satu kalimat: apa yang dipelajari */
  about: string;
  /** Kata penutup setelah tamat */
  end: string;
  /** Peta yang dipakai, untuk nama barang dan hama khasnya */
  size: SizeId;
  make: (rng: Rng) => Built;
  /** Lawan main sungguhan; kalau tidak, bot cuma melempar dadu dan selesai */
  smart?: boolean;
  /** Jawaban bot kalau kamu menawar barter */
  answer?: "accept" | "decline";
  seed?: number;
}

export interface Chapter {
  id: string;
  name: string;
  about: string;
  quests: Quest[];
}

/** Acak yang bisa diulang: peta tiap quest selalu sama, jadi teks petunjuknya pasti cocok */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const face = (n: number) => (n - 0.5) / 6;
/** Dua dadu yang jumlahnya n */
export const pair = (n: number): [number, number] => [
  Math.floor(n / 2),
  Math.ceil(n / 2),
];

export class Run {
  g: Meja;
  steps: Step[];
  at = 0;
  events: { n: number; e: GameEvent }[] = [];
  private no = 0;
  private mark = 0;
  private forced: number[] = [];
  constructor(readonly quest: Quest) {
    const base = seeded(quest.seed ?? 7);
    const built = quest.make(() => this.forced.shift() ?? base());
    this.g = built.g;
    this.steps = built.steps;
    this.push([{ t: "start" } as GameEvent]);
    this.mark = this.no;
  }
  get step(): Step | undefined {
    return this.steps[this.at];
  }
  get done() {
    return this.at >= this.steps.length;
  }
  /** Gamenya selesai tapi quest-nya belum: harus diulang */
  get lost() {
    return !this.done && !!this.g.winner;
  }
  private push(es: GameEvent[]) {
    this.events = [
      ...this.events,
      ...es.map((e) => ({ n: ++this.no, e })),
    ].slice(-48);
  }
  private since() {
    return this.events.filter((x) => x.n > this.mark).map((x) => x.e);
  }
  private check() {
    while (this.step?.done?.(this.g, this.since())) this.advance();
  }
  private advance() {
    this.at++;
    this.mark = this.no;
  }
  /** Tombol "Lanjut" untuk langkah bacaan */
  next() {
    if (this.step && !this.step.done) {
      this.advance();
      this.check();
    }
  }
  private roll(id: string, dice: [number, number]) {
    this.forced = dice.map(face);
    try {
      this.push(this.g.act(id, { t: "roll" }));
    } finally {
      this.forced = [];
    }
  }
  act(msg: any) {
    const s = this.step;
    if (s && !s.done) throw new RuleError("Baca dulu, lalu tekan Lanjut");
    if (s?.allow && !s.allow.includes(msg?.t))
      throw new RuleError("Belum ke situ. Ikuti langkah di kotak petunjuk");
    if (msg?.t === "roll" && s?.dice)
      this.roll(YOU, typeof s.dice === "function" ? s.dice(this.g) : s.dice);
    else this.push(this.g.act(YOU, msg));
    this.check();
  }
  /** Ada bot yang ditunggu, atau gamenya jalan sendiri */
  get waiting() {
    const g = this.g;
    if (g.winner) return false;
    return g.actors.length
      ? g.actors.some((id: string) => id !== YOU)
      : !!g.step;
  }
  /** Satu langkah bot */
  bot() {
    const g = this.g;
    if (!this.waiting) return;
    const who: string | undefined = g.actors.find((id: string) => id !== YOU);
    if (!who) this.push(g.step());
    else if (g.phase === "trade") {
      // Bot yang barangnya tidak cukup tidak bisa setuju
      const can = g.holds(g.at(who), g.trade.get);
      this.push(g.act(who, { t: (can && this.quest.answer) || "decline" }));
    } else if (this.quest.smart || !["roll", "main"].includes(g.phase))
      this.push(g.bot(who));
    else if (g.phase === "roll") this.roll(who, [1, 1]);
    else this.push(g.act(who, { t: "end" }));
    this.check();
  }
  /** Untuk tes: jalankan langkah yang benar sampai tamat */
  solve(limit = 4000) {
    for (let k = 0; k < limit && !this.done && !this.lost; k++) {
      if (this.step && !this.step.done) this.next();
      else if (this.waiting) this.bot();
      else {
        const m = this.step!.solve!(this.g);
        if (m === "bot") {
          this.push(this.g.bot(YOU));
          this.check();
        } else this.act(m);
      }
    }
    return this.done;
  }
}
