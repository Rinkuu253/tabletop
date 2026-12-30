// Aturan rumah Sikat yang bisa dicentang host. Dipakai server untuk main, dan client untuk menampilkannya.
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
  /** Tanpa Ampun: kartu +6, +10, dan buang sewarna; memegang LIMIT kartu berarti tersingkir */
  mercy: boolean;
}
/** Tanpa Ampun: segini kartu di tangan berarti tersingkir */
export const LIMIT = 25;
/** Lama main: 0 = satu ronde, selain itu sampai ada yang mengumpulkan poin segini */
export const GOALS = [0, 200, 500] as const;
export type RuleId = keyof Rules;
export const HOUSE: { id: RuleId; key: string; name: string; about: string }[] =
  [
    {
      id: "stacking",
      key: "t",
      name: "Tumpuk",
      about:
        "+2 dan +4 boleh dibalas dengan + lagi. Yang tidak bisa membalas menanggung semuanya.",
    },
    {
      id: "dare",
      key: "d",
      name: "Tantang +4",
      about:
        "Curiga pelempar +4 masih punya warnanya? Tantang. Kalau benar dia yang ambil 4, kalau salah kamu ambil 6.",
    },
    {
      id: "swap",
      key: "j",
      name: "7 dan 0",
      about:
        "7: tukar tangan dengan satu pemain pilihanmu. 0: semua tangan bergeser searah permainan.",
    },
    {
      id: "jump",
      key: "s",
      name: "Serobot",
      about:
        "Punya kartu yang persis sama dengan yang teratas? Lempar kapan saja, giliran lanjut dari kamu.",
    },
    {
      id: "bounce",
      key: "b",
      name: "Pantul",
      about:
        "Kartu balik jadi dobel, dan bisa memantulkan +2/+4 ke pengirimnya.",
    },
    {
      id: "dig",
      key: "c",
      name: "Ambil sampai dapat",
      about:
        "Tidak punya yang cocok? Ambil terus sampai dapat kartu yang bisa dimainkan.",
    },
    {
      id: "machine",
      key: "m",
      name: "Mesin",
      about:
        "Ambil kartu lewat mesin, isinya acak 0 sampai 5, lalu giliranmu selesai.",
    },
    {
      id: "flip",
      key: "f",
      name: "Flip",
      about:
        "Tiap kartu punya sisi terang dan sisi gelap. Kartu Flip membalik semuanya, dan sisi gelapnya kejam: +5, lewati semua, dan ambil sampai dapat warnanya. Sisi belakang kartumu selalu kelihatan lawan.",
    },
    {
      id: "mercy",
      key: "a",
      name: "Tanpa Ampun",
      about: `Ada +6, +10, dan kartu yang membuang semua kartu sewarna dari tanganmu. Pegang ${LIMIT} kartu, kamu tersingkir.`,
    },
  ];
/** Yang tidak bisa jalan bareng: dua cara mengambil kartu, dan dua dek yang isinya beda */
export const CLASH: Partial<Record<RuleId, RuleId>> = {
  dig: "machine",
  machine: "dig",
  flip: "mercy",
  mercy: "flip",
};

export const NO_RULES: Rules = {
  stacking: false,
  bounce: false,
  swap: false,
  jump: false,
  dare: false,
  dig: false,
  machine: false,
  flip: false,
  mercy: false,
};
/** Mode dikirim sebagai "uno-" ditambah huruf tiap aturan yang aktif, urut abjad, lalu "-200" atau "-500" kalau main sampai sekian poin */
export const modeOf = (r: Rules, goal = 0) =>
  `uno-${HOUSE.filter((h) => r[h.id])
    .map((h) => h.key)
    .sort()
    .join("")}${goal ? `-${goal}` : ""}`;
export const goalOf = (mode: string) =>
  Number(/^uno-[a-z]*-(\d+)$/.exec(mode)?.[1] ?? 0);
export const rulesOf = (mode: string): Rules => {
  const keys = /^uno-([a-z]*)(?:-\d+)?$/.exec(mode)?.[1] ?? "";
  return Object.fromEntries(
    HOUSE.map((h) => [h.id, keys.includes(h.key)]),
  ) as unknown as Rules;
};
const preset = (...on: RuleId[]) =>
  modeOf({ ...NO_RULES, ...Object.fromEntries(on.map((x) => [x, true])) });
export const PRESETS = [
  {
    id: preset("dare"),
    name: "Klasik",
    about: "Aturan resmi. +2 dan +4 langsung kena, dan +4 boleh ditantang.",
  },
  {
    id: preset("stacking", "dare", "swap", "jump"),
    name: "Rame",
    about: "Tumpuk, tantang, 7 dan 0, plus serobot. Paling ribut.",
  },
  {
    id: preset("flip", "dare"),
    name: "Flip",
    about:
      "Dek dua sisi. Sekali dibalik, semua kartu pindah ke sisi gelap yang jauh lebih kejam.",
  },
  {
    id: preset("bounce", "dare"),
    name: "Reverse",
    about:
      "Kartu balik lebih banyak, dan +2/+4 bisa dipantulkan ke pengirimnya.",
  },
  {
    id: preset("stacking", "machine"),
    name: "Attack",
    about: "+2/+4 bisa ditumpuk. Ambil kartu lewat mesin, isinya 0 sampai 5.",
  },
  {
    id: preset("mercy", "stacking", "swap", "dig"),
    name: "Tanpa Ampun",
    about: `+6, +10, tumpukan, dan ambil sampai dapat. Pegang ${LIMIT} kartu, kamu tersingkir.`,
  },
];
/** Semua kombinasi yang sah; yang pertama jadi bawaan */
const COMBOS = [
  ...new Set([
    PRESETS[0].id,
    ...Array.from(
      { length: 2 ** HOUSE.length },
      (_, n) =>
        ({
          ...NO_RULES,
          ...Object.fromEntries(HOUSE.map((h, i) => [h.id, !!(n & (1 << i))])),
        }) as Rules,
    )
      .filter(
        (r) => !HOUSE.some((h) => r[h.id] && CLASH[h.id] && r[CLASH[h.id]!]),
      )
      .map((r) => modeOf(r)),
  ]),
];
export const UNO_MODES = GOALS.flatMap((g) =>
  COMBOS.map((m) => (g ? `${m}-${g}` : m)),
);
/** Paket yang cocok dengan mode ini, berapa pun target poinnya */
export const presetOf = (mode: string) =>
  PRESETS.find((p) => p.id === modeOf(rulesOf(mode)));
export const modeName = (mode: string) => {
  const goal = goalOf(mode),
    rules = modeOf(rulesOf(mode));
  return `${presetOf(mode)?.name ?? (rules === "uno-" ? "Polos" : "Aturan sendiri")}${goal ? ` · ${goal} poin` : ""}`;
};
