// Poin dan koleksi kosmetik tiap pemain, di file SQLite yang sama dengan meja.
// Pemain dikenali dari penanda browsernya. Yang disimpan cuma sidiknya, jadi isi file ini tidak bisa dipakai untuk menyamar.
import { createHash, randomInt, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { RuleError } from "./game.js";
import {
  CASE_PRICE,
  DAY_CAP,
  draw,
  FIRST_BONUS,
  FIRST_LEAST,
  itemOf,
  SLOTS,
  TIER,
  type Item,
  type Koleksi,
  type Outfit,
  type Prize,
  type Slot,
  type Tier,
} from "./kosmetik-data.js";
import { KURS, RUGI_HARIAN, UNTUNG_HARIAN } from "./taruhan-data.js";

/** Gerbong Kereta ikut dihapus bersama Kereta Nusantara */
const REMOVED: Record<string, Tier> = {
  "gerbong-jendela": "common",
  "gerbong-loreng": "common",
  "gerbong-batik-parang": "uncommon",
  "gerbong-uap-klasik": "rare",
  "gerbong-kereta-kilat": "epic",
  "gerbong-naga-api": "legendary",
};

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa I, O, 0, 1
const newCode = () =>
  Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
const clean = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");
const hash = (x: string) => createHash("sha256").update(x).digest("hex");
const random = () => randomInt(0, 2 ** 32) / 2 ** 32;
/** Hari di WIB; batas harian mulai lagi tengah malam */
export const dayOf = (at: number) =>
  new Date(at + 7 * 3_600_000).toISOString().slice(0, 10);

interface Row {
  id: string;
  kode: string;
  poin: number;
  serpihan: number;
  hari: string;
  hari_poin: number;
  hari_bonus: string;
  sejak_epic: number;
  sejak_legendary: number;
  dipakai: string;
}

export class Dompet {
  constructor(
    private db: DatabaseSync,
    private rng: () => number = random,
    private now: () => number = Date.now,
  ) {
    db.exec(`CREATE TABLE IF NOT EXISTS pemain (id TEXT PRIMARY KEY, kode TEXT NOT NULL UNIQUE, poin INTEGER NOT NULL DEFAULT 0, serpihan INTEGER NOT NULL DEFAULT 0,
        hari TEXT NOT NULL DEFAULT '', hari_poin INTEGER NOT NULL DEFAULT 0, hari_bonus TEXT NOT NULL DEFAULT '', sejak_epic INTEGER NOT NULL DEFAULT 0, sejak_legendary INTEGER NOT NULL DEFAULT 0, dipakai TEXT NOT NULL DEFAULT '{}');
      CREATE TABLE IF NOT EXISTS perangkat (sidik TEXT PRIMARY KEY, pemain TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS koleksi (pemain TEXT NOT NULL, item TEXT NOT NULL, PRIMARY KEY (pemain, item));
      CREATE TABLE IF NOT EXISTS ronde (id TEXT PRIMARY KEY, selesai INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS quest (pemain TEXT NOT NULL, quest TEXT NOT NULL, PRIMARY KEY (pemain, quest));
      CREATE TABLE IF NOT EXISTS mancing (pemain TEXT PRIMARY KEY, koin INTEGER NOT NULL DEFAULT 0, dipakai TEXT NOT NULL DEFAULT 'bambu', sejak_epik INTEGER NOT NULL DEFAULT 0, afk_sejak INTEGER, afk_lokasi TEXT NOT NULL DEFAULT '', kail TEXT);
      CREATE TABLE IF NOT EXISTS mancing_pancing (pemain TEXT NOT NULL, pancing TEXT NOT NULL, tingkat INTEGER NOT NULL, PRIMARY KEY (pemain, pancing));
      CREATE TABLE IF NOT EXISTS mancing_ikan (pemain TEXT NOT NULL, ikan TEXT NOT NULL, jumlah INTEGER NOT NULL, terberat INTEGER NOT NULL, PRIMARY KEY (pemain, ikan));
      CREATE TABLE IF NOT EXISTS mancing_papan (periode TEXT NOT NULL, pemain TEXT NOT NULL, jumlah INTEGER NOT NULL, terberat INTEGER NOT NULL, ikan TEXT NOT NULL, PRIMARY KEY (periode, pemain));
      CREATE TABLE IF NOT EXISTS titipan (ronde TEXT NOT NULL, kursi TEXT NOT NULL, meja TEXT NOT NULL, pemain TEXT NOT NULL, poin INTEGER NOT NULL, dibuat INTEGER NOT NULL, PRIMARY KEY (ronde, kursi));
      CREATE TABLE IF NOT EXISTS taruhan_hari (pemain TEXT NOT NULL, hari TEXT NOT NULL, bersih INTEGER NOT NULL, PRIMARY KEY (pemain, hari));
      CREATE TABLE IF NOT EXISTS akun (kunci TEXT PRIMARY KEY, nama TEXT NOT NULL, pemain TEXT NOT NULL UNIQUE, sandi TEXT NOT NULL, dibuat INTEGER NOT NULL);`);
    // Koleksi tamu yang disisihkan selama browser ini masuk ke akun. Ditambah belakangan, jadi file lama perlu disusulkan
    if (
      !(
        db.prepare("PRAGMA table_info(perangkat)").all() as { name: string }[]
      ).some((x) => x.name === "tamu")
    )
      db.exec("ALTER TABLE perangkat ADD COLUMN tamu TEXT");
    // Serpihan, jaminan legenda, dan jatah AFK harian
    const fishing = new Set(
      (
        db.prepare("PRAGMA table_info(mancing)").all() as { name: string }[]
      ).map((x) => x.name),
    );
    for (const [name, type] of [
      ["serpihan", "INTEGER NOT NULL DEFAULT 0"],
      ["sejak_legenda", "INTEGER NOT NULL DEFAULT 0"],
      ["afk_hari", "TEXT NOT NULL DEFAULT ''"],
      ["afk_jumlah", "INTEGER NOT NULL DEFAULT 0"],
    ])
      if (!fishing.has(name))
        db.exec(`ALTER TABLE mancing ADD COLUMN ${name} ${type}`);
    try {
      this.refund();
    } catch (e) {
      // Databasenya sedang dipakai server lain: dicoba lagi saat server menyala berikutnya
      console.error("Serpihan gerbong belum dibagikan:", e);
    }
  }

  /** Item yang dihapus dari daftar diganti serpihan seharga tukarnya. Aman dijalankan berulang */
  private refund() {
    const ids = Object.keys(REMOVED);
    const some = this.db
      .prepare(
        `SELECT 1 FROM koleksi WHERE item IN (${ids.map(() => "?")}) LIMIT 1`,
      )
      .get(...ids);
    if (!some) return;
    this.all(() => {
      for (const [item, tier] of Object.entries(REMOVED)) {
        this.db
          .prepare(
            "UPDATE pemain SET serpihan = serpihan + ? WHERE id IN (SELECT pemain FROM koleksi WHERE item = ?)",
          )
          .run(TIER[tier].cost, item);
        this.db.prepare("DELETE FROM koleksi WHERE item = ?").run(item);
      }
    });
  }

  /** Semuanya jadi, atau tidak sama sekali. IMMEDIATE: saat deploy dua server memakai file yang sama */
  private all<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const x = fn();
      this.db.exec("COMMIT");
      return x;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  private find(device: string) {
    return this.db
      .prepare(
        "SELECT p.* FROM perangkat d JOIN pemain p ON p.id = d.pemain WHERE d.sidik = ?",
      )
      .get(hash(device)) as unknown as Row | undefined;
  }
  /** Pemain di browser ini; dibuatkan kalau belum ada */
  private mine(device: string): Row {
    const old = this.find(device);
    if (old) return old;
    const id = randomUUID();
    this.db
      .prepare("INSERT INTO pemain (id, kode) VALUES (?, ?)")
      .run(id, newCode());
    this.db
      .prepare("INSERT INTO perangkat (sidik, pemain) VALUES (?, ?)")
      .run(hash(device), id);
    return this.find(device)!;
  }
  private items(id: string) {
    return (
      this.db
        .prepare("SELECT item FROM koleksi WHERE pemain = ? ORDER BY rowid")
        .all(id) as { item: string }[]
    ).map((x) => x.item);
  }
  private show(device: string): Koleksi {
    const p = this.find(device);
    if (!p)
      return {
        points: 0,
        dust: 0,
        items: [],
        worn: {},
        pity: { epic: 0, legendary: 0 },
        today: 0,
        akun: null,
      };
    return {
      points: p.poin,
      dust: p.serpihan,
      items: this.items(p.id),
      worn: this.outfit(p),
      pity: { epic: p.sejak_epic, legendary: p.sejak_legendary },
      today: p.hari === dayOf(this.now()) ? p.hari_poin : 0,
      akun: this.nameOf(p.id),
    };
  }
  /** Item yang sudah tidak ada di daftar dilewati */
  private outfit(p: Row): Outfit {
    return Object.fromEntries(
      Object.entries(JSON.parse(p.dipakai) as Outfit).filter(
        ([slot, id]) => itemOf(id)?.slot === slot,
      ),
    );
  }

  look(device: string) {
    return this.show(device);
  }
  worn(device: string): Outfit {
    const p = this.find(device);
    return p ? this.outfit(p) : {};
  }
  /** Dua browser dengan koleksi yang sama adalah orang yang sama */
  who(device: string) {
    return this.find(device)?.id ?? hash(device);
  }

  /** Id pemain di browser ini, kalau sudah ada */
  playerOf(device: string): string | null {
    return this.find(device)?.id ?? null;
  }
  /** Id pemain di browser ini; dibuatkan kalau belum ada */
  player(device: string): string {
    return this.all(() => this.mine(device).id);
  }

  open(device: string): { item: string; dust: number; koleksi: Koleksi } {
    return this.all(() => {
      const p = this.mine(device);
      if (p.poin < CASE_PRICE)
        throw new RuleError(`Poinmu kurang ${CASE_PRICE - p.poin} lagi`);
      const { item, pity } = draw(
        { epic: p.sejak_epic, legendary: p.sejak_legendary },
        this.rng,
      );
      const dust = this.give(p.id, item) ? 0 : TIER[item.tier].dust;
      this.db
        .prepare(
          "UPDATE pemain SET poin = poin - ?, serpihan = serpihan + ?, sejak_epic = ?, sejak_legendary = ? WHERE id = ?",
        )
        .run(CASE_PRICE, dust, pity.epic, pity.legendary, p.id);
      return { item: item.id, dust, koleksi: this.show(device) };
    });
  }
  /** false = sudah punya */
  private give(id: string, item: Item) {
    return (
      Number(
        this.db
          .prepare("INSERT OR IGNORE INTO koleksi (pemain, item) VALUES (?, ?)")
          .run(id, item.id).changes,
      ) > 0
    );
  }

  craft(device: string, id: string): Koleksi {
    return this.all(() => {
      const p = this.mine(device),
        item = itemOf(id);
      if (!item) throw new RuleError("Item itu tidak ada");
      const { cost } = TIER[item.tier];
      if (p.serpihan < cost)
        throw new RuleError(`Serpihanmu kurang ${cost - p.serpihan} lagi`);
      if (!this.give(p.id, item))
        throw new RuleError("Item itu sudah kamu punya");
      this.db
        .prepare("UPDATE pemain SET serpihan = serpihan - ? WHERE id = ?")
        .run(cost, p.id);
      return this.show(device);
    });
  }
  /** `id` null = kembali ke tampilan bawaan */
  wear(device: string, slot: string, id: string | null): Koleksi {
    return this.all(() => {
      if (!Object.hasOwn(SLOTS, slot))
        throw new RuleError("Jenis item itu tidak ada");
      const p = this.mine(device),
        worn = this.outfit(p);
      if (id === null) delete worn[slot as Slot];
      else {
        if (itemOf(id)?.slot !== slot || !this.items(p.id).includes(id))
          throw new RuleError("Item itu belum kamu punya");
        worn[slot as Slot] = id;
      }
      this.db
        .prepare("UPDATE pemain SET dipakai = ? WHERE id = ?")
        .run(JSON.stringify(worn), p.id);
      return this.show(device);
    });
  }

  /** Kode rahasia untuk membuka koleksi ini di browser lain */
  code(device: string) {
    return this.all(() => this.mine(device).kode);
  }
  /** Memakai koleksi milik kode itu di browser ini. Isi koleksi yang lama ikut digabung */
  link(device: string, code: string): Koleksi {
    return this.all(() => {
      const to = this.db
        .prepare("SELECT * FROM pemain WHERE kode = ?")
        .get(clean(code)) as unknown as Row | undefined;
      if (!to)
        throw new RuleError("Kodenya tidak cocok dengan koleksi mana pun");
      const from = this.find(device);
      if (from?.id === to.id) return this.show(device);
      this.attach(device, from, to, true);
      return this.show(device);
    });
  }

  /** Browser ini pindah ke koleksi `to`. Koleksi tamunya digabung kalau diminta; kalau tidak, disimpan dan kembali saat keluar. Koleksi milik akun lain tidak pernah ikut digabung */
  private attach(
    device: string,
    from: Row | undefined,
    to: Row,
    merge: boolean,
  ) {
    const guest = from && !this.nameOf(from.id) ? from : null;
    if (guest && merge) {
      this.merge(guest, to);
      return;
    }
    if (from)
      this.db
        .prepare(
          "UPDATE perangkat SET pemain = ?, tamu = coalesce(?, tamu) WHERE sidik = ?",
        )
        .run(to.id, guest?.id ?? null, hash(device));
    else
      this.db
        .prepare("INSERT INTO perangkat (sidik, pemain) VALUES (?, ?)")
        .run(hash(device), to.id);
  }
  /** Seluruh isi `from` masuk ke `to`, lalu `from` dihapus */
  private merge(from: Row, to: Row) {
    let dust = from.serpihan;
    for (const id of this.items(from.id)) {
      const item = itemOf(id);
      if (item && !this.give(to.id, item)) dust += TIER[item.tier].dust;
    }
    const today = dayOf(this.now()),
      earned = (p: Row) => (p.hari === today ? p.hari_poin : 0);
    this.db
      .prepare(
        "UPDATE pemain SET poin = poin + ?, serpihan = serpihan + ?, hari = ?, hari_poin = ?, sejak_epic = max(sejak_epic, ?), sejak_legendary = max(sejak_legendary, ?), hari_bonus = max(hari_bonus, ?) WHERE id = ?",
      )
      .run(
        from.poin,
        dust,
        earned(from) || earned(to) ? today : to.hari,
        earned(from) + earned(to),
        from.sejak_epic,
        from.sejak_legendary,
        from.hari_bonus,
        to.id,
      );
    this.db
      .prepare("UPDATE perangkat SET pemain = ? WHERE pemain = ?")
      .run(to.id, from.id);
    this.db
      .prepare("UPDATE perangkat SET tamu = NULL WHERE tamu = ?")
      .run(from.id);
    this.db.prepare("DELETE FROM koleksi WHERE pemain = ?").run(from.id);
    this.db
      .prepare("UPDATE OR IGNORE quest SET pemain = ? WHERE pemain = ?")
      .run(to.id, from.id);
    this.db.prepare("DELETE FROM quest WHERE pemain = ?").run(from.id);
    this.mergeFishing(from.id, to.id);
    this.db
      .prepare("UPDATE titipan SET pemain = ? WHERE pemain = ?")
      .run(to.id, from.id);
    this.db
      .prepare(
        "INSERT INTO taruhan_hari (pemain, hari, bersih) SELECT ?, hari, bersih FROM taruhan_hari WHERE pemain = ? ON CONFLICT (pemain, hari) DO UPDATE SET bersih = bersih + excluded.bersih",
      )
      .run(to.id, from.id);
    this.db.prepare("DELETE FROM taruhan_hari WHERE pemain = ?").run(from.id);
    this.db.prepare("DELETE FROM pemain WHERE id = ?").run(from.id);
  }

  /** Isi kolam Mancing tamu masuk ke akunnya: koin dan tangkapan dijumlah, joran diambil tingkat tertinggi. Kail AFK tujuan yang dipakai */
  private mergeFishing(from: string, to: string) {
    const run = (sql: string, ...x: string[]) => this.db.prepare(sql).run(...x);
    run(
      "INSERT OR IGNORE INTO mancing (pemain) SELECT ? FROM mancing WHERE pemain = ?",
      to,
      from,
    );
    run(
      "UPDATE mancing SET koin = koin + coalesce((SELECT koin FROM mancing WHERE pemain = ?), 0), sejak_epik = max(sejak_epik, coalesce((SELECT sejak_epik FROM mancing WHERE pemain = ?), 0)) WHERE pemain = ?",
      from,
      from,
      to,
    );
    const other = (column: string) =>
      `coalesce((SELECT ${column} FROM mancing WHERE pemain = ?), 0)`;
    run(
      `UPDATE mancing SET serpihan = serpihan + ${other("serpihan")}, sejak_legenda = max(sejak_legenda, ${other("sejak_legenda")}) WHERE pemain = ?`,
      from,
      from,
      to,
    );
    // Jatah AFK hari yang sama dijumlah, supaya masuk akun tidak menambah jatah
    run(
      "UPDATE mancing SET afk_hari = o.afk_hari, afk_jumlah = CASE WHEN o.afk_hari = mancing.afk_hari THEN mancing.afk_jumlah + o.afk_jumlah ELSE o.afk_jumlah END FROM (SELECT afk_hari, afk_jumlah FROM mancing WHERE pemain = ?) AS o WHERE mancing.pemain = ? AND o.afk_hari >= mancing.afk_hari",
      from,
      to,
    );
    run(
      "INSERT INTO mancing_pancing (pemain, pancing, tingkat) SELECT ?, pancing, tingkat FROM mancing_pancing WHERE pemain = ? ON CONFLICT (pemain, pancing) DO UPDATE SET tingkat = max(tingkat, excluded.tingkat)",
      to,
      from,
    );
    run(
      "INSERT INTO mancing_ikan (pemain, ikan, jumlah, terberat) SELECT ?, ikan, jumlah, terberat FROM mancing_ikan WHERE pemain = ? ON CONFLICT (pemain, ikan) DO UPDATE SET jumlah = jumlah + excluded.jumlah, terberat = max(terberat, excluded.terberat)",
      to,
      from,
    );
    run(
      "INSERT INTO mancing_papan (periode, pemain, jumlah, terberat, ikan) SELECT periode, ?, jumlah, terberat, ikan FROM mancing_papan WHERE pemain = ? ON CONFLICT (periode, pemain) DO UPDATE SET jumlah = jumlah + excluded.jumlah, ikan = CASE WHEN excluded.terberat > terberat THEN excluded.ikan ELSE ikan END, terberat = max(terberat, excluded.terberat)",
      to,
      from,
    );
    for (const t of [
      "mancing",
      "mancing_pancing",
      "mancing_ikan",
      "mancing_papan",
    ])
      run(`DELETE FROM ${t} WHERE pemain = ?`, from);
  }

  // Akun. Sandinya sudah disegel di akun.ts sebelum sampai ke sini
  private nameOf(id: string) {
    return (
      (
        this.db.prepare("SELECT nama FROM akun WHERE pemain = ?").get(id) as
          { nama: string } | undefined
      )?.nama ?? null
    );
  }
  private byId(id: string) {
    return this.db
      .prepare("SELECT * FROM pemain WHERE id = ?")
      .get(id) as unknown as Row | undefined;
  }
  account(nama: string) {
    return this.db
      .prepare("SELECT nama, pemain, sandi FROM akun WHERE kunci = ?")
      .get(nama.toLowerCase()) as
      { nama: string; pemain: string; sandi: string } | undefined;
  }
  accountByCode(code: string) {
    return this.db
      .prepare(
        "SELECT a.nama, a.pemain FROM akun a JOIN pemain p ON p.id = a.pemain WHERE p.kode = ?",
      )
      .get(clean(code)) as { nama: string; pemain: string } | undefined;
  }
  register(device: string, nama: string, sandi: string) {
    return this.all(() => {
      const p = this.mine(device);
      if (this.nameOf(p.id))
        throw new RuleError(
          "Kamu sudah masuk ke akun. Keluar dulu untuk membuat yang baru.",
        );
      if (
        !Number(
          this.db
            .prepare(
              "INSERT OR IGNORE INTO akun (kunci, nama, pemain, sandi, dibuat) VALUES (?, ?, ?, ?, ?)",
            )
            .run(nama.toLowerCase(), nama, p.id, sandi, this.now()).changes,
        )
      )
        throw new RuleError("Nama akun itu sudah dipakai");
      // Kode tamu yang mungkin sudah dibagikan tidak boleh bisa mereset sandi akun ini
      const kode = newCode();
      this.db
        .prepare("UPDATE pemain SET kode = ? WHERE id = ?")
        .run(kode, p.id);
      return { koleksi: this.show(device), kode };
    });
  }
  enter(device: string, id: string, merge: boolean): Koleksi {
    return this.all(() => {
      const from = this.find(device),
        to = this.byId(id)!;
      if (from?.id !== to.id) this.attach(device, from, to, merge);
      return this.show(device);
    });
  }
  /** Kembali jadi tamu: koleksi tamu yang dulu disisihkan kalau ada, kalau tidak mulai kosong */
  leave(device: string): Koleksi {
    return this.all(() => {
      const p = this.find(device);
      if (p && this.nameOf(p.id)) {
        const { tamu } = this.db
          .prepare("SELECT tamu FROM perangkat WHERE sidik = ?")
          .get(hash(device)) as { tamu: string | null };
        if (tamu && this.byId(tamu))
          this.db
            .prepare(
              "UPDATE perangkat SET pemain = tamu, tamu = NULL WHERE sidik = ?",
            )
            .run(hash(device));
        else
          this.db
            .prepare("DELETE FROM perangkat WHERE sidik = ?")
            .run(hash(device));
      }
      return this.show(device);
    });
  }
  /** Sandi baru: browser lain dikeluarkan (kembali ke koleksi tamunya), dan kode lama tidak berlaku lagi */
  reseal(device: string, id: string, sandi: string) {
    return this.all(() => {
      const kode = newCode();
      this.db
        .prepare("UPDATE akun SET sandi = ? WHERE pemain = ?")
        .run(sandi, id);
      this.db.prepare("UPDATE pemain SET kode = ? WHERE id = ?").run(kode, id);
      this.db
        .prepare("UPDATE perangkat SET tamu = NULL WHERE tamu = ?")
        .run(id);
      this.db
        .prepare(
          "DELETE FROM perangkat WHERE pemain = ? AND sidik != ? AND tamu IS NULL",
        )
        .run(id, hash(device));
      this.db
        .prepare(
          "UPDATE perangkat SET pemain = tamu, tamu = NULL WHERE pemain = ? AND sidik != ?",
        )
        .run(id, hash(device));
      return { koleksi: this.show(device), kode };
    });
  }

  /** Quest tutorial yang sudah ditamatkan akun di browser ini. Tamu tidak punya progres */
  quests(device: string): string[] {
    const p = this.find(device);
    if (!p || !this.nameOf(p.id)) return [];
    return (
      this.db
        .prepare("SELECT quest FROM quest WHERE pemain = ? ORDER BY rowid")
        .all(p.id) as { quest: string }[]
    ).map((x) => x.quest);
  }
  /** Quest-nya dimainkan di browser, jadi ini cuma catatan progres: tidak memberi poin atau hadiah */
  passQuest(device: string, quest: string): string[] {
    return this.all(() => {
      const p = this.find(device);
      if (!p || !this.nameOf(p.id))
        throw new RuleError("Masuk dulu supaya progresnya tersimpan");
      if (!/^[a-z]{2,12}-[a-z]{2,16}$/.test(quest))
        throw new RuleError("Quest itu tidak ada");
      if (this.quests(device).length < 200)
        this.db
          .prepare("INSERT OR IGNORE INTO quest (pemain, quest) VALUES (?, ?)")
          .run(p.id, quest);
      return this.quests(device);
    });
  }

  // ---------- taruhan (mode hardcore) ----------
  // Poin yang dibawa ke meja dititipkan dulu di `titipan`, lalu dikembalikan sesuai sisa chip.
  // Baris titipan dihapus saat dibayar, jadi ronde yang sama tidak bisa dibayar dua kali

  /** Untung bersih hari ini, dalam poin; negatif = rugi */
  private net(id: string) {
    return (
      (
        this.db
          .prepare(
            "SELECT bersih FROM taruhan_hari WHERE pemain = ? AND hari = ?",
          )
          .get(id, dayOf(this.now())) as { bersih: number } | undefined
      )?.bersih ?? 0
    );
  }
  /** Poin yang akan dibawa ke meja dengan batas `bawa`, atau alasan kenapa belum boleh duduk */
  bring(
    device: string,
    limit: { bawa: number; paling: number },
  ): { n: number; why: string | null } {
    const p = this.find(device),
      points = p?.poin ?? 0,
      net = p ? this.net(p.id) : 0,
      held = p
        ? (
            this.db
              .prepare(
                "SELECT coalesce(sum(poin), 0) AS n FROM titipan WHERE pemain = ?",
              )
              .get(p.id) as { n: number }
          ).n
        : 0,
      room = RUGI_HARIAN + net - held,
      n = Math.max(0, Math.min(limit.bawa, points, room));
    const why =
      net >= UNTUNG_HARIAN
        ? "Untung hari ini sudah penuh. Lanjut lagi besok."
        : room < limit.paling
          ? "Sudah kena batas kalah hari ini. Lanjut lagi besok."
          : points < limit.paling
            ? `Butuh minimal ${limit.paling} poin untuk hardcore.`
            : null;
    return { n: why ? 0 : n, why };
  }
  /** Menitipkan poin semua kursi sekaligus; satu gagal, semuanya batal. Hasilnya chip tiap kursi */
  hold(
    round: string,
    table: string,
    seats: { seat: string; name: string; device: string }[],
    limit: { bawa: number; paling: number },
  ): number[] {
    return this.all(() => {
      const seen = new Set<string>();
      return seats.map((x) => {
        const p = this.mine(x.device);
        if (seen.has(p.id))
          throw new RuleError(`${x.name} memakai koleksi yang sama dua kali`);
        seen.add(p.id);
        const { n, why } = this.bring(x.device, limit);
        if (why) throw new RuleError(`${x.name}: ${why}`);
        this.db
          .prepare("UPDATE pemain SET poin = poin - ? WHERE id = ?")
          .run(n, p.id);
        this.db
          .prepare(
            "INSERT INTO titipan (ronde, kursi, meja, pemain, poin, dibuat) VALUES (?, ?, ?, ?, ?, ?)",
          )
          .run(round, x.seat, table, p.id, n, this.now());
        return n * KURS;
      });
    });
  }
  /** Ronde selesai: sisa chip kembali jadi poin. `chips` null = rondenya batal, titipannya utuh kembali */
  settle(
    round: string,
    chips: Record<string, number> | null,
  ): Map<string, { in: number; out: number; total: number; capped: boolean }> {
    return this.all(() => this.payBack(round, chips));
  }
  private payBack(round: string, chips: Record<string, number> | null) {
    const out = new Map<
      string,
      { in: number; out: number; total: number; capped: boolean }
    >();
    const rows = this.db
      .prepare("SELECT kursi, pemain, poin FROM titipan WHERE ronde = ?")
      .all(round) as { kursi: string; pemain: string; poin: number }[];
    for (const x of rows) {
      const left = chips?.[x.kursi],
        raw = left === undefined ? x.poin : Math.floor(left / KURS),
        net = this.net(x.pemain),
        // Untung di atas batas harian tidak dibayarkan
        back = Math.min(raw, x.poin + Math.max(0, UNTUNG_HARIAN - net));
      this.db
        .prepare("UPDATE pemain SET poin = poin + ? WHERE id = ?")
        .run(back, x.pemain);
      this.db
        .prepare(
          "INSERT INTO taruhan_hari (pemain, hari, bersih) VALUES (?, ?, ?) ON CONFLICT (pemain, hari) DO UPDATE SET bersih = bersih + excluded.bersih",
        )
        .run(x.pemain, dayOf(this.now()), back - x.poin);
      out.set(x.kursi, {
        in: x.poin,
        out: back,
        total: this.byId(x.pemain)?.poin ?? 0,
        capped: back < raw,
      });
    }
    this.db.prepare("DELETE FROM titipan WHERE ronde = ?").run(round);
    return out;
  }
  /** Titipan dari meja yang sudah tidak ada (server mati tanpa sempat menyimpannya) dikembalikan utuh */
  orphans(olderMs = 60_000) {
    const find = () =>
      this.db
        .prepare(
          "SELECT DISTINCT ronde FROM titipan WHERE dibuat < ? AND meja NOT IN (SELECT code FROM meja)",
        )
        .all(this.now() - olderMs) as { ronde: string }[];
    if (!find().length) return;
    this.all(() => {
      for (const { ronde } of find()) this.payBack(ronde, null);
    });
  }

  /** Membagikan poin satu ronde. Ronde yang sama tidak dibayar dua kali, walau server mati sebelum mejanya tersimpan */
  pay(
    round: string,
    wins: { device: string; n: number }[],
  ): Map<string, Prize> {
    return this.all(() => {
      const now = this.now(),
        today = dayOf(now),
        out = new Map<string, Prize>();
      if (
        !Number(
          this.db
            .prepare("INSERT OR IGNORE INTO ronde (id, selesai) VALUES (?, ?)")
            .run(round, now).changes,
        )
      )
        return out;
      this.db
        .prepare("DELETE FROM ronde WHERE selesai < ?")
        .run(now - 7 * 86_400_000);
      for (const { device, n } of wins) {
        const p = this.mine(device),
          first = p.hari_bonus !== today && n >= FIRST_LEAST,
          had = p.hari === today ? p.hari_poin : 0;
        const got = Math.max(
          0,
          Math.min(DAY_CAP - had, n + (first ? FIRST_BONUS : 0)),
        );
        if (got)
          this.db
            .prepare(
              "UPDATE pemain SET poin = poin + ?, hari = ?, hari_poin = ?, hari_bonus = ? WHERE id = ?",
            )
            .run(got, today, had + got, first ? today : p.hari_bonus, p.id);
        out.set(device, {
          n: got,
          first: first && got > 0,
          total: p.poin + got,
          ...(n > 0 && !got
            ? {
                why: `Poin hari ini sudah penuh (${DAY_CAP}). Lanjut lagi besok.`,
              }
            : {}),
        });
      }
      return out;
    });
  }
}
