// Pembatas per alamat supaya satu orang tidak bisa membanjiri server atau menebak kode meja.
// Cukup di memori: servernya memang cuma satu.
import { Limit } from "./akun.js";
import type { Dompet } from "./dompet.js";

const MIN = 60_000;

/** Alamat pengunjung di balik Cloudflare dan proxy Coolify; cuma dipakai untuk membatasi percobaan */
export function ipFrom(header: (name: string) => unknown, fallback?: string) {
  const read = (name: string) => {
    const x = header(name);
    return typeof x === "string" ? x.slice(0, 80) : "";
  };
  return (
    read("cf-connecting-ip") ||
    read("x-forwarded-for").split(",")[0].trim() ||
    fallback ||
    "?"
  );
}

/** Kode meja cuma 4 huruf. Yang dihitung kode BERBEDA yang tidak ada, jadi browser yang berulang kali menanyakan meja lamanya tidak kena */
export class Misses {
  private seen = new Map<string, { codes: Set<string>; until: number }>();
  constructor(
    private max = 60,
    private ms = 10 * MIN,
    private now: () => number = Date.now,
  ) {}
  private of(ip: string) {
    const x = this.seen.get(ip);
    if (!x || x.until > this.now()) return x;
    this.seen.delete(ip);
    return undefined;
  }
  /** Sudah kebanyakan: jangan dijawab lagi, termasuk untuk kode yang benar */
  full(ip: string) {
    return (this.of(ip)?.codes.size ?? 0) >= this.max;
  }
  add(ip: string, code: string) {
    if (this.seen.size > 5000) for (const k of this.seen.keys()) this.of(k);
    let x = this.of(ip);
    if (!x)
      this.seen.set(
        ip,
        (x = { codes: new Set(), until: this.now() + this.ms }),
      );
    if (x.codes.size < this.max) x.codes.add(code.slice(0, 16));
  }
}

interface Auth {
  ip?: string;
  headers: { get(name: string): string | null };
}
interface Matchmaking {
  invokeMethod(
    method: string,
    room: string,
    options?: any,
    auth?: any,
  ): Promise<any>;
}

/** Membungkus pintu masuk matchmaking Colyseus: membuat meja, masuk meja, dan menyambung lagi */
export function guardMatchmaking(
  controller: Matchmaking,
  misses: Misses,
  refuse: (message: string) => Error,
) {
  // Longgar, karena satu kantor bisa berbagi satu alamat
  const calls = new Limit(120, MIN),
    tables = new Limit(60, 10 * MIN);
  const invoke = controller.invokeMethod.bind(controller);
  controller.invokeMethod = async (method, room, options, auth?: Auth) => {
    const ip = ipFrom((name) => auth?.headers.get(name), auth?.ip);
    /** `room` di sini kode mejanya, jadi bisa dipakai menebak */
    const guess = method === "joinById" || method === "reconnect";
    try {
      calls.hit(ip);
      if (method === "create" || method === "joinOrCreate") tables.hit(ip);
    } catch (e) {
      throw refuse((e as Error).message);
    }
    if (guess && misses.full(ip))
      throw refuse("Terlalu banyak percobaan. Coba lagi nanti.");
    try {
      return await invoke(method, room, options, auth);
    } catch (e) {
      if (guess) misses.add(ip, room);
      throw e;
    }
  };
}

/** Membatasi pemain baru per alamat. Penanda browser dibuat di client, jadi tanpa ini database bisa diisi tanpa henti */
export function newcomers(dompet: Dompet) {
  const limit = new Limit(60, 60 * MIN);
  return (ip: string, device: string) => {
    if (!dompet.playerOf(device)) limit.hit(ip);
  };
}
export type Admit = ReturnType<typeof newcomers>;
