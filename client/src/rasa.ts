// Barang khas tiap peta Jagat Rempah. Fungsinya, harganya, dan nomornya sama persis dengan barang biasa; yang beda cuma
// nama dan gambarnya. Server tetap memakai nama biasa, dan semua tulisan diterjemahkan di sini waktu ditampilkan.
import { cloneElement, isValidElement, type ReactNode } from "react";
import { goodName as plain, GOODS, type SizeId } from "../../server/src/rempah-map";

/** Urutannya sama dengan GOODS: Kayu, Garam, Padi, Cengkih, Pala, Batu, Domba */
export const KHAS: Partial<Record<SizeId, string[]>> = {
  beku: ["Pinus", "Bulu", "Gandum", "Kristal", "Ambar", "Granit", "Rusa"],
  pulau: ["Bambu", "Garam", "Sagu", "Vanili", "Kakao", "Koral", "Ayam"],
  gersang: ["Akasia", "Garam", "Kurma", "Kemenyan", "Safron", "Bata", "Unta"],
  benua: ["Jati", "Teh", "Jagung", "Kopi", "Lada", "Marmer", "Kerbau"],
  bajak: ["Mahoni", "Tebu", "Pisang", "Cabai", "Jahe", "Kapur", "Kambing"],
};
/** Peta yang sedang ditampilkan. Satu halaman cuma pernah menampilkan satu meja, jadi cukup satu nilai */
let now: SizeId | null = null;
/** Dipanggil di awal render layar meja, lobby, dan panduannya */
export const pakai = (size: SizeId | null) => { now = size && KHAS[size] ? size : null; };
export const khas = () => now;
export const goodName = (g: number) => (now && KHAS[now]![g]) || plain(g);
export const barang = () => GOODS.map((_, g) => goodName(g));

const WORDS = new RegExp(`\\b(${GOODS.join("|")})\\b`, "gi");
/** Nama barang biasa di sebuah kalimat diganti nama di peta ini. Aman dipanggil dua kali */
export const kata = (text: string) => (!now ? text : text.replace(/\bpetak rempah\b/g, "petak cengkih atau pala").replace(WORDS, (w) => { const s = goodName(GOODS.findIndex((x) => x.toLowerCase() === w.toLowerCase())); return w[0] === w[0].toLowerCase() ? s.toLowerCase() : s; }));

/** Bagian elemen yang isinya tulisan; sisanya, seperti nama kelas dan garis gambar, tidak disentuh */
const TEXT = ["children", "title", "items", "line", "name", "aria-label", "facts"];
/** Seperti `kata`, untuk potongan layar yang tulisannya sudah jadi elemen */
export function rasa<T>(node: T): T {
  if (!now) return node;
  if (typeof node === "string") return kata(node) as T;
  if (Array.isArray(node)) return node.map(rasa) as T;
  if (isValidElement<Record<string, unknown>>(node)) {
    const swap = Object.fromEntries(TEXT.filter((k) => node.props[k] !== undefined).map((k) => [k, k === "facts" ? Object.fromEntries(Object.entries(node.props[k] as object).map(([a, b]) => [a, rasa(b)])) : rasa(node.props[k])]));
    const { children, ...rest } = swap;
    // Anak yang banyak diteruskan satu per satu, supaya React tidak meminta `key`
    return (Object.keys(swap).length ? (Array.isArray(children) ? cloneElement(node, rest, ...(children as ReactNode[])) : cloneElement(node, swap)) : node) as T;
  }
  return node;
}
