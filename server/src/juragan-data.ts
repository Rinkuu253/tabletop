// Data papan dan tema. Tanpa import runtime karena client juga memakainya.
// Tema baru = satu entri di THEMES; aturan main tidak perlu disentuh.
export type ThemeId = "normal" | "wni" | "it" | "corporate" | "kos" | "jakarta";

export type Tile =
  | { t: "start" | "jail" | "free" | "gotojail" | "card" | "tax" }
  | { t: "prop"; group: number; price: number }
  | { t: "station"; price: number }
  /** Sewanya kelipatan jumlah dadu */
  | { t: "util"; price: number };

/** Empat pojok sama di semua tema: 0 start, 10 penjara, 20 parkir, 30 masuk penjara */
export const SIZE = 40, JAIL = 10, FREE = 20;
export const START_CASH = 1500, SALARY = 200, TAX = 100, /** Giliran tertahan sebelum bebas sendiri */ TERM = 2, MAX_LEVEL = 4;
/** Tingkat 1-3 = jumlah rumah, 4 = landmark. Ambil alih biasa hanya sampai 2 rumah; sisanya butuh kartu. */
export const LANDMARK = 4, OPEN_TAKE = 2;

/** Biaya naik ke tingkat itu; landmark dua kali lipat rumah */
export const buildCost = (price: number, level: number) => Math.round(price / 20) * 10 * (level === LANDMARK ? 2 : 1);
/** Semua biaya bangunan sampai tingkat itu */
export const builtCost = (price: number, level: number) => { let n = 0; for (let k = 1; k <= level; k++) n += buildCost(price, k); return n; };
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
export const stepMs = (steps: number) => Math.min(130, 1800 / Math.max(1, Math.abs(steps)));

/** Lama kartu terbuka di tengah layar kalau tidak ditutup sendiri */
export const CARD_MS = 3200, /** Jeda tiap uang berpindah */ PAY_MS = 350, /** Jeda antar giliran: hasilnya sempat terbaca, kamera sempat pindah */ TURN_MS = 1000;

/** Akhir permainan. "x" = sampai tinggal satu pemain */
export const LENGTHS = ["30", "20", "10", "x"] as const;
export type Length = (typeof LENGTHS)[number];
/**
 * Mode Kilat: tiap pemain langsung memegang satu petak dari tiap kelas harga (murah, sedang, mahal).
 * Harga petaknya dipotong dari modal, jadi total kekayaan awal semua orang sama walaupun petaknya diundi.
 */
export const KILAT = { rounds: 10, worth: 2200, deal: [[0, 1, 2], [3, 4, 5], [6, 7]] };
/** Di mode "x", mulai putaran ini gaji berhenti dan sewa terus naik, supaya permainannya pasti selesai */
export const DRY = 12, STEP = 5;
/** Pengali sewa di mode "x": 1 dulu, 2 mulai putaran 12, 3 mulai putaran 17, dan seterusnya */
export const heat = (round: number) => (round < DRY ? 1 : 2 + Math.floor((round - DRY) / STEP));

/** Kartu aksi: disimpan, paling banyak satu per orang, dan isinya rahasia */
export type ActionId = "tolak" | "gratis" | "diskon" | "ambil3" | "ambilmark" | "bebas" | "langkah" | "gusur" | "palak" | "lapor" | "kilat";
export const ACTIONS: Record<ActionId, { name: string; about: string; /** Kapan bisa dipakai */ when: string; /** Lembar di tumpukan */ n: number }> = {
  tolak: { name: "Tolak!", about: "Batalkan ambil alih atau kartu yang ditujukan ke kamu.", when: "Ditawarkan otomatis saat kamu diserang", n: 3 },
  gratis: { name: "Bebas Sewa", about: "Tidak bayar sewa satu kali.", when: "Saat kena sewa", n: 2 },
  diskon: { name: "Diskon 50%", about: "Bayar setengah sewa satu kali.", when: "Saat kena sewa", n: 3 },
  ambil3: { name: "Akuisisi", about: "Ambil petak lawan yang kamu tempati, sampai 3 rumah, tanpa bayar.", when: "Saat berhenti di petak lawan", n: 2 },
  ambilmark: { name: "Rebut Landmark", about: "Ambil landmark lawan yang kamu tempati, tanpa bayar.", when: "Saat berhenti di landmark lawan", n: 1 },
  kilat: { name: "Bangun Kilat", about: "Naik 2 tingkat sekaligus dengan harga satu tingkat.", when: "Saat berhenti di petakmu sendiri", n: 3 },
  bebas: { name: "Bebas Penjara", about: "Langsung bebas, lalu lempar dadu.", when: "Saat kamu tertahan", n: 1 },
  langkah: { name: "Langkah Pilihan", about: "Ganti lemparan dadu dengan 1 sampai 6 langkah pilihanmu.", when: "Sebelum lempar dadu", n: 3 },
  gusur: { name: "Gusur", about: "Robohkan satu rumah lawan di petak mana saja. Landmark kebal.", when: "Sebelum lempar dadu", n: 2 },
  palak: { name: "Palak", about: "Ambil 200 dari satu pemain.", when: "Sebelum lempar dadu", n: 2 },
  lapor: { name: "Lapor", about: "Kirim satu pemain ke penjara.", when: "Sebelum lempar dadu", n: 2 },
};
export const PALAK = 200;

