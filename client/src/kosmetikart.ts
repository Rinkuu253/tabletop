// Gambar kosmetik, semuanya SVG dalam bentuk teks supaya bisa jadi <img> di koleksi dan jadi latar CSS di meja.
// Kunci tiap gambar = id item di kosmetik-data.ts; tesnya memastikan tidak ada yang tertinggal.
import { BASE, FINE, SHAPE } from "./caturart";
import {
  CUES,
  HATS,
  manLook,
  MATS,
  MEN,
  PLATES,
  type CueLook,
  VILLAGES,
  SHIPS,
  CARTS,
  paint,
} from "./kosmetikgame";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** width dan height ditulis supaya Firefox mau menggambarnya ke kanvas */
const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
export const uri = (x: string) => `data:image/svg+xml,${encodeURIComponent(x)}`;
const pattern = (id: string, w: number, h: number, body: string, extra = "") =>
  `<defs><pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" ${extra}>${body}</pattern></defs>`;
/** Gerakan kecil di dalam gambar; berhenti untuk yang meminta gerakan dikurangi */
const motion = (css: string) =>
  `<style>@media (prefers-reduced-motion:no-preference){${css}}</style>`;

// ---------- punggung kartu, 100 x 145 ----------
const back = (base: string, body: string, rim = "#fff") =>
  svg(
    100,
    145,
    `<rect width="100" height="145" rx="11" fill="${rim}"/><svg x="5" y="5" width="90" height="135" viewBox="5 5 90 135"><rect x="5" y="5" width="90" height="135" fill="${base}"/>${body}</svg>`,
  );
const fill = (id: string) =>
  `<rect x="5" y="5" width="90" height="135" fill="url(#${id})"/>`;
const cloud = (x: number, y: number, k: number, tones: string[]) =>
  tones
    .map((c, i) => {
      const s = k * (1 - i * 0.2);
      return `<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M-24 9c-9 0-10-12-1-13 0-9 11-12 16-5 4-9 18-8 19 2 8-3 15 4 11 10 8 0 8 6 2 6z"/>`;
    })
    .join("");
