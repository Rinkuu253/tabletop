// Data papan dan tema. Import runtime cuma dari juragan-naga.ts yang juga murni data, karena client memakainya juga.
// Tema baru = satu entri di THEMES; aturan main tidak perlu disentuh.
import { BUFFS } from "./juragan-naga.js";

export type ThemeId =
  | "normal"
  | "wni"
  | "sawit"
  | "it"
  | "corporate"
  | "kos"
  | "jakarta"
  | "arcade"
  | "gunung"
  | "dungeon"
  | "bajak"
  | "zombie"
  | "orbit";
/** Papan yang berubah selama permainan */
export type LiveId =
  "arcade" | "gunung" | "dungeon" | "bajak" | "zombie" | "orbit";

export type Tile =
  | { t: "start" | "jail" | "free" | "gotojail" | "tax" }
  /** Nomor tumpukan kartunya di Theme.decks */
  | { t: "card"; deck: number }
  | { t: "prop"; group: number; price: number }
  | { t: "station"; price: number }
  /** Sewanya kelipatan jumlah dadu */
  | { t: "util"; price: number }
  // Petak khusus papan hidup
  /** Mesin arcade: main mini game. game: 0 stop jarum, 1 refleks, 2 ingat lampu */
  | { t: "mini"; game: number }
  /** Jalan pintas: langsung maju jauh, lihat gateTo() */
  | { t: "gate" }
  /** Keliling: giliran berikutnya boleh pergi ke petak mana saja */
  | { t: "tour" }
  /** Belum pernah diinjak, isinya rahasia */
  | { t: "fog" }
  | { t: "lava" }
  /** Harus melempar minimal `power` */
  | { t: "monster"; power: number }
  | { t: "trap" }
  | { t: "chest" }
  | { t: "shop" }
  /** Petak serangan ke naga, `kind` = nomor di SPOTS (juragan-naga.ts) */
  | { t: "boss"; kind?: number };

/** Empat pojok sama di semua tema: 0 start, 10 penjara, 20 parkir, 30 masuk penjara */
export const SIZE = 40,
  JAIL = 10,
  FREE = 20;
/** Angka bawaan; tema boleh punya angka sendiri di start, salary, tax, dan term */
export const START_CASH = 1500,
  SALARY = 200,
  TAX = 100,
  /** Giliran tertahan sebelum bebas sendiri */ TERM = 2,
  MAX_LEVEL = 4;
/** Tingkat 1-3 = jumlah rumah, 4 = landmark. Ambil alih biasa hanya sampai 2 rumah; sisanya butuh kartu. */
export const LANDMARK = 4,
  OPEN_TAKE = 2;

/** Biaya naik ke tingkat itu; landmark dua kali lipat rumah */
export const buildCost = (price: number, level: number) =>
  Math.round(price / 20) * 10 * (level === LANDMARK ? 2 : 1);
/** Semua biaya bangunan sampai tingkat itu */
export const builtCost = (price: number, level: number) => {
  let n = 0;
  for (let k = 1; k <= level; k++) n += buildCost(price, k);
  return n;
};
const five = (n: number) => Math.round(n / 5) * 5;
/** level 0 = lahan kosong. Satu warna lengkap selalu dobel. */
export const rentOf = (price: number, level: number, fullSet: boolean) =>
  five(price * [0.4, 0.8, 1.3, 1.9, 3][level] * (fullSet ? 2 : 1));
/** Ambil alih 1,5x sewa yang barusan dikenakan; menjual petak untuk bayar utang laku 0,8x sewanya */
export const takeoverOf = (rent: number) => five(rent * 1.5);
export const saleOf = (rent: number) => five(rent * 0.8);
export const stationRent = (owned: number) => [50, 100, 150, 200][owned - 1];
/** Pengali jumlah dadu */
export const utilRent = (owned: number) => (owned > 1 ? 10 : 4);
/** Lama satu langkah pion; perjalanan jauh karena kartu dipercepat */
export const stepMs = (steps: number) =>
  Math.min(130, 1800 / Math.max(1, Math.abs(steps)));

/** Lama kartu terbuka di tengah layar kalau tidak ditutup sendiri */
export const CARD_MS = 3200,
  /** Jeda tiap uang berpindah */ PAY_MS = 350,
  /** Jeda antar giliran: hasilnya sempat terbaca, kamera sempat pindah */ TURN_MS = 1000;

/** Akhir permainan. "x" = sampai tinggal satu pemain */
export const LENGTHS = ["30", "20", "10", "x"] as const;
export type Length = (typeof LENGTHS)[number];
/**
 * Mode Kilat: tiap pemain langsung memegang satu petak dari tiap kelas harga (murah, sedang, mahal).
 * Harga petaknya dipotong dari modal, jadi total kekayaan awal semua orang sama walaupun petaknya diundi.
 */
export const KILAT = {
  rounds: 10,
  worth: 2200,
  deal: [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7],
  ],
};
/** Di mode "x", mulai putaran ini gaji berhenti dan sewa terus naik, supaya permainannya pasti selesai */
export const DRY = 12,
  STEP = 5;
/** Pengali sewa di mode "x": 1 dulu, 2 mulai putaran 12, 3 mulai putaran 17, dan seterusnya */
export const heat = (round: number) =>
  round < DRY ? 1 : 2 + Math.floor((round - DRY) / STEP);

/** Kartu aksi: disimpan, paling banyak satu per orang, dan isinya rahasia */
export type ActionId =
  | "tolak"
  | "gratis"
  | "diskon"
  | "ambil3"
  | "ambilmark"
  | "bebas"
  | "langkah"
  | "gusur"
  | "palak"
  | "lapor"
  | "kilat";
export const ACTIONS: Record<
  ActionId,
  {
    name: string;
    about: string;
    /** Kapan bisa dipakai */ when: string;
    /** Lembar di tumpukan */ n: number;
  }
> = {
  tolak: {
    name: "Tolak!",
    about: "Batalkan ambil alih atau kartu yang ditujukan ke kamu.",
    when: "Ditawarkan otomatis saat kamu diserang",
    n: 3,
  },
  gratis: {
    name: "Bebas Sewa",
    about: "Tidak bayar sewa satu kali.",
    when: "Saat kena sewa",
    n: 2,
  },
  diskon: {
    name: "Diskon 50%",
    about: "Bayar setengah sewa satu kali.",
    when: "Saat kena sewa",
    n: 3,
  },
  ambil3: {
    name: "Akuisisi",
    about: "Ambil petak lawan yang kamu tempati, sampai 3 rumah, tanpa bayar.",
    when: "Saat berhenti di petak lawan",
    n: 2,
  },
  ambilmark: {
    name: "Rebut Landmark",
    about: "Ambil landmark lawan yang kamu tempati, tanpa bayar.",
    when: "Saat berhenti di landmark lawan",
    n: 1,
  },
  kilat: {
    name: "Bangun Kilat",
    about: "Naik 2 tingkat sekaligus dengan harga satu tingkat.",
    when: "Saat berhenti di petakmu sendiri",
    n: 3,
  },
  bebas: {
    name: "Bebas Penjara",
    about: "Langsung bebas, lalu lempar dadu.",
    when: "Saat kamu tertahan",
    n: 1,
  },
  langkah: {
    name: "Langkah Pilihan",
    about: "Ganti lemparan dadu dengan 1 sampai 6 langkah pilihanmu.",
    when: "Sebelum lempar dadu",
    n: 3,
  },
  gusur: {
    name: "Gusur",
    about: "Robohkan satu rumah lawan di petak mana saja. Landmark kebal.",
    when: "Sebelum lempar dadu",
    n: 2,
  },
  palak: {
    name: "Palak",
    about: "Ambil 200 dari satu pemain.",
    when: "Sebelum lempar dadu",
    n: 2,
  },
  lapor: {
    name: "Lapor",
    about: "Kirim satu pemain ke penjara.",
    when: "Sebelum lempar dadu",
    n: 2,
  },
};
export const PALAK = 200;

