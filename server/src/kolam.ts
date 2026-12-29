// Simpanan dan undian Mancing, di file SQLite yang sama dengan koleksi. Pemainnya sama dengan pemain koleksi,
// jadi masuk akun ikut membawa isi kolamnya (penggabungannya di dompet.ts).
import { randomInt } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { Dompet } from "./dompet.js";
import { RuleError } from "./game.js";
import {
  AFK_CAP,
  AFK_DAY,
  AFK_RARE,
  afkEvery,
  type AfkHaul,
  type Board,
  type Catch,
  type Fish,
  fishOf,
  GACHA_PRICE,
  JUNK,
  JUNK_ODDS,
  type Kolam as Isi,
  LEVEL_MAX,
  PITY,
  PITY_LEGEND,
  type Pull,
  REEL_MIN_MS,
  type Rod,
  rodOf,
  RODS,
  type Spot,
  SHARDS,
  spotOf,
  STARTER,
  statsOf,
  TIER,
  TEN_PRICE,
  TIERS,
  upgradeCost,
} from "./mancing-data.js";

const random = () => randomInt(0, 2 ** 32) / 2 ** 32;
/** Kail yang tidak diangkat selama ini dianggap hilang */
const STALE_MS = 5 * 60_000;
/** Tanggal hari itu menurut WIB */
const dayOf = (at: number) =>
  new Date(at + 7 * 3_600_000).toISOString().slice(0, 10);
