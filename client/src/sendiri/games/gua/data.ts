// Isi Turun Gua: kartu, musuh, jimat, ramuan, dan kejadian. Nama, teks, dan angkanya karangan sendiri.
// Kalimat di kartu dibuat dari `fx` (lihat words di rules.ts), jadi tidak pernah beda dengan hitungannya.
export type Kelas = "umum" | "tambang" | "racik" | "obor" | "sial";
export type Tipe = "serang" | "siasat" | "kekuatan" | "sial";
export type Rare = "awal" | "biasa" | "langka" | "pusaka";
export type To = "depan" | "pilih" | "semua" | "belakang" | "acak";
export type Per = "tameng" | "racun" | "racunsemua" | "minyak" | "luka";
export type Power =
  | "penyangga"
  | "awet"
  | "lorong"
  | "spora"
  | "wabah"
  | "hemat"
  | "matagelap"
  | "nafas"
  | "tekad"
  | "dendam";
export type Fx =
  | {
      t: "hit";
      n: number;
      x?: number;
      to: To;
      per?: Per;
      q?: number;
      racun?: number;
      gelap?: true;
    }
  | { t: "tameng"; n: number; per?: Per; q?: number }
  | { t: "racun" | "rapuh" | "lemah" | "bius" | "lipat"; n: number; to: To }
  | {
      t:
        | "dorong"
        | "ambil"
        | "tenaga"
        | "otot"
        | "duri"
        | "minyak"
        | "sembuh"
        | "luka";
      n: number;
    }
  | { t: "tarik" }
  | { t: "kuat"; k: Power; n: number };
/** `minyak`: minyak obor yang dipakai, -1 = semuanya. `habis`: cuma sekali tiap pertarungan */
export interface CardDef {
  name: string;
  kelas: Kelas;
  tipe: Tipe;
  rare: Rare;
  tenaga: number;
  minyak?: number;
  habis?: boolean;
  fx: Fx[];
  plus: { tenaga?: number; minyak?: number; fx?: Fx[] };
}

const hit = (
  n: number,
  to: To = "depan",
  o: Partial<Extract<Fx, { t: "hit" }>> = {},
): Fx => ({ t: "hit", n, to, ...o });
const tameng = (n: number, per?: Per, q?: number): Fx =>
  per ? { t: "tameng", n, per, q } : { t: "tameng", n };
const on = (
  t: "racun" | "rapuh" | "lemah" | "bius" | "lipat",
  n: number,
  to: To = "depan",
): Fx => ({ t, n, to });
const me = (
  t:
    | "dorong"
    | "ambil"
    | "tenaga"
    | "otot"
    | "duri"
    | "minyak"
    | "sembuh"
    | "luka",
  n: number,
): Fx => ({ t, n });
const kuat = (k: Power, n = 1): Fx => ({ t: "kuat", k, n });
const c = (
  name: string,
  kelas: Kelas,
  tipe: Tipe,
  rare: Rare,
  tenaga: number,
  fx: Fx[],
  plus: Fx[] | CardDef["plus"],
  o: { minyak?: number; habis?: boolean } = {},
): CardDef => ({
  name,
  kelas,
  tipe,
  rare,
  tenaga,
  fx,
  plus: Array.isArray(plus) ? { fx: plus } : plus,
  ...o,
});

