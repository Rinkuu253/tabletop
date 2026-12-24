// Aturan rumah UNO yang bisa dicentang host. Dipakai server untuk main, dan client untuk menampilkannya.
export interface Rules {
  /** +2/+4 bisa ditumpuk ke pemain berikutnya */
  stacking: boolean;
  /** Kartu balik dobel, dan +2/+4 bisa dipantulkan dengan kartu balik */
  bounce: boolean;
  /** 7 menukar tangan dengan satu pemain, 0 menggeser semua tangan searah permainan */
  swap: boolean;
  /** Kartu kembar persis boleh dilempar walau bukan gilirannya */
  jump: boolean;
  /** +4 boleh ditantang kalau dicurigai masih punya warnanya */
  dare: boolean;
  /** Ambil kartu terus sampai dapat yang cocok */
  dig: boolean;
  /** Ambil kartu lewat mesin: jumlahnya acak, lalu giliran selesai */
  machine: boolean;
  /** Dek dua sisi; kartu Flip membalik semua kartu */
  flip: boolean;
}
export type RuleId = keyof Rules;
export const HOUSE: { id: RuleId; key: string; name: string; about: string }[] = [
  { id: "stacking", key: "t", name: "Tumpuk", about: "+2 dan +4 boleh dibalas dengan + lagi. Yang tidak bisa membalas menanggung semuanya." },
  { id: "dare", key: "d", name: "Tantang +4", about: "Curiga pelempar +4 masih punya warnanya? Tantang. Kalau benar dia yang ambil 4, kalau salah kamu ambil 6." },
  { id: "swap", key: "j", name: "7 dan 0", about: "7: tukar tangan dengan satu pemain pilihanmu. 0: semua tangan bergeser searah permainan." },
  { id: "jump", key: "s", name: "Serobot", about: "Punya kartu yang persis sama dengan yang teratas? Lempar kapan saja, giliran lanjut dari kamu." },
  { id: "bounce", key: "b", name: "Pantul", about: "Kartu balik jadi dobel, dan bisa memantulkan +2/+4 ke pengirimnya." },
  { id: "dig", key: "c", name: "Ambil sampai dapat", about: "Tidak punya yang cocok? Ambil terus sampai dapat kartu yang bisa dimainkan." },
  { id: "machine", key: "m", name: "Mesin", about: "Ambil kartu lewat mesin, isinya acak 0 sampai 5, lalu giliranmu selesai." },
  { id: "flip", key: "f", name: "Flip", about: "Tiap kartu punya sisi terang dan sisi gelap. Kartu Flip membalik semuanya, dan sisi gelapnya kejam: +5, lewati semua, dan ambil sampai dapat warnanya. Sisi belakang kartumu selalu kelihatan lawan." },
];
/** Dua cara mengambil kartu yang tidak bisa jalan bareng */
export const CLASH: Partial<Record<RuleId, RuleId>> = { dig: "machine", machine: "dig" };

export const NO_RULES: Rules = { stacking: false, bounce: false, swap: false, jump: false, dare: false, dig: false, machine: false, flip: false };
/** Mode dikirim sebagai "uno-" ditambah huruf tiap aturan yang aktif, urut abjad */
export const modeOf = (r: Rules) => `uno-${HOUSE.filter((h) => r[h.id]).map((h) => h.key).sort().join("")}`;
export const rulesOf = (mode: string): Rules => {
  const keys = /^uno-([a-z]*)$/.exec(mode)?.[1] ?? "";
  return Object.fromEntries(HOUSE.map((h) => [h.id, keys.includes(h.key)])) as unknown as Rules;
};
const preset = (...on: RuleId[]) => modeOf({ ...NO_RULES, ...Object.fromEntries(on.map((x) => [x, true])) });
export const PRESETS = [
  { id: preset("dare"), name: "Klasik", about: "Aturan resmi. +2 dan +4 langsung kena, dan +4 boleh ditantang." },
  { id: preset("stacking", "dare", "swap", "jump"), name: "Rame", about: "Tumpuk, tantang, 7 dan 0, plus serobot. Paling ribut." },
  { id: preset("flip", "dare"), name: "Flip", about: "Dek dua sisi. Sekali dibalik, semua kartu pindah ke sisi gelap yang jauh lebih kejam." },
  { id: preset("bounce", "dare"), name: "Reverse", about: "Kartu balik lebih banyak, dan +2/+4 bisa dipantulkan ke pengirimnya." },
  { id: preset("stacking", "machine"), name: "Attack", about: "+2/+4 bisa ditumpuk. Ambil kartu lewat mesin, isinya 0 sampai 5." },
];
/** Semua kombinasi yang sah; yang pertama jadi bawaan */
export const UNO_MODES = [...new Set([PRESETS[0].id, ...Array.from({ length: 2 ** HOUSE.length }, (_, n) => ({ ...NO_RULES, ...Object.fromEntries(HOUSE.map((h, i) => [h.id, !!(n & (1 << i))])) }) as Rules)
  .filter((r) => !(r.dig && r.machine)).map(modeOf)])];
export const modeName = (mode: string) => PRESETS.find((p) => p.id === mode)?.name ?? (mode === "uno-" ? "Polos" : "Aturan sendiri");