export type Effect =
  | { money: number } | { each: number } | { to: number } | { back: number } | { jail: true } | { repair: number }
  /** Pajak sekian persen kekayaan, gaji, ke stasiun berikutnya, dan satu rumah di petak terbaikmu roboh */
  | { wealth: number } | { salary: true } | { station: true } | { quake: true }
  /** Semua orang kehilangan satu rumah; semua orang bayar ke kas */
  | { quakeAll: true } | { all: number }
  /** Untung-untungan dapat atau bayar; ambil dari yang paling kaya; beri ke yang paling miskin */
  | { gamble: number } | { rob: number } | { alms: number }
  /** Jalan lagi; lewat satu giliran; tukar tempat dengan pemain acak; ke lahan kosong terdekat */
  | { again: true } | { skip: true } | { swap: true } | { vacant: true }
  /** Sewa petakmu dobel sampai giliranmu berikutnya; dapat kartu aksi; kartu aksimu hilang */
  | { boost: true } | { action: true } | { drop: true };
export interface Theme {
  id: ThemeId; name: string; about: string; unit: string;
  board: Tile[]; tiles: string[];
  /** Nama petak kartu */
  chance: string;
  /** Sebutan satu bangunan, dan nama tingkat tertinggi */
  house: string; landmark: string;
  cards: { text: string; fx: Effect }[];
  news: News[];
}
/** Kejadian yang mengenai seluruh papan, tiap NEWS_EVERY putaran. rent, build, dan salary berlaku NEWS_LAST putaran; pay langsung selesai. */
export type NewsFx = { rent: number; on: number[] | "station" | "util" } | { build: number } | { salary: number } | { pay: number };
export interface News { text: string; fx: NewsFx }
export const NEWS_EVERY = 5, NEWS_LAST = 2;

const PRICES = [[60, 60], [100, 100, 120], [140, 140, 160], [180, 180, 200], [220, 220, 240], [260, 260, 280], [300, 300, 320], [350, 400]];
/**
 * Papan ditulis per sisi: "2 Padang" = lahan kelompok 2, "S" stasiun, "U" utilitas, "X" pajak, "C" kartu.
 * Harga lahan mengikuti urutannya di kelompok, jadi letaknya boleh diacak sesuka tema.
 */
function lay(corners: [string, string, string, string], chance: string, sides: [string, string, string, string]) {
  const board: Tile[] = [], tiles: string[] = [], seen = PRICES.map(() => 0);
  sides.forEach((side, k) => {
    board.push({ t: (["start", "jail", "free", "gotojail"] as const)[k] }); tiles.push(corners[k]);
    for (const slot of side.split(", ")) {
      const kind = slot[0], name = slot.slice(2);
      board.push(kind === "C" ? { t: "card" } : kind === "X" ? { t: "tax" } : kind === "S" ? { t: "station", price: 200 } : kind === "U" ? { t: "util", price: 150 } : { t: "prop", group: +kind, price: PRICES[+kind][seen[+kind]++] });
      tiles.push(name || chance);
    }
  });
  return { board, tiles, chance };
}
type Go = { go: string };
/** Kartu "pergi ke" ditulis dengan nama petaknya */
const theme = (x: Omit<Theme, "board" | "tiles" | "chance" | "cards" | "news">, map: ReturnType<typeof lay>, cards: [string, Effect | Go][], news: [string, NewsFx][]): Theme =>
  ({ ...x, ...map, news: news.map(([text, fx]) => ({ text, fx })), cards: cards.map(([text, fx]) => ({ text, fx: "go" in fx ? { to: map.tiles.indexOf(fx.go) } : fx })) });

