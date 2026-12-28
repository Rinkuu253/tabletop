// Daftar game dan judul meja. Dipakai halaman depan, jadi tidak boleh mengimpor layar, panduan, atau gaya game mana pun.
import { modeName } from "../../server/src/uno-rules";
import { readMode } from "../../server/src/pitch";
import { poolName, readPool } from "../../server/src/pool-modes";
import { THEMES, KILAT, type ThemeId } from "../../server/src/juragan-data";
import { SIZES, readRempah } from "../../server/src/rempah-map";
import { readJagat } from "../../server/src/jagat-data";
import { readKapal } from "../../server/src/kapal-map";
import { readMacanan } from "../../server/src/macanan";
import type { GameId, RoomView } from "../../server/src/protocol";

export interface Option {
  id: string;
  name: string;
  about: string;
}
/** Tema sekeluarga (WNI Simulator) jadi satu pilihan; modenya dipilih di bawahnya */
export const siblings = (id: ThemeId) =>
  Object.values(THEMES).filter(
    (t) => t.id === id || (t.family && t.family === THEMES[id].family),
  );
export const FAMILIES: Option[] = Object.values(THEMES)
  .filter((t) => siblings(t.id)[0] === t)
  .map((t) =>
    t.family
      ? {
          id: t.id,
          name: t.family,
          about:
            "Humor keseharian, ada mode santai dan mode menantang. Papan, kartu, dan modalnya beda.",
        }
      : t,
  );
