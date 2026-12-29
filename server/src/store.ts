// Tempat meja disimpan di luar memori: satu file SQLite di folder DATA_DIR (di Coolify: volume di /data).
// Saat deploy, container lama dan baru hidup bersamaan dan berbagi file ini. Tiap meja punya satu pemilik:
// yang lama melepasnya waktu dimatikan, lalu yang baru mengambilnya. Isinya rahasia (kartu dan kunci kursi).
import { randomUUID } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { Dompet } from "./dompet.js";
import { Kolam } from "./kolam.js";

const BEAT_MS = 2_000;
/** Server yang diam selama ini dianggap mati, dan mejanya boleh diambil */
const DEAD_MS = 10_000;
/** Sesering ini dicoba dihidupkan sebelum dibuang */
const TRIES = 5;
/** Simpanan yang lebih tua dari ini tidak dihidupkan lagi */
const OLD_MS = 7 * 24 * 60 * 60_000;

export interface Saved {
  code: string;
  state: string;
  tries: number;
}
/** Yang dibutuhkan store dari sebuah meja */
export interface Keepable {
  roomId: string;
  /** Isi meja; dipanggil paling sering sekali tiap detik */
  snapshot(): string;
  /** Berhenti total sebelum diserahkan ke server lain */
  freeze(): void;
  /** Meja ini ternyata sudah dipegang server lain */
  evict(): void;
}

const mounted = (dir: string) => {
  try {
    return readFileSync("/proc/self/mountinfo", "utf8")
      .split("\n")
      .some((l) => l.split(" ")[4] === dir);
  } catch {
    return false;
  }
};

export class Store {
  private readonly me = randomUUID();
  private tables = new Map<string, Keepable>();
  private dirty = new Set<string>();
  private timers: NodeJS.Timeout[] = [];
  private closed = false;
  /** Poin dan kosmetik pemain, di file yang sama */
  readonly dompet: Dompet;
  readonly kolam: Kolam;

  private constructor(
    private db: DatabaseSync,
    readonly kind: "volume" | "container",
  ) {
    db.exec(`PRAGMA busy_timeout = 1000; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;
      CREATE TABLE IF NOT EXISTS meja (code TEXT PRIMARY KEY, owner TEXT NOT NULL, state TEXT NOT NULL, saved_at INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS server (id TEXT PRIMARY KEY, seen_at INTEGER NOT NULL);`);
    this.dompet = new Dompet(db);
    this.kolam = new Kolam(db, this.dompet);
    this.beat();
  }

  /** null = tidak ada tempat menyimpan; server tetap jalan, mejanya cuma di memori */
  static async open(dir: string | undefined): Promise<Store | null> {
    if (!dir) return null;
    try {
      const { DatabaseSync } = await import("node:sqlite");
      dir = path.resolve(dir);
      mkdirSync(dir, { recursive: true });
      const file = path.join(dir, "meja.db"),
        db = new DatabaseSync(file);
      const store = new Store(db, mounted(dir) ? "volume" : "container");
      for (const x of ["", "-wal", "-shm"])
        try {
          chmodSync(file + x, 0o600);
        } catch {
          /* dibuat container lain, atau belum ada */
        }
      return store;
    } catch (e) {
      console.error(
        `Meja tidak bisa disimpan di ${dir}, jadi akan bubar kalau server restart:`,
        e,
      );
      return null;
    }
  }

  /** Mulai menyimpan, dan mengambil meja yang ditinggal server lain. restore dipanggil sekali untuk tiap meja */
  run(restore: (x: Saved) => Promise<void>) {
    const every = (ms: number, fn: () => void) =>
      this.timers.push(setInterval(() => this.quietly(fn), ms));
    const take = () => {
      for (const x of this.claim())
        restore(x).catch((e) => {
          console.error(
            `Meja ${x.code} gagal dihidupkan lagi (percobaan ${x.tries}):`,
            e,
          );
          // Bisa jadi cuma gangguan sesaat: dilepas supaya dicoba lagi sedetik kemudian, dan baru dibuang kalau gagal terus
          if (x.tries >= TRIES) this.drop(x.code);
          else {
            this.tables.delete(x.code);
            this.dirty.delete(x.code);
            this.quietly(() =>
              this.db
                .prepare(
                  "UPDATE meja SET owner = '' WHERE code = ? AND owner = ?",
                )
                .run(x.code, this.me),
            );
          }
        });
    };
    every(BEAT_MS, () => this.beat());
    // Taruhan dari meja yang hilang dikembalikan
    every(30_000, () => this.dompet.orphans());
    every(1000, () => {
      this.flush();
      take();
    });
    this.quietly(take);
  }

