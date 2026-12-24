// Data papan dan tema. Tanpa import runtime karena client juga memakainya.
// Tema baru = satu entri di THEMES; aturan main tidak perlu disentuh.
export type ThemeId = "normal" | "wni" | "it" | "corporate";

export type Tile =
  | { t: "start" | "jail" | "free" | "gotojail" | "card" | "tax" }
  | { t: "prop"; group: number; price: number }
  | { t: "station"; price: number }
  /** Sewanya kelipatan jumlah dadu */
  | { t: "util"; price: number };

const P = (group: number, price: number): Tile => ({ t: "prop", group, price });
const S: Tile = { t: "station", price: 200 }, U: Tile = { t: "util", price: 150 }, C: Tile = { t: "card" }, X: Tile = { t: "tax" };
/** 40 petak, searah jarum jam dari pojok kiri bawah */
export const BOARD: Tile[] = [
  { t: "start" }, P(0, 60), C, P(0, 60), X, S, P(1, 100), C, P(1, 100), P(1, 120),
  { t: "jail" }, P(2, 140), U, P(2, 140), P(2, 160), S, P(3, 180), C, P(3, 180), P(3, 200),
  { t: "free" }, P(4, 220), C, P(4, 220), P(4, 240), S, P(5, 260), P(5, 260), U, P(5, 280),
  { t: "gotojail" }, P(6, 300), P(6, 300), C, P(6, 320), S, C, P(7, 350), X, P(7, 400),
];
export const SIZE = BOARD.length, JAIL = 10;
export const START_CASH = 1500, SALARY = 200, TAX = 100, BAIL = 50, MAX_LEVEL = 4;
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

/** Akhir permainan. "x" = sampai tinggal satu pemain */
export const LENGTHS = ["30", "20", "x"] as const;
export type Length = (typeof LENGTHS)[number];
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
  /** Pajak 10% kekayaan, gaji, ke stasiun berikutnya, dan satu rumah di petak terbaikmu roboh */
  | { wealth: number } | { salary: true } | { station: true } | { quake: true };
export interface Theme {
  id: ThemeId; name: string; about: string; unit: string;
  tiles: string[];
  /** Sebutan satu bangunan, dan nama tingkat tertinggi */
  house: string; landmark: string;
  cards: { text: string; fx: Effect }[];
}

/** Efek kartu sama di semua tema supaya seimbang; yang beda ceritanya. */
const FX: Effect[] = [
  { money: 100 }, { money: 150 }, { money: 50 }, { money: -50 }, { money: -100 }, { money: -75 },
  { each: 25 }, { each: -25 }, { to: 0 }, { to: 20 }, { to: 39 }, { back: 3 }, { jail: true }, { repair: 25 },
  { wealth: 10 }, { salary: true }, { station: true }, { quake: true },
];
const cards = (texts: string[]) => texts.map((text, i) => ({ text, fx: FX[i] }));

