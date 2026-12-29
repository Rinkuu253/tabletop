// Semua undian dan simpanan ada di server; di sini cuma mengirim dan menerima.
import type {
  AfkHaul,
  Board,
  Catch,
  Kolam,
  Pull,
} from "../../../server/src/mancing-data";
import { device, url } from "../net";

async function ask<T>(
  what: string,
  more: Record<string, unknown> = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${url}/mancing`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ do: what, device, ...more }),
    });
  } catch {
    throw new Error(
      "Server tidak bisa dihubungi. Cek koneksi, lalu coba lagi.",
    );
  }
  const x = await res.json().catch(() => null);
  if (!res.ok || !x)
    throw new Error(x?.error ?? "Kolamnya sedang tidak bisa dibuka.");
  return x;
}

export const look = () => ask<{ kolam: Kolam }>("lihat");
export const cast = (spot: string) =>
  ask<{ wait: number; fight: number }>("lempar", { spot });
export const reel = (won: boolean) =>
  ask<{ kolam: Kolam; catch: Catch | null }>("angkat", { won });
export const startAfk = (spot: string) =>
  ask<{ kolam: Kolam }>("afk", { spot });
export const stopAfk = () => ask<{ kolam: Kolam; haul: AfkHaul }>("selesai");
export const gacha = (ten: boolean) =>
  ask<{ kolam: Kolam; pulls: Pull[] }>("gacha", { ten });
export const upgrade = (rod: string) => ask<{ kolam: Kolam }>("naik", { rod });
export const wear = (rod: string) => ask<{ kolam: Kolam }>("pakai", { rod });
export const ranks = (week: boolean) =>
  ask<{ board: Board }>("peringkat", { week });