export const THEMES: Record<ThemeId, Theme> = {
  normal: theme({ id: "normal", name: "Normal", about: "Keliling kota-kota di Indonesia. Papan paling seimbang.", unit: "jt", house: "rumah", landmark: "Landmark" },
    lay(["Start", "Penjara", "Parkir Gratis", "Masuk Penjara"], "Kartu", [
      "0 Tegal, C, 0 Cirebon, X Pajak Jalan, S Stasiun Gambir, 1 Solo, C, 1 Malang, 1 Kediri",
      "2 Padang, U Listrik, 2 Jambi, 2 Palembang, S Stasiun Tugu, 3 Manado, C, 3 Ambon, 3 Makassar",
      "4 Bogor, C, 4 Bekasi, 4 Depok, S Stasiun Bandung, 5 Semarang, 5 Yogyakarta, U Air Bersih, 5 Denpasar",
      "6 Balikpapan, 6 Batam, C, 6 Medan, S Stasiun Pasar Turi, C, 7 Surabaya, X Pajak Mewah, 7 Jakarta",
    ]), [
      ["Deposito cair", { money: 100 }], ["Warisan kakek turun", { money: 150 }], ["Juara lomba tujuhbelasan", { money: 50 }],
      ["Bayar dokter gigi", { money: -50 }], ["Kena tilang di perempatan", { money: -75 }], ["Kamu ulang tahun, semua patungan", { each: 25 }],
      ["Pulang kampung", { go: "Start" }], ["Dapat tiket promo ke Jakarta", { go: "Jakarta" }], ["Liburan mendadak ke Denpasar", { go: "Denpasar" }],
      ["Ketinggalan kereta, naik yang berikutnya", { station: true }], ["Salah jalan", { back: 3 }], ["Razia malam", { jail: true }],
      ["Renovasi semua bangunan", { repair: 25 }], ["Musim liburan, kotamu ramai", { boost: true }], ["Survei lahan baru", { vacant: true }],
      ["Gempa kecil", { quake: true }], ["Pajak kekayaan", { wealth: 10 }], ["Bangun kesiangan", { skip: true }],
    ], [
      ["Musim mudik", { rent: 2, on: "station" }], ["Libur panjang di selatan", { rent: 2, on: [5] }], ["Promo toko bangunan", { build: 0.5 }],
      ["Kereta mogok nasional", { rent: 0, on: "station" }], ["Bansos cair", { pay: 100 }], ["Pajak dadakan", { pay: -75 }],
    ]),
  wni: theme({ id: "wni", name: "WNI Simulator", about: "Paling banyak kartu Nasib. Hidup tidak bisa ditebak.", unit: "jt", house: "lapak", landmark: "Ruko Legendaris" },
    lay(["Gajian", "Kejebak Macet", "Tanggal Merah", "Ban Bocor"], "Nasib", [
      "C, 0 Gerobak Cilok, 0 Angkringan, S Pangkalan Ojek, C, 1 Warkop, 1 Warteg, U Token Listrik, 1 Burjo",
      "C, 2 Kos 3x3, 2 Kontrakan Petak, 2 Kos Eksklusif, X Iuran RT, C, 3 Laundry Kiloan, 3 Konter Pulsa, 3 Fotokopian",
      "4 Toko Kelontong, S Terminal, 4 Bengkel Motor, C, 4 Pom Mini, 5 Lapangan Futsal, C, 5 Warnet, 5 Kafe Kopi Susu",
      "6 Minimarket, C, 6 Rumah Makan Padang, U Galon Isi Ulang, 6 Gedung Kondangan, S Stasiun KRL, 7 Perumahan Cluster, C, 7 Ruko Pinggir Jalan",
    ]), [
      ["THR cair", { money: 200 }], ["Nemu uang di saku celana", { money: 50 }], ["Motor turun mesin", { money: -100 }], ["Paket COD datang, lupa pernah pesan", { money: -75 }],
      ["Arisan keluar namamu", { each: 50 }], ["Kondangan tiga kali seminggu", { each: -25 }], ["Tetangga pinjam duit, entah kapan balik", { alms: 100 }],
      ["Diajak investasi bodong di grup keluarga", { gamble: 200 }], ["Iuran tujuhbelasan, semua ikut bayar", { all: 50 }], ["Banjir, semua kerendam", { quakeAll: true }],
      ["Hujan deras, semua jalan macet", { jail: true }], ["Dompet ketinggalan di rumah", { back: 3 }], ["Ikut rombongan mudik", { station: true }],
      ["Ternyata besok libur, gas lagi", { again: true }], ["Ketiduran, turun di tempat orang", { swap: true }], ["Warungmu viral", { boost: true }],
      ["Punya kenalan orang dalam", { action: true }], ["Masuk angin", { skip: true }],
    ], [
      ["Lebaran, semua cari makan", { rent: 2, on: [0, 1] }], ["Gajian dobel", { salary: 2 }], ["Mati lampu se-kecamatan", { rent: 0, on: "util" }],
      ["Tukang lagi sepi order", { build: 0.5 }], ["Mudik massal", { rent: 2, on: "station" }], ["Iuran keamanan naik", { pay: -75 }],
    ]),
  it: theme({ id: "it", name: "IT Daily", about: "Banyak node dan utilitas, dan server bisa mati serentak.", unit: "cr", house: "server", landmark: "Region Utama" },
    lay(["Sprint Baru", "War Room", "WFH", "Prod Down"], "Tiket", [
      "0 Landing Page, 0 Form Kontak, U DNS, C, S CDN, 1 Service OTP, 1 Service Login, 1 Service Profil, X Lisensi Software",
      "S Load Balancer, 2 Search, 2 Notifikasi, C, 2 Chat, 3 Invoice, U CI/CD, 3 Keranjang, 3 Payment",
      "C, 4 Dashboard, 4 Data Pipeline, 4 Machine Learning, S Message Queue, 5 Monitoring, 5 Log Analytics, C, 5 Object Storage",
      "6 Cluster, U Backup, 6 Service Mesh, 6 Secret Vault, S API Gateway, C, 7 Data Center, X Tagihan Cloud, 7 Database Utama",
    ]), [
      ["Bug bounty cair", { money: 150 }], ["SSL expired, bayar lembur", { money: -50 }], ["Query tanpa index, tagihan melonjak", { money: -100 }],
      ["Semua pakai library buatanmu", { each: 25 }], ["Kalah taruhan estimasi, traktir kopi", { each: -25 }], ["Beli kripto pakai uang kantor", { gamble: 250 }],
      ["Deploy mulus", { go: "Sprint Baru" }], ["Dipanggil benerin Database Utama", { go: "Database Utama" }], ["Hotfix di Payment", { go: "Payment" }],
      ["Rollback besar", { back: 6 }], ["Deploy Jumat sore", { jail: true }], ["Traffic dialihkan ke node lain", { station: true }],
      ["CI lolos sekali coba", { again: true }], ["Region down, semua kena", { quakeAll: true }], ["Produkmu trending", { boost: true }],
      ["Dikasih akses admin", { action: true }], ["Laptop ketumpahan kopi", { drop: true }], ["Tagihan autoscaling", { repair: 30 }],
    ], [
      ["Server down, semua node offline", { rent: 0, on: "station" }], ["Flash sale 12.12", { rent: 2, on: [3] }], ["Kredit cloud gratis", { build: 0.5 }],
      ["Traffic lagi viral", { rent: 2, on: "station" }], ["Investor masuk", { pay: 100 }], ["Kebocoran data, semua kena denda", { pay: -75 }],
    ]),
  corporate: theme({ id: "corporate", name: "Corporate", about: "Paling banyak potongan, tapi banyak jalan buat sikut-sikutan.", unit: "poin", house: "staf", landmark: "Divisi Sendiri" },
    lay(["Tanggal Gajian", "Rapat Tanpa Agenda", "Cuti Bersama", "Dipanggil HR"], "Memo", [
      "0 Pantry, X Iuran Koperasi, 0 Ruang Fotokopi, C, 1 Resepsionis, 1 Gudang ATK, C, 1 Pos Satpam, U Genset",
      "C, 2 Kubikel, 2 Meeting Room Kecil, S Lift Karyawan, 2 Ruang Training, 3 Tim Finance, 3 Tim Legal, C, 3 Tim HR",
      "4 Tim Marketing, 4 Tim Sales, X Denda Telat Absen, 4 Tim IT, C, 5 Ballroom, 5 Kantin, U Wi-Fi Kantor, 5 Perpustakaan",
      "C, 6 Ruang Supervisor, 6 Ruang Manajer, 6 Ruang GM, S Lift Direksi, C, 7 Ruang Direktur, X Potongan Gaji, 7 Lantai Paling Atas",
    ]), [
      ["Bonus tahunan cair", { salary: true }], ["Reimburse tahun lalu disetujui", { money: 75 }], ["Laptop kantor hilang", { money: -100 }],
      ["Patungan kue ulang tahun bos", { all: 25 }], ["Kamu bendahara arisan kantor", { each: 25 }], ["Anggaran divisi lain dialihkan ke kamu", { rob: 100 }],
      ["Traktir anak magang", { alms: 75 }], ["Cuti disetujui", { go: "Cuti Bersama" }], ["Presentasi di depan direksi", { go: "Lantai Paling Atas" }],
      ["Dipindah kembali ke Kubikel", { go: "Kubikel" }], ["Revisi lagi, revisi lagi", { back: 4 }], ["Diundang rapat tanpa agenda", { jail: true }],
      ["Restrukturisasi, tukar meja", { swap: true }], ["Promosi jabatan", { boost: true }], ["Kenal dekat dengan orang HR", { action: true }],
      ["Salah kirim ke grup besar", { skip: true }], ["Audit internal, semua ruangan diperiksa", { repair: 30 }], ["Potongan PPh 21", { wealth: 10 }],
    ], [
      ["Kejar target akhir kuartal", { rent: 2, on: [4] }], ["Bonus tahunan, gaji dobel", { salary: 2 }], ["Lift rusak semua", { rent: 0, on: "station" }],
      ["Rekrutmen besar-besaran", { build: 0.5 }], ["Kunjungan komisaris", { rent: 2, on: [6, 7] }], ["Efisiensi anggaran", { pay: -75 }],
    ]),
  kos: theme({ id: "kos", name: "Anak Kos", about: "Tagihan bulanan di mana-mana, dan Ibu Kos selalu ingat.", unit: "rb", house: "kamar", landmark: "Kos Sultan" },
    lay(["Kiriman Ortu", "Kekunci di Luar", "Libur Semester", "Lewat Jam Malam"], "Drama Kos", [
      "0 Burjo, C, 0 Warteg, U Token Listrik, 1 Fotokopian, 1 Rental Printer, C, 1 Jilid Skripsi, S Angkot Kampus",
      "2 Laundry Kiloan, 2 Jasa Setrika, C, 2 Cuci Sepatu, U Wi-Fi Kos, 3 Pecel Lele, 3 Ayam Geprek, C, 3 Seblak Prasmanan",
      "S Pangkalan Ojol, 4 Konter Kuota, 4 Barbershop, C, 4 Warung Madura, 5 Rental PS, X Uang Kebersihan, 5 Warnet, 5 Kedai Kopi",
      "C, 6 Kos Putra, 6 Kos Putri, U Galon Isi Ulang, 6 Kos Campur, C, S Motor Teman, 7 Kos Eksklusif, 7 Apartemen Studio",
    ]), [
      ["Beasiswa cair", { money: 200 }], ["Ngajar les privat", { money: 100 }], ["Ibu kos nagih uang sewa", { money: -100 }], ["Kipas angin rusak, beli baru", { money: -50 }],
      ["Jualan camilan ke teman satu kos", { each: 25 }], ["Ulang tahunmu ketahuan, disuruh traktir", { each: -25 }], ["Patungan beli rice cooker", { all: 50 }],
      ["Minta makan ke teman yang baru gajian", { rob: 75 }], ["Teman belum dikirim uang, kamu talangi", { alms: 75 }], ["Paket kiriman dari rumah datang", { go: "Kiriman Ortu" }],
      ["Diajak nugas di Apartemen Studio", { go: "Apartemen Studio" }], ["Angkot penuh, tunggu yang berikutnya", { station: true }], ["Pulang lewat tengah malam", { jail: true }],
      ["Atap bocor, satu kamar kosong", { quake: true }], ["Musim mahasiswa baru, kamarmu rebutan", { boost: true }], ["Akrab sama penjaga kos", { action: true }],
      ["Tukar kamar sama teman", { swap: true }], ["Kiriman telat, puasa dulu", { skip: true }],
    ], [
      ["Awal bulan, kiriman dobel", { salary: 2 }], ["Token habis, satu kos gelap", { rent: 0, on: "util" }], ["Musim skripsi, printer antre", { rent: 2, on: [1] }],
      ["Mahasiswa baru cari kos", { rent: 2, on: [6, 7] }], ["Tukang langganan ibu kos lagi kosong", { build: 0.5 }], ["Uang kas kos ditagih", { pay: -75 }],
    ]),
  jakarta: theme({ id: "jakarta", name: "Jalanan Jakarta", about: "Dari Tanah Abang sampai SCBD, naik MRT dan KRL. Awas banjir.", unit: "jt", house: "lantai", landmark: "Pencakar Langit" },
    lay(["Bundaran HI", "Pos Polisi", "Car Free Day", "Razia Ganjil Genap"], "Info Lalin", [
      "0 Tanah Abang, 0 Senen, C, S KRL Manggarai, X Parkir Liar, 1 Glodok, 1 Kota Tua, C, 1 Mangga Dua",
      "2 Jatinegara, C, 2 Cawang, 2 Tebet, U Gardu Listrik, 3 Grogol, S KRL Palmerah, 3 Slipi, 3 Cempaka Putih",
      "4 Fatmawati, S MRT Lebak Bulus, 4 Cipete, 4 Blok M, X Tol Dalam Kota, 5 Pluit, 5 Kelapa Gading, C, 5 Kemang",
      "6 Kuningan, U Pompa Air, 6 Menteng, 6 Senayan, S MRT Dukuh Atas, X Pajak Reklame, 7 Sudirman, C, 7 SCBD",
    ]), [
      ["Menang tender gedung baru", { money: 150 }], ["Dapat doorprize di pameran", { money: 75 }], ["Mobil diderek", { money: -100 }], ["Parkir di mal seharian", { money: -50 }],
      ["Jual tiket konser ke teman-teman", { each: 25 }], ["Hujan deras, kamu yang bayar taksi", { each: -25 }], ["Foto-foto di Bundaran HI", { go: "Bundaran HI" }],
      ["Nongkrong di Blok M", { go: "Blok M" }], ["Meeting dadakan di SCBD", { go: "SCBD" }], ["Belanja grosir di Tanah Abang", { go: "Tanah Abang" }],
      ["Naik kereta biar tidak kena macet", { station: true }], ["Putar baliknya jauh banget", { back: 5 }], ["Nyelonong masuk jalur busway", { jail: true }],
      ["Lampu hijau terus", { again: true }], ["Lampu merah paling lama se-Jakarta", { skip: true }], ["Proyek galian, semua bangunan retak", { quakeAll: true }],
      ["Kawasanmu masuk berita", { boost: true }], ["PBB naik", { wealth: 10 }],
    ], [
      ["Banjir, Kemang sampai Pluit terendam", { rent: 0, on: [5] }], ["Jam pulang kantor, kereta penuh", { rent: 2, on: "station" }], ["Konser besar di Senayan", { rent: 2, on: [6] }],
      ["Tanah Abang diserbu pembeli", { rent: 2, on: [0] }], ["Izin bangunan dipermudah", { build: 0.5 }], ["Bantuan warga cair", { pay: 100 }],
    ]),
};

