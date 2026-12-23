// Data papan dan tema. Tanpa import runtime karena client juga memakainya.
// Tema baru = satu entri di THEMES; aturan main tidak perlu disentuh.
export type ThemeId = "normal" | "wni" | "it" | "corporate";

export type Tile =
  | { t: "start" | "jail" | "free" | "gotojail" | "card" | "tax" }
  | { t: "prop"; group: number; price: number }
  | { t: "station"; price: number };

const P = (group: number, price: number): Tile => ({ t: "prop", group, price });
const S: Tile = { t: "station", price: 150 };
/** 24 petak, searah jarum jam dari pojok kiri bawah */
export const BOARD: Tile[] = [
  { t: "start" }, P(0, 60), { t: "card" }, P(0, 80), S, P(1, 100),
  { t: "jail" }, P(1, 120), P(2, 140), P(2, 160), { t: "card" }, P(3, 180),
  { t: "free" }, P(3, 200), P(4, 220), P(4, 240), S, { t: "card" },
  { t: "gotojail" }, P(5, 280), P(5, 300), { t: "tax" }, P(6, 350), P(6, 400),
];
export const SIZE = BOARD.length, JAIL = 6;
export const START_CASH = 1500, SALARY = 150, TAX = 100, BAIL = 50, ROUNDS = 20, MAX_LEVEL = 3;

export const buildCost = (price: number) => Math.round(price / 20) * 10;
const five = (n: number) => Math.round(n / 5) * 5;
/** level 0 = lahan kosong */
export const rentOf = (price: number, level: number, fullSet: boolean) =>
  five(price * 0.12 * (level ? [0, 6, 14, 24][level] : fullSet ? 2 : 1));
export const stationRent = (owned: number) => (owned > 1 ? 100 : 40);

export type Effect =
  | { money: number } | { each: number } | { to: number } | { back: number } | { jail: true } | { repair: number };
export interface Theme {
  id: ThemeId; name: string; about: string; unit: string;
  tiles: string[];
  /** Nama tingkat bangunan 1-3 */
  levels: [string, string, string];
  cards: { text: string; fx: Effect }[];
}

/** Efek kartu sama di semua tema supaya seimbang; yang beda ceritanya. */
const FX: Effect[] = [
  { money: 100 }, { money: 150 }, { money: 50 }, { money: -50 }, { money: -100 }, { money: -75 },
  { each: 25 }, { each: -25 }, { to: 0 }, { to: 12 }, { to: 23 }, { back: 3 }, { jail: true }, { repair: 25 },
];
const cards = (texts: string[]) => texts.map((text, i) => ({ text, fx: FX[i] }));

export const THEMES: Record<ThemeId, Theme> = {
  normal: {
    id: "normal", name: "Normal", about: "Keliling kota-kota di Indonesia.", unit: "jt",
    tiles: ["Start", "Tegal", "Kartu", "Cirebon", "Stasiun", "Solo", "Penjara", "Malang", "Padang", "Manado", "Kartu", "Bogor", "Parkir Gratis", "Semarang", "Yogyakarta", "Makassar", "Bandara", "Kartu", "Masuk Penjara", "Medan", "Bandung", "Pajak", "Surabaya", "Jakarta"],
    levels: ["Rumah", "Ruko", "Hotel"],
    cards: cards(["Deposito cair", "Warisan kakek turun", "Juara lomba tujuhbelasan", "Bayar dokter gigi", "Atap bocor, panggil tukang", "Kena denda parkir", "Kamu ulang tahun, semua patungan", "Traktir semua pemain", "Langsung ke Start", "Istirahat di Parkir Gratis", "Diundang ke Jakarta", "Salah jalan, mundur 3 petak", "Masuk Penjara", "Renovasi semua bangunan"]),
  },
  wni: {
    id: "wni", name: "WNI Simulator", about: "Dari gerobak kaki lima sampai ruko di kota.", unit: "jt",
    tiles: ["Gajian", "Gerobak Cilok", "Nasib", "Angkringan", "Pangkalan Ojek", "Warkop", "Kejebak Macet", "Warteg", "Kos 3x3", "Kontrakan Petak", "Nasib", "Laundry Kiloan", "Tanggal Merah", "Konter Pulsa", "Fotokopian", "Toko Kelontong", "Terminal", "Nasib", "Ban Bocor", "Lapangan Futsal", "Kafe Kopi Susu", "PPN", "Perumahan Cluster", "Ruko Pinggir Jalan"],
    levels: ["Buka lapak", "Pasang neon box", "Buka cabang"],
    cards: cards(["THR cair", "Arisan keluar namamu", "Nemu uang di saku celana", "Kondangan tiga kali seminggu", "Motor turun mesin", "Paket COD datang, lupa pernah pesan", "Jadi panitia, semua bayar iuran", "Ditagih patungan kado", "Gajian lebih cepat", "Ternyata besok tanggal merah", "Dapat harga teman untuk ruko", "Dompet ketinggalan, balik 3 petak", "Hujan, semua jalan macet", "Tagihan listrik semua usaha naik"]),
  },
  it: {
    id: "it", name: "IT Daily", about: "Kumpulkan service, hindari prod down.", unit: "cr",
    tiles: ["Sprint Baru", "Landing Page", "Tiket", "Form Kontak", "CDN", "Service OTP", "War Room", "Service Login", "Search", "Notifikasi", "Tiket", "Invoice", "WFH", "Payment", "Dashboard", "Data Pipeline", "Load Balancer", "Tiket", "Prod Down", "Message Queue", "Cluster", "Tagihan Cloud", "API Gateway", "Database Utama"],
    levels: ["1 replica", "Autoscaling", "Multi-region"],
    cards: cards(["Bug bounty cair", "Klien bayar invoice lama", "Refund server yang lupa dimatikan", "SSL expired, bayar lembur", "Query tanpa index, tagihan melonjak", "Laptop ketumpahan kopi", "Semua pakai library buatanmu", "Kalah taruhan estimasi, traktir kopi", "Deploy mulus, sprint baru", "Meeting batal, lanjut WFH", "Dipanggil benerin Database Utama", "Rollback 3 petak", "Deploy Jumat sore. Masuk War Room", "Audit keamanan semua service"]),
  },
  corporate: {
    id: "corporate", name: "Corporate", about: "Rebut ruangan, naik jabatan, bertahan dari rapat.", unit: "poin",
    tiles: ["Tanggal Gajian", "Pantry", "Memo", "Ruang Fotokopi", "Lift Barang", "Resepsionis", "Rapat Tanpa Agenda", "Gudang ATK", "Kubikel", "Meeting Room Kecil", "Memo", "Tim Finance", "Cuti Bersama", "Tim Legal", "Tim Marketing", "Tim Sales", "Lift Direksi", "Memo", "Dipanggil HR", "Ballroom", "Ruang Manajer", "Potongan Gaji", "Ruang Direktur", "Lantai Paling Atas"],
    levels: ["Tambah staf", "Tambah anggaran", "Jadi divisi"],
    cards: cards(["Bonus tahunan cair", "Reimburse tahun lalu disetujui", "Uang lembur masuk", "Patungan kue ulang tahun bos", "Laptop kantor hilang", "Salah kirim ke grup besar", "Kamu bendahara arisan kantor", "Traktir satu tim makan siang", "Gajian maju karena libur", "Cuti disetujui", "Diminta presentasi di lantai paling atas", "Revisi lagi, mundur 3 petak", "Diundang rapat tanpa agenda", "Efisiensi, semua ruangan diaudit"]),
  },
};