export const CARDS = {
  pukul: c("Pukul", "umum", "serang", "awal", 1, [hit(6)], [hit(9)]),
  tangkis: c("Tangkis", "umum", "siasat", "awal", 1, [tameng(5)], [tameng(8)]),
  /* umum */
  ayunan: c(
    "Ayunan Lebar",
    "umum",
    "serang",
    "biasa",
    1,
    [hit(5, "semua")],
    [hit(8, "semua")],
  ),
  lempar: c(
    "Lempar Batu",
    "umum",
    "serang",
    "biasa",
    1,
    [hit(8, "pilih")],
    [hit(11, "pilih")],
  ),
  tusuk: c(
    "Dua Tusukan",
    "umum",
    "serang",
    "biasa",
    1,
    [hit(4, "depan", { x: 2 })],
    [hit(6, "depan", { x: 2 })],
  ),
  tendang: c(
    "Tendang",
    "umum",
    "serang",
    "biasa",
    1,
    [hit(6), me("dorong", 4)],
    [hit(8), me("dorong", 7)],
  ),
  tunduk: c("Tunduk", "umum", "siasat", "biasa", 1, [tameng(8)], [tameng(11)]),
  mundur: c(
    "Mundur Teratur",
    "umum",
    "siasat",
    "biasa",
    1,
    [tameng(6), me("ambil", 1)],
    [tameng(9), me("ambil", 1)],
  ),
  incar: c(
    "Incar Lutut",
    "umum",
    "serang",
    "biasa",
    1,
    [hit(6), on("lemah", 2)],
    [hit(8), on("lemah", 3)],
  ),
  pecah: c(
    "Pecah Zirah",
    "umum",
    "serang",
    "biasa",
    2,
    [hit(11), on("rapuh", 2)],
    [hit(15), on("rapuh", 3)],
  ),
  nekat: c(
    "Nekat",
    "umum",
    "serang",
    "biasa",
    0,
    [me("luka", 2), hit(9)],
    [me("luka", 2), hit(13)],
  ),
  napas: c(
    "Tarik Napas",
    "umum",
    "siasat",
    "biasa",
    1,
    [me("ambil", 2)],
    [me("ambil", 3)],
  ),
  jatuh: c(
    "Batu Jatuh",
    "umum",
    "serang",
    "biasa",
    2,
    [hit(16, "belakang")],
    [hit(22, "belakang")],
  ),
  sorot: c(
    "Lampu Sorot",
    "umum",
    "siasat",
    "biasa",
    0,
    [on("rapuh", 1, "pilih")],
    [on("rapuh", 2, "pilih")],
  ),
  seret: c(
    "Seret ke Depan",
    "umum",
    "serang",
    "biasa",
    0,
    [{ t: "tarik" }, hit(4)],
    [{ t: "tarik" }, hit(7)],
  ),
  amuk: c(
    "Amuk",
    "umum",
    "serang",
    "langka",
    2,
    [hit(6, "acak", { x: 3 })],
    [hit(8, "acak", { x: 3 })],
  ),
  kuda: c(
    "Kuda-Kuda",
    "umum",
    "kekuatan",
    "langka",
    1,
    [me("otot", 2)],
    [me("otot", 3)],
  ),
  dinding: c(
    "Dinding Hidup",
    "umum",
    "siasat",
    "langka",
    2,
    [tameng(13), me("duri", 2)],
    [tameng(17), me("duri", 3)],
  ),
  kopi: c(
    "Kopi Tubruk",
    "umum",
    "siasat",
    "langka",
    0,
    [me("tenaga", 2)],
    [me("tenaga", 3)],
    { habis: true },
  ),
  rencana: c(
    "Rencana Matang",
    "umum",
    "siasat",
    "langka",
    1,
    [me("ambil", 3)],
    { tenaga: 0 },
  ),
  balas: c(
    "Balas Dendam",
    "umum",
    "serang",
    "langka",
    1,
    [hit(6, "depan", { per: "luka", q: 1 })],
    [hit(10, "depan", { per: "luka", q: 1 })],
  ),
  jaring: c(
    "Jaring Ikan",
    "umum",
    "siasat",
    "langka",
    1,
    [on("bius", 1, "pilih")],
    { tenaga: 0 },
    { habis: true },
  ),
  dendam: c("Darah Panas", "umum", "kekuatan", "langka", 1, [kuat("dendam")], {
    tenaga: 0,
  }),
  longsor: c(
    "Longsor",
    "umum",
    "serang",
    "pusaka",
    3,
    [hit(24, "semua")],
    [hit(32, "semua")],
    { habis: true },
  ),
  tekad: c("Tekad Baja", "umum", "kekuatan", "pusaka", 3, [kuat("tekad")], {
    tenaga: 2,
  }),
  mata: c("Mata Kucing", "umum", "kekuatan", "pusaka", 1, [kuat("nafas")], {
    tenaga: 0,
  }),
  /* penambang: dorong dan tameng */
  linggis: c(
    "Linggis",
    "tambang",
    "serang",
    "awal",
    1,
    [hit(6), me("dorong", 6)],
    [hit(8), me("dorong", 10)],
  ),
  palang: c(
    "Palang Kayu",
    "tambang",
    "siasat",
    "awal",
    1,
    [tameng(6), me("duri", 1)],
    [tameng(8), me("duri", 2)],
  ),
  godam: c(
    "Godam",
    "tambang",
    "serang",
    "biasa",
    2,
    [hit(12), me("dorong", 9)],
    [hit(16), me("dorong", 13)],
  ),
  bor: c(
    "Bor Tua",
    "tambang",
    "serang",
    "biasa",
    1,
    [hit(3, "depan", { x: 3 })],
    [hit(4, "depan", { x: 3 })],
  ),
  helm: c(
    "Helm Proyek",
    "tambang",
    "siasat",
    "biasa",
    1,
    [tameng(9)],
    [tameng(13)],
  ),
  gali: c(
    "Gali Cepat",
    "tambang",
    "siasat",
    "biasa",
    0,
    [tameng(3), me("ambil", 1)],
    [tameng(6), me("ambil", 1)],
  ),
  seruduk: c(
    "Seruduk",
    "tambang",
    "serang",
    "biasa",
    1,
    [hit(0, "depan", { per: "tameng", q: 1 })],
    [hit(4, "depan", { per: "tameng", q: 1 }), me("dorong", 3)],
  ),
  lori: c(
    "Kereta Lori",
    "tambang",
    "serang",
    "langka",
    2,
    [hit(9, "semua"), me("dorong", 9)],
    [hit(12, "semua"), me("dorong", 13)],
  ),
  tiang: c(
    "Tiang Penyangga",
    "tambang",
    "kekuatan",
    "langka",
    1,
    [kuat("penyangga", 4)],
    [kuat("penyangga", 6)],
  ),
  lorong: c(
    "Lorong Sempit",
    "tambang",
    "kekuatan",
    "langka",
    1,
    [kuat("lorong", 5)],
    [kuat("lorong", 9)],
  ),
  paku: c(
    "Paku Dinding",
    "tambang",
    "kekuatan",
    "langka",
    1,
    [me("duri", 3)],
    [me("duri", 5)],
  ),
  benteng: c(
    "Benteng",
    "tambang",
    "siasat",
    "langka",
    2,
    [tameng(18)],
    [tameng(24)],
  ),
  gencet: c(
    "Gencet",
    "tambang",
    "serang",
    "langka",
    1,
    [me("dorong", 8), me("dorong", 8)],
    [me("dorong", 12), me("dorong", 12)],
  ),
  karat: c("Zirah Karat", "tambang", "kekuatan", "pusaka", 2, [kuat("awet")], {
    tenaga: 1,
  }),
  runtuh: c(
    "Runtuhkan",
    "tambang",
    "serang",
    "pusaka",
    2,
    [hit(5, "semua", { per: "tameng", q: 1 })],
    [hit(12, "semua", { per: "tameng", q: 1 })],
  ),
  /* peracik: racun */
  jamur: c(
    "Jamur Busuk",
    "racik",
    "siasat",
    "awal",
    1,
    [on("racun", 4, "pilih")],
    [on("racun", 6, "pilih")],
  ),
  encer: c(
    "Ramuan Encer",
    "racik",
    "siasat",
    "awal",
    1,
    [tameng(4), on("racun", 2, "semua")],
    [tameng(7), on("racun", 3, "semua")],
  ),
  jarum: c(
    "Jarum Bisa",
    "racik",
    "serang",
    "biasa",
    0,
    [hit(2, "pilih"), on("racun", 2, "pilih")],
    [hit(3, "pilih"), on("racun", 3, "pilih")],
  ),
  awan: c(
    "Awan Spora",
    "racik",
    "siasat",
    "biasa",
    1,
    [on("racun", 3, "semua")],
    [on("racun", 4, "semua")],
  ),
  lendir: c(
    "Kulit Lendir",
    "racik",
    "siasat",
    "biasa",
    1,
    [tameng(7), on("racun", 2)],
    [tameng(10), on("racun", 3)],
  ),
  tetes: c(
    "Tetes Getah",
    "racik",
    "serang",
    "biasa",
    1,
    [hit(2, "depan", { x: 3, racun: 1 })],
    [hit(3, "depan", { x: 3, racun: 1 })],
  ),
  uap: c(
    "Uap Memabukkan",
    "racik",
    "siasat",
    "biasa",
    1,
    [on("lemah", 2, "semua"), on("racun", 1, "semua")],
    [on("lemah", 3, "semua"), on("racun", 2, "semua")],
  ),
  peras: c(
    "Peras",
    "racik",
    "serang",
    "langka",
    1,
    [hit(3, "pilih", { per: "racun", q: 1 })],
    [hit(6, "pilih", { per: "racun", q: 1.5 })],
  ),
  kental: c(
    "Racun Kental",
    "racik",
    "siasat",
    "langka",
    1,
    [on("lipat", 2, "pilih")],
    [on("lipat", 3, "pilih")],
    { habis: true },
  ),
  jamu: c(
    "Jamu Pahit",
    "racik",
    "siasat",
    "langka",
    1,
    [me("sembuh", 6)],
    [me("sembuh", 9)],
    { habis: true },
  ),
  kebal: c(
    "Kulit Kebal",
    "racik",
    "siasat",
    "langka",
    1,
    [tameng(4, "racunsemua", 1)],
    [tameng(8, "racunsemua", 1)],
  ),
  spora: c(
    "Spora Liar",
    "racik",
    "kekuatan",
    "langka",
    1,
    [kuat("spora", 2)],
    [kuat("spora", 3)],
  ),
  wabah: c(
    "Wabah",
    "racik",
    "kekuatan",
    "pusaka",
    1,
    [kuat("wabah"), on("racun", 3, "semua")],
    [kuat("wabah"), on("racun", 6, "semua")],
  ),
  kuali: c(
    "Kuali Mendidih",
    "racik",
    "siasat",
    "pusaka",
    2,
    [on("racun", 7, "semua"), on("rapuh", 1, "semua")],
    [on("racun", 10, "semua"), on("rapuh", 2, "semua")],
    { habis: true },
  ),
  /* pembawa obor: minyak dan gelap */
  semburan: c(
    "Semburan Api",
    "obor",
    "serang",
    "awal",
    1,
    [hit(10, "semua")],
    [hit(14, "semua")],
    { minyak: 1 },
  ),
  korek: c(
    "Korek Api",
    "obor",
    "siasat",
    "awal",
    0,
    [me("minyak", 2), me("ambil", 1)],
    [me("minyak", 3), me("ambil", 1)],
    { habis: true },
  ),
  sulut: c("Sulut", "obor", "serang", "biasa", 1, [hit(17)], [hit(23)], {
    minyak: 1,
  }),
  bola: c(
    "Bola Minyak",
    "obor",
    "serang",
    "biasa",
    1,
    [hit(9, "pilih"), on("rapuh", 2, "pilih")],
    [hit(12, "pilih"), on("rapuh", 3, "pilih")],
    { minyak: 1 },
  ),
  asap: c(
    "Tirai Asap",
    "obor",
    "siasat",
    "biasa",
    1,
    [tameng(11), on("lemah", 1, "semua")],
    [tameng(15), on("lemah", 2, "semua")],
    { minyak: 1 },
  ),
  suluh: c(
    "Suluh Kembar",
    "obor",
    "serang",
    "biasa",
    1,
    [hit(5, "pilih", { x: 2 })],
    [hit(7, "pilih", { x: 2 })],
  ),
  sergap: c(
    "Sergap Gelap",
    "obor",
    "serang",
    "biasa",
    1,
    [hit(8, "pilih", { gelap: true })],
    [hit(11, "pilih", { gelap: true })],
  ),
  arang: c(
    "Pungut Arang",
    "obor",
    "siasat",
    "biasa",
    1,
    [tameng(6), me("minyak", 2)],
    [tameng(9), me("minyak", 3)],
    { habis: true },
  ),
  terang: c(
    "Terang Benderang",
    "obor",
    "siasat",
    "langka",
    1,
    [tameng(5, "minyak", 0.5)],
    [tameng(8, "minyak", 0.75)],
  ),
  ledak: c(
    "Ledakan Gas",
    "obor",
    "serang",
    "langka",
    2,
    [hit(26, "semua")],
    [hit(34, "semua")],
    { minyak: 2 },
  ),
  hemat: c("Sumbu Hemat", "obor", "kekuatan", "langka", 1, [kuat("hemat")], {
    tenaga: 0,
  }),
  matagelap: c(
    "Mata Gelap",
    "obor",
    "kekuatan",
    "langka",
    1,
    [kuat("matagelap", 4)],
    [kuat("matagelap", 6)],
  ),
  panas: c(
    "Kepala Panas",
    "obor",
    "siasat",
    "langka",
    0,
    [me("tenaga", 1), me("ambil", 1)],
    [me("tenaga", 1), me("ambil", 2)],
    { minyak: 1 },
  ),
  bakar: c(
    "Bakar Habis",
    "obor",
    "serang",
    "pusaka",
    1,
    [hit(6, "semua", { per: "minyak", q: 4 })],
    [hit(10, "semua", { per: "minyak", q: 5 })],
    { minyak: -1, habis: true },
  ),
  matahari: c(
    "Matahari Kecil",
    "obor",
    "siasat",
    "pusaka",
    1,
    [me("minyak", 4), me("tenaga", 1), me("ambil", 1)],
    [me("minyak", 6), me("tenaga", 2), me("ambil", 1)],
    { habis: true },
  ),
  /* sial */
  lumpur: c("Lumpur", "sial", "sial", "awal", 1, [], {}, { habis: true }),
  sial: c("Sial Melulu", "sial", "sial", "awal", -1, [], {}),
} satisfies Record<string, CardDef>;
export type CardId = keyof typeof CARDS;