const BACKS: Record<string, string> = {
  gingham: back(
    "#fbe9e4",
    `<g fill="#d9381e" opacity=".5">${range(5)
      .map((i) => `<rect x="${5 + i * 20}" y="5" width="10" height="135"/>`)
      .join("")}${range(7)
      .map((i) => `<rect x="5" y="${5 + i * 20}" width="90" height="10"/>`)
      .join("")}</g>`,
  ),
  "garis-pantai": back(
    "#fff6df",
    `<g fill="#1f9bb0">${range(5)
      .map((i) => `<rect x="${7 + i * 20}" y="5" width="9" height="135"/>`)
      .join(
        "",
      )}</g><circle cx="50" cy="72" r="23" fill="#fff6df"/><circle cx="50" cy="72" r="17" fill="#f7a63b"/><path d="M33 75q4-5 8.500 0t8.500 0 8.500 0 8.500 0a17 17 0 0 1-34 0z" fill="#17798a"/>`,
  ),
  polkadot: back(
    "#5b3fa3",
    pattern(
      "p",
      20,
      20,
      `<circle cx="5" cy="5" r="4" fill="#ffd45e"/><circle cx="15" cy="15" r="4" fill="#ff9ebb"/>`,
    ) + fill("p"),
  ),
  "batik-kawung": back(
    "#4a2a16",
    pattern(
      "p",
      30,
      30,
      `<g fill="#e9c98f">${[45, 135, 225, 315].map((a) => `<ellipse cx="15" cy="6.500" rx="4.800" ry="8" transform="rotate(${a} 15 15)"/>`).join("")}</g><g fill="#7c4a24">${[45, 135, 225, 315].map((a) => `<ellipse cx="15" cy="6.500" rx="1.300" ry="4.500" transform="rotate(${a} 15 15)"/>`).join("")}</g><circle cx="15" cy="15" r="1.800" fill="#e9c98f"/><path d="M15-3l3 3-3 3-3-3zM15 27l3 3-3 3-3-3zM-3 15l3-3 3 3-3 3zM27 15l3-3 3 3-3 3z" fill="#c98f45"/>`,
    ) + fill("p"),
    "#f3e3c3",
  ),
  "ubin-tegel": back(
    "#f2ead8",
    pattern(
      "p",
      45,
      45,
      `<path d="M0 0h16a16 16 0 0 1-16 16zM45 0v16A16 16 0 0 1 29 0zM0 45V29a16 16 0 0 1 16 16zM45 45H29a16 16 0 0 1 16-16z" fill="#1f5f7a"/><path d="M22.500 5l6 11.500L40 22.500 28.500 28.500 22.500 40l-6-11.500L5 22.500l11.500-6z" fill="#c2512e"/><circle cx="22.500" cy="22.500" r="6" fill="#f2ead8"/><circle cx="22.500" cy="22.500" r="3" fill="#e0a52e"/><path d="M0 0h45v45H0z" fill="none" stroke="#d5c8ab"/>`,
      'x="5" y="5"',
    ) + fill("p"),
  ),
  "mega-mendung": back(
    "#12305f",
    cloud(30, 38, 1.05, [
      "#f4f8ff",
      "#a9c9ee",
      "#5f94d3",
      "#2f63ab",
      "#173f7f",
    ]) +
      cloud(74, 72, 1.05, [
        "#ffe9e2",
        "#f6b3a0",
        "#e06f58",
        "#b83a2e",
        "#841f1d",
      ]) +
      cloud(28, 104, 1.05, [
        "#f4f8ff",
        "#a9c9ee",
        "#5f94d3",
        "#2f63ab",
        "#173f7f",
      ]) +
      cloud(82, 130, 0.8, ["#f4f8ff", "#a9c9ee", "#5f94d3", "#2f63ab"]) +
      cloud(82, 20, 0.6, ["#f4f8ff", "#a9c9ee", "#5f94d3"]),
  ),
  "neon-arcade": back(
    "#120a2a",
    `<g stroke="#ff3fb4" stroke-width="1" opacity=".75">${range(9)
      .map(
        (i) => `<path d="M${50 + (i - 4) * 5} 88L${50 + (i - 4) * 30} 145"/>`,
      )
      .join(
        "",
      )}${[88, 93, 100, 110, 124].map((y) => `<path d="M0 ${y}h100"/>`).join("")}</g><circle cx="50" cy="62" r="25" fill="#ffb02e"/><g fill="#120a2a"><rect x="20" y="64" width="60" height="2.500"/><rect x="20" y="71" width="60" height="3.500"/><rect x="20" y="79" width="60" height="4.500"/></g><rect x="5" y="88" width="90" height="1.500" fill="#3ff0ff"/><g fill="none" stroke="#3ff0ff" stroke-width="2"><rect x="11" y="11" width="78" height="123" rx="5"/></g><g fill="#fff"><circle cx="24" cy="26" r="1"/><circle cx="70" cy="22" r="1.200"/><circle cx="82" cy="42" r="1"/><circle cx="18" cy="50" r="1"/></g>`,
    "#ff3fb4",
  ),
  galaksi: back(
    "#0b0a2b",
    motion(
      "g.t{animation:t 3s ease-in-out infinite alternate}g.u{animation-delay:-1.500s}g.r{transform-origin:50px 72px;animation:r 40s linear infinite}@keyframes t{from{opacity:.25}}@keyframes r{to{transform:rotate(360deg)}}",
    ) +
      `<defs><radialGradient id="g"><stop offset="0" stop-color="#fff3d6"/><stop offset=".16" stop-color="#ffb6e1"/><stop offset=".5" stop-color="#7a4be0" stop-opacity=".75"/><stop offset="1" stop-color="#1d1b66" stop-opacity="0"/></radialGradient></defs><g class="r"><circle cx="50" cy="72" r="52" fill="url(#g)"/><g fill="none" stroke-linecap="round" stroke="#ffd9f3" opacity=".75">${[0, 120, 240].map((a) => `<path transform="rotate(${a} 50 72)" stroke-width="4" d="M54 66c14-10 32 2 28 24"/><path transform="rotate(${a + 40} 50 72)" stroke-width="2" stroke="#8fd6ff" d="M56 64c18-12 40 4 32 32"/>`).join("")}</g></g><g class="t" fill="#fff">${range(
        16,
      )
        .map(
          (i) =>
            `<circle cx="${8 + ((i * 37) % 85)}" cy="${9 + ((i * 53) % 126)}" r="${0.7 + (i % 3) * 0.4}"/>`,
        )
        .join("")}</g><g class="t u" fill="#a8e4ff">${range(14)
        .map(
          (i) =>
            `<circle cx="${10 + ((i * 29) % 82)}" cy="${12 + ((i * 41) % 122)}" r="${0.6 + (i % 3) * 0.5}"/>`,
        )
        .join("")}</g>`,
    "#c9b8ff",
  ),
  "naga-emas": back(
    "#7d0f16",
    motion(
      ".s{animation:s 4s ease-in-out infinite}@keyframes s{0%,55%{transform:translateX(-120px)}100%{transform:translateX(140px)}}",
    ) +
      pattern(
        "p",
        14,
        14,
        `<path d="M0 14a7 7 0 0 1 14 0M-7 7a7 7 0 0 1 14 0M7 7a7 7 0 0 1 14 0" fill="none" stroke="#a5242a"/>`,
      ) +
      fill("p") +
      `<defs><linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#f0b429"/><stop offset="1" stop-color="#b87512"/></linearGradient></defs><circle cx="50" cy="73" r="36" fill="#5c080e" stroke="url(#o)" stroke-width="2.500"/><path d="M34 100c-14-12-6-28 10-27 13 1 22-2 20-10-2-7-12-7-15-1" fill="none" stroke="url(#o)" stroke-width="9" stroke-linecap="round"/><path d="M34 100c8 5 20 4 27-1" fill="none" stroke="url(#o)" stroke-width="6" stroke-linecap="round"/><path d="M61 99l13-3-7 9z" fill="url(#o)"/><g fill="#ffe08a"><path d="M27 86l-7-3 6-4zM34 74l-4-7 8 2zM52 71l1 7 5-6zM62 71l6 4-1-8z"/></g><path d="M37 64c-3-10 3-19 13-20l-2-8 8 6 6-7 1 9c7 3 9 9 7 15l-9 1-3 6-8-4-5 4z" fill="url(#o)"/><path d="M63 53l12-6M62 57l13 1" stroke="#ffe08a" stroke-width="1.500" stroke-linecap="round"/><circle cx="54" cy="52" r="2.600" fill="#7d0f16"/><circle cx="54.500" cy="51.500" r="1" fill="#fff"/><circle cx="79" cy="66" r="4.500" fill="#fff6d0"/><g fill="none" stroke="url(#o)" stroke-width="2"><rect x="10" y="10" width="80" height="125" rx="5"/><path d="M16 26V16h10M74 16h10v10M84 119v10H74M26 129H16v-10"/></g><path class="s" d="M0 0h16L-20 145h-16z" fill="#fff" opacity=".28" transform="translate(-60 0)"/>`,
    "#f0b429",
  ),
};

