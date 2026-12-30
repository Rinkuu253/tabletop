// Kosmetik untuk bidak dan perlengkapan game tertentu: warga Kampung, piring Padang, alas Permata, buah catur, stik billiard.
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

// ---------- Jalur dan Jagat Rempah ----------
// Kampung: digambar di dalam kelompok berwarna pemain bergaris putih (kanvas petak, alas di y = .3).
// Bengkel, benteng, dan keraton tidak diganti supaya tetap gampang dikenali. "P" = warna pemain.
const door = (d: string) =>
  `<path class="door" fill="#fff" stroke="none" d="${d}"/>`;
const gold = (d: string) => `<path fill="#ffd34d" d="${d}"/>`;
const flag = (y: number) =>
  `<path stroke-width=".05" d="M0 ${y}v-.22"/><path d="M0 ${y - 0.22}l.2 .07-.2 .07z"/>`;
export const VILLAGES: Record<string, { small: string; big: string }> = {
  "tenda-pedagang": {
    small: `<path d="M-.38.26L0-.36.38.26z"/>` + door("M-.1.26L0-.04.1.26z"),
    big:
      `<path d="M-.48.3L-.2-.24.04.3zM-.14.3L.16-.5.48.3z"/>` +
      door("M.07.3L.16.02.25.3z") +
      flag(-0.5),
  },
  lumbung: {
    small:
      `<path d="M-.24.26L-.3-.04C-.3-.28-.12-.34 0-.38.12-.34.3-.28.3-.04L.24.26z"/>` +
      door("M-.07.26V.06H.07V.26z"),
    big:
      `<path d="M-.32.18L-.42-.18C-.4-.46-.14-.54 0-.62.14-.54.4-.46.42-.18L.32.18zM-.3.18h.1V.32h-.1zM.2.18h.1V.32H.2z"/>` +
      door("M-.09.18V-.1H.09V.18z") +
      flag(-0.62),
  },
  "joglo-pesisir": {
    small:
      `<path d="M-.3.26V.04H.3V.26z"/><path d="M-.44.06L-.2-.12-.14-.32H.14L.2-.12.44.06z"/>` +
      door("M-.07.26V.1H.07V.26z"),
    big:
      `<path d="M-.4.3V.04H.4V.3z"/><path d="M-.56.06L-.26-.18-.18-.5H.18L.26-.18.56.06z"/>` +
      door("M-.1.3V.1H.1V.3z") +
      flag(-0.5),
  },
  "gadang-rempah": {
    small:
      `<path d="M-.26.26V0H.26V.26z"/><path d="M-.46-.34C-.24-.02.24-.02.46-.34.42-.08.32.02.28.06H-.28C-.32.02-.42-.08-.46-.34z"/>` +
      door("M-.06.26V.1H.06V.26z"),
    big:
      `<path d="M-.36.3V0H.36V.3z"/><path d="M-.58-.56C-.34-.14.34-.14.58-.56.54-.18.42-.02.38.06H-.38C-.42-.02-.54-.18-.58-.56z"/><path d="M-.26-.5C-.14-.3.14-.3.26-.5L.16-.18H-.16z"/>` +
      door("M-.09.3V.08H.09V.3z"),
  },
  "menara-suar": {
    small:
      `<path d="M-.2.28L-.12-.3H.12L.2.28z"/><path d="M-.16-.3L0-.5.16-.3z"/>` +
      gold("M-.08-.29h.16v.12h-.16z") +
      door("M-.05.28V.12H.05V.28z"),
    big:
      `<path d="M-.3.3L-.17-.42H.17L.3.3z"/><path d="M-.24-.42L0-.72.24-.42z"/>` +
      gold("M-.12-.41h.24v.17h-.24z") +
      door("M-.07.3V.08H.07V.3zM-.14-.1H.14L.15-.02H-.15z") +
      flag(-0.72),
  },
  "candi-batu": {
    small:
      `<path d="M-.4.28V.1H-.28V-.1H-.16V-.28H-.06L0-.46.06-.28H.16V-.1H.28V.1H.4V.28z"/>` +
      door("M-.06.28V.08Q0 0 .06.08V.28z"),
    big:
      `<path d="M-.54.3V.1H-.4V-.12H-.28V-.34H-.14V-.54H-.06L0-.76.06-.54H.14V-.34H.28V-.12H.4V.1H.54V.3z"/>` +
      gold("M0-.92l.07.14L0-.7-.07-.78z") +
      door("M-.09.3V.04Q0-.08.09.04V.3z"),
  },
  "istana-karang": {
    small:
      `<path d="M-.34.28V-.12l.08-.2.08.2V0h.1V-.26L0-.48l.08.22V0h.1v-.12l.08-.2.08.2v.4z"/>` +
      gold("M0-.62l.06.1L0-.44-.06-.52z") +
      door("M-.07.28V.12Q0 .04.07.12V.28z"),
    big:
      `<path d="M-.5.3V-.2l.11-.3.11.3v.14h.12V-.46L0-.82l.16.36v.4h.12V-.2l.11-.3.11.3v.5z"/>` +
      gold(
        "M0-1.02l.09.16L0-.74-.09-.86zM-.39-.62l.06.1-.06.08-.06-.08zM.39-.62l.06.1-.06.08-.06-.08z",
      ) +
      door(
        "M-.1.3V.08Q0-.04.1.08V.3zM-.42.02h.07v.12h-.07zM.35.02h.07v.12H.35z",
      ),
  },
};

