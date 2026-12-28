// Barang khas tiap peta Jagat Rempah. Fungsinya, harganya, dan nomornya sama persis dengan barang biasa; yang beda cuma
// nama dan gambarnya. Server tetap memakai nama biasa, dan semua tulisan diterjemahkan di sini waktu ditampilkan.
import { cloneElement, isValidElement, type ReactNode } from "react";
import {
  BATU,
  CENGKIH,
  DOMBA,
  GARAM,
  KAYU,
  PADI,
  PALA,
  goodName as plain,
  GOODS,
  WARE,
  WARE_NAMES,
  type SizeId,
} from "../../server/src/rempah-map";

/** Urutannya sama dengan GOODS: Kayu, Garam, Padi, Cengkih, Pala, Batu, Domba */
export const KHAS: Partial<Record<SizeId, string[]>> = {
  beku: ["Pinus", "Bulu", "Gandum", "Kristal", "Ambar", "Granit", "Rusa"],
  pulau: ["Bambu", "Garam", "Sagu", "Vanili", "Kakao", "Koral", "Ayam"],
  gersang: ["Akasia", "Garam", "Kurma", "Kemenyan", "Safron", "Bata", "Unta"],
  benua: ["Jati", "Teh", "Jagung", "Kopi", "Lada", "Marmer", "Kerbau"],
  bajak: ["Mahoni", "Tebu", "Pisang", "Cabai", "Jahe", "Kapur", "Kambing"],
};
/** Barang jadinya, urutannya sama dengan WARE_NAMES: Perkakas (kayu, besi), Gong (kayu, perunggu), Cincin Perak (cengkih, perak), Kalung Emas (pala, emas), Kain (domba, garam), Arca (batu, padi) */
export const KHAS_JADI: Partial<Record<SizeId, string[]>> = {
  beku: [
    "Kereta Luncur",
    "Lonceng",
    "Cincin Kristal",
    "Kalung Ambar",
    "Mantel",
    "Tungku",
  ],
  pulau: [
    "Pancing",
    "Angklung",
    "Tusuk Konde",
    "Liontin Kakao",
    "Telur Asin",
    "Mozaik",
  ],
  gersang: [
    "Roda",
    "Rebana",
    "Gelang Perak",
    "Selendang Emas",
    "Pelana",
    "Kendi",
  ],
  benua: [
    "Cangkul",
    "Gamelan",
    "Bros Perak",
    "Mahkota Emas",
    "Sepatu Kulit",
    "Lesung",
  ],
  bajak: [
    "Kemudi",
    "Lonceng Kapal",
    "Anting Perak",
    "Kompas Emas",
    "Gendang",
    "Topeng",
  ],
};
/** Hama tiap peta: aturannya sama, yang beda cuma nama dan gambarnya (hama.tsx). Di Samudra tikus */
export const HAMA: Partial<Record<SizeId, string>> = {
  segara: "Tikus",
  beku: "Rubah Salju",
  pulau: "Ketam Kenari",
  gersang: "Belalang",
  benua: "Burung Pipit",
  bajak: "Monyet",
};
/** Nama barang Jalur Rempah, nomor 0 sampai 4. Di server nomornya tetap Kayu, Garam, Padi, Cengkih, Pala */
const DASAR = ["Kayu", "Batu", "Padi", "Domba", "Tanah Liat"];
/** Nomor gambar barang Jalur Rempah: batu dan domba memakai gambar yang sudah ada */
const RUPA = [0, BATU, 2, DOMBA, 4];
let jalur = false;
export const dasar = () => jalur;
/** Nomor gambar, warna petak, dan bunyi untuk barang `g` di layar ini */
export const rupa = (g: number) => (jalur ? (RUPA[g] ?? g) : g);
/** Peta yang sedang ditampilkan. Satu halaman cuma pernah menampilkan satu meja, jadi cukup satu nilai */
let now: SizeId | null = null,
  pest: string | null = null;
