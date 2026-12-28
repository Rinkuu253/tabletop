// Isi Menara Kartu: kombinasi, bahan, kartu sakti, alat, izin, dek, badai, dan cuaca.
// Nama, teks, dan angkanya karangan sendiri. Hitungannya ada di rules.ts.
export type Suit = 0 | 1 | 2 | 3;
export const SUIT_NAME = ["Sekop", "Hati", "Keriting", "Wajik"] as const;
export const rankName = (r: number) => (r <= 10 ? String(r) : "JQKA"[r - 11]);
/** Poin dasar kartu: J 11, Q 12, K 13, As 15 */
export const worth = (r: number) => (r === 14 ? 15 : r);

export type Mat = "beton" | "baja" | "kaca" | "emas" | "karet" | "akar";
export const MATS: Record<Mat, { name: string; about: string }> = {
  beton: { name: "Beton", about: "+45 poin saat dihitung" },
  baja: { name: "Baja", about: "+5 kali saat dihitung" },
  kaca: {
    name: "Kaca",
    about: "kali dikali 1,5 saat dihitung, tapi 1 dari 5 pecah sesudahnya",
  },
  emas: { name: "Emas", about: "+2 koin saat dihitung" },
  karet: { name: "Karet", about: "dianggap punya keempat lambang" },
  akar: {
    name: "Akar",
    about: "+6 kali selama tetap di tangan, tidak ikut disusun",
  },
};

/** Urutan ini juga urutan besar kecilnya untuk aturan kokoh */
export const COMBOS = [
  {
    name: "Kartu Tinggi",
    poin: 10,
    kali: 1,
    up: [15, 1],
    need: "Kartu apa saja, yang dihitung cuma yang tertinggi",
  },
  { name: "Pair", poin: 20, kali: 2, up: [20, 1], need: "2 angka sama" },
  {
    name: "Dua Pair",
    poin: 35,
    kali: 2,
    up: [25, 1],
    need: "2 pasang angka sama",
  },
  { name: "Tris", poin: 40, kali: 3, up: [25, 2], need: "3 angka sama" },
  {
    name: "Straight",
    poin: 50,
    kali: 4,
    up: [35, 3],
    need: "5 angka berurutan",
  },
  { name: "Flush", poin: 55, kali: 4, up: [25, 2], need: "5 kartu selambang" },
  {
    name: "Full House",
    poin: 60,
    kali: 5,
    up: [30, 2],
    need: "3 kembar dan 2 kembar",
  },
  {
    name: "Four of a Kind",
    poin: 90,
    kali: 7,
    up: [40, 3],
    need: "4 angka sama",
  },
  {
    name: "Straight Flush",
    poin: 130,
    kali: 9,
    up: [50, 4],
    need: "5 berurutan dan selambang",
  },
  {
    name: "Lima Kembar",
    poin: 160,
    kali: 11,
    up: [50, 4],
    need: "5 angka sama, butuh kartu salinan",
  },
] as const;
/** Denah ke-10 menaikkan bonus kokoh, bukan kombinasi */
export const FONDASI = COMBOS.length;
export const KOKOH = 2;

export type Rare = "biasa" | "langka" | "pusaka";
export const RARE: Record<Rare, { name: string; cost: number; odds: number }> =
  {
    biasa: { name: "Biasa", cost: 5, odds: 68 },
    langka: { name: "Langka", cost: 7, odds: 27 },
    pusaka: { name: "Pusaka", cost: 10, odds: 5 },
  };
