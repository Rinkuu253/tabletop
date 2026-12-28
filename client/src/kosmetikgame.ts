// Kosmetik untuk bidak dan perlengkapan game tertentu: warga Kampung, gerbong Kereta, piring Padang, alas Permata, buah catur, stik billiard.
// Warna pemain dan warna pihak tidak pernah diganti, supaya tetap jelas siapa punya apa.
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const pick = <T>(
  from: Record<string, T>,
  k: string | undefined,
): T | undefined =>
  k !== undefined && Object.hasOwn(from, k) ? from[k] : undefined;

// ---------- warga Bangun Kampung: topi atau rambut; badannya tetap warna pemain. Kanvas sama dengan Folk ----------
const ink = 'stroke="#10141c" stroke-width="1.500" stroke-linejoin="round"';
export const HATS: Record<string, string> = {
  caping: `<path d="M-15-5L0-19 15-5Q0-1-15-5Z" fill="#e3b45c" ${ink}/><path d="M0-19L-7-3.500M0-19L7-3.500M0-19V-3" stroke="#8a5a17" stroke-width="1" fill="none"/>`,
  peci: `<path d="M-7.500-6L-6.500-15Q0-18 6.500-15L7.500-6Q0-8.500-7.500-6Z" fill="#1c2230" ${ink}/><path d="M-6.800-9Q0-11 6.800-9" stroke="#f2c24b" stroke-width="1.200" fill="none"/>`,
  blangkon: `<path d="M-7.500-5C-9-14-4-17 0-17S9-14 7.500-5Q0-9-7.500-5Z" fill="#5a3418" ${ink}/><circle cx="8" cy="-7" r="3" fill="#5a3418" ${ink}/><path d="M-5-12l2 2 2-2 2 2 2-2 2 2" stroke="#e9c98f" stroke-width="1" fill="none"/>`,
  hansip: `<path d="M-8-7C-8-18 8-18 8-7Z" fill="#3f8a3a" ${ink}/><path d="M-9-7H13" stroke="#10141c" stroke-width="3" stroke-linecap="round"/><circle cy="-12" r="2.200" fill="#ffd23f" ${ink}/>`,
  pendekar: `<path d="M-6-8C-8-17 8-17 6-8Z" fill="#10141c" ${ink}/><path d="M-7-8H7" stroke="#e8452e" stroke-width="3.200"/><path d="M7-8l9-4M7-7l9 3" stroke="#e8452e" stroke-width="2.200" stroke-linecap="round"/><path d="M-11 13L12-1" stroke="#dfe6ee" stroke-width="2.200" stroke-linecap="round"/>`,
  "raja-kampung": `<path d="M-9-6L-12-18-4.500-12 0-21 4.500-12 12-18 9-6Z" fill="#ffd23f" ${ink}/><circle cy="-10" r="2" fill="#d8341f"/><circle cx="-12" cy="-18" r="1.800" fill="#fff" ${ink}/><circle cy="-21" r="1.800" fill="#fff" ${ink}/><circle cx="12" cy="-18" r="1.800" fill="#fff" ${ink}/>`,
};
export const hatOf = (k?: string) => pick(HATS, k);

// ---------- gerbong di peta Kereta: hiasan di atas warna pemain, kanvas 60x30 berpusat di 0 ----------
export const CARS: Record<string, string> = {
  jendela: [-19, -5, 9]
    .map(
      (x) =>
        `<rect x="${x}" y="-7" width="10" height="11" rx="2" fill="#dff4ff" stroke="#10141c" stroke-width="2"/>`,
    )
    .join(""),
  loreng: [-20, -6, 8]
    .map(
      (x) =>
        `<path d="M${x} 11L${x + 9}-11h6L${x + 6} 11Z" fill="#10141c" opacity=".75"/>`,
    )
    .join(""),
  "batik-parang": [-22, -8, 6]
    .map(
      (x) =>
        `<path d="M${x} 9q10-2 6-9t6-9" fill="none" stroke="#fff3c4" stroke-width="4" stroke-linecap="round"/><circle cx="${x + 10}" cy="6" r="2" fill="#fff3c4"/>`,
    )
    .join(""),
  "uap-klasik": `<path d="M-25-3H8M-25 7H24" stroke="#f2c24b" stroke-width="3"/><rect x="10" y="-11" width="7" height="10" fill="#10141c"/><circle cx="8" cy="-13" r="5" fill="#fff"/><circle cx="-1" cy="-11" r="4" fill="#fff" opacity=".85"/><circle cx="-9" cy="-12" r="3" fill="#fff" opacity=".65"/>`,
  "kereta-kilat": `<path d="M-24-4H10L26 4H-24Z" fill="#fff"/><path d="M-6-13L-14 2h8l-4 11L8-4H0l5-9Z" fill="#ffe14a" stroke="#10141c" stroke-width="2" stroke-linejoin="round"/>`,
  "naga-api": `<path d="M-28 11C-20-6-14 8-9-8-4 5 2-12 8 0 12-9 18-9 27-2L20 0l8 6C14 13-6 12-28 11Z" fill="#ffd23f" stroke="#a1220f" stroke-width="2.500" stroke-linejoin="round"/><circle cx="17" cy="-1" r="2.200" fill="#10141c"/>`,
};
export const carOf = (k?: string) => pick(CARS, k);

