// Akun: nama dan sandi di atas koleksi yang sudah ada. Tamu tetap bisa main semuanya tanpa daftar.
// Masuk berarti browser ini ditautkan ke koleksi milik akunnya; tidak ada cookie atau token lain.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Dompet } from "./dompet.js";
import { RuleError } from "./game.js";
import type { Koleksi } from "./kosmetik-data.js";

export const SANDI_MIN = 8,
  SANDI_MAX = 72;
const NAMA = /^[A-Za-z0-9_]{3,14}$/;

let busy = 0;
/** Sengaja berat, dan jalan di luar thread utama supaya meja yang sedang main tidak tersendat */
async function derive(sandi: string, salt: Buffer): Promise<Buffer> {
  if (busy >= 12)
    throw new RuleError("Server sedang ramai. Coba lagi sebentar.");
  busy++;
  try {
    return await new Promise((ok, no) =>
      scrypt(
        sandi.normalize("NFKC"),
        salt,
        32,
        { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
        (e, x) => (e ? no(e) : ok(x)),
      ),
    );
  } finally {
    busy--;
  }
}
async function seal(sandi: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(sandi, salt)).toString("hex")}`;
}
async function matches(sandi: string, sealed: string) {
  const [salt, key] = sealed.split(":").map((x) => Buffer.from(x, "hex"));
  return timingSafeEqual(await derive(sandi, salt), key);
}
/** Untuk nama yang tidak ada: tetap dihitung, supaya lamanya jawaban tidak membocorkan nama mana yang terdaftar */
const NOBODY = `${"0".repeat(32)}:${"0".repeat(64)}`;

/** Pembatas percobaan dalam jendela waktu; cukup di memori */
export class Limit {
  private seen = new Map<string, { n: number; until: number }>();
  constructor(
    private max: number,
    private ms: number,
    private now: () => number = Date.now,
  ) {}
  /** Menghitung satu percobaan; melempar kalau sudah kebanyakan */
  hit(key: string) {
    const now = this.now();
    if (this.seen.size > 5000)
      for (const [k, x] of this.seen) if (x.until <= now) this.seen.delete(k);
    const x = this.seen.get(key);
    if (!x || x.until <= now) {
      this.seen.set(key, { n: 1, until: now + this.ms });
      return;
    }
    if (++x.n > this.max)
      throw new RuleError(
        `Terlalu banyak percobaan. Coba lagi ${Math.ceil((x.until - now) / 60_000)} menit lagi.`,
      );
  }
  clear(key: string) {
    this.seen.delete(key);
  }
}

const MIN = 60_000;
export interface Isian {
  nama: string;
  sandi: string;
  baru: string;
  kode: string;
  gabung: boolean;
}
export class Akun {
  /** Per alamat dan nama, per nama dari mana saja, dan per alamat */
  private pair = new Limit(8, 15 * MIN);
  private name = new Limit(60, 15 * MIN);
  private from = new Limit(60, 15 * MIN);
  private fresh = new Limit(12, 60 * MIN);
  constructor(private dompet: Dompet) {}

  private strong(sandi: string, nama: string) {
    if (sandi.length < SANDI_MIN)
      throw new RuleError(`Sandinya minimal ${SANDI_MIN} karakter`);
    if (sandi.length > SANDI_MAX)
      throw new RuleError(`Sandinya maksimal ${SANDI_MAX} karakter`);
    if (sandi.toLowerCase() === nama.toLowerCase())
      throw new RuleError("Sandinya jangan sama dengan nama akun");
  }
  private async check(ip: string, nama: string, sandi: string) {
    const key = nama.toLowerCase(),
      pair = `${ip} ${key}`;
    this.from.hit(ip);
    this.pair.hit(pair);
    this.name.hit(key);
    const a = this.dompet.account(nama),
      ok = await matches(sandi, a?.sandi ?? NOBODY);
    if (!a || !ok) throw new RuleError("Nama akun atau sandinya salah");
    this.pair.clear(pair);
    return a;
  }

  /** Koleksi tamu di browser ini langsung menjadi milik akun barunya */
  async daftar(
    ip: string,
    device: string,
    { nama, sandi }: Isian,
  ): Promise<{ koleksi: Koleksi; kode: string }> {
    if (!NAMA.test(nama))
      throw new RuleError(
        "Nama akun 3 sampai 14 huruf, angka, atau garis bawah",
      );
    this.strong(sandi, nama);
    this.fresh.hit(ip);
    if (this.dompet.account(nama))
      throw new RuleError("Nama akun itu sudah dipakai");
    return this.dompet.register(device, nama, await seal(sandi));
  }
  async masuk(ip: string, device: string, { nama, sandi, gabung }: Isian) {
    const a = await this.check(ip, nama, sandi);
    return { koleksi: this.dompet.enter(device, a.pemain, gabung) };
  }
  /** Ganti sandi mengeluarkan akun ini dari semua browser lain, dan kode pemulihannya ikut baru */
  async ganti(ip: string, device: string, { sandi, baru }: Isian) {
    const nama = this.dompet.look(device).akun;
    if (!nama) throw new RuleError("Kamu belum masuk ke akun");
    this.strong(baru, nama);
    const a = await this.check(ip, nama, sandi);
    return this.dompet.reseal(device, a.pemain, await seal(baru));
  }
  async lupa(ip: string, device: string, { kode, baru, gabung }: Isian) {
    this.from.hit(ip);
    const a = this.dompet.accountByCode(kode);
    if (!a)
      throw new RuleError("Kode pemulihannya tidak cocok dengan akun mana pun");
    this.strong(baru, a.nama);
    const sealed = await seal(baru);
    this.dompet.enter(device, a.pemain, gabung);
    return this.dompet.reseal(device, a.pemain, sealed);
  }
}