export type Effect =
  | { money: number }
  | { each: number }
  | { to: number }
  | { back: number }
  | { jail: true }
  | { repair: number }
  /** Pajak sekian persen kekayaan, gaji, ke stasiun berikutnya, dan satu rumah di petak terbaikmu roboh */
  | { wealth: number }
  | { salary: true }
  | { station: true }
  | { quake: true }
  /** Semua orang kehilangan satu rumah; semua orang bayar ke kas */
  | { quakeAll: true }
  | { all: number }
  /** Untung-untungan dapat atau bayar; ambil dari yang paling kaya; beri ke yang paling miskin */
  | { gamble: number }
  | { rob: number }
  | { alms: number }
  /** Jalan lagi; lewat satu giliran; tukar tempat dengan pemain acak; ke lahan kosong terdekat */
  | { again: true }
  | { skip: true }
  | { swap: true }
  | { vacant: true }
  /** Sewa petakmu dobel sampai giliranmu berikutnya; dapat kartu aksi; kartu aksimu hilang */
  | { boost: true }
  | { action: true }
  | { drop: true }
  /** Semua lawan lewat satu giliran; semua yang tidak tertahan pindah ke petak acak; uang tunaimu dan satu pemain acak dibagi rata; petak kosongmu yang termurah diambil negara, diganti setengah harga */
  | { freeze: true }
  | { scatter: true }
  | { even: true }
  | { seize: true }
  /** Papan hidup: dapat tiket, dapat tiket keliling, gunung bergolak, petak dibuka, maju ke petak serangan terdekat, dapat buff */
  | { treasure: true }
  | { bite: true }
  | { vaccine: true }
  | { tickets: number }
  | { tour: true }
  | { erupt: true }
  | { reveal: number }
  | { hunt: true }
  | { buff: "kuat" | "perisai" };
export interface Theme {
  id: ThemeId;
  name: string;
  about: string;
  unit: string;
  /** Tema yang family-nya sama tampil sebagai satu pilihan di lobby, lalu dipilih lewat nama mode-nya */
  family?: string;
  mode?: string;
  /** Modal awal, gaji tiap lewat start, pajak, dan lama tertahan */
  start: number;
  salary: number;
  tax: number;
  term: number;
  board: Tile[];
  tiles: string[];
  /** Tumpukan kartu. Satu petak kartu mengambil dari satu tumpukan. */
  decks: string[];
  /** Tanda di petak dan punggung kartu tumpukan kedua */
  mark?: string;
  /** Nama semua petak kartu, untuk di tengah kalimat */
  chance: string;
  /** Terisi = papannya berubah selama permainan */
  live?: LiveId;
  /** Jumlah lahan tiap warna. Dipakai untuk "satu warna lengkap", juga saat sebagian petaknya belum terlihat atau jadi lava */
  sizes: number[];
  /** Cap miring di kain tengah papan */
  stamps?: string[];
  /** Sebutan satu bangunan, dan nama tingkat tertinggi */
  house: string;
  landmark: string;
  cards: { text: string; fx: Effect; deck: number }[];
  news: News[];
}
/** Kejadian yang mengenai seluruh papan, tiap NEWS_EVERY putaran. rent, build, dan salary berlaku NEWS_LAST putaran; pay langsung selesai. */
export type NewsFx =
  | { rent: number; on: number[] | "station" | "util" }
  | { build: number }
  | { salary: number }
  | { pay: number };
export interface News {
  text: string;
  fx: NewsFx;
}
export const NEWS_EVERY = 5,
  NEWS_LAST = 2;

const PRICES = [
  [60, 60],
  [100, 100, 120],
  [140, 140, 160],
  [180, 180, 200],
  [220, 220, 240],
  [260, 260, 280],
  [300, 300, 320],
  [350, 400],
];
/**
 * Papan ditulis per sisi: "2 Padang" = lahan kelompok 2, "S" stasiun, "U" utilitas, "X" pajak, "C" kartu, "K" kartu dari tumpukan kedua.
 * Harga lahan mengikuti urutannya di kelompok, jadi letaknya boleh diacak sesuka tema.
 */
function lay(
  corners: [string, string, string, string],
  names: string | string[],
  sides: [string, string, string, string],
) {
  const decks = [names].flat(),
    board: Tile[] = [],
    tiles: string[] = [],
    seen = PRICES.map(() => 0);
  let minis = 0,
    monsters = 0,
    spots = 0;
  sides.forEach((side, k) => {
    board.push({ t: (["start", "jail", "free", "gotojail"] as const)[k] });
    tiles.push(corners[k]);
    for (const slot of side.split(", ")) {
      const kind = slot[0],
        name = slot.slice(2);
      const special: Tile | null =
        kind === "M"
          ? { t: "mini", game: minis++ % 3 }
          : kind === "G"
            ? { t: "gate" }
            : kind === "T"
              ? { t: "tour" }
              : kind === "P"
                ? { t: "monster", power: 3 + (monsters++ % 3) }
                : kind === "J"
                  ? { t: "trap" }
                  : kind === "H"
                    ? { t: "chest" }
                    : kind === "W"
                      ? { t: "shop" }
                      : kind === "B"
                        ? { t: "boss", kind: spots++ }
                        : null;
      board.push(
        special
          ? special
          : kind === "C" || kind === "K"
            ? { t: "card", deck: +(kind === "K") }
            : kind === "X"
              ? { t: "tax" }
              : kind === "S"
                ? { t: "station", price: 200 }
                : kind === "U"
                  ? { t: "util", price: 150 }
                  : {
                      t: "prop",
                      group: +kind,
                      price: PRICES[+kind][seen[+kind]++],
                    },
      );
      tiles.push(name || decks[+(kind === "K")]);
    }
  });
  return { board, tiles, decks, chance: decks.join(" atau "), sizes: seen };
}
type Go = { go: string };
/** Kartu "pergi ke" ditulis dengan nama petaknya */
const theme = (
  x: Omit<
    Theme,
    | "board"
    | "tiles"
    | "decks"
    | "chance"
    | "sizes"
    | "cards"
    | "news"
    | "start"
    | "salary"
    | "tax"
    | "term"
  > &
    Partial<Pick<Theme, "start" | "salary" | "tax" | "term">>,
  map: ReturnType<typeof lay>,
  cards: [string, Effect | Go, deck?: number][],
  news: [string, NewsFx][],
): Theme => ({
  start: START_CASH,
  salary: SALARY,
  tax: TAX,
  term: TERM,
  ...x,
  ...map,
  news: news.map(([text, fx]) => ({ text, fx })),
  cards: cards.map(([text, fx, deck = 0]) => ({
    text,
    deck,
    fx: "go" in fx ? { to: map.tiles.indexOf(fx.go) } : fx,
  })),
});