export const TOKOH = {
  tambang: {
    name: "Penambang",
    hp: 80,
    about: "Mendorong musuh ke dinding dan berlindung di balik tameng.",
    jimat: "helmtua",
    deck: [
      "pukul",
      "pukul",
      "pukul",
      "pukul",
      "tangkis",
      "tangkis",
      "tangkis",
      "tangkis",
      "linggis",
      "palang",
    ],
  },
  racik: {
    name: "Peracik",
    hp: 64,
    about: "Meracuni pelan-pelan, lalu bertahan sampai musuhnya tumbang.",
    jimat: "kendi",
    deck: [
      "pukul",
      "pukul",
      "pukul",
      "pukul",
      "tangkis",
      "tangkis",
      "tangkis",
      "tangkis",
      "jamur",
      "encer",
    ],
  },
  obor: {
    name: "Pembawa Obor",
    hp: 74,
    about: "Membakar minyak obor untuk serangan besar. Boros berarti gelap.",
    jimat: "jerigen",
    deck: [
      "pukul",
      "pukul",
      "pukul",
      "pukul",
      "tangkis",
      "tangkis",
      "tangkis",
      "tangkis",
      "semburan",
      "korek",
    ],
  },
} as const satisfies Record<
  string,
  { name: string; hp: number; about: string; jimat: string; deck: CardId[] }