/** `n`: angka awal untuk yang tumbuh */
const S = (name: string, rare: Rare, about: string, n?: number) => ({
  name,
  rare,
  about,
  n,
});
export const SAKTI = {
  mandor: S("Pak Mandor", "biasa", "+5 kali"),
  batako: S("Batako", "biasa", "+70 poin"),
  genteng: S("Genteng", "biasa", "Tiap Hati yang dihitung: +3 kali"),
  aspal: S("Aspal", "biasa", "Tiap Sekop yang dihitung: +35 poin"),
  rumput: S(
    "Rumput Liar",
    "langka",
    "Tiap Keriting yang dihitung: 1 dari 3 kali dikali 1,5",
  ),
  ubin: S(
    "Ubin Kuning",
    "biasa",
    "Tiap Wajik yang dihitung: 1 dari 2 memberi 1 koin, dan +12 poin",
  ),
  kembar: S("Sandal Sepasang", "biasa", "Kalau ada dua kembar: +7 kali"),
  sekawan: S("Tiga Sekawan", "biasa", "Kalau ada tiga kembar: +13 kali"),
  bambu: S("Tangga Bambu", "biasa", "Kalau ada Straight: +15 kali"),
  seragam: S("Seragam Proyek", "biasa", "Kalau ada Flush: +11 kali"),
  waterpas: S("Waterpas", "biasa", "Bonus kokoh jadi dua kali lipat"),
  akrobat: S("Akrobat", "langka", "Lantai goyah: kali dikali 2"),
  fondasi: S(
    "Cakar Ayam",
    "biasa",
    "Lantai pertama tiap babak: kali dikali 1,75",
  ),
  pakuakhir: S(
    "Paku Terakhir",
    "biasa",
    "Susunan terakhir tiap babak: kali dikali 2,25",
  ),
  celengan: S(
    "Celengan Semar",
    "biasa",
    "+1 kali tiap 3 koin yang kamu pegang, paling banyak +15",
  ),
  bukukas: S("Buku Kas", "biasa", "+3 koin tiap selesai babak"),
  pemulung: S(
    "Pemulung",
    "biasa",
    "Tiap kartu yang ditukar: +4 poin untuk seterusnya",
    0,
  ),
  mungil: S(
    "Rumah Mungil",
    "langka",
    "Menyusun 3 kartu atau kurang: kali dikali 1,75",
  ),
  ganjil: S(
    "Lampu Ganjil",
    "biasa",
    "Tiap A, 3, 5, 7, 9 yang dihitung: +30 poin",
  ),
  genap: S(
    "Lampu Genap",
    "biasa",
    "Tiap 2, 4, 6, 8, 10 yang dihitung: +3 kali",
  ),
  arisan: S(
    "Arisan",
    "biasa",
    "Tiap J, Q, K yang dihitung: +18 poin dan +1 kali",
  ),
  kos: S("Raja Kos", "langka", "Tiap K yang tetap di tangan: kali dikali 1,4"),
  kopi: S("Warung Kopi", "biasa", "+1 tukar tiap babak, dan +2 kali"),
  lembur: S("Lembur", "langka", "+1 susun tiap babak"),
  rak: S("Rak Tambahan", "biasa", "Pegang 1 kartu lebih banyak"),
  pantang: S(
    "Pantang Tukar",
    "biasa",
    "Selama belum menukar di babak ini: +12 kali",
  ),
  sisa: S("Gudang Penuh", "biasa", "+2 poin tiap kartu yang masih di tumpukan"),
  tipis: S("Lahan Sempit", "langka", "+3 kali tiap kartu dekmu di bawah 52"),
  lumbung: S("Lumbung", "langka", "+4 kali tiap kartu dekmu di atas 52"),
  toko: S(
    "Toko Bangunan",
    "langka",
    "+2 kali tiap kartu berbahan khusus di seluruh dekmu",
  ),
  gema: S(
    "Gema",
    "langka",
    "Kartu pertama yang dihitung, dihitung 2 kali lagi",
  ),
  semut: S(
    "Semut",
    "langka",
    "Tiap 2, 3, 4, 5 yang dihitung, dihitung sekali lagi",
  ),
  rayap: S(
    "Rayap",
    "langka",
    "Tiap babak mulai: memakan 1 kartu terkecil di dekmu, lalu +2 kali untuk seterusnya",
    0,
  ),
  monumen: S(
    "Monumen",
    "langka",
    "Kali dikali 1, ditambah 0,1 tiap lantai kokoh. Goyah mengulangnya dari 1",
    0,
  ),
  arsip: S("Arsip", "biasa", "+1 kali tiap kombinasi ini pernah kamu susun"),
  serba: S(
    "Serba Bisa",
    "langka",
    "Kombinasi yang belum ada di menara babak ini: kali dikali 1,75",
  ),
  setia: S(
    "Setia",
    "langka",
    "Kombinasi sama dengan lantai di bawahnya: kali dikali 1,75",
  ),
  bolakaca: S(
    "Lap Kanebo",
    "langka",
    "Kaca tidak pernah pecah, dan tiap Kaca yang dihitung +4 kali",
  ),
  pelangi: S(
    "Pelangi",
    "langka",
    "Susunan berisi keempat lambang: kali dikali 2",
  ),
  pintas: S("Jalan Pintas", "langka", "Straight dan Flush cukup 4 kartu"),
  loncat: S(
    "Anak Tangga Copot",
    "langka",
    "Straight boleh bolong satu angka di tiap langkahnya",
  ),
  ikut: S(
    "Gotong Royong",
    "biasa",
    "Semua kartu yang disusun ikut dihitung, dan +2 kali",
  ),
  murid: S(
    "Murid Teladan",
    "pusaka",
    "Meniru hitungan kartu sakti di kanannya",
  ),
  ratu: S("Ratu Rumah", "langka", "Tiap Q yang dihitung: kali dikali 1,4"),
  dadu: S("Dadu Miring", "biasa", "Acak +0 sampai +20 kali tiap susunan"),
  menara2: S(
    "Menara Kembar",
    "pusaka",
    "Lantai ke-2 dan ke-4: kali dikali 2,5",
  ),
  bertuah: S(
    "Batu Bertuah",
    "pusaka",
    "Kali dikali 1, ditambah 0,5 tiap badai yang dilewati sejak kamu punya",
    0,
  ),
  naga: S("Naga Tidur", "pusaka", "Kali dikali 3, tapi susun berkurang 1"),
  sulap: S(
    "Tukang Sulap",
    "langka",
    "Tiap babak mulai: dapat 1 alat acak kalau tasnya muat",
  ),
  kontrak: S(
    "Kontraktor",
    "langka",
    "Menyelesaikan babak dengan sisa susun: +2 kali untuk seterusnya tiap sisanya",
    0,
  ),
  undur: S(
    "Tali Pengaman",
    "langka",
    "Sekali saja: kalau menaranya tidak sampai target tapi sudah separuh, babak tetap lolos. Lalu kartu ini hilang",
  ),
} satisfies Record<string, ReturnType<typeof S>>;
export type SaktiId = keyof typeof SAKTI;

