// Jenis tiap game, kata lain yang mungkin diketik orang, dan pencariannya. Murni tanpa DOM; dites di client/test/cari.test.ts.

export type Kind = "kartu" | "papan" | "pesta" | "aksi";
/** Game bareng: jenisnya, lalu kata lain untuk pencarian. Yang belum terdaftar tetap muncul, di baris "Lainnya" */
const TAGS: Record<string, [Kind, string?]> = {
  satu: ["kartu", "kartu warna satu"],
  capsa: ["kartu", "big two cap sa banting"],
  blackjack: ["kartu", "21 dua satu bandar black jack"],
  remi: ["kartu", "rummy joker"],
  cangkul: ["kartu", "cangkul minuman"],
  bom: ["kartu", "bomb exploding kittens kucing"],
  poker: ["kartu", "texas holdem"],
  truf: ["kartu", "trump bridge spades tarneeb"],
  empatsatu: ["kartu", "41 forty one"],
  pasar: ["kartu", "monopoly deal properti juragan"],
  bohong: ["kartu", "liar bluff tipu cheat"],
  receh: ["kartu", "cards against humanity kalimat lucu rumpang"],
  padang: ["kartu", "sushi go draft makan rendang warung restoran"],
  duel: [
    "kartu",
    "duel pendekar silat jurus dek tcg trading card hearthstone adu",
  ],
  permata: ["kartu", "splendor gem berlian perhiasan juragan toko emas"],
  gaple: ["kartu", "domino batu"],
  mahjong: ["kartu", "majong mahyong riichi"],
  juragan: [
    "papan",
    "monopoli properti wni arcade gunung api dungeon map hidup getrich bajak laut zombie luar angkasa",
  ],
  rempah: ["papan", "catan pulau dagang"],
  jagat: [
    "papan",
    "catan expanded world cold raya beku es salju seribu pulau gurun gersang benua lanun naga monster jagoan tambang besi perunggu perak emas perhiasan bazaar bengkel benteng keraton karavan kota dagang",
  ],
  ludo: ["papan", "pion dadu"],
  congklak: ["papan", "dakon mancala"],
  xox: ["papan", "tic tac toe tictactoe silang bulat"],
  ular: ["papan", "snakes ladders uler iseng"],
  catur: ["papan", "chess sekak"],
  kapal: ["papan", "battleship kapal perang"],
  halma: ["papan", "chinese checkers"],
  macanan: ["papan", "macan harimau tiger bas-basan jawa tradisional"],
  surakarta: ["papan", "roundabouts solo jawa tradisional lingkaran"],
  labirin: ["papan", "quoridor tembok benteng"],
  balik: ["papan", "reversi othello jepit"],
  kampung: ["papan", "carcassonne ubin tile desa sawah"],
  nelayan: [
    "papan",
    "desa nelayan agricola worker placement warga kampung ikan dermaga bangun",
  ],
  kereta: ["papan", "ticket to ride kereta api rel sepur stasiun"],
  front: ["papan", "perang dunia ww2 strategi wilayah tank risk diplomacy"],
  werewolf: ["pesta", "mafia serigala"],
  gambar: ["pesta", "skribbl gambar pictionary"],
  golf: ["aksi", "mini golf minigolf putt putting lapangan lubang stik"],
  boling: ["aksi", "bowling boling pin strike spare"],
  gundu: ["aksi", "kelereng gundu guli neker marbles sentil gaco"],
  petasan: [
    "aksi",
    "bom boman bomberman labirin ledak mercon bom-boman realtime",
  ],
  pool: [
    "aksi",
    "biliar bilyar billiar snooker bola sodok 8 ball 9 ball eight nine kacau",
  ],
  bola: ["aksi", "sepak bola futsal football"],
};
const SOLO_WORDS: Record<string, string> = {
  "2048": "angka geser",
  balok: "tetris block blast blok",
  kata: "wordle katla tebak",
  ranjau: "minesweeper bom",
  solitaire: "kartu klondike soliter",
  sudoku: "angka",
  ular: "snake uler",
  warna: "water sort tabung air",
  menara: "poker balatro joker kartu",
  gua: "dungeon roguelike petualangan kartu slay spire",
  kepak: "flappy bird burung terbang",
  lari: "dino runner lompat",
  gedung: "stack tower tumpuk menara",
  ubin: "15 puzzle sliding angka",
  peti: "sokoban gudang kotak",
  lampu: "lights out",
  pasangan: "memory kartu ingatan",
  banjir: "flood fill warna",
  ulang: "simon says nada ingatan",
  sandi: "mastermind tebak warna",
};

