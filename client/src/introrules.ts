// Aturan sebaris-sebaris di pembuka ronde (GameIntro.tsx): paling banyak empat, pendek. Ikut diubah kalau aturannya berubah.
import { readMode } from "../../server/src/pitch";
import { readPool } from "../../server/src/pool-modes";
import type { RoomView } from "../../server/src/protocol";
import { safeOf } from "../../server/src/rempah-map";
import { goalOf } from "../../server/src/uno-rules";

export type Rule = [icon: string, text: string];
type Of = Rule[] | ((view: RoomView) => Rule[]);

const goal = (view: RoomView) =>
  view.game?.kind === "rempah" ? view.game.goal : 0;
const safe = (view: RoomView) =>
  view.game?.kind === "rempah" ? safeOf(view.game.map.size) : 7;

export const RULES: Record<RoomView["gameId"], Of> = {
  satu: (v) => [
    ["🎨", "Cocokkan warna atau simbol"],
    ["📣", "Sisa satu kartu? Tekan UNO!"],
    goalOf(v.mode)
      ? ["🏆", `Duluan ${goalOf(v.mode)} poin menang`]
      : ["🏆", "Kartu habis duluan menang"],
  ],
  capsa: [
    ["⬆️", "Balas dengan jumlah kartu sama, lebih tinggi"],
    ["2️⃣", "3 paling kecil, 2 paling besar"],
    ["🏆", "Kartu habis duluan menang"],
  ],
  blackjack: [
    ["🎯", "Dekati 21, jangan lewat"],
    ["🎩", "Lawan bandar, bukan pemain lain"],
    ["🏆", "8 tangan, chip terbanyak menang"],
  ],
  juragan: [
    ["🏠", "Beli lahan, tagih sewa"],
    ["🎲", "Lengkapi satu warna, baru bisa bangun"],
    ["🏆", "Jadi yang paling kaya"],
  ],
  rempah: (v) => [
    ["🏠", "Kampung 1 poin, bandar 2"],
    ["🎲", "Dadu = panen"],
    ["🏴‍☠️", `Angka 7: lebih dari ${safe(v)}, buang separuh`],
    ["🏆", `Duluan ${goal(v)} poin menang`],
  ],
  jagat: (v) => [
    ["🎲", "Dadu = panen"],
    ["🗑️", `Angka 7: lebih dari ${safe(v)}, buang separuh`],
    ["🐫", "Singkap kabut, kirim karavan"],
    ["🌦️", "Musim terus berganti"],
  ],
  mahjong: [
    ["🀄", "Menang: 4 set + 1 pasang, atau 7 pasang"],
    ["👈", "CHI cuma dari pemain sebelum kamu"],
    ["🏆", "TSUMO ambil sendiri, RON dari buangan"],
  ],
  gaple: [
    ["🔗", "Sambung angka yang sama"],
    ["⏭️", "Tidak punya? Otomatis lewat"],
    ["🏆", "Buntu: titik paling sedikit menang"],
  ],
  qiuqiu: [
    ["✌️", "4 batu jadi dua pasang"],
    ["9️⃣", "Kejar angka 9"],
    ["💰", "Taruhan dan gertak seperti poker"],
  ],
  ceme: [
    ["🎩", "2 batu melawan bandar"],
    ["9️⃣", "Angka belakang paling tinggi menang"],
    ["🔁", "Bandar bergantian"],
  ],
  remi: [
    ["🃏", "Ambil satu, buang satu"],
    ["🔗", "Susun 7 kartu jadi seri atau kembar"],
    ["🏆", "Semua tersusun? Tutup dan menang"],
  ],
  sevens: [
    ["7️⃣", "Tiap lambang dibuka dengan 7"],
    ["↕️", "Sambung satu angka di atas atau bawah"],
    ["🏆", "Kartu habis duluan menang"],
  ],
  cangkul: [
    ["♣️", "Ikuti lambang yang dibuka"],
    ["⛏️", "Tidak punya? Cangkul dari tumpukan"],
    ["🏆", "Kartu habis duluan menang"],
  ],
  bom: [
    ["📦", "Mainkan kartu, lalu buka satu paket"],
    ["💣", "Kena bom tanpa gunting: keluar"],
    ["🏆", "Yang tersisa terakhir menang"],
  ],
  truf: [
    ["🤝", "Yang berhadapan satu tim"],
    ["🔢", "Tebak jumlah trik pakai satu kartu"],
    ["🏆", "Pas dapat poin, meleset minus"],
  ],
  empatsatu: [
    ["♠️", "Kumpulkan satu lambang sampai 41"],
    ["🔁", "Ambil satu, buang satu"],
    ["🏆", "Nilai tertinggi menang"],
  ],
  samgong: [
    ["🎯", "3 kartu, paling dekat ke 30"],
    ["💰", "Pas 30 dibayar dua kali"],
    ["🎩", "Bandar bergiliran"],
  ],
  susun: [
    ["🃏", "Susun 13 kartu jadi 3, 5, 5"],
    ["📈", "Depan paling lemah, belakang paling kuat"],
    ["⚔️", "Tiap baris diadu"],
  ],
  permata: (v) => [
    ["💎", "Ambil satu nampan atau beli satu kartu"],
    ["🛠️", "Perajin memotong harga"],
    ["🏆", `Kejar ${v.mode === "kilat" ? 20 : 36} poin`],
  ],
  duel: [
    ["🤫", "Pilih kartu diam-diam, buka bersamaan"],
    ["🔺", "Serang > Siasat > Tangkis > Serang"],
    ["🏆", "Habiskan nyawa lawan"],
  ],
  padang: [
    ["🍽️", "Ambil satu hidangan, sisanya digeser"],
    ["🍚", "Lauk butuh nasi"],
    ["🌶️", "Kuat cuma 3 cabai"],
  ],
  poker: [
    ["🃏", "2 kartu di tangan, 5 di meja"],
    ["⏫", "Blind naik tiap 4 tangan"],
    ["🏆", "12 tangan, chip terbanyak menang"],
  ],
  werewolf: [
    ["🌙", "Malam: serigala memilih mangsa"],
    ["☀️", "Siang: rembukan, lalu usir satu orang"],
    ["🤫", "Peranmu rahasia"],
  ],
  gambar: [
    ["✏️", "Satu menggambar, yang lain menebak"],
    ["⏱️", "Makin cepat, makin besar poinnya"],
    ["🏆", "Poin terbanyak menang"],
  ],
  ludo: [
    ["6️⃣", "Angka 6 jalan lagi"],
    ["⭐", "Petak bintang aman"],
    ["🏠", "Masuk rumah harus pas"],
  ],
  congklak: [
    ["🐚", "Sebar biji searah jarum jam"],
    ["🔁", "Berakhir di lumbung: jalan lagi"],
    ["🏆", "Lumbung terbanyak menang"],
  ],
  xox: (v) =>
    v.mode === "luas"
      ? [
          ["5️⃣", "Lima berjajar menang"],
          ["↔️", "Papannya tumbuh terus"],
        ]
      : [
          ["3️⃣", "Tiga sejajar dapat poin"],
          v.mode === "hilang"
            ? ["👻", "Cuma 3 tanda, yang terlama hilang"]
            : ["🔁", "Papan penuh diulang"],
          ["🏆", "Duluan 3 poin menang"],
        ],
  ular: (v) => [
    ["🪜", "Naik tangga, turun digigit ular"],
    ["6️⃣", "Angka 6 lempar lagi"],
    ["🎯", "Harus pas di 100"],
    ...(v.mode === "kartu" ? ([["🃏", "Pakai kartu iseng"]] as Rule[]) : []),
  ],
  pool: (v) =>
    readPool(v.mode).nine
      ? [
          ["1️⃣", "Kena bola terkecil dulu"],
          ["9️⃣", "Masukkan bola 9 untuk menang"],
          ["⚠️", "Pelanggaran: lawan taruh bola putih bebas"],
        ]
      : [
          ["🎱", "Habiskan kelompokmu, lalu bola 8"],
          ["🔁", "Masuk? Jalan lagi"],
          ["⚠️", "Pelanggaran: lawan taruh bola putih bebas"],
        ],
  bola: (v) => [
    ["👉", "Sentil pion: tarik lalu lepas"],
    ["🧩", "Susun formasi dulu"],
    ["⚽", `Duluan ${readMode(v.mode).firstTo} gol menang babak`],
  ],
  catur: [
    ["♟️", "Skakmat raja lawan"],
    ["⏱️", "Waktu habis: langkah dipilihkan"],
  ],
  kapal: (v) => [
    ["🚢", "Susun armadamu dulu"],
    v.mode.startsWith("salvo")
      ? ["💥", "Tembakan sebanyak kapal tersisa"]
      : v.mode.startsWith("klasik")
        ? ["🔁", "Menembak bergantian"]
        : ["💥", "Kena? Tembak lagi"],
    ["🏆", "Tenggelamkan semua kapal lawan"],
  ],
  kampung: [
    ["🧩", "Taruh ubin yang tepinya cocok"],
    ["🧑‍🌾", "Boleh tugaskan satu warga"],
    ["🏆", "Poin terbanyak menang"],
  ],
  macanan: [
    ["🐅", "Macan menerkam dengan melompat"],
    ["🧍", "Orang menang kalau macan terkepung"],
  ],
  surakarta: [
    ["↗️", "Geser satu titik, ke segala arah"],
    ["➰", "Makan lewat lingkaran sudut"],
    ["🏆", "Habiskan bidak lawan"],
  ],
  gundu: [
    ["👉", "Sentil gundu keluar lingkaran"],
    ["🔁", "Berhasil? Sentil sekali lagi"],
    ["🏆", "Dapat lebih dari separuh menang"],
  ],
  golf: [
    ["🏌️", "Semua membidik bersamaan"],
    ["💧", "Kena air: tambah 1 pukulan"],
    ["🏆", "Pukulan paling sedikit menang"],
  ],
  boling: [
    ["🎳", "Gantian satu frame"],
    ["✨", "Strike dan spare dapat bonus"],
    ["🏆", "Skor tertinggi menang"],
  ],
  halma: [
    ["🦘", "Geser atau lompat beruntun"],
    ["🏆", "Pindahkan semua pion ke seberang"],
  ],
  labirin: [
    ["🚶", "Jalan satu petak atau pasang pagar"],
    ["🧱", "Pagar bikin lawan memutar"],
    ["🏁", "Duluan sampai seberang menang"],
  ],
  balik: [
    ["🤏", "Jepit keping lawan"],
    ["🔄", "Yang terjepit jadi warnamu"],
    ["🏆", "Keping terbanyak menang"],
  ],
};

export const rulesFor = (view: RoomView): Rule[] => {
  const r = RULES[view.gameId];
  return typeof r === "function" ? r(view) : r;
};