// ---------- piring Nasi Padang, kanvas 100x100 ----------
const disc = (body: string, rim = "#10141c") =>
  `<circle cx="50" cy="52.500" r="47" fill="rgb(40 20 10 / .28)"/><circle cx="50" cy="50" r="47" fill="${body}" stroke="${rim}" stroke-width="2.500"/>`;
const ring = (r: number, color: string, w: number, dash = "") =>
  `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
export const PLATES: Record<string, string> = {
  "seng-lurik":
    disc("#f7fbfa") + ring(43, "#1d5fa8", 7) + ring(43, "#f7fbfa", 7, "3 14"),
  rotan:
    disc("#d9a55c", "#6b4318") +
    ring(43, "#8a5a24", 7, "7 4") +
    ring(36, "#8a5a24", 2, "4 5") +
    `<circle cx="50" cy="50" r="33" fill="#f6e7c6"/>`,
  "daun-pisang":
    disc("#3f9a3c", "#1f5a20") +
    `<path d="M8 72L92 28" stroke="#b9e08a" stroke-width="3"/>` +
    range(6)
      .map(
        (i) =>
          `<path d="M${18 + i * 13} ${66.8 - i * 6.8}l2-26M${18 + i * 13} ${66.8 - i * 6.8}l14 20" stroke="#6dbd55" stroke-width="2" fill="none"/>`,
      )
      .join(""),
  "keramik-biru":
    disc("#eef5ff", "#163a75") +
    ring(41, "#2a62b8", 9, "2 6") +
    ring(46, "#163a75", 2) +
    ring(35, "#2a62b8", 2.5),
  "songket-merah":
    disc("#8e1420", "#3d0610") +
    ring(41, "#f2c24b", 9, "6 3 2 3") +
    ring(34, "#f2c24b", 2) +
    `<circle cx="50" cy="50" r="32" fill="#fff2d8"/>`,
  "piring-sultan":
    disc("#f2c24b", "#7a5200") +
    range(16)
      .map(
        (i) =>
          `<circle cx="${(50 + 41 * Math.cos((i * Math.PI) / 8)).toFixed(1)}" cy="${(50 + 41 * Math.sin((i * Math.PI) / 8)).toFixed(1)}" r="4" fill="${i % 2 ? "#d8341f" : "#fff7d1"}" stroke="#7a5200" stroke-width="1.500"/>`,
      )
      .join("") +
    ring(34, "#a87400", 3) +
    `<circle cx="50" cy="50" r="32" fill="#fff6da"/>`,
};
export const plateOf = (k?: string) => pick(PLATES, k);