export const THEMES: Record<ThemeId, Theme> = {
  normal: theme(
    {
      id: "normal",
      name: "Normal",
      about: "Keliling kota-kota di Indonesia. Papan paling seimbang.",
      unit: "jt",
      house: "rumah",
      landmark: "Landmark",
    },
    lay(["Start", "Penjara", "Parkir Gratis", "Masuk Penjara"], "Kartu", [
      "0 Tegal, C, 0 Cirebon, X Pajak Jalan, S Stasiun Gambir, 1 Solo, C, 1 Malang, 1 Kediri",
      "2 Padang, U Listrik, 2 Jambi, 2 Palembang, S Stasiun Tugu, 3 Manado, C, 3 Ambon, 3 Makassar",
      "4 Bogor, C, 4 Bekasi, 4 Depok, S Stasiun Bandung, 5 Semarang, 5 Yogyakarta, U Air Bersih, 5 Denpasar",
      "6 Balikpapan, 6 Batam, C, 6 Medan, S Stasiun Pasar Turi, C, 7 Surabaya, X Pajak Mewah, 7 Jakarta",
    ]),
    [
      ["Deposito cair", { money: 100 }],
      ["Warisan kakek turun", { money: 150 }],
      ["Juara lomba tujuhbelasan", { money: 50 }],
      ["Bayar dokter gigi", { money: -50 }],
      ["Kena tilang di perempatan", { money: -75 }],
      ["Kamu ulang tahun, semua patungan", { each: 25 }],
      ["Pulang kampung", { go: "Start" }],
      ["Dapat tiket promo ke Jakarta", { go: "Jakarta" }],
      ["Liburan mendadak ke Denpasar", { go: "Denpasar" }],
      ["Ketinggalan kereta, naik yang berikutnya", { station: true }],
      ["Salah jalan", { back: 3 }],
      ["Razia malam", { jail: true }],
      ["Renovasi semua bangunan", { repair: 25 }],
      ["Musim liburan, kotamu ramai", { boost: true }],
      ["Survei lahan baru", { vacant: true }],
      ["Gempa kecil", { quake: true }],
      ["Pajak kekayaan", { wealth: 10 }],
      ["Bangun kesiangan", { skip: true }],
    ],
    [
      ["Musim mudik", { rent: 2, on: "station" }],
      ["Libur panjang di selatan", { rent: 2, on: [5] }],
      ["Promo toko bangunan", { build: 0.5 }],
      ["Kereta mogok nasional", { rent: 0, on: "station" }],
      ["Bansos cair", { pay: 100 }],
      ["Pajak dadakan", { pay: -75 }],
    ],
  ),
  sawit: theme(
    {
      id: "sawit",
      name: "WNI Easy",
      family: "Hidup Warga +62",
      mode: "Easy: Juragan Sawit",
      about:
        "Modal 2500, gaji 300, dan kartunya lebih sering untung. Cocok buat main santai.",
      unit: "M",
      house: "pabrik",
      landmark: "Istana Sawit",
      mark: "$",
      stamps: ["CAIR", "ACC", "ATAS NAMA KUCING", "AMAN"],
      start: 2500,
      salary: 300,
      tax: 50,
    },
    lay(
      ["Cair Lagi", "Sel Ber-AC", "Kapal Pesiar Dinas", "Ketahuan Juga"],
      ["Sawit", "Orang Dalam"],
      [
        "0 Sawit Dalam Pot, C, 0 Sawit Pekarangan, S Helikopter Kebun, 1 Sawit Trotoar, K, 1 Sawit Rooftop, U Solar Entah Siapa, 1 Sawit Lapangan Golf",
        "2 Warung Fiktif, K, 2 Yayasan Kucing, 2 PT Cuma Kop Surat, C, 3 Rapat di Puncak, 3 Studi Banding Pantai, K, 3 Dinas ke Swiss",
        "C, 4 Jembatan di Laporan, 4 Aspal Setipis Tisu, 4 Gedung Kosong Megah, K, 5 Tambang di Halaman, 5 Kilang Rahasia, U Air Satu Kampung, 5 Pabrik Minyak",
        "6 Vila Nama Sopir, C, 6 Ruko Nama Keponakan, S Jet Pinjaman Teman, 6 Pulau Kado Ultah, X Dana Pencitraan, 7 Rekening Luar Negeri, K, 7 Sawit Sampai Bulan",
      ],
    ),
    [
      ["Panen sawit, duitnya pulang naik truk sendiri", { money: 200 }],
      ["Sawit tumbuh di sela keramik, tetap dipanen", { money: 100 }],
      ["Harga sawit naik waktu kamu lagi tidur siang", { money: 150 }],
      [
        "Buahnya jatuh sendiri, tinggal dipungut orang lain buat kamu",
        { money: 75 },
      ],
      ["Karung pupuk isinya ternyata uang", { money: 125 }],
      ["Investor datang bawa koper, pulangnya lupa bawa", { money: 150 }],
      ["Semua gorengan di negara ini pakai minyakmu", { each: 75 }],
      ["Mandor salah hitung, hasilnya dua kali", { salary: true }],
      ["Sawitmu ikut lomba kecantikan dan menang", { boost: true }],
      ["Truk sawit parkir melintang, semua lawan tertahan", { freeze: true }],
      ["Bibit sawitmu tumbuh di lahan yang masih kosong", { vacant: true }],
      ["Ngecek kebun, turunnya dari langit", { station: true }],
      ["Panen kelar sebelum mulai, lanjut jalan", { again: true }],
      ["Satu meja arisan sama yang punya pabrik", { action: true }],
      [
        "Dipanggil pulang, uangnya sudah kepanjangan antre",
        { go: "Cair Lagi" },
      ],
      [
        "Naik pohon sawit, kebablasan sampai bulan",
        { go: "Sawit Sampai Bulan" },
      ],
      ["Tebak-tebakan harga sawit lawan tengkulak", { gamble: 150 }],
      ["Ketuker helikopter sama kebun sebelah", { swap: true }],
      ["Monyet kebun mogok kerja, minta asuransi", { money: -50 }],
      ["Pesta panen, sapinya kamu yang traktir", { each: -25 }],
      ["Anggaran lem kertas cair dua miliar", { money: 200 }, 1],
      [
        "Perjalanan dinas ke ruang tamu, uang hariannya penuh",
        { money: 100 },
        1,
      ],
      ["Jembatannya selesai, di laporan", { money: 150 }, 1],
      ["Berkasnya terbakar, padahal disimpan di akuarium", { money: 75 }, 1],
      ["Semua orang titip salam, salamnya berbentuk amplop", { each: 50 }, 1],
      ["Ada amplop jatuh dari orang paling kaya", { rob: 200 }, 1],
      ["Rapat lima menit, honornya sebulan", { salary: true }, 1],
      ["Setiap loket ternyata dijaga sepupumu", { action: true }, 1],
      ["Tender dimenangkan perusahaan milik kucingmu", { boost: true }, 1],
      ["Belanja ke pasar pakai pengawalan lengkap", { freeze: true }, 1],
      ["Dapat bocoran lahan kosong dari teman lama", { vacant: true }, 1],
      ["Diaudit adik ipar, hasilnya sangat rapi", { again: true }, 1],
      ["Studi banding cara naik kapal pesiar", { go: "Kapal Pesiar Dinas" }, 1],
      [
        "Rapat soal hemat anggaran, tempatnya jauh",
        { go: "Dinas ke Swiss" },
        1,
      ],
      ["Iuran sukarela yang wajib", { all: 50 }, 1],
      ["Rekening bersama ternyata betulan bersama", { even: true }, 1],
      ["Koper ketukar di bandara", { gamble: 200 }, 1],
      ["Ketangkap, tapi selnya ada kolam renang", { jail: true }, 1],
      ["Mendadak masuk angin waktu diminta penjelasan", { skip: true }, 1],
      [
        "Uangnya dikembalikan sedikit, difoto dari dua belas sisi",
        { money: -100 },
        1,
      ],
    ],
    [
      ["Gaji ketiga belas cair tiga belas kali", { salary: 3 }],
      ["Harga minyak goreng naik, semua senyum", { rent: 2, on: [0, 1] }],
      ["Musim studi banding", { rent: 2, on: [3] }],
      ["Proyek akhir tahun, pokoknya harus habis", { build: 0.5 }],
      [
        "Tagihan listrik dan air nyasar ke alamat lain",
        { rent: 0, on: "util" },
      ],
      ["Aset atas nama orang lain lagi naik daun", { rent: 2, on: [6] }],
      ["Dana tidak terduga, sudah diduga", { pay: 150 }],
      ["Ada tamu tak diundang, semua mendadak dermawan", { pay: -100 }],
    ],
  ),
  wni: theme(
    {
      id: "wni",
      name: "WNI Hardcore",
      family: "Hidup Warga +62",
      mode: "Hardcore: Pejuang Tanggal Tua",
      about:
        "Modal 1000, gaji 150, antrean sampai 3 giliran, inflasi, dan pinjol. Buat yang suka tantangan.",
      unit: "jt",
      house: "lapak",
      landmark: "Candi Mangkrak",
      mark: ":(",
      stamps: ["BESOK YA", "BERKAS KURANG", "SABAR", "KATANYA GRATIS"],
      start: 1000,
      salary: 150,
      tax: 150,
      term: 3,
    },
    lay(
      [
        "Gaji Numpang Lewat",
        "Antrean Loket 3",
        "Rebahan Nasional",
        "Berkas Kurang Satu",
      ],
      ["Nasib", "Keluh Kesah"],
      [
        "C, 0 Warung Utang Dulu, 0 Warkop Colokan Rusak, S Angkot Ngetem, K, 1 Parkir Gaib, 1 Polisi Tidur Bangun, U Token Bunyi Terus, 1 Lubang Abadi",
        "K, 2 Kos Tanpa Jendela, 2 Kontrakan Angker, 2 Rumah Mertua, X Pajak Napas, C, 3 Grup WA Keluarga, 3 Arisan Bodong, 3 Kondangan Mantan",
        "4 Toko Meterai Langka, K, 4 Loket Istirahat, 4 Kantor Besok Aja, S Ojol Muter-Muter, 5 Proyek Galian Abadi, C, 5 Jembatan Cuma Foto, 5 Flyover Buntu",
        "6 Gym Cuma Januari, K, 6 Kafe Kopi 85 Ribu, U Wi-Fi Tetangga, 6 Mal Kosong Estetik, K, 7 5 Menit dari Tol, C, 7 Istana Pinjol",
      ],
    ),
    [
      ["THR cair, lima menit kemudian tinggal kenangan", { money: 25 }],
      ["Nemu gocap di celana yang mau kamu gadaikan", { money: 50 }],
      ["Kucingmu lolos CPNS, gajinya kamu yang pegang", { salary: true }],
      [
        "Pakai batik ke pasar, dikira pejabat, semua orang nyetor",
        { each: 25 },
      ],
      ["Punya orang dalam. Dalam mimpi, tapi tetap dihitung", { action: true }],
      ["Seblak rasa skripsi buatanmu viral", { boost: true }],
      ["Akhirnya libur, disuruh lembur di hari libur", { again: true }],
      ["Pasang strobo di motor bebek, semua lawan minggir", { freeze: true }],
      ["Ketiduran di angkot, bangun-bangun jadi orang lain", { swap: true }],
      ["Peta digital mabuk, semua orang nyasar", { scatter: true }],
      [
        "Warisan tanah ketemu, suratnya ditulis di bungkus gorengan",
        { vacant: true },
      ],
      ["Dapat duduk di angkot tanpa memangku siapa-siapa", { station: true }],
      ["Emak nyuruh pulang, alasannya nyusul", { go: "Gaji Numpang Lewat" }],
      [
        "Rumah impian ketemu, cicilannya lunas di kehidupan berikutnya",
        { go: "5 Menit dari Tol" },
      ],
      ["Dompetmu ketukar, isinya disepakati bagi dua", { even: true }],
      ["Orang kaya salah transfer, gengsi minta balik", { rob: 100 }],
      ["Beli gorengan lima, dihitung tiga", { money: 25 }],
      ["Menang undian kulkas, pajaknya seharga dua kulkas", { money: -100 }],
      ["Tuyulmu resign dan minta pesangon", { money: -100 }],
      ["Jadi pembicara seharian, dibayar piagam", { skip: true }],
      [
        "Gajiku naik dua persen, harga telur sudah lari duluan",
        { money: -100 },
        1,
      ],
      [
        "Paket COD-ku datang: batu bata, ongkirnya dua kali",
        { money: -125 },
        1,
      ],
      ["Titip motor ke teman, baliknya jadi sepeda", { money: -150 }, 1],
      ["Parkir semenit, tukangnya muncul dari dalam tanah", { money: -50 }, 1],
      ["Mau bikin KTP, syaratnya fotokopi KTP", { jail: true }, 1],
      [
        "Kondangan empat kali sebulan, yang nikah mantanku semua",
        { each: -50 },
        1,
      ],
      ["Ditanya kapan nikah, padahal ini resepsiku", { skip: true }, 1],
      ["Temanku pinjam duit, sekarang dia yang marah", { alms: 100 }, 1],
      ["Tanahku kena jalur tol menuju tol yang lain", { seize: true }, 1],
      ["Pinjol menagihku lewat grup alumni TK", { wealth: 15 }, 1],
      ["Banjir lagi, ikan lele sudah punya nomor rumah", { quakeAll: true }, 1],
      ["Tetangga yang renovasi, rumahku yang roboh", { quake: true }, 1],
      ["Iuran tujuhbelasan, lombanya balap bayar iuran", { all: 50 }, 1],
      ["Trotoarnya habis, terpaksa jalan mundur", { back: 3 }, 1],
      ["Kartu saktiku kecuci bareng celana", { drop: true }, 1],
      [
        "Disuruh pasang pagar seragam, yang jual pagar Pak RT",
        { repair: 30 },
        1,
      ],
      [
        "Om di grup keluarga bilang investasinya pasti aman",
        { gamble: 250 },
        1,
      ],
      [
        "Katanya ngopi bentar, dompetku ikut diseduh",
        { go: "Kafe Kopi 85 Ribu" },
        1,
      ],
      [
        "Antre dua jam, ternyata ini antrean seblak",
        { go: "Loket Istirahat" },
        1,
      ],
      [
        "Curhat di medsos, netizen patungan, admin ambil separuh",
        { each: 25 },
        1,
      ],
    ],
    [
      ["Gaji dobel, bendaharanya lagi jatuh cinta", { salary: 2 }],
      [
        "Token bunyi se-kecamatan, semua pura-pura tidak dengar",
        { rent: 0, on: "util" },
      ],
      ["Mudik massal, tarif ikut perasaan sopir", { rent: 2, on: "station" }],
      ["Semua mantan nikah di hari yang sama", { rent: 2, on: [3] }],
      [
        "Jembatan diresmikan ketiga kalinya, tetap belum nyambung",
        { rent: 2, on: [5] },
      ],
      ["Akhir bulan, satu negara makan ngutang", { rent: 2, on: [0] }],
      ["Tanggal 1 Januari, semua mendadak mau kurus", { rent: 2, on: [6] }],
      ["Diskon semen, semennya sudah jadi batu", { build: 0.5 }],
      ["Bansos cair, isinya kalender", { pay: 25 }],
      ["Tarif napas naik, menguap kena dobel", { pay: -100 }],
    ],
  ),
  it: theme(
    {
      id: "it",
      name: "IT Daily",
      about:
        "Server bisa down dan berhenti menghasilkan. Perbaiki sendiri, atau lawan yang dapat hadiahnya.",
      unit: "cr",
      house: "server",
      landmark: "Region Utama",
    },
    lay(["Sprint Baru", "War Room", "WFH", "Prod Down"], "Tiket", [
      "0 Landing Page, 0 Form Kontak, U DNS, C, S CDN, 1 Service OTP, 1 Service Login, 1 Service Profil, X Lisensi Software",
      "S Load Balancer, 2 Search, 2 Notifikasi, C, 2 Chat, 3 Invoice, U CI/CD, 3 Keranjang, 3 Payment",
      "C, 4 Dashboard, 4 Data Pipeline, 4 Machine Learning, S Message Queue, 5 Monitoring, 5 Log Analytics, C, 5 Object Storage",
      "6 Cluster, U Backup, 6 Service Mesh, 6 Secret Vault, S API Gateway, C, 7 Data Center, X Tagihan Cloud, 7 Database Utama",
    ]),
    [
      ["Bug bounty cair", { money: 150 }],
      ["SSL expired, bayar lembur", { money: -50 }],
      ["Query tanpa index, tagihan melonjak", { money: -100 }],
      ["Semua pakai library buatanmu", { each: 25 }],
      ["Kalah taruhan estimasi, traktir kopi", { each: -25 }],
      ["Beli kripto pakai uang kantor", { gamble: 250 }],
      ["Deploy mulus", { go: "Sprint Baru" }],
      ["Dipanggil benerin Database Utama", { go: "Database Utama" }],
      ["Hotfix di Payment", { go: "Payment" }],
      ["Rollback besar", { back: 6 }],
      ["Deploy Jumat sore", { jail: true }],
      ["Traffic dialihkan ke node lain", { station: true }],
      ["CI lolos sekali coba", { again: true }],
      ["Region down, semua kena", { quakeAll: true }],
      ["Produkmu trending", { boost: true }],
      ["Dikasih akses admin", { action: true }],
      ["Laptop ketumpahan kopi", { drop: true }],
      ["Tagihan autoscaling", { repair: 30 }],
    ],
    [
      ["Server down, semua node offline", { rent: 0, on: "station" }],
      ["Flash sale 12.12", { rent: 2, on: [3] }],
      ["Kredit cloud gratis", { build: 0.5 }],
      ["Traffic lagi viral", { rent: 2, on: "station" }],
      ["Investor masuk", { pay: 100 }],
      ["Kebocoran data, semua kena denda", { pay: -75 }],
    ],
  ),
  corporate: theme(
    {
      id: "corporate",
      name: "Corporate",
      about:
        "Paling banyak potongan. Tiap 5 putaran ada KPI rahasia: lulus dapat bonus, gagal kena SP1.",
      unit: "poin",
      house: "staf",
      landmark: "Divisi Sendiri",
    },
    lay(
      ["Tanggal Gajian", "Rapat Tanpa Agenda", "Cuti Bersama", "Dipanggil HR"],
      "Memo",
      [
        "0 Pantry, X Iuran Koperasi, 0 Ruang Fotokopi, C, 1 Resepsionis, 1 Gudang ATK, C, 1 Pos Satpam, U Genset",
        "C, 2 Kubikel, 2 Meeting Room Kecil, S Lift Karyawan, 2 Ruang Training, 3 Tim Finance, 3 Tim Legal, C, 3 Tim HR",
        "4 Tim Marketing, 4 Tim Sales, X Denda Telat Absen, 4 Tim IT, C, 5 Ballroom, 5 Kantin, U Wi-Fi Kantor, 5 Perpustakaan",
        "C, 6 Ruang Supervisor, 6 Ruang Manajer, 6 Ruang GM, S Lift Direksi, C, 7 Ruang Direktur, X Potongan Gaji, 7 Lantai Paling Atas",
      ],
    ),
    [
      ["Bonus tahunan cair", { salary: true }],
      ["Reimburse tahun lalu disetujui", { money: 75 }],
      ["Laptop kantor hilang", { money: -100 }],
      ["Patungan kue ulang tahun bos", { all: 25 }],
      ["Kamu bendahara arisan kantor", { each: 25 }],
      ["Anggaran divisi lain dialihkan ke kamu", { rob: 100 }],
      ["Traktir anak magang", { alms: 75 }],
      ["Cuti disetujui", { go: "Cuti Bersama" }],
      ["Presentasi di depan direksi", { go: "Lantai Paling Atas" }],
      ["Dipindah kembali ke Kubikel", { go: "Kubikel" }],
      ["Revisi lagi, revisi lagi", { back: 4 }],
      ["Diundang rapat tanpa agenda", { jail: true }],
      ["Restrukturisasi, tukar meja", { swap: true }],
      ["Promosi jabatan", { boost: true }],
      ["Kenal dekat dengan orang HR", { action: true }],
      ["Salah kirim ke grup besar", { skip: true }],
      ["Audit internal, semua ruangan diperiksa", { repair: 30 }],
      ["Potongan PPh 21", { wealth: 10 }],
    ],
    [
      ["Kejar target akhir kuartal", { rent: 2, on: [4] }],
      ["Bonus tahunan, gaji dobel", { salary: 2 }],
      ["Lift rusak semua", { rent: 0, on: "station" }],
      ["Rekrutmen besar-besaran", { build: 0.5 }],
      ["Kunjungan komisaris", { rent: 2, on: [6, 7] }],
      ["Efisiensi anggaran", { pay: -75 }],
    ],
  ),
  kos: theme(
    {
      id: "kos",
      name: "Anak Kos",
      about:
        "Tanggal muda bangun murah, tanggal tua sewa kos naik. Lagi seret? Kasbon dulu.",
      unit: "rb",
      house: "kamar",
      landmark: "Kos Sultan",
    },
    lay(
      ["Kiriman Ortu", "Kekunci di Luar", "Libur Semester", "Lewat Jam Malam"],
      "Drama Kos",
      [
        "0 Burjo, C, 0 Warteg, U Token Listrik, 1 Fotokopian, 1 Rental Printer, C, 1 Jilid Skripsi, S Angkot Kampus",
        "2 Laundry Kiloan, 2 Jasa Setrika, C, 2 Cuci Sepatu, U Wi-Fi Kos, 3 Pecel Lele, 3 Ayam Geprek, C, 3 Seblak Prasmanan",
        "S Pangkalan Ojol, 4 Konter Kuota, 4 Barbershop, C, 4 Warung Madura, 5 Rental PS, X Uang Kebersihan, 5 Warnet, 5 Kedai Kopi",
        "C, 6 Kos Putra, 6 Kos Putri, U Galon Isi Ulang, 6 Kos Campur, C, S Motor Teman, 7 Kos Eksklusif, 7 Apartemen Studio",
      ],
    ),
    [
      ["Beasiswa cair", { money: 200 }],
      ["Ngajar les privat", { money: 100 }],
      ["Ibu kos nagih uang sewa", { money: -100 }],
      ["Kipas angin rusak, beli baru", { money: -50 }],
      ["Jualan camilan ke teman satu kos", { each: 25 }],
      ["Ulang tahunmu ketahuan, disuruh traktir", { each: -25 }],
      ["Patungan beli rice cooker", { all: 50 }],
      ["Minta makan ke teman yang baru gajian", { rob: 75 }],
      ["Teman belum dikirim uang, kamu talangi", { alms: 75 }],
      ["Paket kiriman dari rumah datang", { go: "Kiriman Ortu" }],
      ["Diajak nugas di Apartemen Studio", { go: "Apartemen Studio" }],
      ["Angkot penuh, tunggu yang berikutnya", { station: true }],
      ["Pulang lewat tengah malam", { jail: true }],
      ["Atap bocor, satu kamar kosong", { quake: true }],
      ["Musim mahasiswa baru, kamarmu rebutan", { boost: true }],
      ["Akrab sama penjaga kos", { action: true }],
      ["Tukar kamar sama teman", { swap: true }],
      ["Kiriman telat, puasa dulu", { skip: true }],
    ],
    [
      ["Awal bulan, kiriman dobel", { salary: 2 }],
      ["Token habis, satu kos gelap", { rent: 0, on: "util" }],
      ["Musim skripsi, printer antre", { rent: 2, on: [1] }],
      ["Mahasiswa baru cari kos", { rent: 2, on: [6, 7] }],
      ["Tukang langganan ibu kos lagi kosong", { build: 0.5 }],
      ["Uang kas kos ditagih", { pay: -75 }],
    ],
  ),
  jakarta: theme(
    {
      id: "jakarta",
      name: "Jalanan Jakarta",
      about:
        "Dari Tanah Abang sampai SCBD, naik MRT dan KRL. Banjir mematikan sewa dan bikin mogok di jalan.",
      unit: "jt",
      house: "lantai",
      landmark: "Pencakar Langit",
    },
    lay(
      ["Bundaran HI", "Pos Polisi", "Car Free Day", "Razia Ganjil Genap"],
      "Info Lalin",
      [
        "0 Tanah Abang, 0 Senen, C, S KRL Manggarai, X Parkir Liar, 1 Glodok, 1 Kota Tua, C, 1 Mangga Dua",
        "2 Jatinegara, C, 2 Cawang, 2 Tebet, U Gardu Listrik, 3 Grogol, S KRL Palmerah, 3 Slipi, 3 Cempaka Putih",
        "4 Fatmawati, S MRT Lebak Bulus, 4 Cipete, 4 Blok M, X Tol Dalam Kota, 5 Pluit, 5 Kelapa Gading, C, 5 Kemang",
        "6 Kuningan, U Pompa Air, 6 Menteng, 6 Senayan, S MRT Dukuh Atas, X Pajak Reklame, 7 Sudirman, C, 7 SCBD",
      ],
    ),
    [
      ["Menang tender gedung baru", { money: 150 }],
      ["Dapat doorprize di pameran", { money: 75 }],
      ["Mobil diderek", { money: -100 }],
      ["Parkir di mal seharian", { money: -50 }],
      ["Jual tiket konser ke teman-teman", { each: 25 }],
      ["Hujan deras, kamu yang bayar taksi", { each: -25 }],
      ["Foto-foto di Bundaran HI", { go: "Bundaran HI" }],
      ["Nongkrong di Blok M", { go: "Blok M" }],
      ["Meeting dadakan di SCBD", { go: "SCBD" }],
      ["Belanja grosir di Tanah Abang", { go: "Tanah Abang" }],
      ["Naik kereta biar tidak kena macet", { station: true }],
      ["Putar baliknya jauh banget", { back: 5 }],
      ["Nyelonong masuk jalur busway", { jail: true }],
      ["Lampu hijau terus", { again: true }],
      ["Lampu merah paling lama se-Jakarta", { skip: true }],
      ["Proyek galian, semua bangunan retak", { quakeAll: true }],
      ["Kawasanmu masuk berita", { boost: true }],
      ["PBB naik", { wealth: 10 }],
    ],
    [
      ["Banjir, Kemang sampai Pluit terendam", { rent: 0, on: [5] }],
      ["Jam pulang kantor, kereta penuh", { rent: 2, on: "station" }],
      ["Konser besar di Senayan", { rent: 2, on: [6] }],
      ["Tanah Abang diserbu pembeli", { rent: 2, on: [0] }],
      ["Izin bangunan dipermudah", { build: 0.5 }],
      ["Bantuan warga cair", { pay: 100 }],
    ],
  ),
  arcade: theme(
    {
      id: "arcade",
      name: "Arcade",
      family: "Map Hidup",
      mode: "Arcade: main game di papan",
      live: "arcade",
      about:
        "Ada kotak mesin game. Menang dapat tiket untuk ditukar hadiah, dan mesinnya pindah tempat.",
      unit: "koin",
      house: "mesin",
      landmark: "Game Center",
    },
    lay(
      ["Insert Coin", "Ruang Satpam", "Food Court", "Ketahuan Curang"],
      "Gacha",
      [
        "0 Capit Boneka, M Stop Neon, 0 Dorong Koin, C, S Kereta Mini Timur, 1 Bom Bom Car, 1 Komidi Putar, 1 Ontang Anting, G Perosotan Kilat",
        "2 Air Hockey, M Refleks Kilat, 2 Basket Koin, 2 Lempar Gelang, T Pintu Teleport, 3 Dance Pad, 3 Drum Ajaib, U Genset Arcade, 3 Karaoke Box",
        "4 Balap Simulator, M Ingat Lampu, 4 Tembak Zombie, 4 Ruang VR, C, 5 Rumah Hantu, X Ganti Kartu, 5 Bioskop 9D, 5 Sepatu Roda",
        "6 Kora-Kora, M Stop Turbo, 6 Kincir Ria, S Kereta Mini Barat, 6 Halilintar, C, 7 Claw Raksasa, G Lorong Staf, 7 Panggung Jackpot",
      ],
    ),
    [
      ["Jackpot! Mesin koin memuntahkan isinya", { money: 150 }],
      ["Nemu kartu main di lantai, saldonya masih ada", { money: 75 }],
      ["Rekor tertinggi baru, hadiahnya tiket", { tickets: 3 }],
      ["Tiket nyangkut di mesin, kamu tarik semua", { tickets: 2 }],
      ["Boneka hasil capit laku dijual", { money: 100 }],
      ["Adik minta koin terus", { money: -75 }],
      ["Kartu main kamu demagnet", { money: -100 }],
      ["Kalah taruhan air hockey", { each: -25 }],
      ["Jadi penonton bayaran turnamen", { salary: true }],
      ["Traktiran kemenanganmu dibayar teman", { each: 25 }],
      ["Dapat gelang VIP, boleh ke mana saja", { tour: true }],
      ["Kebablasan naik kereta mini", { station: true }],
      ["Lampu mati, mundur cari pintu keluar", { back: 4 }],
      ["Ketahuan menggoyang mesin capit", { jail: true }],
      ["Kombo tanpa putus, jalan lagi", { again: true }],
      ["Antre foto box kelamaan", { skip: true }],
      ["Penjaga arcade jadi temanmu", { action: true }],
      ["Wahanamu viral, antreannya panjang", { boost: true }],
    ],
    [
      ["Malam minggu, arcade penuh", { pay: 75 }],
      ["Listrik jeglek, semua wahana antre ulang", { pay: -75 }],
      ["Promo mesin baru", { build: 0.5 }],
      ["Kereta wisata gratis", { rent: 0, on: "station" }],
      ["Gaji karyawan arcade cair dobel", { salary: 2 }],
      ["Turnamen wahana air", { rent: 2, on: [2] }],
    ],
  ),
  gunung: theme(
    {
      id: "gunung",
      name: "Pulau Gunung Api",
      family: "Map Hidup",
      mode: "Gunung Api: petak ditelan lava",
      live: "gunung",
      about:
        "Lava menelan petak beberapa putaran sekali, lalu jadi tanah baru yang lebih mahal. Awas yang diberi tanda.",
      unit: "emas",
      house: "pondok",
      landmark: "Benteng Batu",
    },
    lay(
      ["Dermaga", "Gua Karantina", "Pantai Aman", "Disapu Ombak"],
      "Ramalan",
      [
        "0 Desa Nelayan, C, 0 Kebun Kelapa, S Perahu Utara, 1 Ladang Cengkeh, X Sesajen Gunung, 1 Sawah Teras, C, 1 Pasar Pulau",
        "2 Air Panas, G Terowongan Lava, 2 Kebun Kopi, 2 Hutan Bambu, S Perahu Timur, 3 Lereng Belerang, 3 Tambang Obsidian, U Turbin Uap, 3 Pos Pengamat",
        "4 Danau Kawah, T Balon Udara, 4 Air Terjun, 4 Lembah Kabut, S Perahu Selatan, 5 Kampung Lereng, G Jembatan Gantung, 5 Kuil Tua, 5 Menara Suar",
        "6 Teluk Mutiara, C, 6 Pantai Pasir Hitam, S Perahu Barat, 6 Resor Karang, T Capung Raksasa, 7 Puncak Api, C, 7 Istana Kawah",
      ],
    ),
    [
      ["Abu vulkanik bikin panen melimpah", { money: 150 }],
      ["Nemu batu mulia di bekas lava", { money: 100 }],
      ["Jadi pemandu turis pendaki", { money: 75 }],
      ["Atap roboh keberatan abu", { money: -75 }],
      ["Beli masker untuk sekampung", { money: -50 }],
      ["Perahu bocor di tengah teluk", { money: -100 }],
      ["Warga patungan untuk posmu", { each: 25 }],
      ["Kamu traktir ikan bakar", { each: -25 }],
      ["Sirene berbunyi, lari ke dermaga", { go: "Dermaga" }],
      ["Ikut perahu yang lewat", { station: true }],
      ["Gunungnya batuk. Peringatan baru keluar", { erupt: true }],
      ["Tanah berguncang keras", { quakeAll: true }],
      ["Dapat tumpangan capung raksasa", { tour: true }],
      ["Jalan setapak tertutup, mundur", { back: 3 }],
      ["Masuk zona larangan", { jail: true }],
      ["Angin laut mendorongmu", { again: true }],
      ["Dukun gunung membisikkan rahasia", { action: true }],
      ["Pemandanganmu jadi buruan turis", { boost: true }],
    ],
    [
      ["Musim panen di lereng", { rent: 2, on: [0, 1] }],
      ["Wisata kawah lagi ramai", { rent: 2, on: [6, 7] }],
      ["Batu apung murah, bangun hemat", { build: 0.5 }],
      ["Ombak besar, perahu libur", { rent: 0, on: "station" }],
      ["Kapal bantuan merapat", { pay: 100 }],
      ["Iuran tanggul lava", { pay: -75 }],
    ],
  ),
  dungeon: theme(
    {
      id: "dungeon",
      name: "Dungeon",
      family: "Map Hidup",
      mode: "Dungeon: keroyok naga 2000 HP",
      live: "dungeon",
      about:
        "Naga di tengah papan dikeroyok bareng lewat empat petak serangan. Pukulan terakhir langsung menang; kalau naganya masih hidup di akhir, yang paling kaya menang.",
      unit: "gold",
      house: "menara",
      landmark: "Kastil",
    },
    lay(
      ["Gerbang Dungeon", "Sel Bawah Tanah", "Api Unggun", "Lubang Jebakan"],
      "Gulungan",
      [
        "0 Gudang Jamur, P Kelelawar Raksasa, 0 Sarang Tikus, B Balista Tua, 1 Ruang Tulang, S Lift Tambang Satu, 1 Kolam Lendir, C, 1 Barak Kosong",
        "2 Tambang Kristal, B Altar Sihir, 2 Gua Gema, 2 Sumur Tua, H Peti Lumut, 3 Bengkel Kurcaci, 3 Perpustakaan Sihir, U Kincir Bawah Air, 3 Kebun Bercahaya",
        "4 Taman Cahaya, B Tebing Curam, 4 Danau Bawah Tanah, 4 Aula Pilar, W Pandai Besi, 5 Arena Kuno, X Pajak Goblin, 5 Penjara Lama, 5 Ruang Lonceng",
        "6 Makam Raja, J Lantai Licin, 6 Ruang Harta, S Lift Tambang Dua, 6 Menara Terbalik, B Titik Lemah, 7 Perbendaharaan, C, 7 Jantung Gunung",
      ],
    ),
    [
      ["Nemu kantong gold di balik batu", { money: 100 }],
      ["Jual taring monster", { money: 150 }],
      ["Pedagang memberimu perisai tua", { buff: "perisai" }],
      ["Tas robek, gold berceceran", { money: -100 }],
      ["Bayar tabib setelah digigit", { money: -75 }],
      ["Obor habis, beli dari teman", { money: -50 }],
      ["Kamu jadi ketua regu, semua setor", { each: 25 }],
      ["Kalah taruhan panco dengan kurcaci", { each: -25 }],
      ["Peta kuno menunjukkan jalan pulang", { go: "Gerbang Dungeon" }],
      ["Terseret arus ke lift terdekat", { station: true }],
      ["Genderang perang memanggilmu maju", { hunt: true }],
      ["Kristal penerang membuka lorong", { reveal: 3 }],
      ["Roh leluhur memberkati pedangmu", { buff: "kuat" }],
      ["Lantai runtuh, mundur", { back: 4 }],
      ["Membangunkan penjaga sel", { jail: true }],
      ["Minum ramuan tenaga", { again: true }],
      ["Menemukan gulungan mantra", { action: true }],
      ["Ruanganmu jadi tempat mengungsi", { boost: true }],
    ],
    [
      ["Musim panen jamur", { rent: 2, on: [0] }],
      ["Demam kristal", { rent: 2, on: [2, 3] }],
      ["Kurcaci banting harga", { build: 0.5 }],
      ["Lift macet semua", { rent: 0, on: "station" }],
      ["Raja membagi upeti", { pay: 100 }],
      ["Pajak penjaga gerbang", { pay: -75 }],
    ],
  ),
  bajak: theme(
    {
      id: "bajak",
      name: "Bajak Laut",
      family: "Map Hidup",
      mode: "Bajak Laut: rampok dan harta karun",
      live: "bajak",
      about:
        "Menyalip kapal lawan berarti merampoknya. Ada harta karun yang makin gemuk sampai ada yang berhenti tepat di tanda X.",
      unit: "koin",
      house: "meriam",
      landmark: "Benteng Bajak",
    },
    lay(
      ["Kapal Induk", "Sel Angkatan Laut", "Pulau Rum", "Dikejar Armada"],
      "Botol Pesan",
      [
        "0 Gubuk Pancing, S Dermaga Utara, C, 0 Pos Lentera, 1 Pasar Gelap, X Upeti Gubernur, 1 Kedai Rum, U Sumur Tawar, 1 Bengkel Layar",
        "2 Teluk Hiu, C, 2 Karang Tajam, S Dermaga Timur, 2 Laguna Biru, 3 Gua Tengkorak, C, 3 Rawa Buaya, 3 Bangkai Kapal",
        "4 Pulau Kelapa, 4 Selat Kabut, S Dermaga Selatan, C, 4 Tanjung Badai, 5 Kota Pelabuhan, U Gudang Mesiu, 5 Benteng Lama, 5 Rumah Lelang",
        "C, 6 Pulau Emas, 6 Pulau Mutiara, X Sogokan Kapten, 6 Pulau Rempah, S Dermaga Barat, 7 Istana Gubernur, C, 7 Takhta Raja Laut",
      ],
    ),
    [
      ["Temukan dompet pelaut mabuk", { money: 100 }],
      ["Jual peta palsu ke turis", { money: 150 }],
      ["Burung beomu jago menagih utang", { money: 75 }],
      ["Lambung kapal bocor", { money: -100 }],
      ["Awak minta naik gaji", { money: -75 }],
      ["Semua setor ke sang kapten", { each: 40 }],
      ["Kalah main dadu di geladak", { each: -30 }],
      ["Peta harta di tanganmu ternyata asli", { treasure: true }],
      ["Angin buritan kencang", { again: true }],
      ["Mabuk laut seharian", { skip: true }],
      ["Tertangkap patroli", { jail: true }],
      ["Terseret ke dermaga terdekat", { station: true }],
      ["Rompi pelampungmu hanyut", { drop: true }],
      ["Ombak memutar haluan", { back: 5 }],
      ["Rampok orang paling kaya di laut", { rob: 150 }],
      ["Meriam macet, meledak sendiri", { quake: true }],
      ["Namamu ditakuti tujuh lautan", { boost: true }],
      ["Bertukar kapal di tengah kabut", { swap: true }],
    ],
    [
      ["Musim badai, dermaga tutup", { rent: 0, on: "station" }],
      ["Demam rum di kota", { rent: 2, on: [0, 1] }],
      ["Armada dagang lewat", { pay: 100 }],
      ["Pajak gubernur baru", { pay: -75 }],
      ["Kayu kapal murah", { build: 0.5 }],
      ["Perburuan mutiara", { rent: 2, on: [6] }],
    ],
  ),
  zombie: theme(
    {
      id: "zombie",
      name: "Kota Zombie",
      family: "Map Hidup",
      mode: "Kota Zombie: wabah menular",
      live: "zombie",
      about:
        "Wabah menyebar antar lahan dan mematikan sewanya. Kalau tergigit, lahan berikutnya yang kamu injak ikut tertular.",
      unit: "kaleng",
      house: "barikade",
      landmark: "Bunker",
    },
    lay(
      ["Pos Vaksin", "Ruang Isolasi", "Atap Aman", "Diseret Petugas"],
      "Siaran Darurat",
      [
        "0 Warung Jebol, C, 0 Halte Sepi, 1 Toko Obat, S Ambulans Satu, 1 Apotek Tua, C, 1 Klinik Gelap, X Jatah Ronda",
        "2 Sekolah Kosong, U Genset Warga, 2 Perpus Berdebu, 2 Kantor Pos, S Ambulans Dua, C, 3 Mal Terkunci, 3 Bioskop Mati, 3 Food Court Busuk",
        "4 Pabrik Kaleng, 4 Gudang Beras, C, 4 Pasar Induk, S Ambulans Tiga, 5 Kantor Polisi, 5 Pemadam, U Tandon Air, 5 Balai Kota",
        "6 Rumah Sakit, 6 Laboratorium, X Iuran Peluru, 6 Stasiun TV, C, S Ambulans Empat, 7 Bandara Darurat, C, 7 Kapal Evakuasi",
      ],
    ),
    [
      ["Nemu gudang mi instan", { money: 150 }],
      ["Barter baterai untung besar", { money: 100 }],
      ["Upah ronda malam", { money: 75 }],
      ["Persediaan dimakan tikus", { money: -75 }],
      ["Beli perban harga gila", { money: -100 }],
      ["Tetangga patungan minta dijaga", { each: 25 }],
      ["Kamu yang masak untuk semua", { each: -25 }],
      ["Digigit kucing yang mencurigakan", { bite: true }],
      ["Dapat suntikan vaksin gratis", { vaccine: true }],
      ["Lari ke pos vaksin", { go: "Pos Vaksin" }],
      ["Sirene karantina", { jail: true }],
      ["Numpang ambulans lewat", { station: true }],
      ["Jalan buntu, putar balik", { back: 4 }],
      ["Adrenalin memuncak", { again: true }],
      ["Pingsan kelelahan", { skip: true }],
      ["Gerombolan merobohkan pagar", { quakeAll: true }],
      ["Radio rahasia memberi info", { action: true }],
      ["Gudangmu jadi rebutan", { boost: true }],
    ],
    [
      ["Bantuan udara turun", { pay: 100 }],
      ["Listrik padam total", { rent: 0, on: "util" }],
      ["Pengungsi butuh tempat", { rent: 2, on: [4, 5] }],
      ["Semen sisa proyek", { build: 0.5 }],
      ["Pungutan milisi", { pay: -75 }],
      ["Antrean obat", { rent: 2, on: [1] }],
    ],
  ),
  orbit: theme(
    {
      id: "orbit",
      name: "Stasiun Luar Angkasa",
      family: "Map Hidup",
      mode: "Luar Angkasa: papan berputar",
      live: "orbit",
      about:
        "Tiap 2 putaran semua petak bergeser 3 langkah di bawah kaki pion, maju atau mundur. Arahnya diumumkan duluan.",
      unit: "kredit",
      house: "modul",
      landmark: "Koloni",
    },
    lay(
      ["Dok Utama", "Ruang Karantina", "Kubah Taman", "Alarm Merah"],
      "Transmisi",
      [
        "0 Gudang Kargo, C, 0 Ruang Loker, U Panel Surya, 1 Kantin Hampa, S Pesawat Alfa, 1 Ruang Tidur, 1 Gym Magnetik, X Sewa Oksigen",
        "C, 2 Kebun Hidroponik, 2 Lab Mikroba, S Pesawat Beta, 2 Klinik Orbit, 3 Anjungan Kaca, 3 Ruang Server, C, 3 Bengkel Robot",
        "4 Tambang Asteroid, C, 4 Kilang Es, 4 Pabrik Alloy, S Pesawat Gama, U Daur Air, 5 Kasino Nol-G, 5 Hotel Bulan, 5 Museum Bumi",
        "6 Reaktor Fusi, 6 Radar Jauh, C, 6 Hanggar Induk, X Denda Puing, S Pesawat Delta, 7 Menara Komando, C, 7 Suite Laksamana",
      ],
    ),
    [
      ["Kontrak satelit cair", { money: 150 }],
      ["Jual batu bulan", { money: 100 }],
      ["Tunjangan gravitasi nol", { money: 75 }],
      ["Helm retak, beli baru", { money: -75 }],
      ["Tagihan oksigen membengkak", { money: -150 }],
      ["Kru iuran buat ulang tahunmu", { each: 35 }],
      ["Traktir kru makan tabung", { each: -20 }],
      ["Gaji transfer antar planet", { salary: true }],
      ["Pendorong roket menyala", { again: true }],
      ["Mabuk antariksa", { skip: true }],
      ["Dikira alien, diamankan", { jail: true }],
      ["Ditarik sinar ke pesawat terdekat", { station: true }],
      ["Salah tekan tombol mundur", { back: 2 }],
      ["Kapsulmu nyasar ke dok", { go: "Dok Utama" }],
      ["Sinyal dari peradaban lain", { action: true }],
      ["Hujan meteor kecil", { quake: true }],
      ["Sektormu jadi pusat riset", { boost: true }],
      ["Teleportasi error, tukar badan", { swap: true }],
    ],
    [
      ["Badai matahari", { rent: 0, on: "station" }],
      ["Demam tambang asteroid", { rent: 2, on: [4] }],
      ["Printer 3D diskon", { build: 0.5 }],
      ["Dana riset turun", { pay: 100 }],
      ["Perbaikan lambung bersama", { pay: -75 }],
      ["Turis bulan datang", { rent: 2, on: [5] }],
    ],
  ),
};