export interface Seek {
  id: string;
  name: string;
  about: string;
  solo: boolean;
  /** Paling sedikit dan paling banyak pemain */ seats?: [number, number];
}
export const kindOf = (id: string): Kind | undefined => TAGS[id]?.[0];

/** Baris di halaman depan. Satu game boleh ada di beberapa baris */
export const GROUPS: { id: string; name: string; has: (g: Seek) => boolean }[] =
  [
    { id: "kartu", name: "Kartu", has: (g) => kindOf(g.id) === "kartu" },
    { id: "papan", name: "Papan", has: (g) => kindOf(g.id) === "papan" },
    {
      id: "ramai",
      name: "Rame-rame",
      has: (g) => !!g.seats && g.seats[1] >= 6,
    },
    { id: "aksi", name: "Aksi", has: (g) => kindOf(g.id) === "aksi" },
    {
      id: "berdua",
      name: "Pas berdua",
      has: (g) => !!g.seats && g.seats[1] === 2,
    },
    { id: "lain", name: "Lainnya", has: (g) => !kindOf(g.id) },
  ];

const words = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f']/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** Beda paling banyak satu huruf: tertukar, kurang, atau kelebihan */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i),
    y = b.slice(i);
  return (
    x.slice(1) === y.slice(1) ||
    x.slice(1) === y ||
    x === y.slice(1) ||
    (x.length > 1 &&
      x[0] === y[1] &&
      x[1] === y[0] &&
      x.slice(2) === y.slice(2))
  );
}
/** Awal kata, sambungan tanpa spasi ("ulartangga"), atau salah ketik satu huruf */
const hit = (t: string, hay: string[]) =>
  hay.some((w) => w.startsWith(t)) ||
  (t.length > 2 && hay.join("").includes(t));
const typo = (t: string, hay: string[]) =>
  t.length > 3 &&
  hay.some((w) => [-1, 0, 1].some((d) => near(t, w.slice(0, t.length + d))));

const SKIP = new Set(["main", "game", "permainan"]);
export function search<G extends Seek>(games: G[], query: string): G[] {
  const all = words(query),
    ask = all.some((t) => !SKIP.has(t)) ? all.filter((t) => !SKIP.has(t)) : all;
  if (!ask.length) return games;
  const rank = (g: G) => {
    const name = words(g.name),
      extra = [
        ...words((g.solo ? SOLO_WORDS[g.id] : TAGS[g.id]?.[1]) ?? ""),
        ...GROUPS.filter((x) => !g.solo && x.has(g)).flatMap((x) =>
          words(x.name),
        ),
      ];
    const every = (f: (t: string) => boolean) => ask.every(f);
    if (name.join("").startsWith(ask.join(""))) return 0;
    if (every((t) => hit(t, name))) return 1;
    if (every((t) => hit(t, name) || hit(t, extra))) return 2;
    if (
      every(
        (t) => hit(t, name) || hit(t, extra) || typo(t, name) || typo(t, extra),
      )
    )
      return 3;
    return every((t) => hit(t, [...name, ...words(g.about)])) ? 4 : 9;
  };
  const got = games
    .map((g, i) => ({ g, i, r: rank(g) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r || a.i - b.i);
  // Tebakan longgar hanya dipakai kalau tidak ada yang benar-benar cocok
  const sure = got.filter((x) => x.r < 3);
  return (sure.length ? sure : got).map((x) => x.g);
}

const RECENT = "meja.baru",
  MOST = 8;
const keyOf = (id: string, solo: boolean) => `${solo ? "s" : "b"}:${id}`;
const recentKeys = (): string[] => {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(RECENT) ?? "[]");
    return Array.isArray(x) ? x.filter((k) => typeof k === "string") : [];
  } catch {
    return [];
  }
};
export function played(id: string, solo: boolean) {
  const k = keyOf(id, solo);
  try {
    localStorage.setItem(
      RECENT,
      JSON.stringify(
        [k, ...recentKeys().filter((x) => x !== k)].slice(0, MOST * 2),
      ),
    );
  } catch {
    /* mode privat */
  }
}
/** Yang terakhir dimainkan di perangkat ini, terbaru dulu */
export const recent = <G extends Seek>(games: G[], solo: boolean): G[] =>
  recentKeys()
    .flatMap(
      (k) =>
        games.find((g) => g.solo === solo && keyOf(g.id, solo) === k) ?? [],
    )
    .slice(0, MOST);