  keep(t: Keepable) {
    this.tables.set(t.roomId, t);
    this.touch(t.roomId);
  }
  touch(code: string) {
    if (this.tables.has(code)) this.dirty.add(code);
  }
  /** Mejanya bubar */
  drop(code: string) {
    this.tables.delete(code);
    this.dirty.delete(code);
    if (!this.closed)
      this.quietly(() =>
        this.db
          .prepare("DELETE FROM meja WHERE code = ? AND owner = ?")
          .run(code, this.me),
      );
  }
  /** Meja yang dihidupkan lagi sudah bertahan cukup lama, jadi bukan dia yang membuat server mati */
  healthy(code: string) {
    this.quietly(() =>
      this.db
        .prepare("UPDATE meja SET tries = 0 WHERE code = ? AND owner = ?")
        .run(code, this.me),
    );
  }
  /** Ada simpanannya, di sini atau di server lain */
  has(code: string): boolean {
    if (this.closed) return true; // sedang diserahkan: suruh menunggu
    try {
      return !!this.db.prepare("SELECT 1 FROM meja WHERE code = ?").get(code);
    } catch {
      return false;
    }
  }

  flush() {
    const codes = [...this.dirty];
    if (!codes.length || this.closed) return;
    this.db.exec("BEGIN IMMEDIATE");
    const lost: Keepable[] = [];
    try {
      const put = this.db
        .prepare(`INSERT INTO meja (code, owner, state, saved_at) VALUES (?, ?, ?, ?)
        ON CONFLICT (code) DO UPDATE SET state = excluded.state, saved_at = excluded.saved_at WHERE owner = excluded.owner`);
      for (const code of codes) {
        const t = this.tables.get(code);
        if (!t) continue;
        let state: string;
        try {
          state = t.snapshot();
        } catch (e) {
          console.error(`Meja ${code} tidak bisa disimpan:`, e);
          continue;
        }
        if (!put.run(code, this.me, state, Date.now()).changes) lost.push(t);
      }
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
    this.dirty.clear();
    for (const t of lost) {
      this.tables.delete(t.roomId);
      t.evict();
    }
  }

  /** Server akan mati: semua meja dihentikan, disimpan, dan dilepas supaya server baru langsung mengambilnya */
  release() {
    if (this.closed) return;
    for (const t of this.timers) clearInterval(t);
    for (const [code, t] of this.tables) {
      t.freeze();
      this.dirty.add(code);
    }
    // Database yang sedang terkunci dicoba lagi; kalau tetap gagal, server baru mengambilnya setelah DEAD_MS
    for (let i = 0; i < 3 && this.dirty.size; i++)
      this.quietly(() => this.flush());
    this.quietly(() => {
      this.db
        .prepare("UPDATE meja SET owner = '', saved_at = ? WHERE owner = ?")
        .run(Date.now(), this.me);
      this.db.prepare("DELETE FROM server WHERE id = ?").run(this.me);
    });
    this.closed = true;
    this.tables.clear();
    this.quietly(() => this.db.close());
  }

  private beat() {
    const now = Date.now();
    this.db
      .prepare(
        "INSERT INTO server (id, seen_at) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET seen_at = excluded.seen_at",
      )
      .run(this.me, now);
    this.db.prepare("DELETE FROM server WHERE seen_at < ?").run(now - OLD_MS);
  }
  private claim(): Saved[] {
    const now = Date.now(),
      free = "owner NOT IN (SELECT id FROM server WHERE seen_at > ?)";
    // Dibaca dulu: menulis tiap detik tanpa ada yang diambil cuma membuat server lain mengantre
    if (
      !this.db
        .prepare(`SELECT 1 FROM meja WHERE ${free} LIMIT 1`)
        .get(now - DEAD_MS)
    )
      return [];
    this.db
      .prepare(`DELETE FROM meja WHERE saved_at < ? AND ${free}`)
      .run(now - OLD_MS, now - DEAD_MS);
    return this.db
      .prepare(
        `UPDATE meja SET owner = ?, tries = tries + 1 WHERE ${free} RETURNING code, state, tries`,
      )
      .all(this.me, now - DEAD_MS) as unknown as Saved[];
  }
  private quietly(fn: () => void) {
    try {
      fn();
    } catch (e) {
      console.error("Penyimpanan meja:", e);
    }
  }
}