// ---------- kartu Sikat: corak tembus pandang di atas warna kartunya, 100 x 145 ----------
const sheet = (body: string) => svg(100, 145, body);
const lead = 'stroke="#141019" stroke-width="2.200" stroke-linejoin="round"';
/** Dipasang sebagai background-image kartu; warna dasarnya tetap merah, kuning, hijau, atau biru */
export const UNO_SKIN: Record<string, string> = {
  krayon: sheet(
    `<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".42" stroke-width="3.200">${range(
      13,
    )
      .map(
        (i) =>
          `<path d="M${-8 + (i % 2) * 5} ${10 + i * 14}L${52 + (i % 3) * 5} ${-26 + i * 14}"/><path d="M${50 - (i % 3) * 4} ${6 + i * 13}L${108 - (i % 2) * 6} ${-30 + i * 13}"/>`,
      )
      .join(
        "",
      )}</g><g fill="none" stroke="#000" opacity=".14" stroke-width="2" stroke-linecap="round">${range(
      9,
    )
      .map(
        (i) =>
          `<path d="M${4 + (i % 2) * 9} ${24 + i * 17}L${88 - (i % 3) * 7} ${-22 + i * 17}"/>`,
      )
      .join("")}</g>`,
  ),
  "kertas-lipat": sheet(
    `<path d="M0 0h50L0 60z" fill="#fff" opacity=".26"/><path d="M50 0h50v48z" fill="#000" opacity=".1"/><path d="M50 0l50 48L42 84z" fill="#fff" opacity=".14"/><path d="M50 0L0 60l42 24z" fill="#000" opacity=".08"/><path d="M0 60l42 24L0 145z" fill="#fff" opacity=".18"/><path d="M42 84l58-36v97z" fill="#000" opacity=".16"/><path d="M42 84L0 145h100z" fill="#fff" opacity=".07"/>`,
  ),
  piksel: sheet(
    `<g>${range(140)
      .map((i) => {
        const k = (i * 7919 + (i >> 2) * 31) % 7;
        return k > 3
          ? ""
          : `<rect x="${(i % 10) * 10}" y="${Math.floor(i / 10) * 10.4}" width="10" height="10.400" fill="${k % 2 ? "#000" : "#fff"}" opacity="${k < 2 ? 0.2 : 0.1}"/>`;
      })
      .join(
        "",
      )}</g><path d="M0 0h100v145H0z" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="8" stroke-dasharray="10 10"/>`,
  ),
  "kain-perca": sheet(
    `<g><path d="M0 0h50v48H0z" fill="#fff" opacity=".2"/><path d="M50 48h50v49H50z" fill="#fff" opacity=".2"/><path d="M0 97h50v48H0z" fill="#000" opacity=".12"/><path d="M50 0h50v48H50z" fill="#000" opacity=".12"/></g><g fill="#fff" opacity=".5">${range(
      12,
    )
      .map(
        (i) =>
          `<circle cx="${58 + (i % 4) * 11}" cy="${59 + Math.floor(i / 4) * 13}" r="2.200"/>`,
      )
      .join("")}</g><g stroke="#fff" opacity=".35" stroke-width="2">${range(5)
      .map((i) => `<path d="M${5 + i * 10} 98v46"/>`)
      .join(
        "",
      )}</g><g fill="none" stroke="#fff" stroke-width="1.800" stroke-dasharray="5 4" opacity=".9"><path d="M50 0v145M0 48h100M0 97h100"/><rect x="4" y="4" width="92" height="137" rx="8"/></g>`,
  ),
  "kaca-patri": sheet(
    `<g ${lead}>${[
      ["M0 0h38L22 40 0 34z", 0.34, "#fff"],
      ["M38 0h62v26L58 42 22 40z", 0.1, "#000"],
      ["M100 26v44L74 74 58 42z", 0.3, "#fff"],
      ["M0 34l22 6 6 34L0 84z", 0.12, "#000"],
      ["M22 40l36 2 16 32-24 24-22-24z", 0.2, "#fff"],
      ["M0 84l28-10 22 24-14 47H0z", 0.28, "#fff"],
      ["M50 98l24-24 26-4v40l-30 35H36z", 0.12, "#000"],
      ["M100 110v35H70z", 0.34, "#fff"],
    ]
      .map(([d, o, c]) => `<path d="${d}" fill="${c}" fill-opacity="${o}"/>`)
      .join(
        "",
      )}<rect x="1" y="1" width="98" height="143" rx="10" fill="none" stroke-width="4"/></g>`,
  ),
  hologram: sheet(
    motion(
      ".h{animation:h 5s linear infinite}@keyframes h{to{transform:translate(100px,145px)}}",
    ) +
      `<defs><linearGradient id="h" x2="1" y2="1"><stop offset="0" stop-color="#7ff6ff"/><stop offset=".25" stop-color="#ff9df5"/><stop offset=".5" stop-color="#fff59b"/><stop offset=".75" stop-color="#9dffb8"/><stop offset="1" stop-color="#7ff6ff"/></linearGradient></defs><g class="h" opacity=".26">${[-1, 0].flatMap((a) => [-1, 0].map((b) => `<rect x="${a * 100}" y="${b * 145}" width="100.500" height="145.500" fill="url(#h)"/>`)).join("")}</g><g fill="none" stroke="#fff" opacity=".4">${range(
        9,
      )
        .map((i) => `<path d="M${-60 + i * 25} 145L${40 + i * 25} 0"/>`)
        .join(
          "",
        )}</g><rect x="3" y="3" width="94" height="139" rx="9" fill="none" stroke="#fff" stroke-width="2.500" opacity=".85"/>`,
  ),
  lava: sheet(
    motion(
      ".l{animation:l 2.400s ease-in-out infinite alternate}@keyframes l{from{opacity:.45}}",
    ) +
      `<g fill="#3a0a00" opacity=".3"><path d="M0 0h42l-8 22-20 8L0 24zM48 0h52v18L80 34 58 24 40 26zM0 31l14 5 6 22-20 12zM100 25v38l-22-4-6-20zM100 70v40l-14 6-14-18 6-32zM0 77l22-12 12 14-8 24-26 6zM0 116l24-6 14 16-6 19H0zM100 117v28H58l6-22 20-6zM38 145l6-18 12-4-4 22z"/></g><g class="l" fill="none" stroke="#ffb52e" stroke-width="2" stroke-linejoin="round"><path d="M45 0l-8 24-22 8L0 27M37 25l22 1 21 11 20-15M15 32l6 28-21 13M76 38l6 24 18 5M21 62l15 16-8 26-28 9M82 62l-7 34 11 20 14-4M28 104l16 21-8 20M86 116l-22 6-8 23M44 125l20-3"/></g><rect x="2" y="2" width="96" height="141" rx="10" fill="none" stroke="#ff7a1a" stroke-width="4"/>`,
  ),
};
const inner = (x: string) => x.replace(/^<svg[^>]*>|<\/svg>$/g, "");
/** Dua kartu berjajar, supaya kelihatan warnanya tetap terbaca */
const unoPreview = (key: string) =>
  svg(
    100,
    100,
    `<defs><clipPath id="k"><rect width="100" height="145" rx="11"/></clipPath></defs>${(
      [
        ["#2b5c9e", "7", 8, 17, -10],
        ["#d9381e", "4", 47, 11, 9],
      ] as const
    )
      .map(
        ([c, n, x, y, r]) =>
          `<g transform="translate(${x} ${y}) rotate(${r} 23 34) scale(.47)"><g clip-path="url(#k)"><rect width="100" height="145" fill="${c}"/>${inner(UNO_SKIN[key])}</g><rect width="100" height="145" rx="11" fill="none" stroke="#fff" stroke-width="5"/><text x="50" y="104" font-family="system-ui,sans-serif" font-size="86" font-weight="800" text-anchor="middle" fill="#fff" stroke="#0005" stroke-width="3" paint-order="stroke">${n}</text></g>`,
      )
      .join("")}`,
  );

// ---------- rumah Tuan Tanah, 100 x 100 ----------
const ground = `<ellipse cx="50" cy="88" rx="42" ry="7" fill="#000" opacity=".2"/>`;
const HOUSES: Record<string, string> = {
  bata: `${pattern("b", 14, 10, `<path d="M0 0h14v10H0z" fill="#c4583a"/><path d="M0 0h14M0 5h14M3 0v5M10 5v5" stroke="#f0c6a8" stroke-width="1"/>`)}<path d="M66 20h9v20h-9z" fill="#8c3a24"/><path d="M20 46h60v41H20z" fill="url(#b)"/><path d="M50 14L12 48h76z" fill="#5a3b3b"/><path d="M50 14L12 48h8l30-26 30 26h8z" fill="#7a5252"/><path d="M43 62h15v25H43z" fill="#5b2f17"/><circle cx="54.500" cy="75" r="1.500" fill="#ffd45e"/><path d="M26 56h12v13H26zM64 56h12v13H64z" fill="#bfe6f7" stroke="#fff" stroke-width="2"/>`,
  kayu: `<path d="M20 44h60v43H20z" fill="#b0763e"/><path d="M20 53h60M20 62h60M20 71h60M20 80h60" stroke="#7d4e22" stroke-width="2"/><path d="M15 44h8v43h-8zM77 44h8v43h-8z" fill="#8f5b2b"/><path d="M50 13L9 47h82z" fill="#6e9b45"/><path d="M50 13L9 47h10l31-25 31 25h10z" fill="#537a31"/><path d="M42 60h16v27H42z" fill="#5a3515"/><circle cx="50" cy="38" r="5" fill="#ffe7a3" stroke="#5a3515" stroke-width="2"/><path d="M27 58h11v11H27zM63 58h11v11H63z" fill="#ffe7a3" stroke="#5a3515" stroke-width="2"/>`,
  tenda: `<path d="M50 18L10 87h80z" fill="#f08a24"/><path d="M50 18L10 87h20zM50 18l40 69H70z" fill="#d66a10"/><path d="M50 18L30 87h12zM50 18l20 69H58z" fill="#ffd08a"/><path d="M50 40L38 87h24z" fill="#54290a"/><path d="M50 40l-12 47h6zM50 40l12 47h-6z" fill="#ffb55a"/><path d="M50 20V8" stroke="#6b3f1d" stroke-width="2.500"/><path d="M50 8l13 4-13 5z" fill="#d9381e"/><path d="M10 87l-6 3M90 87l6 3" stroke="#6b3f1d" stroke-width="2.500" stroke-linecap="round"/>`,
  joglo: `<path d="M22 58h56v28H22z" fill="#a8672e"/><path d="M42 62h16v24H42z" fill="#53290f"/><path d="M50 62v24" stroke="#c98f45" stroke-width="1.500"/><g fill="#6f3d17"><path d="M12 56h5v31h-5zM28 56h5v31h-5zM67 56h5v31h-5zM83 56h5v31h-5z"/></g><path d="M36 20h28l8 20H28z" fill="#a43d22"/><path d="M28 40h44l24 18H4z" fill="#c4532f"/><path d="M36 20h28l2 4H34zM28 40h44l3 3H25z" fill="#f0b429"/><path d="M36 20l-5-6 7 2zM64 20l5-6-7 2z" fill="#f0b429"/><path d="M8 85h84v4H8z" fill="#d8c7a4"/>`,
  "kos-kosan": `<path d="M16 26h68v61H16z" fill="#8fd0c4"/><path d="M12 20h76v8H12z" fill="#3c7f78"/><path d="M12 54h76v5H12z" fill="#e8f5f1"/>${[20, 37, 54, 71].map((x, i) => `<rect x="${x}" y="34" width="9" height="20" fill="${["#d9381e", "#f2b01e", "#2b5c9e", "#8a4bb0"][i]}"/><rect x="${x}" y="66" width="9" height="21" fill="${["#2b8449", "#d9381e", "#f2b01e", "#2b5c9e"][i]}"/>`).join("")}<path d="M12 46h76" stroke="#3c7f78" stroke-width="2"/>${range(
    13,
  )
    .map((i) => `<path d="M${14 + i * 6} 46v8" stroke="#3c7f78"/>`)
    .join(
      "",
    )}<path d="M22 12h22" stroke="#555" stroke-width="1.500"/><path d="M25 12h6l1 8h-8zM35 12h6l1 6h-8z" fill="#fff"/><path d="M62 8h16v12H62z" fill="#f28c28"/>`,
  "rumah-gadang": `<path d="M20 56h60v24H20z" fill="#9c3d1c"/><g fill="#f0b429">${range(
    9,
  )
    .map((i) => `<path d="M${22 + i * 6.6} 60l2.500 3-2.500 3-2.500-3z"/>`)
    .join(
      "",
    )}</g><path d="M26 68h9v9h-9zM41 68h9v9h-9zM65 68h9v9h-9z" fill="#ffe7a3" stroke="#4b1c0b" stroke-width="1.500"/><g fill="#4b1c0b"><path d="M23 80h4v8h-4zM38 80h4v8h-4zM58 80h4v8h-4zM73 80h4v8h-4z"/></g><path d="M54 66h9v14h-9z" fill="#4b1c0b"/><path d="M52 80h13l3 8H49z" fill="#c98f45"/><path d="M3 18c6 22 20 27 47 27s41-5 47-27c2 20-4 32-14 39H17C7 50 1 38 3 18z" fill="#33272a"/><path d="M22 12c4 20 14 25 28 25s24-5 28-25c3 18-3 28-11 33H33c-8-5-14-15-11-33z" fill="#4a393d"/><g fill="#f0b429"><path d="M3 20L2 8l4 11zM97 20l1-12-4 11zM22 14L21 3l4 10zM78 14l1-11-4 10z"/></g>`,
  "rumah-permen": `<path d="M22 46h56v41H22z" fill="#c98552"/><path d="M50 12L10 48q5 7 10 0 5 7 10 0 5 7 10 0 5 7 10 0 5 7 10 0 5 7 10 0 5 7 10 0 5 7 10 0z" fill="#fff"/><path d="M50 12L18 41h64z" fill="#ff9ec6"/><g>${[
    [50, 20, "#fff06b"],
    [40, 31, "#7fe3ff"],
    [60, 31, "#9dff9a"],
    [50, 36, "#ff5d8f"],
    [30, 38, "#c79bff"],
    [70, 38, "#ffb35c"],
  ]
    .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3.600" fill="${c}"/>`)
    .join(
      "",
    )}</g><path d="M42 87V68a8 8 0 0 1 16 0v19z" fill="#7b3f1d" stroke="#fff" stroke-width="2.500"/><g fill="#ffe9f3" stroke="#ff5d8f" stroke-width="2"><circle cx="31" cy="64" r="5.500"/><circle cx="69" cy="64" r="5.500"/></g><g fill="none" stroke-width="5" stroke-linecap="round"><path d="M16 87V62a6 6 0 0 1 12-1" stroke="#fff"/><path d="M16 87V62a6 6 0 0 1 12-1" stroke="#e8304f" stroke-dasharray="5 6"/></g><circle cx="87" cy="64" r="9" fill="#7fe3ff"/><path d="M87 64m-6 0a6 6 0 1 1 6 6 4 4 0 1 1 0-7" fill="none" stroke="#fff" stroke-width="2"/><path d="M87 73v14" stroke="#fff" stroke-width="2.500"/>`,
  "istana-awan": `${motion(".f{animation:f 3.500s ease-in-out infinite alternate}@keyframes f{to{transform:translateY(-4px)}}")}<defs><linearGradient id="m" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c9d6ff"/></linearGradient></defs><g class="f"><g fill="url(#m)" stroke="#9fb0ee" stroke-width="1"><path d="M18 38h14v36H18zM68 38h14v36H68zM30 46h40v30H30zM42 28h16v30H42z"/></g><g fill="#f0b429"><path d="M25 16L15 39h20zM75 16L65 39h20zM50 4L38 29h24z"/></g><g fill="#ffe08a"><path d="M25 16l-10 23h7zM75 16L65 39h7zM50 4L38 29h8z"/></g><path d="M44 76V63a6 6 0 0 1 12 0v13z" fill="#6c7fd8"/><g fill="#6c7fd8"><path d="M23 48h4v8h-4zM73 48h4v8h-4zM48 37h4v9h-4zM35 53h4v7h-4zM61 53h4v7h-4z"/></g><path d="M14 90c-12 0-12-14-1-14 0-10 14-12 18-4 4-7 16-7 19 0 5-7 17-6 19 2 9-6 20 0 17 7 9 1 8 9 0 9z" fill="#fff"/><path d="M14 90c-7 0-10-5-8-9 6 5 18 4 26 2 10 4 24 3 32-1 8 4 20 3 27-1 3 4 0 9-5 9z" fill="#cfdcff"/></g>`,
};