// Kapal Jagat: layarnya tetap warna pemain. Kanvas sama dengan kapal biasa (air di y = .3)
const hull = (
  fill: string,
  d = "M-.52.12H.56Q.46.42.24.42H-.26Q-.46.4-.52.12z",
) => `<path d="${d}" fill="${fill}"/>`;
const mast = (d: string) =>
  `<path d="${d}" stroke="#6f4a22" stroke-width=".07"/>`;
export const SHIPS: Record<string, string> = {
  "rakit-bambu":
    mast("M0 .2V-.56") +
    `<path d="M.05-.52H.42V0H.05z" fill="P"/><path d="M-.56.18H.56V.3H-.56zM-.52.3H.52V.42H-.52z" fill="#d9b25c"/><path d="M-.28.18V.42M.28.18V.42" fill="none"/>`,
  "sampan-nelayan":
    mast("M0 .2V-.62") +
    `<path d="M.05-.6L.5.02H.05z" fill="P"/>` +
    hull("#3f7f8f", "M-.62.04Q-.3.24 0 .22T.62.04Q.44.4 0 .42T-.62.04z"),
  pinisi:
    mast("M-.2.2V-.7M.22.2V-.6") +
    `<path d="M-.18-.68L.14-.06H-.18zM.24-.58L.54 0H.24z" fill="P"/><path d="M-.22-.6L-.56-.02H-.22z" fill="#fff6e0"/><path d="M-.2-.7l.18.06-.18.07z" fill="P"/>` +
    hull("#8a4a24", "M-.6 0L-.42.14H.44L.66-.04Q.54.42.26.42H-.28Q-.5.4-.6 0z"),
  "kora-kora":
    mast("M0 .16V-.6") +
    `<path d="M-.3-.52H.3L.24-.04H-.24z" fill="P"/><path d="M-.4.3l-.14.2M-.16.34l-.1.2M.12.34l-.06.2M.4.3l-.02.2" stroke="#d9b25c" stroke-width=".06"/>` +
    hull(
      "#5b3015",
      "M-.66-.14Q-.5.18-.3.16H.34Q.54.16.66-.14Q.66.4.3.4H-.3Q-.62.38-.66-.14z",
    ),
  "jung-naga":
    mast("M-.12.2V-.68") +
    `<path d="M-.1-.66Q.42-.5.36-.02H-.1z" fill="P"/><path d="M-.1-.5h.42M-.1-.34h.46M-.1-.18h.47" stroke="#1b1512" stroke-width=".03"/>` +
    hull(
      "#b3261e",
      "M-.54.02L-.36.14H.3Q.4-.24.58-.26L.72-.14.56-.1Q.66.42.24.42H-.26Q-.48.4-.54.02z",
    ) +
    `<circle cx=".55" cy="-.18" r=".035" fill="#ffd34d" stroke="none"/><path d="M-.4.27H.44" stroke="#ffd34d" stroke-width=".05" fill="none"/>`,
  "kapal-emas":
    mast("M-.18.2V-.7M.24.2V-.54") +
    `<path d="M-.16-.68Q.3-.4.1-.04H-.16zM.26-.52Q.62-.3.5 0H.26z" fill="P"/><path d="M-.18-.7l.2.07-.2.07z" fill="#ffd34d"/>` +
    hull(
      "#f2b01e",
      "M-.66-.08H-.4V.12H.44L.64-.02Q.56.42.26.42H-.3Q-.62.4-.66-.08z",
    ) +
    `<path d="M-.44.26H.46" stroke="#fff6e0" stroke-width=".05" fill="none"/><path d="M-.56.02h.08M-.3.34h.01M0 .34h.01M.3.34h.01" stroke="#7a5200" stroke-width=".07" fill="none"/>`,
};

