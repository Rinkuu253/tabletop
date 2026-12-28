// Koleksi kosmetik milik browser ini. Semua keputusan (undian, harga, poin) ada di server; di sini cuma menyimpan jawabannya.
import { useSyncExternalStore } from "react";
import type { Koleksi } from "../../server/src/kosmetik-data";
import { device, send, url } from "./net";

let now: Koleksi | null = null;
const subs = new Set<() => void>();
const put = (k: Koleksi) => {
  now = k;
  subs.forEach((f) => f());
};
export const useKoleksi = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    () => now,
  );

async function ask<T>(
  what: string,
  more: Record<string, unknown> = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${url}/koleksi`, {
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
    throw new Error(x?.error ?? "Koleksi sedang tidak bisa dibuka.");
  if (x.koleksi) put(x.koleksi);
  return x;
}
export const refresh = () => ask<{ koleksi: Koleksi }>("lihat");
/** Hasilnya sudah tersimpan di server sebelum pitanya berputar, jadi tidak hilang kalau halamannya ditutup */
export const openCase = () => ask<{ item: string; dust: number }>("buka");
export const craft = (item: string) => ask("tukar", { item });
export const wear = (slot: string, item: string | null) =>
  ask("pakai", { slot, item }).then(() => send("dress"));
export const secret = () => ask<{ kode: string }>("kode").then((x) => x.kode);
export const connect = (kode: string) =>
  ask("sambung", { kode }).then(() => send("dress"));

// Akun. Yang baru masuk atau keluar di tengah permainan langsung berganti kosmetiknya di meja
const dress = <T>(x: T) => {
  send("dress");
  return x;
};
export const register = (nama: string, sandi: string) =>
  ask<{ kode: string }>("daftar", { nama, sandi }).then(dress);
export const login = (nama: string, sandi: string, gabung: boolean) =>
  ask("masuk", { nama, sandi, gabung }).then(dress);
export const logout = () => ask("keluar").then(dress);
export const changePass = (sandi: string, baru: string) =>
  ask<{ kode: string }>("ganti", { sandi, baru });
export const rescue = (kode: string, baru: string, gabung: boolean) =>
  ask<{ kode: string }>("lupa", { kode, baru, gabung }).then(dress);

// Quest tutorial: progresnya menempel di akun
export const lessons = () => ask<{ selesai: string[] }>("belajar");
export const passLesson = (quest: string) =>
  ask<{ selesai: string[] }>("lulus", { quest });