// ---------- pion, 100 x 100 ----------
export const PAWNS: Record<string, string> = {
  kancing: `<ellipse cx="50" cy="60" rx="38" ry="26" fill="#1c4f86"/><ellipse cx="50" cy="52" rx="38" ry="26" fill="#3d86d1"/><ellipse cx="50" cy="52" rx="28" ry="18" fill="#2b6cb3"/><g fill="#123a66"><ellipse cx="41" cy="47" rx="4.500" ry="3.200"/><ellipse cx="59" cy="47" rx="4.500" ry="3.200"/><ellipse cx="41" cy="57" rx="4.500" ry="3.200"/><ellipse cx="59" cy="57" rx="4.500" ry="3.200"/></g><path d="M41 47l18 10M59 47L41 57" stroke="#ffe08a" stroke-width="3" stroke-linecap="round"/><path d="M20 44c6-11 18-15 30-15" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`,
  "tutup-botol": `<g fill="#a8b0bd">${range(20)
    .map((i) => {
      const a = (i / 20) * Math.PI * 2;
      return `<circle cx="${(50 + Math.cos(a) * 38).toFixed(1)}" cy="${(56 + Math.sin(a) * 27).toFixed(1)}" r="6.500"/>`;
    })
    .join(
      "",
    )}</g><ellipse cx="50" cy="53" rx="37" ry="26" fill="#e4e9f0"/><ellipse cx="50" cy="51" rx="30" ry="20" fill="#d9381e"/><path d="M50 36l4.500 9 11 1-8.500 6 3 9-10-5-10 5 3-9-8.500-6 11-1z" fill="#fff"/><path d="M24 44c6-8 14-11 22-12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`,
  "ayam-jago": `<g fill="#1f6b4a"><path d="M27 50C8 42 6 22 16 12c-2 12 6 16 14 24z"/></g><path d="M30 48C16 34 18 18 28 12c-3 13 6 18 12 28z" fill="#2f63ab"/><path d="M24 50c-2 22 12 32 28 31 18-1 24-16 22-34l-4-22H58l-4 20c-10 8-20 3-30 5z" fill="#d6622a"/><path d="M58 25h14l5 24c-6 10-18 9-25 0z" fill="#f2b01e"/><circle cx="65" cy="24" r="10" fill="#f7c64a"/><path d="M56 17c-3-8 3-11 5-6 1-7 8-7 8 0 4-4 9 0 5 7-6-4-12-4-18-1z" fill="#d9381e"/><path d="M74 22l12 4-12 4z" fill="#8a4b12"/><path d="M71 31c6 1 6 9 1 10-4 0-4-6-1-10z" fill="#d9381e"/><circle cx="68" cy="22" r="2" fill="#10141c"/><path d="M36 56c4 12 16 13 24 6-2-8-14-12-24-6z" fill="#8c3414"/><path d="M46 80v9M58 79v10M40 90h10M53 90h11" stroke="#e39a1d" stroke-width="3.500" stroke-linecap="round"/>`,
  bajaj: `<path d="M18 76V46q0-22 22-24h24q12 1 17 24l7 10v20z" fill="#1f7fc4"/><path d="M18 58h70l0 5H18z" fill="#f2b01e"/><path d="M26 54V44q0-13 13-14h4v24zM49 30h14q7 1 11 24H49z" fill="#cfeefb"/><path d="M49 58h20v18H49z" fill="#14598c"/><path d="M34 22h34" stroke="#0f4a77" stroke-width="5" stroke-linecap="round"/><circle cx="86" cy="66" r="4" fill="#fff3b0"/><g fill="#1c2029"><circle cx="32" cy="79" r="10"/><circle cx="77" cy="79" r="10"/></g><g fill="#c7ced9"><circle cx="32" cy="79" r="4.500"/><circle cx="77" cy="79" r="4.500"/></g><path d="M12 72h7v5h-7z" fill="#777f8c"/>`,
  "ondel-ondel": `<g stroke-width="2.500" stroke-linecap="round">${range(9)
    .map((i) => {
      const a = Math.PI * (1.12 + i * 0.095),
        x = 50 + Math.cos(a) * 30,
        y = 34 + Math.sin(a) * 30;
      return `<path d="M50 32L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${["#f2b01e", "#2b8449", "#ff6fa8"][i % 3]}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.200" fill="${["#ff6fa8", "#f2b01e", "#3fb7d9"][i % 3]}"/>`;
    })
    .join(
      "",
    )}</g><path d="M26 88c-2-22 6-32 24-32s26 10 24 32z" fill="#2b8449"/><path d="M36 58l28 28h-9L31 63z" fill="#f2b01e"/><path d="M27 78h46v5H27z" fill="#d9381e"/><ellipse cx="50" cy="41" rx="17" ry="19" fill="#c42f17"/><path d="M33 33c4-10 30-10 34 0-8-3-26-3-34 0z" fill="#17110f"/><path d="M34 32h32" stroke="#f0b429" stroke-width="3.500"/><g fill="#fff"><ellipse cx="43" cy="40" rx="4.500" ry="3.600"/><ellipse cx="57" cy="40" rx="4.500" ry="3.600"/></g><circle cx="43" cy="40" r="2" fill="#10141c"/><circle cx="57" cy="40" r="2" fill="#10141c"/><path d="M38 34.500l8 1.500M62 34.500L54 36" stroke="#17110f" stroke-width="2"/><path d="M40 49c6-4 14-4 20 0-6 1-14 1-20 0z" fill="#17110f"/><path d="M44 52h12v3H44z" fill="#fff"/>`,
  komodo: `<path d="M62 74c18 6 32-2 32-16 0-9-9-12-13-6 5 0 5 8-3 9-6 1-10-2-16-5z" fill="#4c5b34"/><path d="M14 40c2-13 16-18 27-13 6 3 9 8 9 14 10 1 20 7 22 17 2 12-6 20-18 21H34c-10 0-14-8-10-17l3-10c-8 1-14-4-13-12z" fill="#6f8447"/><path d="M27 52c6 2 11 0 14-4 1 12-4 22-9 28-9-2-11-9-8-16z" fill="#c9cf94"/><g fill="#48562f">${[
    [44, 30],
    [51, 39],
    [59, 43],
    [66, 48],
    [71, 55],
  ]
    .map(([x, y]) => `<path d="M${x} ${y}l6-6 1 9z"/>`)
    .join(
      "",
    )}</g><g fill="#55673a"><circle cx="52" cy="54" r="2.500"/><circle cx="60" cy="60" r="3"/><circle cx="50" cy="65" r="2.500"/><circle cx="59" cy="70" r="2"/></g><circle cx="31" cy="34" r="4.500" fill="#ffd45e"/><path d="M31 30.500v7" stroke="#10141c" stroke-width="2"/><path d="M15 43c7 4 14 4 20 0" stroke="#2f3a1d" stroke-width="2" fill="none"/><path d="M15 44L4 49l5 1-3 5 11-8" fill="#ff4d6d"/><path d="M30 76v9h-8M56 76v9h-8" stroke="#55673a" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 85h4M45 85h4" stroke="#efe6c0" stroke-width="3" stroke-linecap="round"/>`,
};