>;
export type TokohId = keyof typeof TOKOH;

/** `asal`: awal = bawaan tokoh, raja = hadiah raja gua (kuat tapi ada ruginya) */
const j = (
  name: string,
  about: string,
  asal: "awal" | "biasa" | "raja" = "biasa",
) => ({ name, about, asal });
export const JIMAT = {
  helmtua: j("Helm Tua", "Mulai tiap pertarungan dengan 8 tameng", "awal"),
  kendi: j("Kendi Jamu", "Sembuh 3 tiap menang bertarung", "awal"),
  jerigen: j(
    "Jerigen",
    "+3 minyak tiap turun lantai, dan +2 minyak tiap menang bertarung",
    "awal",
  ),
  akik: j("Batu Akik", "Mulai tiap pertarungan dengan 1 otot"),
  batok: j("Batok Kelapa", "Mulai tiap pertarungan dengan 9 tameng"),
  termos: j("Termos", "Giliran pertama tiap pertarungan: +1 tenaga"),
  sandal: j(
    "Sandal Gunung",
    "Giliran pertama tiap pertarungan: ambil 2 kartu lebih banyak",
  ),
  peta: j("Peta Lusuh", "Tangga dan harta tiap lantai langsung kelihatan"),
  lentera: j("Lentera", "Batas minyak +6, dan +2 minyak tiap turun lantai"),
  bawang: j("Kalung Bawang", "Sembuh 3 tiap menang bertarung"),
  dompet: j("Dompet Kulit", "Koin dari pertarungan 1,5 kali lebih banyak"),
  kentongan: j("Kentongan", "Tiap giliran ketiga: 9 luka ke semua musuh"),
  ketapel: j("Ketapel", "Awal tiap giliran: 3 luka ke musuh acak"),
  bubuk: j("Bubuk Gatal", "Semua musuh mulai dengan 2 rapuh"),
  keris: j("Pisau Berkarat", "Semua musuh mulai dengan 3 racun"),
  bantal: j("Sarung Tinju", "Benturan bertambah 5 luka"),
  gabus: j(
    "Rompi Gabus",
    "Darah maksimal +14, dan langsung sembuh sebanyak itu",
  ),
  jam: j(
    "Jam Pasir",
    "Tenaga yang tidak terpakai dibawa ke giliran berikutnya",
  ),
  kucing: j(
    "Kucing Belang",
    "Sekali saja: kalau mati, bangun lagi dengan sepertiga darah",
  ),
  saku: j(
    "Celana Banyak Saku",
    "Tempat ramuan +2, dan langsung dapat 2 ramuan",
  ),
  asah: j("Batu Asah", "Serangan pertama tiap pertarungan +10 luka"),
  tulang: j(
    "Peluit Tulang",
    "Tiap musuh yang tumbang: +1 tenaga dan ambil 1 kartu",
  ),
  buku: j("Buku Catatan", "Hadiah kartu menawarkan 4 pilihan, bukan 3"),
  sumbu: j("Sumbu Ajaib", "Tiap kartu yang memakai minyak memberi 4 tameng"),
  akar: j(
    "Sepatu Bot",
    "Pukulan pertama ke kamu tiap pertarungan cuma melukai 1",
  ),
  tasbih: j(
    "Manik Kayu",
    "Tiap kartu ke-8 yang dimainkan: +1 tenaga dan ambil 1 kartu",
  ),
  jantung: j(
    "Jantung Batu",
    "+1 tenaga tiap giliran. Tidur di api unggun tidak menyembuhkan lagi",
    "raja",
  ),
  topeng: j(
    "Topeng Retak",
    "+1 tenaga tiap giliran. Semua musuh mulai dengan 1 otot",
    "raja",
  ),
  mataketiga: j(
    "Mata Ketiga",
    "Ambil 1 kartu lebih banyak tiap giliran. Minyak tiap turun lantai berkurang 4",
    "raja",
  ),
  karung: j("Karung Emas", "Langsung dapat 150 koin dan 2 jimat acak", "raja"),
  kitab: j(
    "Kitab Lembap",
    "Semua Pukul dan Tangkis di dekmu langsung diasah, dan darah maksimal +10",
    "raja",
  ),
} satisfies Record<string, ReturnType<typeof j>>;
export type JimatId = keyof typeof JIMAT;