/** Tujuan jalan pintas di petak i: kira-kira sepertiga papan di depannya, bukan jalan pintas lain dan bukan petak masuk penjara */
export function gateTo(board: Tile[], i: number) {
  for (let k = 13; ; k++) {
    const at = (i + k) % SIZE;
    if (board[at].t !== "gate" && board[at].t !== "gotojail") return at;
  }
}
/** Di Dungeon, pojok dan petak serangan selalu kelihatan */
export const hidden0 = (t: Theme) =>
  t.live === "dungeon"
    ? t.board.flatMap((x, i) => (i % 10 && x.t !== "boss" ? [i] : []))
    : [];
/** Petak yang berubah dari papan aslinya: nomor petak → isi dan namanya sekarang */
export type Cells = Record<number, { t: Tile; name: string }>;
/** Papan seperti yang terlihat pemain: yang belum diinjak tertutup, lalu ditimpa perubahan dari server */
export function liveTheme(t: Theme, cells: Cells = {}): Theme {
  if (!t.live) return t;
  const fog = new Set(hidden0(t));
  return {
    ...t,
    board: t.board.map(
      (x, i): Tile => cells[i]?.t ?? (fog.has(i) ? { t: "fog" } : x),
    ),
    tiles: t.tiles.map((x, i) => cells[i]?.name ?? (fog.has(i) ? "???" : x)),
  };
}