/** Akhir permainan Monopoly */
export const ENDS: Option[] = [
  {
    id: "10",
    name: "Kilat",
    about: `Cuma ${KILAT.rounds} putaran. Modal awalnya sebagian langsung berupa ${KILAT.deal.length} petak acak. Yang paling kaya menang.`,
  },
  {
    id: "20",
    name: "20 putaran",
    about: "Berhenti setelah 20 putaran, yang paling kaya menang.",
  },
  {
    id: "30",
    name: "30 putaran",
    about: "Berhenti setelah 30 putaran, yang paling kaya menang.",
  },
  {
    id: "x",
    name: "Sampai bangkrut",
    about:
      "Main terus sampai tinggal satu pemain. Mulai putaran 12 gaji berhenti dan sewa terus naik.",
  },
];
export const GAMES: (Option & {
  id: GameId;
  modes?: Option[];
  modeLabel?: string;
})[] = [
  {
    id: "satu",
    name: "UNO",
    about: "Cocokkan warna atau angka, habiskan kartu.",
  },
  { id: "capsa", name: "Capsa", about: "Capsa banting, 3 wajik jalan duluan." },
  {
    id: "blackjack",
    name: "Blackjack",
    about: "Lawan bandar. 8 tangan, chip terbanyak menang.",
  },
  {
    id: "juragan",
    name: "Monopoly",
    about: "Beli petak, tagih sewa, jadi yang paling kaya.",
  },
  {
    id: "jagat",
    name: "Jagat Rempah",
    about:
      "Versi luas Jalur Rempah: jelajahi samudra berkabut, gali tambang, naikkan bengkel, kirim karavan ke kota dagang, dan bangun keraton.",
  },
  {
    id: "rempah",
    name: "Jalur Rempah",
    about:
      "Panen, barter, dan bangun kampung. Petanya diacak tiap ronde, dari pulau kecil sampai kerajaan.",
  },
  {
    id: "mahjong",
    name: "Mahjong",
    about: "Kursi kosong diisi bot. Aturan sederhana.",
  },
  {
    id: "gaple",
    name: "Gaple",
    about: "Domino, 7 batu, yang tidak punya otomatis lewat.",
  },
  {
    id: "remi",
    name: "Remi",
    about: "Susun 7 kartu jadi seri atau kembar, lalu tutup.",
  },
  {
    id: "cangkul",
    name: "Cangkulan",
    about:
      "Ikuti lambangnya; tidak punya, cangkul sampai dapat. Kartu habis duluan menang.",
  },
  {
    id: "bom",
    name: "Kartu Bom",
    about:
      "Buka paket bergiliran. Kena bom tanpa gunting, kamu keluar. Yang tersisa terakhir menang.",
    modeLabel: "Tumpukan",
    modes: [
      {
        id: "normal",
        name: "Normal",
        about: "Tumpukan penuh, cukup waktu untuk mengumpulkan kartu.",
      },
      {
        id: "kilat",
        name: "Kilat",
        about:
          "Tumpukan tipis dan bomnya lebih banyak. Kira-kira separuh lebih cepat.",
      },
      {
        id: "normal-polos",
        name: "Normal tanpa kejadian",
        about: "Tumpukan penuh, tanpa kejadian acak.",
      },
      {
        id: "kilat-polos",
        name: "Kilat tanpa kejadian",
        about: "Tumpukan tipis, tanpa kejadian acak.",
      },
    ],
  },
  {
    id: "truf",
    name: "Truf",
    about:
      "Dua lawan dua. Tebak berapa trik yang bisa timmu ambil, lalu buktikan persis segitu.",
    modeLabel: "Lama main",
    modes: [
      { id: "4", name: "4 ronde", about: "Kira-kira 10 menit." },
      {
        id: "8",
        name: "8 ronde",
        about: "Kira-kira 20 menit. Masih sempat mengejar ketinggalan.",
      },
      {
        id: "13",
        name: "13 ronde",
        about: "Permainan penuh, kira-kira setengah jam lebih.",
      },
    ],
  },
  {
    id: "empatsatu",
    name: "Empat Satu",
    about:
      "Ambil satu, buang satu. Kumpulkan empat kartu selambang sampai mendekati 41.",
    modeLabel: "Lama main",
    modes: [
      {
        id: "5",
        name: "5 ronde",
        about: "Nilai tangan tiap ronde dijumlahkan. Poin terbanyak menang.",
      },
      {
        id: "1",
        name: "1 ronde",
        about: "Sekali main, nilai tertinggi langsung menang.",
      },
      {
        id: "10",
        name: "10 ronde",
        about: "Nilai tangan tiap ronde dijumlahkan. Untuk yang mau main lama.",
      },
    ],
  },
  {
    id: "pasar",
    name: "Juragan Pasar",
    about:
      "Lengkapi lapakmu dengan barang sejenis. Tagih, comot, dan tukar punya lawan.",
    modeLabel: "Target",
    modes: [
      {
        id: "normal",
        name: "3 lapak",
        about: "Permainan penuh. Tiga lapak lengkap duluan menang.",
      },
      {
        id: "kilat",
        name: "2 lapak",
        about: "Lebih singkat. Dua lapak lengkap duluan menang.",
      },
    ],
  },
  {
    id: "bohong",
    name: "Bohong Dong",
    about:
      "Masukkan kartu tertutup sambil mengaku isinya apa. Curiga? Tekan Bohong!",
    modeLabel: "Kartu",
    modes: [
      {
        id: "normal",
        name: "Normal",
        about: "8 kartu tiap orang, 8 detik untuk menuduh.",
      },
      {
        id: "kilat",
        name: "Kilat",
        about: "6 kartu tiap orang, 5 detik untuk menuduh.",
      },
    ],
  },
  {
    id: "receh",
    name: "Kartu Receh",
    about:
      "Isi kalimat rumpang dengan kartu paling konyol. Juri memilih tanpa tahu itu punya siapa.",
    modeLabel: "Target",
    modes: [
      { id: "5", name: "5 poin", about: "Pas untuk 4-6 orang." },
      {
        id: "3",
        name: "3 poin",
        about: "Lebih singkat, cocok kalau pemainnya banyak.",
      },
      {
        id: "8",
        name: "8 poin",
        about: "Panjang, untuk yang belum mau tidur.",
      },
    ],
  },
  {
    id: "padang",
    name: "Nasi Padang",
    about:
      "Ambil satu hidangan, geser sisanya ke sebelah. Semua memilih bersamaan, kombinasi piring terbaik menang.",
    modeLabel: "Lama main",
    modes: [
      {
        id: "3",
        name: "3 babak",
        about: "Permainan penuh, kira-kira 10 menit.",
      },
      { id: "2", name: "2 babak", about: "Lebih singkat, kira-kira 6 menit." },
    ],
  },
  {
    id: "permata",
    name: "Juragan Permata",
    about:
      "Kumpulkan permata, pekerjakan perajin supaya makin murah, lalu buat perhiasan pesanan.",
    modeLabel: "Target",
    modes: [
      {
        id: "normal",
        name: "36 poin",
        about: "Permainan penuh, kira-kira 25 menit.",
      },
      {
        id: "kilat",
        name: "20 poin",
        about: "Lebih singkat, kira-kira 15 menit.",
      },
    ],
  },
  {
    id: "nelayan",
    name: "Desa Nelayan",
    about:
      "Kirim warga melaut, menebang, atau ke pasar, lalu bangun desamu. Tanpa dadu, yang ada rebutan tempat.",
    modeLabel: "Lama main",
    modes: [
      {
        id: "normal",
        name: "8 putaran",
        about: "Permainan penuh, kira-kira 20 menit.",
      },
      {
        id: "kilat",
        name: "6 putaran",
        about: "Lebih singkat, kira-kira 15 menit.",
      },
    ],
  },
  {
    id: "kereta",
    name: "Kereta Nusantara",
    about:
      "Kumpulkan muatan, bangun jalur antar kota, dan sambungkan rute rahasiamu sebelum relnya habis.",
    modeLabel: "Lama main",
    modes: [
      { id: "normal", name: "Normal", about: "Rel penuh, kira-kira 30 menit." },
      {
        id: "kilat",
        name: "Kilat",
        about: "Rel dan pesanan lebih sedikit, kira-kira 20 menit.",
      },
    ],
  },
  {
    id: "front",
    name: "Garis Depan",
    about:
      "Perang besar enam negara di peta raksasa. Semua menyusun perintah bersamaan, lalu dibuka serentak. 2-4 jam, kursi kosong diisi bot.",
    modeLabel: "Lama main",
    modes: [
      { id: "3jam", name: "Sekitar 3 jam", about: "Paling lama 30 giliran." },
      { id: "2jam", name: "Sekitar 2 jam", about: "Paling lama 20 giliran." },
      { id: "4jam", name: "Sekitar 4 jam", about: "Paling lama 40 giliran." },
    ],
  },
  {
    id: "duel",
    name: "Duel Pendekar",
    about:
      "Susun dek jurusmu, lalu adu satu lawan satu sampai nyawa lawan habis.",
    modeLabel: "Nyawa",
    modes: [
      { id: "normal", name: "Normal", about: "32 nyawa, sekitar 10 menit." },
      { id: "kilat", name: "Kilat", about: "20 nyawa, sekitar 5 menit." },
    ],
  },
  {
    id: "poker",
    name: "Poker",
    about: "Texas Hold'em, 12 tangan, chip virtual.",
  },
  {
    id: "werewolf",
    name: "Werewolf",
    about:
      "Ada serigala menyamar jadi warga. Ngobrol, saling tuduh, lalu usir. Moderatornya otomatis.",
  },
  {
    id: "gambar",
    name: "Tebak Gambar",
    about: "Satu orang menggambar, yang lain rebutan menebak.",
  },
  {
    id: "ludo",
    name: "Ludo",
    about: "Pulangkan semua pion duluan.",
    modeLabel: "Pion",
    modes: [
      {
        id: "cepat",
        name: "Cepat",
        about: "2 pion per orang, sekitar 5-10 menit.",
      },
      {
        id: "normal",
        name: "Normal",
        about: "4 pion per orang, bisa lebih dari 15 menit.",
      },
    ],
  },
  { id: "congklak", name: "Congklak", about: "Bisa sendirian lawan bot." },
  {
    id: "xox",
    name: "XOX",
    about: "Bisa sendirian lawan bot.",
    modeLabel: "Mode",
    modes: [
      {
        id: "normal",
        name: "Normal",
        about:
          "Papan 3x3 biasa, 3 berjajar dapat poin. Duluan 3 poin menang, paling banyak 9 papan.",
      },
      {
        id: "hilang",
        name: "Tanda hilang",
        about:
          "Papan 3x3, maksimal 3 tanda per orang. Begitu menaruh yang ke-4, tandamu yang paling lama hilang. Duluan 3 poin menang.",
      },
      {
        id: "luas",
        name: "Unlimited 5 row",
        about: "Papan tumbuh terus tanpa batas. 5 berjajar menang.",
      },
    ],
  },
  {
    id: "ular",
    name: "Ular Tangga",
    about: "Jumlah, letak, dan arah ular serta tangga diacak tiap ronde.",
  },
  {
    id: "pool",
    name: "Billiard",
    about:
      "8-Ball atau 9-Ball, bisa sendirian lawan bot. Mau lebih seru, nyalakan bola kacau.",
  },
  {
    id: "bola",
    name: "Mini Soccer",
    about:
      "Bisa sendirian lawan bot. Tarik pion, lepas, dan bidik bola ke gawang.",
  },
  {
    id: "catur",
    name: "Catur",
    about:
      "Bisa sendirian lawan bot, dari yang masih belajar sampai yang susah dikalahkan.",
  },
  {
    id: "kapal",
    name: "Perang Kapal",
    about:
      "Bisa sendirian lawan bot. Sembunyikan armadamu, lalu tebak letak kapal lawan.",
    modeLabel: "Mode",
    modes: [
      {
        id: "beruntun",
        name: "Beruntun",
        about:
          "Tembakan yang kena memberi tembakan lagi. Paling seru untuk mengejar ketinggalan.",
      },
      {
        id: "klasik",
        name: "Klasik",
        about: "Satu tembakan bergantian, kena atau tidak.",
      },
      {
        id: "salvo",
        name: "Salvo",
        about: "Sekali giliran menembak sebanyak kapalmu yang masih mengapung.",
      },
    ],
  },
  {
    id: "kampung",
    name: "Bangun Kampung",
    about:
      "Sambung ubin jalan, sawah, dan kampung jadi satu peta, lalu jaga wilayahnya dengan wargamu.",
    modeLabel: "Panjang",
    modes: [
      {
        id: "normal",
        name: "Normal",
        about: "64 ubin, sekitar 25 menit. Sawah bisa dijaga petani.",
      },
      {
        id: "kilat",
        name: "Kilat",
        about: "36 ubin, sekitar 12 menit, tanpa petani. Pas untuk belajar.",
      },
    ],
  },
  {
    id: "macanan",
    name: "Macanan",
    about:
      "Permainan Jawa: satu jadi macan yang menerkam, satu lagi mengepungnya. Bisa lawan bot.",
    modeLabel: "Macan",
    modes: [
      {
        id: "1",
        name: "1 macan",
        about: "Satu macan lawan 21 orang. Macan menerkam deretan ganjil.",
      },
      {
        id: "2",
        name: "2 macan",
        about:
          "Dua macan lawan 8 orang, lebih singkat. Macan menerkam deretan genap.",
      },
    ],
  },
  {
    id: "surakarta",
    name: "Surakarta",
    about:
      "Permainan Jawa: makan bidak lawan cuma bisa dengan meluncur lewat lingkaran di sudut. Bisa lawan bot.",
  },
  {
    id: "gundu",
    name: "Gundu",
    about:
      "Main kelereng. Sentil gacomu, gundu yang terpental keluar lingkaran jadi milikmu. Bisa sendirian lawan bot.",
    modeLabel: "Taruhan",
    modes: [
      { id: "13", name: "13 gundu", about: "Sekitar 5 menit." },
      { id: "7", name: "7 gundu", about: "Cepat, sekitar 3 menit." },
      { id: "21", name: "21 gundu", about: "Lebih ramai, sekitar 8 menit." },
    ],
  },
  {
    id: "golf",
    name: "Mini Golf",
    about:
      "Semua main di lubang yang sama dan memukul bersamaan. Pukulan paling sedikit menang. Bisa sendirian lawan bot.",
    modeLabel: "Lubang",
    modes: [
      { id: "6", name: "6 lubang", about: "Sekitar 10 menit." },
      { id: "3", name: "3 lubang", about: "Cepat, sekitar 5 menit." },
      { id: "9", name: "9 lubang", about: "Lebih lengkap, sekitar 15 menit." },
    ],
  },
  {
    id: "boling",
    name: "Bowling",
    about:
      "Bergantian melempar, skornya seperti bowling sungguhan. Bisa sendirian lawan bot.",
    modeLabel: "Frame",
    modes: [
      { id: "5", name: "5 frame", about: "Sekitar 10 menit." },
      {
        id: "10",
        name: "10 frame",
        about: "Satu permainan penuh, sekitar 20 menit.",
      },
    ],
  },
  {
    id: "halma",
    name: "Halma",
    about: "Lompat beruntun sampai semua pionmu pindah ke sudut seberang.",
    modeLabel: "Pion",
    modes: [
      {
        id: "6",
        name: "6 pion",
        about: "Lebih singkat, kira-kira 25-35 putaran.",
      },
      {
        id: "10",
        name: "10 pion",
        about: "Papan penuh, kira-kira 30-45 putaran.",
      },
    ],
  },
  {
    id: "petasan",
    name: "Perang Petasan",
    about:
      "Bom-boman di gang kampung: semua gerak serentak, pasang petasan, jebak lawan. 2 sampai 4 orang.",
    modeLabel: "Menang",
    modes: [
      {
        id: "2",
        name: "2 ronde",
        about: "Duluan menang dua ronde. Sekitar 5 menit.",
      },
      { id: "3", name: "3 ronde", about: "Lebih panjang, sekitar 8 menit." },
      { id: "1", name: "1 ronde", about: "Sekali main, sekitar 2 menit." },
    ],
  },
  {
    id: "labirin",
    name: "Pagar Labirin",
    about:
      "Balapan ke seberang sambil memasang pagar supaya lawan tersesat memutar.",
    modeLabel: "Papan",
    modes: [
      {
        id: "normal",
        name: "Normal",
        about: "Papan 9×9, 10 pagar tiap orang. Kira-kira 10 menit.",
      },
      {
        id: "kilat",
        name: "Kilat",
        about: "Papan 7×7, 7 pagar tiap orang. Kira-kira 5 menit.",
      },
    ],
  },
  {
    id: "balik",
    name: "Balik Warna",
    about:
      "Jepit keping lawan supaya berubah jadi warnamu. Bisa berbalik di langkah terakhir.",
    modeLabel: "Papan",
    modes: [
      { id: "8", name: "8×8", about: "Papan penuh, kira-kira 10 menit." },
      { id: "6", name: "6×6", about: "Lebih singkat, kira-kira 5 menit." },
    ],
  },
];