export const RAMUAN = {
  merah: { name: "Teh Merah", about: "Sembuh 22", fight: false },
  minyak: { name: "Botol Minyak", about: "+5 minyak", fight: false },
  api: { name: "Botol Api", about: "18 luka ke semua musuh", fight: true },
  hijau: {
    name: "Bisa Pekat",
    about: "9 racun ke musuh paling depan",
    fight: true,
  },
  batu: { name: "Minuman Batu", about: "+16 tameng", fight: true },
  petir: { name: "Es Kopi", about: "+2 tenaga dan ambil 2 kartu", fight: true },
  otot: {
    name: "Telur Setengah Matang",
    about: "+3 otot sampai pertarungan selesai",
    fight: true,
  },
  kabut: {
    name: "Kabut Botol",
    about: "3 lemah dan 2 rapuh ke semua musuh",
    fight: true,
  },
  tidur: {
    name: "Minyak Angin",
    about: "Semua musuh melewatkan giliran berikutnya",
    fight: true,
  },
} as const;
export type RamuanId = keyof typeof RAMUAN;

/** Satu gerakan musuh. `dekat`: cuma sampai kalau musuhnya paling depan. `maju`: melompat ke depan dulu */
export interface Move {
  name: string;
  n?: number;
  x?: number;
  dekat?: boolean;
  maju?: boolean;
  tameng?: number;
  lindungi?: number;
  otot?: number;
  semangati?: number;
  beri?: { racun?: number; rapuh?: number; lemah?: number };
  lumpur?: number;
  panggil?: FoeId;
  sembuh?: number;
  siap?: boolean;
}
/** `urut`: gerakannya berurutan, bukan acak */
export interface FoeDef {
  name: string;
  hp: [number, number];
  moves: Move[];
  urut?: boolean;
  raja?: boolean;
}
const f = (
  name: string,
  lo: number,
  hi: number,
  moves: Move[],
  o: { urut?: boolean; raja?: boolean } = {},
): FoeDef => ({ name, hp: [lo, hi], moves, ...o });
const FOE = {
  /* 1: Mulut Gua */
  kelelawar: f("Kelelawar", 12, 16, [
    { name: "Menukik", n: 5, maju: true, dekat: true },
    { name: "Pekik", beri: { lemah: 1 }, n: 2 },
  ]),
  tikus: f("Tikus Tanah", 16, 21, [
    { name: "Gigit", n: 7, dekat: true },
    { name: "Gerogot", n: 4, x: 2, dekat: true },
  ]),
  laba: f("Laba-Laba Loreng", 24, 29, [
    { name: "Jaring", beri: { lemah: 2 }, n: 3 },
    { name: "Taring", n: 9, dekat: true },
    { name: "Bisa", beri: { racun: 3 } },
  ]),
  payung: f("Jamur Payung", 20, 25, [
    { name: "Spora", beri: { racun: 2 }, n: 2 },
    { name: "Mengeras", tameng: 6, otot: 1 },
  ]),
  kadal: f("Kadal Maling", 20, 25, [
    { name: "Lempar Kerikil", n: 6 },
    { name: "Cakar", n: 8, dekat: true },
    { name: "Lempar Lumpur", n: 3, lumpur: 1 },
  ]),
  lumut: f("Gumpalan Lumut", 34, 40, [
    { name: "Menimpa", n: 10, dekat: true },
    { name: "Merayap", n: 6, tameng: 6, dekat: true },
    { name: "Menggembung", otot: 2, tameng: 4 },
  ]),
  kepiting: f(
    "Kepiting Batu",
    62,
    68,
    [
      { name: "Capit", n: 13, dekat: true },
      { name: "Cangkang", tameng: 12, otot: 2 },
      { name: "Jepit Dua Kali", n: 7, x: 2, dekat: true },
    ],
    { urut: true },
  ),
  ratu: f(
    "Ratu Kelelawar",
    52,
    58,
    [
      { name: "Panggil Anak", panggil: "kelelawar", tameng: 6 },
      { name: "Jeritan", n: 7, beri: { rapuh: 2 } },
      { name: "Sabetan Sayap", n: 12, dekat: true, maju: true },
    ],
    { urut: true },
  ),
  akartua: f(
    "Kakek Akar",
    128,
    128,
    [
      { name: "Cambuk Akar", n: 11 },
      { name: "Menyerap Tanah", tameng: 12, otot: 2 },
      { name: "Lilit", n: 6, x: 2, beri: { lemah: 2 } },
      { name: "Tumbuhkan Jamur", panggil: "payung", tameng: 6 },
    ],
    { urut: true, raja: true },
  ),
  beruang: f(
    "Beruang Buta",
    138,
    138,
    [
      { name: "Mengendus", siap: true, tameng: 9 },
      { name: "Terkaman", n: 20, dekat: true, maju: true },
      { name: "Cakar Beruntun", n: 5, x: 3, dekat: true },
      { name: "Raungan", otot: 2, beri: { rapuh: 2 } },
    ],
    { urut: true, raja: true },
  ),
  /* 2: Sungai Bawah Tanah */
  lele: f("Lele Raksasa", 36, 42, [
    { name: "Kibas Ekor", n: 13, dekat: true },
    { name: "Semprot Air", n: 8 },
  ]),
  kodok: f("Kodok Bertanduk", 30, 36, [
    { name: "Lidah", n: 9 },
    { name: "Lompat Injak", n: 12, dekat: true, maju: true },
    { name: "Menggembung", tameng: 9, otot: 2 },
  ]),
  ubur: f("Ubur-Ubur Lampu", 26, 31, [
    { name: "Sengat", n: 5, beri: { racun: 3 } },
    { name: "Berkedip", beri: { lemah: 2, rapuh: 1 } },
  ]),
  udang: f("Udang Zirah", 38, 44, [
    { name: "Tinju Beruntun", n: 7, x: 2, dekat: true },
    { name: "Zirah", tameng: 12, otot: 1 },
  ]),
  dayung: f("Dayung Hanyut", 32, 37, [
    { name: "Ayun", n: 11, dekat: true },
    { name: "Cipratan Lumpur", n: 5, lumpur: 1 },
    { name: "Kutuk Arus", beri: { rapuh: 2 }, n: 4 },
  ]),
  siput: f("Siput Kubah", 44, 50, [
    { name: "Lindungi Kawan", lindungi: 8 },
    { name: "Seruduk Kubah", n: 11, dekat: true },
    { name: "Lendir", n: 6, beri: { lemah: 1 } },
  ]),
  belut: f(
    "Belut Kilat",
    98,
    106,
    [
      { name: "Mengisi Listrik", siap: true, otot: 2, tameng: 10 },
      { name: "Sambar", n: 7, x: 3 },
      { name: "Belit", n: 14, dekat: true, beri: { lemah: 2 } },
    ],
    { urut: true },
  ),
  buaya: f(
    "Buaya Putih",
    116,
    124,
    [
      { name: "Mengintai", tameng: 10, otot: 2 },
      { name: "Rahang", n: 20, dekat: true, maju: true },
      { name: "Putaran Maut", n: 6, x: 3, dekat: true },
    ],
    { urut: true },
  ),
  gurita: f(
    "Gurita Sumur",
    200,
    200,
    [
      { name: "Delapan Lengan", n: 4, x: 4 },
      { name: "Tinta", beri: { lemah: 2, rapuh: 2 }, lumpur: 2 },
      { name: "Remas", n: 20, dekat: true, maju: true },
      { name: "Panggil Ubur-Ubur", panggil: "ubur", tameng: 14, otot: 2 },
    ],
    { urut: true, raja: true },
  ),
  bendungan: f(
    "Penjaga Bendungan",
    225,
    225,
    [
      { name: "Menahan Air", siap: true, tameng: 20 },
      { name: "Air Bah", n: 24 },
      { name: "Tinju Batu", n: 10, x: 2, dekat: true },
      { name: "Menambal", tameng: 12, otot: 3 },
    ],
    { urut: true, raja: true },
  ),
  /* 3: Kota Terkubur */
  arca: f("Arca Tombak", 50, 57, [
    { name: "Tusuk", n: 16, dekat: true },
    { name: "Barisan", lindungi: 10 },
    { name: "Sapuan", n: 9, x: 2, dekat: true },
  ]),
  pemanah: f("Arca Pemanah", 38, 44, [
    { name: "Panah", n: 13 },
    { name: "Dua Panah", n: 7, x: 2 },
    { name: "Membidik", siap: true, otot: 3 },
  ]),
  kunang: f("Kunang-Kunang Api", 30, 36, [
    { name: "Percikan", n: 4, x: 3 },
    { name: "Menyala", semangati: 2 },
  ]),
  topeng: f("Topeng Terbang", 42, 48, [
    { name: "Tatapan", beri: { rapuh: 2, lemah: 2 }, n: 6 },
    { name: "Gigit Topeng", n: 17, dekat: true, maju: true },
  ]),
  kelabang: f("Kelabang Emas", 52, 60, [
    { name: "Seribu Kaki", n: 5, x: 4, dekat: true },
    { name: "Semburan Bisa", beri: { racun: 5 }, n: 5 },
    { name: "Melingkar", tameng: 13, otot: 2 },
  ]),
  lonceng: f("Lonceng Retak", 42, 48, [
    { name: "Dentang", n: 10, beri: { lemah: 1 } },
    { name: "Gema", semangati: 1, lindungi: 7 },
  ]),
  kembar1: f(
    "Arca Kembar Merah",
    86,
    92,
    [
      { name: "Tebas", n: 17, dekat: true },
      { name: "Lempar Tombak", n: 13 },
      { name: "Seru Perang", semangati: 2 },
    ],
    { urut: true },
  ),
  kembar2: f(
    "Arca Kembar Biru",
    86,
    92,
    [
      { name: "Lindungi Saudara", lindungi: 13 },
      { name: "Hantam Perisai", n: 14, dekat: true, tameng: 8 },
      { name: "Lempar Tombak", n: 14 },
    ],
    { urut: true },
  ),
  naga: f(
    "Ular Bermahkota",
    170,
    180,
    [
      { name: "Semburan Bisa", n: 10, beri: { racun: 5 } },
      { name: "Belitan", n: 24, dekat: true, maju: true },
      { name: "Ganti Kulit", sembuh: 16, tameng: 14, otot: 2 },
    ],
    { urut: true },
  ),
  raja: f(
    "Raja Terkubur",
    320,
    320,
    [
      { name: "Titah", panggil: "pemanah", tameng: 15 },
      { name: "Tebasan Mahkota", n: 26, dekat: true, maju: true },
      { name: "Hujan Pasir", n: 6, x: 3, lumpur: 1 },
      { name: "Kutukan Lama", beri: { rapuh: 2, lemah: 2 }, otot: 3 },
      { name: "Pukulan Tongkat", n: 13, x: 2 },
    ],
    { urut: true, raja: true },
  ),
  jantunggunung: f(
    "Jantung Gunung",
    345,
    345,
    [
      { name: "Berdenyut", n: 9, x: 2 },
      { name: "Memanas", siap: true, tameng: 20, otot: 2 },
      { name: "Semburan Lahar", n: 32 },
      { name: "Hujan Abu", n: 8, beri: { lemah: 2 }, lumpur: 2 },
    ],
    { urut: true, raja: true },
  ),
};
export type FoeId =
  | "kelelawar"
  | "tikus"
  | "laba"
  | "payung"
  | "kadal"
  | "lumut"
  | "kepiting"
  | "ratu"
  | "akartua"
  | "beruang"
  | "lele"
  | "kodok"
  | "ubur"
  | "udang"
  | "dayung"
  | "siput"
  | "belut"
  | "buaya"
  | "gurita"
  | "bendungan"
  | "arca"
  | "pemanah"
  | "kunang"
  | "topeng"
  | "kelabang"
  | "lonceng"
  | "kembar1"
  | "kembar2"
  | "naga"
  | "raja"
  | "jantunggunung";