/** Mini game: nilai 0 sampai 3, hadiahnya uang dan tiket */
export const MINI = {
  names: ["Stop Jarum", "Refleks", "Ingat Lampu"],
  money: [20, 50, 100, 150],
  tickets: [0, 1, 2, 3],
};
export type PrizeId = "kartu" | "bangun" | "lahan";
export const PRIZES: Record<
  PrizeId,
  { name: string; cost: number; about: string }
> = {
  kartu: { name: "Kartu aksi", cost: 3, about: "Dapat satu kartu aksi acak." },
  bangun: {
    name: "Bangun gratis",
    cost: 5,
    about: "Naikkan satu tingkat di petakmu yang mana saja.",
  },
  lahan: {
    name: "Lahan gratis",
    cost: 8,
    about: "Ambil satu lahan yang belum ada pemiliknya.",
  },
};
/** Rampasan saat menyalip di Bajak Laut, isi awal dan pertambahan harta karun, dan denda tergigit */
export const RAID = 60,
  LOOT = 100,
  LOOT_GROW = 50,
  BITE_FEE = 50;
/** Harga barang di toko dungeon, dan ongkos pergi dari petak keliling */
export const SHOP_PRICE = 150,
  TOUR_FEE = 100,
  LAVA_FEE = 75;

/** Kekayaan awal mode Kilat, mengikuti modal temanya */
export const kilatWorth = (t: Theme) => KILAT.worth + t.start - START_CASH;
/** "2 rumah", "Landmark", atau "tanah" */
export const levelName = (t: Theme, level: number) =>
  level === LANDMARK ? t.landmark : level ? `${level} ${t.house}` : "tanah";