/** Dipanggil di awal render layar meja, lobby, dan panduannya */
export const pakai = (size: SizeId | null) => {
  now = size && KHAS[size] ? size : null;
  pest = (size && HAMA[size]) ?? null;
  jalur = ["kecil", "sedang", "besar", "kerajaan"].includes(size ?? "");
};
export const hama = () => pest;
export const khas = () => now;
export const goodName = (g: number) =>
  (jalur && DASAR[g]) ||
  (now && (KHAS[now]![g] ?? KHAS_JADI[now]?.[g - WARE])) ||
  plain(g);
/** Urutan tampil barang mentah menurut gunanya: bahan bangunan (kayu, batu), pangan (padi, domba), lalu dagangan (garam, cengkih, pala).
 *  Cuma untuk layar; nomor barangnya tetap. Logam dan barang jadi menyusul sesuai nomornya */
export const DERET = [KAYU, BATU, PADI, DOMBA, GARAM, CENGKIH, PALA];
// Di Jalur Rempah nomornya sudah berurutan menurut gunanya
const pangkat = (g: number) =>
  !jalur && g < DERET.length ? DERET.indexOf(g) : g;
export const urut = (a: number, b: number) => pangkat(a) - pangkat(b);
/** Nomor 0 sampai n-1 dalam urutan tampil. Jalur Rempah cuma punya lima barang pertama */
export const deret = (n: number) =>
  Array.from({ length: n }, (_, g) => g).sort(urut);
export const barang = () => GOODS.map((_, g) => goodName(g));

/** Semua nama yang bisa berganti dan nomor barangnya; barang jadi duluan karena namanya bisa dua kata */
const NAMES = [
  ...WARE_NAMES.map((name, w) => ({ name, g: WARE + w })),
  ...GOODS.map((name, g) => ({ name, g })),
];
const WORDS = new RegExp(`\\b(${NAMES.map((x) => x.name).join("|")})\\b`, "gi");
/** Nama barang biasa di sebuah kalimat diganti nama di peta ini. Aman dipanggil dua kali */
export const kata = (whole: string) => {
  const text = pest
    ? whole.replace(/\b(hama|tikus)(nya)?\b/gi, (w, _, nya = "") =>
        w[0] === w[0].toLowerCase() ? pest!.toLowerCase() + nya : pest + nya,
      )
    : whole;
  return !now && !jalur
    ? text
    : text
        .replace(
          /\bpetak rempah\b/g,
          jalur ? "petak domba atau tanah liat" : "petak cengkih atau pala",
        )
        .replace(WORDS, (w) => {
          const s = goodName(
            NAMES.find((x) => x.name.toLowerCase() === w.toLowerCase())!.g,
          );
          return w[0] === w[0].toLowerCase() ? s.toLowerCase() : s;
        });
};

/** Bagian elemen yang isinya tulisan; sisanya, seperti nama kelas dan garis gambar, tidak disentuh */
const TEXT = [
  "children",
  "title",
  "items",
  "line",
  "name",
  "aria-label",
  "facts",
];
/** Seperti `kata`, untuk potongan layar yang tulisannya sudah jadi elemen */
export function rasa<T>(node: T): T {
  if (!now && !pest && !jalur) return node;
  if (typeof node === "string") return kata(node) as T;
  if (Array.isArray(node)) return node.map(rasa) as T;
  if (isValidElement<Record<string, unknown>>(node)) {
    const swap = Object.fromEntries(
      TEXT.filter((k) => node.props[k] !== undefined).map((k) => [
        k,
        k === "facts"
          ? Object.fromEntries(
              Object.entries(node.props[k] as object).map(([a, b]) => [
                a,
                rasa(b),
              ]),
            )
          : rasa(node.props[k]),
      ]),
    );
    const { children, ...rest } = swap;
    // Anak yang banyak diteruskan satu per satu, supaya React tidak meminta `key`
    return (
      Object.keys(swap).length
        ? Array.isArray(children)
          ? cloneElement(node, rest, ...(children as ReactNode[]))
          : cloneElement(node, swap)
        : node
    ) as T;
  }
  return node;
}
