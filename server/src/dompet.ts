// Poin dan koleksi kosmetik tiap pemain, di file SQLite yang sama dengan meja.
// Pemain dikenali dari penanda browsernya. Yang disimpan cuma sidiknya, jadi isi file ini tidak bisa dipakai untuk menyamar.
import { createHash, randomInt, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { RuleError } from "./game.js";
import { CASE_PRICE, DAY_CAP, draw, FIRST_BONUS, FIRST_LEAST, itemOf, SLOTS, TIER, type Item, type Koleksi, type Outfit, type Prize, type Slot } from "./kosmetik-data.js";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa I, O, 0, 1
const hash = (x: string) => createHash("sha256").update(x).digest("hex");
const random = () => randomInt(0, 2 ** 32) / 2 ** 32;
/** Hari di WIB; batas harian mulai lagi tengah malam */
export const dayOf = (at: number) => new Date(at + 7 * 3_600_000).toISOString().slice(0, 10);

interface Row { id: string; kode: string; poin: number; serpihan: number; hari: string; hari_poin: number; hari_bonus: string; sejak_epic: number; sejak_legendary: number; dipakai: string }

export class Dompet {
  constructor(private db: DatabaseSync, private rng: () => number = random, private now: () => number = Date.now) {
    db.exec(`CREATE TABLE IF NOT EXISTS pemain (id TEXT PRIMARY KEY, kode TEXT NOT NULL UNIQUE, poin INTEGER NOT NULL DEFAULT 0, serpihan INTEGER NOT NULL DEFAULT 0,
        hari TEXT NOT NULL DEFAULT '', hari_poin INTEGER NOT NULL DEFAULT 0, hari_bonus TEXT NOT NULL DEFAULT '', sejak_epic INTEGER NOT NULL DEFAULT 0, sejak_legendary INTEGER NOT NULL DEFAULT 0, dipakai TEXT NOT NULL DEFAULT '{}');
      CREATE TABLE IF NOT EXISTS perangkat (sidik TEXT PRIMARY KEY, pemain TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS koleksi (pemain TEXT NOT NULL, item TEXT NOT NULL, PRIMARY KEY (pemain, item));
      CREATE TABLE IF NOT EXISTS ronde (id TEXT PRIMARY KEY, selesai INTEGER NOT NULL);`);
  }

  /** Semuanya jadi, atau tidak sama sekali. IMMEDIATE: saat deploy dua server memakai file yang sama */
  private all<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try { const x = fn(); this.db.exec("COMMIT"); return x; } catch (e) { this.db.exec("ROLLBACK"); throw e; }
  }
  private find(device: string) {
    return this.db.prepare("SELECT p.* FROM perangkat d JOIN pemain p ON p.id = d.pemain WHERE d.sidik = ?").get(hash(device)) as unknown as Row | undefined;
  }
  /** Pemain di browser ini; dibuatkan kalau belum ada */
  private mine(device: string): Row {
    const old = this.find(device);
    if (old) return old;
    const id = randomUUID(), code = Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
    this.db.prepare("INSERT INTO pemain (id, kode) VALUES (?, ?)").run(id, code);
    this.db.prepare("INSERT INTO perangkat (sidik, pemain) VALUES (?, ?)").run(hash(device), id);
    return this.find(device)!;
  }
  private items(id: string) { return (this.db.prepare("SELECT item FROM koleksi WHERE pemain = ? ORDER BY rowid").all(id) as { item: string }[]).map((x) => x.item); }
  private show(device: string): Koleksi {
    const p = this.find(device);
    if (!p) return { points: 0, dust: 0, items: [], worn: {}, pity: { epic: 0, legendary: 0 }, today: 0 };
    return { points: p.poin, dust: p.serpihan, items: this.items(p.id), worn: this.outfit(p), pity: { epic: p.sejak_epic, legendary: p.sejak_legendary }, today: p.hari === dayOf(this.now()) ? p.hari_poin : 0 };
  }
  /** Item yang sudah tidak ada di daftar dilewati */
  private outfit(p: Row): Outfit {
    return Object.fromEntries(Object.entries(JSON.parse(p.dipakai) as Outfit).filter(([slot, id]) => itemOf(id)?.slot === slot));
  }

  look(device: string) { return this.show(device); }
  worn(device: string): Outfit { const p = this.find(device); return p ? this.outfit(p) : {}; }
  /** Dua browser dengan koleksi yang sama adalah orang yang sama */
  who(device: string) { return this.find(device)?.id ?? hash(device); }

  open(device: string): { item: string; dust: number; koleksi: Koleksi } {
    return this.all(() => {
      const p = this.mine(device);
      if (p.poin < CASE_PRICE) throw new RuleError(`Poinmu kurang ${CASE_PRICE - p.poin} lagi`);
      const { item, pity } = draw({ epic: p.sejak_epic, legendary: p.sejak_legendary }, this.rng);
      const dust = this.give(p.id, item) ? 0 : TIER[item.tier].dust;
      this.db.prepare("UPDATE pemain SET poin = poin - ?, serpihan = serpihan + ?, sejak_epic = ?, sejak_legendary = ? WHERE id = ?").run(CASE_PRICE, dust, pity.epic, pity.legendary, p.id);
      return { item: item.id, dust, koleksi: this.show(device) };
    });
  }
  /** false = sudah punya */
  private give(id: string, item: Item) { return Number(this.db.prepare("INSERT OR IGNORE INTO koleksi (pemain, item) VALUES (?, ?)").run(id, item.id).changes) > 0; }

  craft(device: string, id: string): Koleksi {
    return this.all(() => {
      const p = this.mine(device), item = itemOf(id);
      if (!item) throw new RuleError("Item itu tidak ada");
      const { cost } = TIER[item.tier];
      if (p.serpihan < cost) throw new RuleError(`Serpihanmu kurang ${cost - p.serpihan} lagi`);
      if (!this.give(p.id, item)) throw new RuleError("Item itu sudah kamu punya");
      this.db.prepare("UPDATE pemain SET serpihan = serpihan - ? WHERE id = ?").run(cost, p.id);
      return this.show(device);
    });
  }
  /** `id` null = kembali ke tampilan bawaan */
  wear(device: string, slot: string, id: string | null): Koleksi {
    return this.all(() => {
      if (!Object.hasOwn(SLOTS, slot)) throw new RuleError("Jenis item itu tidak ada");
      const p = this.mine(device), worn = this.outfit(p);
      if (id === null) delete worn[slot as Slot];
      else {
        if (itemOf(id)?.slot !== slot || !this.items(p.id).includes(id)) throw new RuleError("Item itu belum kamu punya");
        worn[slot as Slot] = id;
      }
      this.db.prepare("UPDATE pemain SET dipakai = ? WHERE id = ?").run(JSON.stringify(worn), p.id);
      return this.show(device);
    });
  }

  /** Kode rahasia untuk membuka koleksi ini di browser lain */
  code(device: string) { return this.all(() => this.mine(device).kode); }
  /** Memakai koleksi milik kode itu di browser ini. Isi koleksi yang lama ikut digabung */
  link(device: string, code: string): Koleksi {
    return this.all(() => {
      const to = this.db.prepare("SELECT * FROM pemain WHERE kode = ?").get(code.toUpperCase().replace(/[^A-Z0-9]/g, "")) as unknown as Row | undefined;
      if (!to) throw new RuleError("Kodenya tidak cocok dengan koleksi mana pun");
      const from = this.find(device);
      if (from?.id === to.id) return this.show(device);
      if (from) {
        let dust = from.serpihan;
        for (const id of this.items(from.id)) { const item = itemOf(id); if (item && !this.give(to.id, item)) dust += TIER[item.tier].dust; }
        const today = dayOf(this.now()), earned = (p: Row) => (p.hari === today ? p.hari_poin : 0);
        this.db.prepare("UPDATE pemain SET poin = poin + ?, serpihan = serpihan + ?, hari = ?, hari_poin = ?, sejak_epic = max(sejak_epic, ?), sejak_legendary = max(sejak_legendary, ?), hari_bonus = max(hari_bonus, ?) WHERE id = ?")
          .run(from.poin, dust, earned(from) || earned(to) ? today : to.hari, earned(from) + earned(to), from.sejak_epic, from.sejak_legendary, from.hari_bonus, to.id);
        this.db.prepare("UPDATE perangkat SET pemain = ? WHERE pemain = ?").run(to.id, from.id);
        this.db.prepare("DELETE FROM koleksi WHERE pemain = ?").run(from.id);
        this.db.prepare("DELETE FROM pemain WHERE id = ?").run(from.id);
      } else this.db.prepare("INSERT INTO perangkat (sidik, pemain) VALUES (?, ?)").run(hash(device), to.id);
      return this.show(device);
    });
  }

  /** Membagikan poin satu ronde. Ronde yang sama tidak dibayar dua kali, walau server mati sebelum mejanya tersimpan */
  pay(round: string, wins: { device: string; n: number }[]): Map<string, Prize> {
    return this.all(() => {
      const now = this.now(), today = dayOf(now), out = new Map<string, Prize>();
      if (!Number(this.db.prepare("INSERT OR IGNORE INTO ronde (id, selesai) VALUES (?, ?)").run(round, now).changes)) return out;
      this.db.prepare("DELETE FROM ronde WHERE selesai < ?").run(now - 7 * 86_400_000);
      for (const { device, n } of wins) {
        const p = this.mine(device), first = p.hari_bonus !== today && n >= FIRST_LEAST, had = p.hari === today ? p.hari_poin : 0;
        const got = Math.max(0, Math.min(DAY_CAP - had, n + (first ? FIRST_BONUS : 0)));
        if (got) this.db.prepare("UPDATE pemain SET poin = poin + ?, hari = ?, hari_poin = ?, hari_bonus = ? WHERE id = ?").run(got, today, had + got, first ? today : p.hari_bonus, p.id);
        out.set(device, { n: got, first: first && got > 0, total: p.poin + got, ...(n > 0 && !got ? { why: `Poin hari ini sudah penuh (${DAY_CAP}). Lanjut lagi besok.` } : {}) });
      }
      return out;
    });
  }
}