export const gameTitle = (v: Pick<RoomView, "game" | "gameId" | "mode">) => {
  const jagat =
    v.game?.kind === "rempah" ? !!v.game.jagat : v.gameId === "jagat";
  const g = GAMES.find(
    (x) => x.id === (jagat ? "jagat" : (v.game?.kind ?? v.gameId)),
  )!;
  if (jagat) {
    const { size, goal } =
      v.game?.kind === "rempah"
        ? { size: v.game.map.size, goal: v.game.goal }
        : readJagat(v.mode);
    return `${g.name} · ${SIZES[size].name}, ${goal} poin`;
  }
  if (g.id === "juragan")
    return `${g.name} · ${THEMES[v.game?.kind === "juragan" ? v.game.theme : (v.mode.split("-")[0] as ThemeId)].name}`;
  if (g.id === "rempah") {
    const { size, goal } =
      v.game?.kind === "rempah"
        ? { size: v.game.map.size, goal: v.game.goal }
        : readRempah(v.mode);
    return `${g.name} · ${SIZES[size].name}, ${goal} poin`;
  }
  if (g.id === "satu")
    return `${g.name} · ${modeName(v.game?.kind === "satu" ? v.game.mode : v.mode)}`;
  if (g.id === "bola") {
    const { bestOf, firstTo } =
      v.game?.kind === "bola"
        ? { bestOf: v.game.bestOf, firstTo: v.game.target }
        : readMode(v.mode);
    return `${g.name} · ${bestOf > 1 ? `Bo${bestOf} Ft${firstTo}` : `First to ${firstTo}`}`;
  }
  if (g.id === "pool") {
    const m =
      v.game?.kind === "pool"
        ? { nine: v.game.nine, magic: !!v.game.magic, bestOf: v.game.bestOf }
        : readPool(v.mode);
    return `${g.name} · ${poolName(m)}${m.bestOf > 1 ? ` · Best of ${m.bestOf}` : ""}`;
  }
  if (g.id === "ular")
    return `${g.name}${(v.game?.kind === "ular" ? v.game.iseng : v.mode === "kartu") ? " · Kartu iseng" : ""}`;
  const mode =
    (v.game?.kind ?? v.gameId) === "juragan"
      ? ""
      : v.game?.kind === "xox"
        ? v.game.mode
        : v.game?.kind === "kapal"
          ? v.game.mode
          : v.game?.kind === "kampung"
            ? v.game.mode
            : v.game?.kind === "halma"
              ? `${v.game.men}`
              : v.game?.kind === "macanan"
                ? `${v.game.tigers}`
                : g.id === "macanan"
                  ? `${readMacanan(v.mode).tigers}`
                  : v.game?.kind === "labirin"
                    ? v.game.mode
                    : v.game?.kind === "balik"
                      ? `${v.game.n}`
                      : v.game?.kind === "truf" || v.game?.kind === "empatsatu"
                        ? `${v.game.rounds}`
                        : g.id === v.gameId
                          ? g.id === "kapal"
                            ? readKapal(v.mode).mode
                            : v.mode
                          : "";
  return [g.name, g.modes?.find((m) => m.id === mode)?.name]
    .filter(Boolean)
    .join(" · ");
};