export const THEMES: Record<ThemeId, Theme> = {
  normal: {
    id: "normal", name: "Normal", about: "Keliling kota-kota di Indonesia.", unit: "jt",
    tiles: ["Start", "Tegal", "Kartu", "Cirebon", "Pajak Jalan", "Stasiun Gambir", "Solo", "Kartu", "Malang", "Kediri", "Penjara", "Padang", "Listrik", "Jambi", "Palembang", "Stasiun Tugu", "Manado", "Kartu", "Ambon", "Makassar", "Parkir Gratis", "Bogor", "Kartu", "Bekasi", "Depok", "Stasiun Bandung", "Semarang", "Yogyakarta", "Air Bersih", "Denpasar", "Masuk Penjara", "Balikpapan", "Batam", "Kartu", "Medan", "Stasiun Pasar Turi", "Kartu", "Surabaya", "Pajak Mewah", "Jakarta"],
    house: "rumah", landmark: "Landmark",
    cards: cards(["Deposito cair", "Warisan kakek turun", "Juara lomba tujuhbelasan", "Bayar dokter gigi", "Atap bocor, panggil tukang", "Kena denda parkir", "Kamu ulang tahun, semua patungan", "Traktir semua pemain", "Langsung ke Start", "Istirahat di Parkir Gratis", "Diundang ke Jakarta", "Salah jalan, mundur 3 petak", "Masuk Penjara", "Renovasi semua bangunan", "Pajak kekayaan 10%", "Gaji ke-13 cair", "Dapat tiket kereta, ke stasiun berikutnya", "Gempa kecil, satu rumah roboh"]),
  },
  wni: {
    id: "wni", name: "WNI Simulator", about: "Dari gerobak kaki lima sampai ruko di kota.", unit: "jt",
    tiles: ["Gajian", "Gerobak Cilok", "Nasib", "Angkringan", "Iuran RT", "Pangkalan Ojek", "Warkop", "Nasib", "Warteg", "Burjo", "Kejebak Macet", "Kos 3x3", "Token Listrik", "Kontrakan Petak", "Kos Eksklusif", "Halte Bus", "Laundry Kiloan", "Nasib", "Konter Pulsa", "Fotokopian", "Tanggal Merah", "Toko Kelontong", "Nasib", "Bengkel Motor", "Pom Mini", "Terminal", "Lapangan Futsal", "Warnet", "Galon Isi Ulang", "Kafe Kopi Susu", "Ban Bocor", "Minimarket", "Rumah Makan Padang", "Nasib", "Gedung Kondangan", "Stasiun KRL", "Nasib", "Perumahan Cluster", "PPN", "Ruko Pinggir Jalan"],
    house: "lapak", landmark: "Ruko Legendaris",
    cards: cards(["THR cair", "Arisan keluar namamu", "Nemu uang di saku celana", "Kondangan tiga kali seminggu", "Motor turun mesin", "Paket COD datang, lupa pernah pesan", "Jadi panitia, semua bayar iuran", "Ditagih patungan kado", "Gajian lebih cepat", "Ternyata besok tanggal merah", "Dapat harga teman untuk ruko", "Dompet ketinggalan, balik 3 petak", "Hujan, semua jalan macet", "Tagihan listrik semua usaha naik", "Ditegur kantor pajak, bayar 10% kekayaan", "Gajian dobel bulan ini", "Ikut mudik, ke pangkalan berikutnya", "Banjir, satu lapak kerendam"]),
  },
  it: {
    id: "it", name: "IT Daily", about: "Kumpulkan service, hindari prod down.", unit: "cr",
    tiles: ["Sprint Baru", "Landing Page", "Tiket", "Form Kontak", "Lisensi Software", "CDN", "Service OTP", "Tiket", "Service Login", "Service Profil", "War Room", "Search", "DNS", "Notifikasi", "Chat", "Load Balancer", "Invoice", "Tiket", "Keranjang", "Payment", "WFH", "Dashboard", "Tiket", "Data Pipeline", "Machine Learning", "Message Queue", "CI/CD", "Monitoring", "Backup", "Object Storage", "Prod Down", "Cluster", "Service Mesh", "Tiket", "Secret Vault", "API Gateway", "Tiket", "Data Center", "Tagihan Cloud", "Database Utama"],
    house: "server", landmark: "Region Utama",
    cards: cards(["Bug bounty cair", "Klien bayar invoice lama", "Refund server yang lupa dimatikan", "SSL expired, bayar lembur", "Query tanpa index, tagihan melonjak", "Laptop ketumpahan kopi", "Semua pakai library buatanmu", "Kalah taruhan estimasi, traktir kopi", "Deploy mulus, sprint baru", "Meeting batal, lanjut WFH", "Dipanggil benerin Database Utama", "Rollback 3 petak", "Deploy Jumat sore. Masuk War Room", "Audit keamanan semua service", "Audit pajak startup, 10% kekayaan", "Bonus performa cair", "Traffic dialihkan ke node berikutnya", "Disk rusak, satu server mati"]),
  },
  corporate: {
    id: "corporate", name: "Corporate", about: "Rebut ruangan, naik jabatan, bertahan dari rapat.", unit: "poin",
    tiles: ["Tanggal Gajian", "Pantry", "Memo", "Ruang Fotokopi", "Iuran Koperasi", "Lift Barang", "Resepsionis", "Memo", "Gudang ATK", "Pos Satpam", "Rapat Tanpa Agenda", "Kubikel", "Genset", "Meeting Room Kecil", "Ruang Training", "Lift Karyawan", "Tim Finance", "Memo", "Tim Legal", "Tim HR", "Cuti Bersama", "Tim Marketing", "Memo", "Tim Sales", "Tim IT", "Lift Tamu", "Ballroom", "Kantin", "Wi-Fi Kantor", "Perpustakaan", "Dipanggil HR", "Ruang Supervisor", "Ruang Manajer", "Memo", "Ruang GM", "Lift Direksi", "Memo", "Ruang Direktur", "Potongan Gaji", "Lantai Paling Atas"],
    house: "staf", landmark: "Divisi Sendiri",
    cards: cards(["Bonus tahunan cair", "Reimburse tahun lalu disetujui", "Uang lembur masuk", "Patungan kue ulang tahun bos", "Laptop kantor hilang", "Salah kirim ke grup besar", "Kamu bendahara arisan kantor", "Traktir satu tim makan siang", "Gajian maju karena libur", "Cuti disetujui", "Diminta presentasi di lantai paling atas", "Revisi lagi, mundur 3 petak", "Diundang rapat tanpa agenda", "Efisiensi, semua ruangan diaudit", "Potongan PPh 21, 10% kekayaan", "Gaji ke-13 cair", "Salah pencet lift, ke lift berikutnya", "Efisiensi, satu staf pindah divisi"]),
  },
};

/** "2 rumah", "Landmark", atau "tanah" */
export const levelName = (t: Theme, level: number) => (level === LANDMARK ? t.landmark : level ? `${level} ${t.house}` : "tanah");

/** Efek kartu pasif dalam kata-kata, untuk panduan */
export function effectText(fx: Effect, t: Theme): string {
  if ("money" in fx) return fx.money > 0 ? `Dapat ${fx.money}` : `Bayar ${-fx.money}`;
  if ("each" in fx) return fx.each > 0 ? `Dapat ${fx.each} dari tiap pemain` : `Bayar ${-fx.each} ke tiap pemain`;
  if ("to" in fx) return fx.to === 0 ? `Maju ke ${t.tiles[0]}, dapat ${SALARY}, dan boleh bangun satu tingkat` : `Maju ke ${t.tiles[fx.to]}`;
  if ("back" in fx) return `Mundur ${fx.back} petak`;
  if ("jail" in fx) return `Masuk ${t.tiles[JAIL]}, giliran pindah`;
  if ("repair" in fx) return `Bayar ${fx.repair} untuk tiap petak dan tiap bangunanmu`;
  if ("wealth" in fx) return `Bayar ${fx.wealth}% dari total kekayaanmu`;
  if ("salary" in fx) return `Dapat ${SALARY}`;
  if ("station" in fx) return `Maju ke ${t.tiles[5]}, ${t.tiles[15]}, ${t.tiles[25]}, atau ${t.tiles[35]}, mana yang paling dekat di depanmu`;
  return `Satu ${t.house} di petakmu yang paling mahal hilang. ${t.landmark} aman`;
}