// ---------- dadu, 100 x 100: tiga sisi terlihat ----------
const TOP = "M50 12L86 30 50 48 14 30z",
  LEFT = "M14 30L50 48V90L14 72z",
  RIGHT = "M86 30L50 48V90l36-18z";
const pips = (c: string, extra = "") =>
  `<g fill="${c}" ${extra}><ellipse cx="50" cy="30" rx="6" ry="3.600"/>${[
    [24, 45],
    [40, 74],
  ]
    .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.600" ry="5"/>`)
    .join("")}${[
    [60, 57],
    [76, 49],
    [68, 63],
    [60, 77],
    [76, 69],
  ]
    .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.400" ry="4.800"/>`)
    .join("")}</g>`;
const cube = (
  a: string,
  b: string,
  c: string,
  over: string,
  dots: string,
  edge = "none",
) =>
  `<g stroke="${edge}" stroke-width="2" stroke-linejoin="round"><path d="${TOP}" fill="${a}"/><path d="${LEFT}" fill="${b}"/><path d="${RIGHT}" fill="${c}"/></g>${over}${dots}`;
const DICE: Record<string, string> = {
  kayu: cube(
    "#e0ae6d",
    "#c28a48",
    "#a06d34",
    `<g fill="none" stroke="#7d4e22" stroke-width="1.300" opacity=".6"><path d="M24 25l36 18M34 20l36 18M44 15l36 18M14 40l36 18M14 52l36 18M14 62l36 18M50 58l36-18M50 70l36-18M50 80l36-18"/></g>`,
    pips("#4a2a0f"),
  ),
  marmer: cube(
    "#ffffff",
    "#e6e9ef",
    "#cdd3de",
    `<g fill="none" stroke="#8792a6" stroke-width="1.400" opacity=".8"><path d="M30 22c8 8 12 2 20 10s14 0 20 6M14 46c10 2 10 14 20 16s8 12 16 16M50 60c10-8 14 4 22-8s8-2 14-8M56 87c4-10 14-4 18-14"/></g>`,
    pips("#27304a"),
  ),
  semangka: cube(
    "#3f9a3c",
    "#e8425a",
    "#d3304a",
    `<path d="M22 26l36 18M38 18l36 18M30 34q8-6 6-14M56 42q8-6 6-14" stroke="#1f5f26" stroke-width="4" fill="none"/><path d="M14 30l36 18 36-18v6L50 54 14 36z" fill="#f3f7dc"/><path d="M14 30l36 18 36-18v2.500L50 50.500 14 32.500z" fill="#2c7a2e"/>`,
    pips("#241016"),
  ),
  "es-batu": cube(
    "#e6fbff",
    "#a8e3f7",
    "#84cdea",
    `<path d="M20 36l22 11v20L20 56zM58 62l22-11v14L58 77z" fill="#fff" opacity=".4"/><path d="M26 28l14-7M32 31l8-4" stroke="#fff" stroke-width="3" stroke-linecap="round"/><g fill="none" stroke="#fff" opacity=".9"><circle cx="30" cy="66" r="2"/><circle cx="70" cy="56" r="1.800"/></g><path d="M20 80c-3 5-6 9 0 10s3-5 0-10z" fill="#84cdea"/>`,
    pips("#1d6f96"),
    "#f4feff",
  ),
  neon: cube(
    "#1b1140",
    "#140b33",
    "#0e0726",
    `<g fill="none" stroke-linejoin="round"><path d="M50 12L86 30v42L50 90 14 72V30zM14 30l36 18 36-18M50 48v42" stroke="#ff3fb4" stroke-width="6" opacity=".3"/><path d="M50 12L86 30v42L50 90 14 72V30zM14 30l36 18 36-18M50 48v42" stroke="#ff7fd0" stroke-width="2.200"/></g>`,
    pips("#3ff0ff", 'stroke="#3ff0ff" stroke-opacity=".35" stroke-width="4"'),
  ),
  "kristal-petir":
    `${motion(".z{animation:z 2.600s steps(1) infinite}@keyframes z{0%,100%{opacity:1}42%{opacity:.6}46%{opacity:1}52%{opacity:.5}58%{opacity:1}}")}` +
    cube(
      "#c9b2ff",
      "#7c4fe0",
      "#5a2fc0",
      `<g fill="#fff"><path d="M50 12L14 30l22 0z" opacity=".5"/><path d="M14 30l36 18-20 14z" opacity=".28"/><path d="M86 30L50 48l24 12z" opacity=".22"/><path d="M50 90l14-26 22 8z" opacity=".16"/></g><path class="z" d="M58 6L36 40l13 4-9 22 26-32-13-4 12-22z" fill="#fff36b" stroke="#fff" stroke-width="1.500" stroke-linejoin="round" opacity=".95"/>`,
      `<g fill="#fff">${[
        [24, 47],
        [38, 78],
        [62, 60],
        [76, 52],
        [62, 78],
        [76, 70],
      ]
        .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.400" ry="4.600"/>`)
        .join("")}</g>`,
      "#efe5ff",
    ),
  "emas-murni": cube(
    "#ffe58a",
    "#f2b01e",
    "#c98a0a",
    `<path d="M22 30l28-13M20 38l20 9v30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
    pips("#5a3a00"),
    "#fff3c4",
  ),
};