/** "2 rumah", "Landmark", atau "tanah" */
export const levelName = (t: Theme, level: number) => (level === LANDMARK ? t.landmark : level ? `${level} ${t.house}` : "tanah");
/** Nama semua petak jenis itu di tema ini */
export const named = (t: Theme, kind: Tile["t"]) => t.tiles.filter((_, i) => t.board[i].t === kind);

/** Efek kartu pasif dalam kata-kata, untuk panduan */
export function effectText(fx: Effect, t: Theme): string {
  if ("money" in fx) return fx.money > 0 ? `Dapat ${fx.money}` : `Bayar ${-fx.money}`;
  if ("each" in fx) return fx.each > 0 ? `Dapat ${fx.each} dari tiap pemain` : `Bayar ${-fx.each} ke tiap pemain`;
  if ("to" in fx) return fx.to === 0 ? `Maju ke ${t.tiles[0]}, dapat ${SALARY}, dan boleh bangun satu tingkat` : fx.to === FREE ? `Maju ke ${t.tiles[FREE]}, ambil semua uang kas` : `Maju ke ${t.tiles[fx.to]}`;
  if ("back" in fx) return `Mundur ${fx.back} petak`;
  if ("jail" in fx) return `Masuk ${t.tiles[JAIL]}, giliran pindah`;
  if ("repair" in fx) return `Bayar ${fx.repair} untuk tiap petak dan tiap ${t.house}mu`;
  if ("wealth" in fx) return `Bayar ${fx.wealth}% dari total kekayaanmu`;
  if ("salary" in fx) return `Dapat ${SALARY}`;
  if ("station" in fx) return `Maju ke yang terdekat di depanmu: ${named(t, "station").join(", ")}`;
  if ("quake" in fx) return `Satu ${t.house} di petakmu yang paling mahal hilang. ${t.landmark} aman`;
  if ("quakeAll" in fx) return `Semua pemain kehilangan satu ${t.house} di petak termahalnya. ${t.landmark} aman`;
  if ("all" in fx) return `Semua pemain bayar ${fx.all} ke kas`;
  if ("gamble" in fx) return `Untung-untungan: dapat ${fx.gamble} atau bayar ${fx.gamble}`;
  if ("rob" in fx) return `Ambil ${fx.rob} dari lawan yang uangnya paling banyak`;
  if ("alms" in fx) return `Beri ${fx.alms} ke lawan yang uangnya paling sedikit`;
  if ("again" in fx) return "Jalan sekali lagi";
  if ("skip" in fx) return "Giliranmu berikutnya dilewati";
  if ("swap" in fx) return "Tukar tempat dengan satu pemain acak yang tidak tertahan";
  if ("vacant" in fx) return "Maju ke lahan kosong terdekat, boleh langsung dibeli";
  if ("boost" in fx) return "Semua sewa petakmu dobel sampai giliranmu berikutnya";
  if ("action" in fx) return "Dapat satu kartu aksi";
  return "Kartu aksi yang kamu simpan hilang";
}
/** Kabar baik, buruk, atau belum tentu; untuk warna kartunya */
export function moodOf(fx: Effect): "good" | "bad" | "maybe" {
  if ("money" in fx) return fx.money > 0 ? "good" : "bad";
  if ("each" in fx) return fx.each > 0 ? "good" : "bad";
  if ("salary" in fx || "rob" in fx || "again" in fx || "boost" in fx || "action" in fx || "vacant" in fx) return "good";
  if ("to" in fx) return fx.to === 0 || fx.to === FREE ? "good" : "maybe";
  return "gamble" in fx || "swap" in fx || "station" in fx || "back" in fx ? "maybe" : "bad";
}
/** Pengali sewa petak i selama kejadian itu berlaku */
export function newsRent(t: Theme, fx: NewsFx | null | undefined, i: number) {
  if (!fx || !("rent" in fx)) return 1;
  const tile = t.board[i];
  return (Array.isArray(fx.on) ? tile.t === "prop" && fx.on.includes(tile.group) : tile.t === fx.on) ? fx.rent : 1;
}
export const newsBuild = (fx: NewsFx | null | undefined) => (fx && "build" in fx ? fx.build : 1);
/** Efek kejadian dalam kata-kata */
export function newsText(fx: NewsFx, t: Theme): string {
  if ("rent" in fx) {
    const on = fx.on, where = (Array.isArray(on) ? t.tiles.filter((_, i) => { const x = t.board[i]; return x.t === "prop" && on.includes(x.group); }) : named(t, on)).join(", ");
    return fx.rent ? `Sewa ${fx.rent}x di ${where}` : `Gratis sewa di ${where}`;
  }
  if ("build" in fx) return "Biaya membangun setengah harga";
  if ("salary" in fx) return `Gaji lewat ${t.tiles[0]} jadi ${SALARY * fx.salary}`;
  return fx.pay > 0 ? `Semua pemain dapat ${fx.pay}` : `Semua pemain bayar ${-fx.pay} ke kas`;
}
export const newsGood = (fx: NewsFx) => ("pay" in fx ? fx.pay > 0 : !("rent" in fx) || fx.rent > 0);