// Karavan Jagat (di darat): digambar di dalam lingkaran putih berjari-jari .33
const leg = (d: string, c = "#1b1512", w = 0.035) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const wheel = (x: number, r: number) =>
  `<circle cx="${x}" cy="${0.2 - r}" r="${r}" fill="#f2c99a"/>`;
export const CARTS: Record<string, string> = {
  pikulan:
    leg("M-.24-.1Q0-.18.24-.1", "#8a5427", 0.05) +
    leg("M-.2-.1v.14M.2-.1v.14M0-.08V.06L-.06.22M0 .06L.06.22") +
    `<circle cy="-.19" r=".06" fill="#f2c99a"/><path d="M-.29.04h.18L-.14.16h-.12zM.11.04h.18L.26.16H.14z" fill="P"/>`,
  "sepeda-onthel":
    `<circle cx="-.16" cy=".1" r=".11" fill="none"/><circle cx=".16" cy=".1" r=".11" fill="none"/>` +
    leg("M-.16.1L-.04-.06H.1L.16.1M-.04-.06L.02.1H-.16M.1-.06L.08-.16H.15") +
    `<path d="M-.26-.2h.2v.14h-.2z" fill="P"/>`,
  delman:
    wheel(-0.1, 0.12) +
    `<path d="M-.26-.04H.06V.04H-.26zM-.25-.04C-.25-.26.05-.26.05-.04z" fill="P"/><path d="M.08.04V-.04L.16-.06.2-.18.28-.12.22.04z" fill="#8a5427"/>` +
    leg("M.11.04V.2M.2.04V.2M.04.02H.1"),
  "unta-gurun":
    `<path d="M-.2.02C-.24-.1-.16-.1-.14-.1-.1-.24.04-.24.08-.08L.16-.06.18-.22.28-.18.24-.12.22.02.14.06H-.14z" fill="#d9a55c"/><path d="M-.11-.13h.16v.12h-.16z" fill="P"/>` +
    leg(
      "M-.15.04L-.17.22M-.08.05V.22M.07.05V.22M.13.04L.15.22",
      "#8a5a24",
      0.04,
    ),
  "gajah-raja":
    `<path d="M-.24.14V-.04C-.22-.2.06-.22.12-.12.2-.18.28-.1.27 0L.3.14.24.16.2 0H.14V.14H.06V.08H-.14V.14z" fill="#9aa3ad"/><path d="M-.14-.16H.02V.02H-.14z" fill="P"/><path d="M-.14-.16L-.06-.28.02-.16z" fill="#ffd34d"/>` +
    `<circle cx=".18" cy="-.06" r=".018" fill="#1b1512" stroke="none"/>`,
  "kereta-kencana":
    wheel(-0.15, 0.08) +
    wheel(0.13, 0.08) +
    `<path d="M-.25.06Q-.28-.1-.14-.1H.14Q.28-.1.23.06z" fill="#ffd34d"/><path d="M-.15-.1C-.15-.24.13-.24.13-.1z" fill="P"/><path d="M-.01-.22l.05-.07-.05-.03-.05.03z" fill="#ffd34d"/>`,
};

export const paint = (art: string, color: string) =>
  art.replaceAll('"P"', `"${color}"`);
export const villageOf = (k?: string) => pick(VILLAGES, k);
export const shipOf = (k?: string) => pick(SHIPS, k);
export const cartOf = (k?: string) => pick(CARTS, k);