export const FOES: Record<FoeId, FoeDef> = FOE;

/** Rombongan tiap wilayah, dari depan ke belakang. `mudah` untuk pertarungan pertama di wilayah itu */
export const WILAYAH: {
  name: string;
  mudah: FoeId[][];
  biasa: FoeId[][];
  besar: FoeId[][];
  raja: FoeId[][];
}[] = [
  {
    name: "Mulut Gua",
    mudah: [
      ["tikus"],
      ["kelelawar", "kelelawar"],
      ["kadal"],
      ["laba"],
      ["payung", "kelelawar"],
    ],
    biasa: [
      ["tikus", "payung"],
      ["lumut"],
      ["tikus", "kadal"],
      ["laba", "kelelawar"],
      ["kelelawar", "kelelawar", "payung"],
      ["lumut", "payung"],
      ["tikus", "tikus", "kelelawar"],
    ],
    besar: [["kepiting"], ["kelelawar", "ratu"]],
    raja: [["akartua"], ["beruang"]],
  },
  {
    name: "Sungai Bawah Tanah",
    mudah: [["lele"], ["kodok", "ubur"], ["udang"]],
    biasa: [
      ["lele", "ubur"],
      ["udang", "kodok"],
      ["siput", "dayung"],
      ["dayung", "ubur", "ubur"],
      ["udang", "siput"],
      ["lele", "dayung"],
      ["kodok", "kodok"],
    ],
    besar: [["belut"], ["buaya"]],
    raja: [["gurita"], ["bendungan"]],
  },
  {
    name: "Kota Terkubur",
    mudah: [["arca"], ["topeng", "kunang"], ["pemanah", "pemanah"]],
    biasa: [
      ["arca", "pemanah"],
      ["kelabang", "kunang"],
      ["arca", "lonceng"],
      ["topeng", "pemanah"],
      ["kelabang", "lonceng"],
      ["arca", "kunang", "kunang"],
      ["topeng", "topeng"],
    ],
    besar: [["kembar1", "kembar2"], ["naga"]],
    raja: [["raja"], ["jantunggunung"]],
  },
];
export const LANTAI = 6;

/** Tingkat kesulitan, menumpuk */
export const KEDALAMAN = [
  { name: "Biasa", about: "Aturan biasa." },
  { name: "Lembap", about: "Musuh punya darah 10% lebih banyak." },
  { name: "Sesak", about: "Minyak tiap turun lantai berkurang 2." },
  {
    name: "Curam",
    about: "Musuh menyerang 1 lebih keras, dan 2 lebih keras mulai lantai 5.",
  },
  {
    name: "Pengap",
    about:
      "Mulai dengan kartu Sial Melulu, dan tidur cuma menyembuhkan seperlima darah.",
  },
  {
    name: "Dasar Bumi",
    about: "Penjaga besar dan raja gua punya darah 20% lebih banyak.",
  },
] as const;

export type AcaraId =
  | "sumur"
  | "gerobak"
  | "arca"
  | "jamur"
  | "tidur"
  | "peti"
  | "kakek"
  | "cermin"
  | "lubang"
  | "bengkel"
  | "kucing"
  | "judi";