/** `pick`: berapa kartu di tangan yang harus dipilih, [paling sedikit, paling banyak] */
const A = (
  name: string,
  about: string,
  pick?: [number, number],
  mat?: Mat,
) => ({ name, about, pick, mat });
export const ALAT = {
  palu: A("Palu Godam", "Hancurkan 1 sampai 3 kartu untuk seterusnya", [1, 3]),
  semen: A(
    "Semen",
    `1 atau 2 kartu jadi Beton: ${MATS.beton.about}`,
    [1, 2],
    "beton",
  ),
  las: A(
    "Mesin Las",
    `1 atau 2 kartu jadi Baja: ${MATS.baja.about}`,
    [1, 2],
    "baja",
  ),
  tungku: A(
    "Tungku",
    `1 atau 2 kartu jadi Kaca: ${MATS.kaca.about}`,
    [1, 2],
    "kaca",
  ),
  sepuh: A(
    "Sepuhan",
    `1 atau 2 kartu jadi Emas: ${MATS.emas.about}`,
    [1, 2],
    "emas",
  ),
  getah: A(
    "Getah",
    `1 sampai 3 kartu jadi Karet: ${MATS.karet.about}`,
    [1, 3],
    "karet",
  ),
  bibit: A(
    "Bibit",
    `1 atau 2 kartu jadi Akar: ${MATS.akar.about}`,
    [1, 2],
    "akar",
  ),
  kuas: A(
    "Kuas",
    "Pilih 2 sampai 4 kartu. Semuanya jadi selambang dengan yang pertama dipilih",
    [2, 4],
  ),
  dongkrak: A("Dongkrak", "1 sampai 3 kartu naik satu angka", [1, 3]),
  fotokopi: A(
    "Fotokopi",
    "Salin 1 kartu. Salinannya masuk ke tangan dan dekmu",
    [1, 1],
  ),
  cetakan: A(
    "Cetakan",
    "Pilih 2 kartu. Yang kedua jadi sama persis dengan yang pertama",
    [2, 2],
  ),
  brankas: A("Brankas", "Gandakan koinmu, paling banyak +15"),
  undian: A("Undian", "Dapat 1 kartu sakti acak kalau tempatnya muat"),
  konsultan: A(
    "Konsultan",
    "Kombinasi yang paling sering kamu susun naik satu tingkat",
  ),
  lakban: A("Lakban", "+1 susun di babak ini"),
  kocok: A("Kocok Ulang", "Ganti semua kartu di tangan tanpa memakai tukar"),
} satisfies Record<string, ReturnType<typeof A>>;
export type AlatId = keyof typeof ALAT;