// ---------- alas meja perajin Juragan Permata: latar CSS, selalu gelap supaya tulisan putihnya terbaca ----------
export const MATS: Record<string, string> = {
  "beludru-hijau": "radial-gradient(120% 140% at 50% 0%, #1d7a50, #0b3b27)",
  "tikar-pandan":
    "repeating-linear-gradient(45deg, rgb(255 230 170 / .14) 0 7px, transparent 7px 14px), repeating-linear-gradient(-45deg, rgb(255 230 170 / .14) 0 7px, transparent 7px 14px), #5c4318",
  "tenun-ikat":
    "linear-gradient(rgb(0 0 0 / .45), rgb(0 0 0 / .45)), repeating-linear-gradient(90deg, transparent 0 10px, #e8a13a 10px 13px, transparent 13px 18px, #2a6f8f 18px 24px, transparent 24px 34px), #3b1631",
  "marmer-hitam":
    "linear-gradient(115deg, transparent 22%, rgb(255 255 255 / .22) 23%, transparent 25% 55%, rgb(255 255 255 / .14) 56%, transparent 59% 78%, rgb(242 194 75 / .3) 79%, transparent 81%), linear-gradient(160deg, #23262f, #0c0e13)",
  "langit-malam":
    "radial-gradient(1.500px 1.500px at 12% 30%, #fff 98%, transparent), radial-gradient(1.500px 1.500px at 34% 70%, #fff 98%, transparent), radial-gradient(2px 2px at 57% 22%, #ffe9a8 98%, transparent), radial-gradient(1.500px 1.500px at 73% 60%, #fff 98%, transparent), radial-gradient(2px 2px at 90% 34%, #cfe3ff 98%, transparent), linear-gradient(170deg, #1b1f5e, #3a1459)",
  "peti-harta":
    "linear-gradient(rgb(0 0 0 / .45), rgb(0 0 0 / .45)), repeating-linear-gradient(90deg, transparent 0 46px, #f2c24b 46px 50px, #7a5200 50px 52px, transparent 52px 98px), repeating-linear-gradient(0deg, rgb(0 0 0 / .25) 0 2px, transparent 2px 18px), #5a2c0e",
};
export const matOf = (k?: string) => pick(MATS, k);

// ---------- buah catur: [isi, garis, garis halus] untuk putih lalu hitam ----------
type Men = [[string, string, string], [string, string, string]];
const PLAIN: Men = [
  ["#fffdf7", "#2b303b", "#2b303b"],
  ["#2b303b", "#0c0f15", "#aab3c4"],
];
export const MEN: Record<string, Men> = {
  "kayu-jati": [
    ["#f1d3a1", "#6b4318", "#6b4318"],
    ["#7a4a22", "#2e1906", "#e9c98f"],
  ],
  "plastik-warung": [
    ["#ffe9a8", "#b06a00", "#b06a00"],
    ["#c4271b", "#5c0c06", "#ffc9c2"],
  ],
  giok: [
    ["#d6f5df", "#1f7a4d", "#1f7a4d"],
    ["#14684a", "#052c1e", "#9fe6c2"],
  ],
  "es-dan-arang": [
    ["#e3f6ff", "#2a7fb0", "#2a7fb0"],
    ["#2a2224", "#000000", "#ff8a4a"],
  ],
  "neon-siber": [
    ["#eafffd", "#00a7b5", "#d0269a"],
    ["#2a0f52", "#ff3fb4", "#4dfcff"],
  ],
  "emas-keraton": [
    ["#ffd966", "#7a5200", "#7a5200"],
    ["#3a1030", "#0d0009", "#ffd966"],
  ],
};
export const manLook = (k: string | undefined, side: 0 | 1) =>
  (pick(MEN, k) ?? PLAIN)[side];

// ---------- stik billiard: ujung, sambungan, batang, gagang, lalu cincin hias di gagang dan batang ----------
export interface CueLook {
  colors: [string, string, string, string];
  band?: string;
}
export const PLAIN_CUE: CueLook = {
  colors: ["#3b78c9", "#f3ead2", "#e3b873", "#4a2413"],
};
export const CUES: Record<string, CueLook> = {
  bambu: {
    colors: ["#3b78c9", "#f3ead2", "#d8c56a", "#7c8a2e"],
    band: "#6b5a14",
  },
  "cat-merah": {
    colors: ["#3b78c9", "#f3ead2", "#e8452e", "#8e1420"],
    band: "#ffffff",
  },
  karbon: {
    colors: ["#3b78c9", "#d7dde6", "#3a3f4a", "#15171d"],
    band: "#8b93a3",
  },
  "belang-zebra": {
    colors: ["#10141c", "#ffffff", "#f7f7f7", "#10141c"],
    band: "#10141c",
  },
  "petir-biru": {
    colors: ["#ffffff", "#8fe9ff", "#2f7df0", "#141a52"],
    band: "#ffe14a",
  },
  "sisik-naga": {
    colors: ["#d8341f", "#ffd23f", "#f2b01e", "#7d0f16"],
    band: "#ffd23f",
  },
};
export const cueOf = (k?: string) => pick(CUES, k) ?? PLAIN_CUE;