/** Warna dadu datar (tanpa 3D): sisi, titik, dan tepinya */
export const DIE_FLAT: Record<string, [string, string, string]> = {
  kayu: ["#cf9853", "#4a2a0f", "#7d4e22"],
  marmer: ["#f4f5f8", "#27304a", "#8792a6"],
  semangka: ["#e8425a", "#241016", "#2f8a35"],
  "es-batu": ["#b5e8f8", "#145d82", "#ffffff"],
  neon: ["#160c38", "#3ff0ff", "#ff7fd0"],
  "kristal-petir": ["#7c4fe0", "#ffffff", "#fff36b"],
  "emas-murni": ["#f2b01e", "#5a3a00", "#fff3c4"],
};

// ---------- bingkai nama ----------
/** Corak garis tepi papan nama, dipakai sebagai latar border */
export const RIM: Record<string, string> = {
  "ombak-samudra": svg(
    20,
    20,
    `<path d="M0 0h20v20H0z" fill="#0d3b66"/><path d="M-5 8q5-7 10 0t10 0 10 0M-5 18q5-7 10 0t10 0 10 0" fill="none" stroke="#7fe3ff" stroke-width="3"/>`,
  ),
  "garis-putus": svg(
    16,
    16,
    `<path d="M0 0h16v16H0z" fill="#fff"/><path d="M-4 8L8-4M0 20L20 0M12 24l12-12" stroke="#d9381e" stroke-width="5"/>`,
  ),
  pita: svg(
    20,
    20,
    `<path d="M0 0h20v20H0z" fill="#ff8db8"/><circle cx="5" cy="5" r="2.600" fill="#fff"/><circle cx="15" cy="15" r="2.600" fill="#fff"/>`,
  ),
  "daun-tropis": svg(
    24,
    24,
    `<path d="M0 0h24v24H0z" fill="#0f5132"/><path d="M2 22C2 10 10 3 22 2 22 14 14 21 2 22z" fill="#4fbf67"/><path d="M2 22L20 4" stroke="#0f5132" stroke-width="1.500"/>`,
  ),
  "lampu-pasar-malam": svg(
    18,
    18,
    `${motion("circle{animation:b 1.200s steps(1) infinite}.b{animation-delay:-.6s}@keyframes b{50%{opacity:.35}}")}<path d="M0 0h18v18H0z" fill="#3a1060"/><circle cx="4.500" cy="4.500" r="3.200" fill="#ffe66b"/><circle class="b" cx="13.500" cy="13.500" r="3.200" fill="#ff7ac8"/>`,
  ),
};
const framePreview = (key: string) => {
  const size = /viewBox="0 0 (\d+)/.exec(RIM[key])![1];
  return svg(
    100,
    100,
    `${pattern("r", +size, +size, inner(RIM[key]))}<rect x="5" y="30" width="90" height="40" rx="12" fill="url(#r)"/><rect x="11" y="36" width="78" height="28" rx="7" fill="#fff"/><circle cx="25" cy="50" r="7" fill="#2f6fc4"/><path d="M39 47h38M39 54h24" stroke="#525a66" stroke-width="4" stroke-linecap="round"/>`,
  );
};