/** Izin berlaku sepanjang permainan, satu ditawarkan tiap tingkat */
export const IZIN = {
  slot: { name: "Izin Balkon", about: "Tempat kartu sakti +1" },
  tangan: { name: "Izin Gudang", about: "Pegang 1 kartu lebih banyak" },
  tukar: { name: "Izin Bongkar", about: "+1 tukar tiap babak" },
  susun: { name: "Izin Lembur", about: "+1 susun tiap babak" },
  diskon: {
    name: "Kartu Anggota",
    about: "Semua harga di pasar turun seperempat",
  },
  bunga: { name: "Rekening Bank", about: "Batas bunga naik dari 5 ke 10 koin" },
  denah: {
    name: "Arsitek Tetap",
    about: "Selesai tiap badai, kombinasi tersering naik satu tingkat",
  },
  tas: {
    name: "Tas Pinggang",
    about: "Tempat alat +1, dan alat selalu 1 koin lebih murah",
  },
} as const;
export type IzinId = keyof typeof IZIN;

export const DEK = {
  biasa: {
    name: "Dek Tukang",
    about: "52 kartu biasa, dengan 1 tukar tambahan tiap babak.",
  },
  dua: {
    name: "Dek Dua Lambang",
    about:
      "Isinya cuma Sekop dan Hati, jadi Flush gampang. Tapi pegang 1 kartu lebih sedikit.",
  },
  tipis: {
    name: "Dek Tipis",
    about:
      "Tanpa angka 2, 3, dan 4: tinggal 40 kartu. Tempat kartu sakti cuma 4.",
  },
  juragan: {
    name: "Dek Juragan",
    about: "Mulai dengan 1 izin dan 12 koin, tapi tabungan tidak berbunga.",
  },
  kaca: {
    name: "Dek Kaca",
    about: "10 kartunya sudah jadi Kaca. Tukar berkurang 1.",
  },
  miring: {
    name: "Dek Miring",
    about:
      "Lantai goyah tidak memutus kokoh, cuma tidak menambah. Bonus kokohnya lebih kecil 1.",
  },
} as const;
export type DekId = keyof typeof DEK;

export const BADAI = {
  ribut: { name: "Angin Ribut", about: "Tidak ada bonus kokoh" },
  hujan: {
    name: "Hujan Deras",
    about: "Hati dan Wajik lembap: kartunya tidak dihitung",
  },
  kabut: {
    name: "Kabut Tebal",
    about: "Sekop dan Keriting tidak kelihatan: kartunya tidak dihitung",
  },
  mati: { name: "Mati Lampu", about: "J, Q, dan K tidak dihitung" },
  gempa: { name: "Gempa", about: "Lantai goyah tingginya tinggal seperempat" },
  petir: {
    name: "Petir",
    about: "Tiap selesai menyusun, 2 kartu di tanganmu hangus",
  },
  inspeksi: { name: "Inspeksi", about: "Harus menyusun 5 kartu sekaligus" },
  mogok: { name: "Tukang Mogok", about: "Susun berkurang 1" },
  macet: { name: "Truk Macet", about: "Tukar tinggal 1" },
  sempit: { name: "Gang Sempit", about: "Pegang 2 kartu lebih sedikit" },
  razia: { name: "Razia", about: "Kartu sakti paling kiri tidak bekerja" },
  bawel: {
    name: "Klien Bawel",
    about: "Kombinasi yang sudah ada di menara tidak boleh diulang",
  },
  tinggi: { name: "Angin Tinggi", about: "Targetnya 1,4 kali lebih tinggi" },
  revisi: {
    name: "Revisi Denah",
    about: "Semua kombinasi turun 2 tingkat selama badai ini",
  },
} as const;
export type BadaiId = keyof typeof BADAI;

/** Tingkat kesulitan, menumpuk: cuaca 3 membawa juga aturan cuaca 2 */
export const CUACA = [
  { name: "Cerah", about: "Aturan biasa." },
  { name: "Berawan", about: "Babak pertama tiap tingkat cuma memberi 2 koin." },
  { name: "Gerimis", about: "Target naik lebih cepat tiap tingkat." },
  { name: "Berangin", about: "Batas bunga koin turun 2." },
  { name: "Mendung Gelap", about: "Ganti barang di pasar 1 koin lebih mahal." },
  { name: "Musim Badai", about: "Target semua badai 1,1 kali lebih tinggi." },
] as const;
export const TINGKAT = 6;
export const BABAK = ["Angin Pagi", "Angin Siang", "Badai"] as const;