/** Nama semua petak jenis itu di tema ini */
export const named = (t: Theme, kind: Tile["t"]) =>
  t.tiles.filter((_, i) => t.board[i].t === kind);

/** Efek kartu pasif dalam kata-kata, untuk panduan */
export function effectText(fx: Effect, t: Theme): string {
  if ("money" in fx)
    return fx.money > 0 ? `Dapat ${fx.money}` : `Bayar ${-fx.money}`;
  if ("each" in fx)
    return fx.each > 0
      ? `Dapat ${fx.each} dari tiap pemain`
      : `Bayar ${-fx.each} ke tiap pemain`;
  if ("to" in fx)
    return fx.to === 0
      ? `Maju ke ${t.tiles[0]}, dapat ${t.salary}, dan boleh bangun satu tingkat`
      : fx.to === FREE
        ? `Maju ke ${t.tiles[FREE]}, ambil semua uang kas`
        : `Maju ke ${t.tiles[fx.to]}`;
  if ("back" in fx) return `Mundur ${fx.back} petak`;
  if ("jail" in fx) return `Masuk ${t.tiles[JAIL]}, giliran pindah`;
  if ("repair" in fx)
    return `Bayar ${fx.repair} untuk tiap petak dan tiap ${t.house}mu`;
  if ("wealth" in fx) return `Bayar ${fx.wealth}% dari total kekayaanmu`;
  if ("salary" in fx) return `Dapat ${t.salary}`;
  if ("station" in fx)
    return `Maju ke yang terdekat di depanmu: ${named(t, "station").join(", ")}`;
  if ("quake" in fx)
    return `Satu ${t.house} di petakmu yang paling mahal hilang. ${t.landmark} aman`;
  if ("quakeAll" in fx)
    return `Semua pemain kehilangan satu ${t.house} di petak termahalnya. ${t.landmark} aman`;
  if ("all" in fx) return `Semua pemain bayar ${fx.all} ke kas`;
  if ("gamble" in fx)
    return `Untung-untungan: dapat ${fx.gamble} atau bayar ${fx.gamble}`;
  if ("rob" in fx)
    return `Ambil ${fx.rob} dari lawan yang uangnya paling banyak`;
  if ("alms" in fx)
    return `Beri ${fx.alms} ke lawan yang uangnya paling sedikit`;
  if ("again" in fx) return "Jalan sekali lagi";
  if ("skip" in fx) return "Giliranmu berikutnya dilewati";
  if ("swap" in fx)
    return "Tukar tempat dengan satu pemain acak yang tidak tertahan";
  if ("vacant" in fx)
    return "Maju ke lahan kosong terdekat, boleh langsung dibeli";
  if ("boost" in fx)
    return "Semua sewa petakmu dobel sampai giliranmu berikutnya";
  if ("action" in fx) return "Dapat satu kartu aksi";
  if ("freeze" in fx) return "Giliran berikutnya semua lawan dilewati";
  if ("scatter" in fx)
    return "Semua pemain yang tidak tertahan pindah ke petak acak, tanpa bayar apa-apa";
  if ("even" in fx)
    return "Uang tunaimu dan uang satu pemain acak digabung, lalu dibagi rata";
  if ("seize" in fx)
    return "Petakmu yang termurah dan belum dibangun jadi kosong lagi, diganti setengah harganya";
  if ("treasure" in fx) return "Langsung berlayar ke harta karun";
  if ("bite" in fx)
    return "Kamu tergigit: demam tiap giliran, dan lahan berikutnya yang kamu injak tertular";
  if ("vaccine" in fx) return "Gigitanmu sembuh, dan dapat 50";
  if ("tickets" in fx) return `Dapat ${fx.tickets} tiket`;
  if ("tour" in fx) return "Giliran berikutnya boleh pergi ke petak mana saja";
  if ("erupt" in fx) return "Dua petak lagi diberi tanda lava";
  if ("hunt" in fx) return "Maju ke petak serangan terdekat dan lawan naganya";
  if ("buff" in fx)
    return `Dapat ${BUFFS[fx.buff].name}: ${BUFFS[fx.buff].about.toLowerCase().replace(/\.$/, "")}`;
  if ("reveal" in fx) return `${fx.reveal} petak tertutup terbuka`;
  return "Kartu aksi yang kamu simpan hilang";
}
/** Kabar baik, buruk, atau belum tentu; untuk warna kartunya */
export function moodOf(fx: Effect): "good" | "bad" | "maybe" {
  if ("money" in fx) return fx.money > 0 ? "good" : "bad";
  if ("each" in fx) return fx.each > 0 ? "good" : "bad";
  if (
    "salary" in fx ||
    "rob" in fx ||
    "treasure" in fx ||
    "vaccine" in fx ||
    "tickets" in fx ||
    "tour" in fx ||
    "hunt" in fx ||
    "buff" in fx ||
    "reveal" in fx ||
    "again" in fx ||
    "boost" in fx ||
    "action" in fx ||
    "vacant" in fx ||
    "freeze" in fx
  )
    return "good";
  if ("to" in fx) return fx.to === 0 || fx.to === FREE ? "good" : "maybe";
  return "gamble" in fx ||
    "swap" in fx ||
    "station" in fx ||
    "back" in fx ||
    "scatter" in fx ||
    "even" in fx
    ? "maybe"
    : "bad";
}
/** Pengali sewa petak i selama kejadian itu berlaku */
export function newsRent(t: Theme, fx: NewsFx | null | undefined, i: number) {
  if (!fx || !("rent" in fx)) return 1;
  const tile = t.board[i];
  return (
    Array.isArray(fx.on)
      ? tile.t === "prop" && fx.on.includes(tile.group)
      : tile.t === fx.on
  )
    ? fx.rent
    : 1;
}
export const newsBuild = (fx: NewsFx | null | undefined) =>
  fx && "build" in fx ? fx.build : 1;
/** Efek kejadian dalam kata-kata */
export function newsText(fx: NewsFx, t: Theme): string {
  if ("rent" in fx) {
    const on = fx.on,
      where = (
        Array.isArray(on)
          ? t.tiles.filter((_, i) => {
              const x = t.board[i];
              return x.t === "prop" && on.includes(x.group);
            })
          : named(t, on)
      ).join(", ");
    return fx.rent ? `Sewa ${fx.rent}x di ${where}` : `Gratis sewa di ${where}`;
  }
  if ("build" in fx) return "Biaya membangun setengah harga";
  if ("salary" in fx)
    return `Gaji lewat ${t.tiles[0]} jadi ${t.salary * fx.salary}`;
  return fx.pay > 0
    ? `Semua pemain dapat ${fx.pay}`
    : `Semua pemain bayar ${-fx.pay} ke kas`;
}
export const newsGood = (fx: NewsFx) =>
  "pay" in fx ? fx.pay > 0 : !("rent" in fx) || fx.rent > 0;