const scene = (x: string) => svg(100, 100, ground + x);

// ---------- pameran untuk kosmetik per game (gambarnya di kosmetikgame.ts), kanvas 100x100 ----------
const folk = (hat: string) =>
  `<g transform="translate(50 56) scale(2.100)"><path d="M-10 15C-10 3-5-1 0-1S10 3 10 15Z" fill="#d9381e" stroke="#10141c" stroke-width="1.800"/><circle cy="-4" r="5.500" fill="#f0c090" stroke="#10141c" stroke-width="1.500"/>${hat}</g>`;
const plate = (art: string) =>
  `<g transform="translate(50 50) scale(.86) translate(-50 -50)">${art}<path d="M34 46q14-14 30-2 6 14-12 20-22 2-18-18z" fill="#a8521f" stroke="#10141c" stroke-width="2"/></g>`;
const man = (skin: string, x: number, k: number, side: 0 | 1) => {
  const [f, l, fine] = manLook(skin, side);
  return `<g transform="translate(${x} 22) scale(.56)" stroke-linejoin="round"><g fill="${f}" stroke="${l}" stroke-width="4.500">${SHAPE[k].map((d) => `<path d="${d}"/>`).join("")}<path d="${BASE}"/></g>${FINE[k] ? `<path d="${FINE[k]}" fill="none" stroke="${fine}" stroke-width="3.500"/>` : ""}</g>`;
};
const cue = ({ colors: [tip, joint, shaft, grip], band }: CueLook) =>
  `<g transform="rotate(-42 50 50)" stroke="#10141c" stroke-width="1"><path d="M-6 44.500h10v11H-6z" fill="${grip}"/><path d="M4 44.500L44 46v8L4 55.500z" fill="${grip}"/><path d="M44 46L94 47.500v5L44 54z" fill="${shaft}"/><path d="M94 47.500h5v5h-5z" fill="${joint}"/><path d="M99 47.500h4v5h-4z" fill="${tip}"/>${band ? [12, 24, 36, 56].map((x) => `<path d="M${x} ${x > 44 ? 46.4 : 45}h4v${x > 44 ? 7.2 : 10}h-4z" fill="${band}" stroke="none"/>`).join("") : ""}</g>`;