/** Tanggal Senin minggu itu menurut WIB */
export function weekOf(at: number) {
  const d = new Date(at + 7 * 3_600_000);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
const ALL_TIME = "selamanya";

interface Row {
  pemain: string;
  koin: number;
  dipakai: string;
  sejak_epik: number;
  afk_sejak: number | null;
  afk_lokasi: string;
  kail: string | null;
  serpihan: number;
  sejak_legenda: number;
  afk_hari: string;
  afk_jumlah: number;
}
interface Hook {
  fish: string;
  gram: number;
  bite: number;
}

export class Kolam {
  constructor(
    private db: DatabaseSync,
    private dompet: Dompet,
    private rng: () => number = random,
    private now: () => number = Date.now,
  ) {}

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
  private find(id: string) {
    return this.db
      .prepare("SELECT * FROM mancing WHERE pemain = ?")
      .get(id) as unknown as Row | undefined;
  }
  /** Baris pemain ini, dibuatkan kalau belum ada */
  private mine(id: string): Row {
    this.db
      .prepare("INSERT OR IGNORE INTO mancing (pemain) VALUES (?)")
      .run(id);
    return this.find(id)!;
  }
  private rods(id: string): Record<string, number> {
    const rows = this.db
      .prepare("SELECT pancing, tingkat FROM mancing_pancing WHERE pemain = ?")
      .all(id) as { pancing: string; tingkat: number }[];
    return {
      [STARTER]: 1,
      ...Object.fromEntries(rows.map((x) => [x.pancing, x.tingkat])),
    };
  }
  private caught(id: string) {
    return (
      this.db
        .prepare(
          "SELECT coalesce(sum(jumlah), 0) AS n FROM mancing_ikan WHERE pemain = ?",
        )
        .get(id) as { n: number }
    ).n;
  }
  private stats(p: Row) {
    const have = this.rods(p.pemain),
      rod = rodOf(have[p.dipakai] ? p.dipakai : STARTER)!;
    return statsOf(rod, have[rod.id]);
  }

  /** Sisa jatah ikan AFK hari ini */
  private left(p?: Row) {
    const used = p?.afk_hari === dayOf(this.now()) ? p.afk_jumlah : 0;
    return Math.max(0, AFK_DAY - used);
  }

  look(device: string): Isi {
    const id = this.dompet.playerOf(device),
      p = id ? this.find(id) : undefined,
      akun = this.dompet.look(device).akun;
    const book = id
      ? (this.db
          .prepare(
            "SELECT ikan, jumlah, terberat FROM mancing_ikan WHERE pemain = ?",
          )
          .all(id) as { ikan: string; jumlah: number; terberat: number }[])
      : [];
    const rods = id ? this.rods(id) : { [STARTER]: 1 };
    return {
      coins: p?.koin ?? 0,
      caught: id ? this.caught(id) : 0,
      rod: p && rods[p.dipakai] ? p.dipakai : STARTER,
      rods,
      book: Object.fromEntries(
        book.map((x) => [x.ikan, [x.jumlah, x.terberat]]),
      ),
      pity: p?.sejak_epik ?? 0,
      legendPity: p?.sejak_legenda ?? 0,
      shards: p?.serpihan ?? 0,
      afkLeft: this.left(p),
      afk:
        p?.afk_sejak != null
          ? {
              since: p.afk_sejak,
              spot: p.afk_lokasi,
              every: afkEvery(this.stats(p).speed),
              max: Math.min(AFK_CAP, this.left(p)),
            }
          : null,
      now: this.now(),
      akun,
    };
  }

  private open(id: string, spot: string): Spot {
    const s = spotOf(spot);
    if (!s) throw new RuleError("Lokasi itu tidak ada");
    const have = this.caught(id);
    if (have < s.need)
      throw new RuleError(
        `Butuh ${s.need - have} ikan lagi untuk ke ${s.name}`,
      );
    return s;
  }
  /** Mengundi satu ikan di lokasi ini. `rare` mengecilkan peluang epik ke atas (waktu AFK) */
  private roll(
    spot: Spot,
    luck: number,
    rare = 1,
  ): { fish: Fish; gram: number } {
    let fish: Fish;
    if (this.rng() < JUNK_ODDS)
      fish = JUNK[Math.floor(this.rng() * JUNK.length)];
    else {
      const weight = (t: (typeof TIERS)[number]) => {
        const i = TIERS.indexOf(t);
        return TIER[t].fish * (i >= 2 ? 1 + luck : 1) * (i >= 3 ? rare : 1);
      };
      let x = this.rng() * TIERS.reduce((n, t) => n + weight(t), 0);
      const tier =
        TIERS.find((t) => (x -= weight(t)) < 0) ?? ("biasa" as const);
      const pool = spot.fish.filter((y) => y.tier === tier);
      fish = pool[Math.floor(this.rng() * pool.length)];
    }
    // Makin berat makin jarang
    const gram = Math.round(
      fish.min + (fish.max - fish.min) * this.rng() ** 2.2,
    );
    return { fish, gram };
  }
  private price(fish: Fish, gram: number) {
    if (fish.shape === "sampah") return 1;
    const size = (gram - fish.min) / (fish.max - fish.min);
    return Math.round(TIER[fish.tier].coins * (0.8 + size * 0.8));
  }
  /** Masuk buku ikan */
  private keep(id: string, fish: Fish, gram: number, n = 1) {
    const old = this.db
      .prepare(
        "SELECT terberat FROM mancing_ikan WHERE pemain = ? AND ikan = ?",
      )
      .get(id, fish.id) as { terberat: number } | undefined;
    this.db
      .prepare(
        "INSERT INTO mancing_ikan (pemain, ikan, jumlah, terberat) VALUES (?, ?, ?, ?) ON CONFLICT (pemain, ikan) DO UPDATE SET jumlah = jumlah + excluded.jumlah, terberat = max(terberat, excluded.terberat)",
      )
      .run(id, fish.id, n, gram);
    return { fresh: !old, record: !!old && gram > old.terberat };
  }

  /** Melempar kail: ikannya diundi sekarang, tapi baru ketahuan setelah terangkat */
  cast(device: string, spot: string): { wait: number; fight: number } {
    const id = this.dompet.player(device);
    return this.all(() => {
      const p = this.mine(id);
      if (p.afk_sejak != null)
        throw new RuleError("Kailmu lagi dipakai AFK. Angkat dulu.");
      const s = this.open(id, spot),
        { luck, speed } = this.stats(p),
        { fish, gram } = this.roll(s, luck),
        wait = Math.round((1800 + this.rng() * 5200) * (1 - speed));
      const hook: Hook = { fish: fish.id, gram, bite: this.now() + wait };
      this.db
        .prepare("UPDATE mancing SET kail = ? WHERE pemain = ?")
        .run(JSON.stringify(hook), id);
      return { wait, fight: TIER[fish.tier].fight };
    });
  }

  /** Hasil tarik-ulur. `won` false = lepas atau putus */
  reel(device: string, won: boolean): Catch | null {
    const id = this.dompet.player(device);
    return this.all(() => {
      const p = this.mine(id);
      const hook = p.kail ? (JSON.parse(p.kail) as Hook) : null,
        fish = hook && fishOf(hook.fish);
      this.db
        .prepare("UPDATE mancing SET kail = NULL WHERE pemain = ?")
        .run(id);
      if (!won) return null;
      const now = this.now();
      if (
        !hook ||
        !fish ||
        now < hook.bite + REEL_MIN_MS ||
        now > hook.bite + STALE_MS
      )
        throw new RuleError("Ikannya keburu lepas. Lempar lagi.");
      const coins = this.price(fish, hook.gram),
        got = this.keep(id, fish, hook.gram);
      this.db
        .prepare("UPDATE mancing SET koin = koin + ? WHERE pemain = ?")
        .run(coins, id);
      if (fish.shape !== "sampah")
        for (const periode of [ALL_TIME, weekOf(now)])
          this.db
            .prepare(
              "INSERT INTO mancing_papan (periode, pemain, jumlah, terberat, ikan) VALUES (?, ?, 1, ?, ?) ON CONFLICT (periode, pemain) DO UPDATE SET jumlah = jumlah + 1, ikan = CASE WHEN excluded.terberat > terberat THEN excluded.ikan ELSE ikan END, terberat = max(terberat, excluded.terberat)",
            )
            .run(periode, id, hook.gram, fish.id);
      return { fish: fish.id, gram: hook.gram, coins, ...got };
    });
  }

  afkStart(device: string, spot: string): Isi {
    const id = this.dompet.player(device);
    this.all(() => {
      const p = this.mine(id);
      if (p.afk_sejak != null) return;
      this.open(id, spot);
      if (!this.left(p))
        throw new RuleError("Jatah AFK hari ini sudah habis. Besok lagi.");
      this.db
        .prepare(
          "UPDATE mancing SET afk_sejak = ?, afk_lokasi = ?, kail = NULL WHERE pemain = ?",
        )
        .run(this.now(), spot, id);
    });
    return this.look(device);
  }
  /** Mengangkat kail AFK. Hasilnya dihitung dari lamanya, jadi browsernya boleh tidur atau ditutup */
  afkStop(device: string): AfkHaul {
    const id = this.dompet.player(device);
    return this.all(() => {
      const p = this.mine(id);
      if (p.afk_sejak == null) return { n: 0, coins: 0, fish: [] };
      const { luck, speed } = this.stats(p),
        spot = spotOf(p.afk_lokasi) ?? spotOf("empang")!,
        n = Math.max(
          0,
          Math.min(
            AFK_CAP,
            this.left(p),
            Math.floor((this.now() - p.afk_sejak) / afkEvery(speed)),
          ),
        );
      const got = new Map<string, { fish: Fish; n: number; top: number }>();
      let coins = 0;
      for (let i = 0; i < n; i++) {
        const { fish, gram } = this.roll(spot, luck, AFK_RARE);
        coins += this.price(fish, gram);
        const x = got.get(fish.id) ?? { fish, n: 0, top: 0 };
        got.set(fish.id, { fish, n: x.n + 1, top: Math.max(x.top, gram) });
      }
      // AFK mengisi buku ikan dan koin, tapi tidak masuk peringkat
      const fish = [...got.values()]
        .sort(
          (a, b) =>
            TIERS.indexOf(b.fish.tier) - TIERS.indexOf(a.fish.tier) ||
            b.n - a.n,
        )
        .map((x) => ({
          fish: x.fish.id,
          n: x.n,
          top: x.top,
          fresh: this.keep(id, x.fish, x.top, x.n).fresh,
        }));
      this.db
        .prepare(
          "UPDATE mancing SET koin = koin + ?, afk_sejak = NULL, afk_hari = ?, afk_jumlah = ? WHERE pemain = ?",
        )
        .run(coins, dayOf(this.now()), AFK_DAY - this.left(p) + n, id);
      return { n, coins, fish };
    });
  }

  /** Satu atau sepuluh tarikan. Joran kembar jadi serpihan */
  gacha(device: string, ten = false): Pull[] {
    const id = this.dompet.player(device),
      price = ten ? TEN_PRICE : GACHA_PRICE;
    return this.all(() => {
      const p = this.mine(id);
      if (p.koin < price)
        throw new RuleError(`Koinmu kurang ${price - p.koin} lagi`);
      // Joran bambu bawaan tidak ikut diundi
      const pool = RODS.filter((x) => x.id !== STARTER),
        have = this.rods(id);
      let { sejak_epik: epic, sejak_legenda: legend } = p,
        shards = 0;
      const pulls = Array.from({ length: ten ? 10 : 1 }, (): Pull => {
        const least = legend + 1 >= PITY_LEGEND ? 4 : epic + 1 >= PITY ? 3 : 0;
        const tiers = TIERS.slice(least);
        let x = this.rng() * tiers.reduce((n, t) => n + TIER[t].rod, 0);
        const tier = tiers.find((t) => (x -= TIER[t].rod) < 0) ?? tiers[0];
        const some = pool.filter((r) => r.tier === tier),
          rod: Rod = some[Math.floor(this.rng() * some.length)];
        const rank = TIERS.indexOf(rod.tier);
        epic = rank >= 3 ? 0 : epic + 1;
        legend = rank >= 4 ? 0 : legend + 1;
        if (have[rod.id]) {
          shards += SHARDS[rod.tier];
          return { rod: rod.id, shards: SHARDS[rod.tier] };
        }
        have[rod.id] = 1;
        this.db
          .prepare(
            "INSERT INTO mancing_pancing (pemain, pancing, tingkat) VALUES (?, ?, 1)",
          )
          .run(id, rod.id);
        return { rod: rod.id, shards: 0 };
      });
      this.db
        .prepare(
          "UPDATE mancing SET koin = koin - ?, serpihan = serpihan + ?, sejak_epik = ?, sejak_legenda = ? WHERE pemain = ?",
        )
        .run(price, shards, epic, legend, id);
      return pulls;
    });
  }

  /** Naik tingkat joran pilihan sendiri dengan serpihan */
  upgrade(device: string, rod: string): Isi {
    const id = this.dompet.player(device);
    this.all(() => {
      const p = this.mine(id),
        level = this.rods(id)[rod],
        r = rodOf(rod);
      if (!r || !level) throw new RuleError("Joran itu belum kamu punya");
      if (level >= LEVEL_MAX) throw new RuleError("Sudah tingkat maksimal");
      if (p.afk_sejak != null && p.dipakai === rod)
        throw new RuleError("Angkat kail AFK dulu sebelum menaikkan joran ini");
      const cost = upgradeCost(r, level);
      if (p.serpihan < cost)
        throw new RuleError(`Serpihanmu kurang ${cost - p.serpihan} lagi`);
      this.db
        .prepare(
          "INSERT INTO mancing_pancing (pemain, pancing, tingkat) VALUES (?, ?, ?) ON CONFLICT (pemain, pancing) DO UPDATE SET tingkat = excluded.tingkat",
        )
        .run(id, rod, level + 1);
      this.db
        .prepare("UPDATE mancing SET serpihan = serpihan - ? WHERE pemain = ?")
        .run(cost, id);
    });
    return this.look(device);
  }

  wear(device: string, rod: string): Isi {
    const id = this.dompet.player(device);
    this.all(() => {
      const p = this.mine(id);
      if (!this.rods(id)[rod])
        throw new RuleError("Joran itu belum kamu punya");
      if (p.afk_sejak != null)
        throw new RuleError("Angkat kail AFK dulu sebelum ganti joran");
      this.db
        .prepare("UPDATE mancing SET dipakai = ? WHERE pemain = ?")
        .run(rod, id);
    });
    return this.look(device);
  }

  /** Hanya yang punya akun yang tampil */
  board(week: boolean): Board {
    const periode = week ? weekOf(this.now()) : ALL_TIME;
    const top = (by: "terberat" | "jumlah") =>
      (
        this.db
          .prepare(
            `SELECT a.nama, m.${by} AS value, m.ikan FROM mancing_papan m JOIN akun a ON a.pemain = m.pemain WHERE m.periode = ? ORDER BY m.${by} DESC, a.nama LIMIT 20`,
          )
          .all(periode) as { nama: string; value: number; ikan: string }[]
      ).map((x) => ({
        nama: x.nama,
        value: x.value,
        ...(by === "terberat" ? { fish: x.ikan } : {}),
      }));
    return { heavy: top("terberat"), count: top("jumlah") };
  }
}
