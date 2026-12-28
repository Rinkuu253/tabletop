// Isi dek Kartu Bom, dipakai server dan client. Nama, tema, dan teksnya karangan sendiri; jangan menyalin dari game lain.
export type BomKind =
  | "bom"
  | "gunting"
  | "retur"
  | "cuti"
  | "oper"
  | "sinar"
  | "oleng"
  | "jatah"
  | "belakang"
  | "hidung"
  | "balik"
  | "rapi"
  | "tukar"
  /* barang nyasar, baru berguna kalau kembar */
  | "sandal"
  | "panci"
  | "bebek"
  | "kipas"
  | "kaktus";

export const BOM_CARDS: Record<
  BomKind,
  {
    name: string;
    /** lembar di dek, sebelum dipotong menurut jumlah pemain */ n: number;
    about: string;
  }
> = {
  bom: {
    name: "Paket Bom",
    n: 0,
    about:
      "Terbuka tanpa Gunting Kabel di tangan? Kamu meledak dan keluar dari ronde.",
  },
  gunting: {
    name: "Gunting Kabel",
    n: 0,
    about:
      "Menjinakkan bom, dipakai saat bomnya terbuka. Setelah itu kamu menyelipkan bomnya lagi ke tumpukan, diam-diam.",
  },
  retur: {
    name: "Retur",
    n: 5,
    about:
      "Batalkan kartu yang baru dimainkan siapa pun, kapan saja sebelum efeknya jalan. Retur juga bisa diretur.",
  },
  cuti: {
    name: "Cuti Mendadak",
    n: 4,
    about: "Giliran selesai tanpa membuka paket.",
  },
  oper: {
    name: "Oper Shift",
    n: 4,
    about:
      "Giliranmu selesai tanpa membuka paket, dan pemain berikutnya jalan 2 giliran. Bisa dioper lagi, jumlahnya bertambah.",
  },
  sinar: {
    name: "Sinar X",
    n: 5,
    about: "Intip 3 paket teratas. Cuma kamu yang lihat.",
  },
  oleng: {
    name: "Forklift Oleng",
    n: 4,
    about: "Tumpukan paket ambruk dan terkocok ulang.",
  },
  jatah: {
    name: "Minta Jatah",
    n: 4,
    about:
      "Pilih satu lawan. Dia harus memberimu satu kartu, dia yang memilih kartunya.",
  },
  belakang: {
    name: "Pintu Belakang",
    n: 3,
    about: "Buka paket paling bawah, bukan yang paling atas.",
  },
  hidung: {
    name: "Tunjuk Hidung",
    n: 3,
    about:
      "Kamu tidak membuka paket, dan lawan yang kamu tunjuk langsung jalan 2 giliran. Menumpuk seperti Oper Shift.",
  },
  balik: {
    name: "Putar Balik",
    n: 3,
    about: "Giliran selesai tanpa membuka paket, dan arah giliran berbalik.",
  },
  rapi: {
    name: "Rapikan Rak",
    n: 3,
    about: "Lihat 3 paket teratas, lalu susun ulang sesukamu.",
  },
  tukar: {
    name: "Tukar Loker",
    n: 2,
    about: "Tukar semua kartu di tanganmu dengan punya satu lawan.",
  },
  sandal: { name: "Sandal Sebelah", n: 4, about: "Barang nyasar." },
  panci: { name: "Panci Penyok", n: 4, about: "Barang nyasar." },
  bebek: { name: "Bebek Karet", n: 4, about: "Barang nyasar." },
  kipas: { name: "Kipas Angin", n: 4, about: "Barang nyasar." },
  kaktus: { name: "Kaktus Plastik", n: 4, about: "Barang nyasar." },
};
export const BOM_KINDS = Object.keys(BOM_CARDS) as BomKind[];
export const ITEMS: BomKind[] = ["sandal", "panci", "bebek", "kipas", "kaktus"];
export const isItem = (k: BomKind) => ITEMS.includes(k);
/** Kartu awal selain satu Gunting Kabel, dan banyaknya paket yang diintip Sinar X */
export const DEAL = 5,
  PEEK = 3;
export const PAIR_ABOUT =
  "2 kembar: curi satu kartu acak dari lawan. 3 kembar: sebut satu kartu, dan kalau lawan punya, kartunya jadi milikmu.";

/** Kartu yang minta sasaran saat dimainkan sendirian */
export const AIMED: BomKind[] = ["jatah", "hidung", "tukar"];

// Kejadian: datang sendiri tiap beberapa paket dibuka, urutannya acak
export type BomEventId =
  "gempa" | "susulan" | "thr" | "razia" | "lampu" | "kunci" | "arus";
export const BOM_EVENTS: Record<BomEventId, { name: string; about: string }> = {
  gempa: {
    name: "Gempa Gudang",
    about: "Semua paket jatuh dan terkocok ulang. Catatan intipan hangus.",
  },
  susulan: {
    name: "Kiriman Susulan",
    about: "Satu bom baru datang dan terselip entah di mana.",
  },
  thr: { name: "THR Cair", about: "Semua yang masih main dapat satu kartu." },
  razia: {
    name: "Razia Mandor",
    about:
      "Semua yang masih main kehilangan satu kartu acak. Gunting Kabel tidak disita.",
  },
  lampu: {
    name: "Mati Lampu",
    about:
      "Peluang bom tidak kelihatan selama satu putaran, dan catatan intipan hangus.",
  },
  kunci: {
    name: "Gerbang Retur Ditutup",
    about: "Retur tidak bisa dipakai selama satu putaran.",
  },
  arus: { name: "Ban Berjalan Mundur", about: "Arah giliran berbalik." },
};
export const EVENT_IDS = Object.keys(BOM_EVENTS) as BomEventId[];
/** Mode "normal" dan "kilat" memakai kejadian; akhiran "-polos" mematikannya */
export const sizeOf = (mode: string) => mode.split("-")[0];
export const hasEvents = (mode: string) => !mode.endsWith("-polos");

/** Isi tumpukan setelah kartu dibagikan */
export const pileOf = (players: number, mode: string) =>
  sizeOf(mode) === "kilat"
    ? { cards: 4 + 2 * players, bombs: players, spare: 1 }
    : {
        cards: 10 + 4 * players,
        bombs: players - 1,
        spare: players > 3 ? 2 : 1,
      };