const flat = (stops: string[], body = "") =>
  svg(
    100,
    100,
    `<linearGradient id="g" x2="1" y2="1"><stop stop-color="${stops[0]}"/><stop offset="1" stop-color="${stops[1]}"/></linearGradient><rect width="100" height="100" fill="url(#g)"/>${body}`,
  );
const stripes = (xs: number[], color: string, w: number, turn = 0) =>
  xs
    .map(
      (x) =>
        `<path d="M${x}-50V150" stroke="${color}" stroke-width="${w}" transform="rotate(${turn} 50 50)"/>`,
    )
    .join("");
/** Pratinjau alas: tiruan SVG dari latar CSS di MATS */
const MAT_ART: Record<string, string> = {
  "beludru-hijau": flat(["#1d7a50", "#0b3b27"]),
  "tikar-pandan": flat(
    ["#6e521f", "#4a3510"],
    stripes(
      range(12).map((i) => i * 14 - 26),
      "rgb(255,230,170,.22)",
      7,
      45,
    ) +
      stripes(
        range(12).map((i) => i * 14 - 26),
        "rgb(255,230,170,.22)",
        7,
        -45,
      ),
  ),
  "tenun-ikat": flat(
    ["#3b1631", "#3b1631"],
    stripes([12, 46, 80], "#e8a13a", 4) + stripes([22, 56, 90], "#2a6f8f", 7),
  ),
  "marmer-hitam": flat(
    ["#23262f", "#0c0e13"],
    `<path d="M0 22C30 30 40 60 100 66M14 0C30 30 70 26 82 100" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/><path d="M0 70C30 62 60 90 100 40" fill="none" stroke="#f2c24b" stroke-opacity=".6" stroke-width="2"/>`,
  ),
  "langit-malam": flat(
    ["#1b1f5e", "#3a1459"],
    [
      [14, 24],
      [30, 70],
      [55, 18],
      [74, 56],
      [88, 30],
      [46, 46],
      [66, 84],
      [18, 50],
    ]
      .map(
        ([x, y], i) =>
          `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 3}" fill="#fff"/>`,
      )
      .join(""),
  ),
  "peti-harta": flat(
    ["#6a3611", "#4a2208"],
    stripes([18, 80], "#f2c24b", 8) +
      range(5)
        .map(
          (i) =>
            `<path d="M0 ${18 + i * 18}H100" stroke="#000" stroke-opacity=".3" stroke-width="2"/>`,
        )
        .join("") +
      `<rect x="40" y="38" width="20" height="22" rx="3" fill="#f2c24b"/><circle cx="50" cy="47" r="3.500" fill="#4a2208"/>`,
  ),
};
const matPreview = (k: string) => MAT_ART[k];
const village = (k: string) =>
  `<g transform="translate(50 72) scale(62)" fill="#d9381e" stroke="#fff" stroke-width=".05" stroke-linejoin="round" style="paint-order:stroke">${VILLAGES[k].big}</g>`;
const ship = (k: string) =>
  `<g transform="translate(50 62) scale(64)" stroke="#1b1512" stroke-width=".045" stroke-linejoin="round" stroke-linecap="round">${paint(SHIPS[k], "#d9381e")}</g>`;
const cart = (k: string) =>
  `<g transform="translate(50 50) scale(125)" stroke="#1b1512" stroke-width=".035" stroke-linejoin="round"><circle r=".33" fill="#fff"/>${paint(CARTS[k], "#d9381e")}</g>`;
const all = (
  slot: string,
  xs: Record<string, unknown>,
  f: (key: string) => string,
) => Object.keys(xs).map((k) => [`${slot}-${k}`, f(k)] as const);
/** Gambar pameran tiap item */
export const ART: Record<string, string> = Object.fromEntries([
  ...all("punggung", BACKS, (k) => BACKS[k]),
  ...all("uno", UNO_SKIN, unoPreview),
  ...all("rumah", HOUSES, (k) => scene(HOUSES[k])),
  ...all("pion", PAWNS, (k) => scene(PAWNS[k])),
  ...all("dadu", DICE, (k) => scene(DICE[k])),
  ...all("bingkai", RIM, framePreview),
  ...all("warga", HATS, (k) => scene(folk(HATS[k]))),
  ...all("piring", PLATES, (k) => scene(plate(PLATES[k]))),
  ...all("alas", MATS, (k) => matPreview(k)),
  ...all("catur", MEN, (k) => scene(man(k, 6, 6, 0) + man(k, 40, 2, 1))),
  ...all("stik", CUES, (k) => scene(cue(CUES[k]))),
  ...all("kampung", VILLAGES, (k) => scene(village(k))),
  ...all("kapal", SHIPS, (k) => scene(ship(k))),
  ...all("karavan", CARTS, (k) => svg(100, 100, cart(k))),
]);
