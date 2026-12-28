// Daftar game sendirian. Tidak ada yang perlu didaftarkan: tiap folder di games/ yang berisi info.tsx dan main.tsx langsung muncul.
import { lazy, type ComponentType, type FC } from "react";

export const KINDS = [
  ["aksi", "Ketangkasan"],
  ["teka", "Teka-teki"],
  ["otak", "Ingatan dan kata"],
  ["santai", "Kartu dan petualangan"],
] as const;
export type Kind = (typeof KINDS)[number][0];
export interface SoloInfo {
  /** Sama dengan nama foldernya; dipakai di alamat dan simpanan, jadi jangan diganti setelah rilis */
  id: string;
  name: string;
  /** Dua atau tiga kata di bawah nama, misalnya "Geser angka" */
  about: string;
  /** Kelompoknya di halaman game sendirian */
  kind: Kind;
  /** Urutan di daftar, kecil dulu */
  order: number;
  /** g: latar gambar dan warna suasana di dalam game, b: pita nama, t: warna tulisannya */
  g: string;
  b: string;
  t: string;
  /** Isi <svg viewBox="0 0 200 200">, digambar sendiri. Pembantunya ada di Art.tsx */
  Draw: FC;
  /** Pengganti `about` di kotaknya setelah pernah main, misalnya "Terbaik 12.480" */
  best?: () => string | null;
}
const infos = import.meta.glob<SoloInfo>("./games/*/info.tsx", {
  eager: true,
  import: "default",
});
const mains = import.meta.glob<{ default: ComponentType }>(
  "./games/*/main.tsx",
);
export const SOLO = Object.values(infos).sort((a, b) => a.order - b.order);
/** Isi game baru diunduh saat dibuka (atau diam-diam oleh sw.js, supaya bisa main tanpa internet) */
export const MAIN: Record<string, ComponentType> = Object.fromEntries(
  Object.entries(mains).map(([path, get]) => [path.split("/")[2], lazy(get)]),
);
export const infoOf = (id: string) => SOLO.find((x) => x.id === id);
