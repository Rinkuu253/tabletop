// Daftar game dan judul meja. Dipakai halaman depan, jadi tidak boleh mengimpor layar, panduan, atau gaya game mana pun.
import { modeName } from "../../server/src/uno-rules";
import { readMode } from "../../server/src/pitch";
import { poolName, readPool } from "../../server/src/pool-modes";
import { THEMES, KILAT, type ThemeId } from "../../server/src/juragan-data";
import { SIZES, lobbyRempah } from "../../server/src/rempah-map";
import { readJagat } from "../../server/src/jagat-data";
import { readKapal } from "../../server/src/kapal-map";
import { readMacanan } from "../../server/src/macanan";
import type { GameId, RoomView } from "../../server/src/protocol";

export interface Option {
  id: string;
  name: string;
  about: string;
}
/** Tema sekeluarga (Hidup Warga +62) jadi satu pilihan; modenya dipilih di bawahnya */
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
/** Akhir permainan Tuan Tanah */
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
    name: "Sikat",
    about: "Buang kartu, jebak teman, lalu teriak SIKAT!",
  },
  {
    id: "capsa",
    name: "Capsa Banting",
    about: "Banting kartu sekeras gayamu, yang habis duluan jadi raja.",
  },
  {
    id: "blackjack",
    name: "Blackjack",
    about: "Nekat tambah atau tahan? Buktikan hokimu lawan bandar.",
  },
  {
    id: "juragan",
    name: "Tuan Tanah",
    about: "Borong petak, tagih sewa, jadilah juragan paling tajir.",
  },
  {
    id: "jagat",
    name: "Jagat Rempah",
    about:
      "Jalur Rempah versi raksasa: samudra berkabut, harta, dan petualangan.",
  },
  {
    id: "rempah",
    name: "Jalur Rempah",
    about: "Jelajahi pulau, rayu tetangga, dan bangun kampung rempahmu.",
  },
  {
    id: "mahjong",
    name: "Mahjong",
    about: "Racik ubin cantik sambil mengintai buangan lawan.",
  },
  {
    id: "gaple",
    name: "Gaple",
    about: "Domino kesayangan warung kopi. Banting batunya!",
  },
  {
    id: "qiuqiu",
    name: "QiuQiu",
    about: "Domino pos ronda penuh gertakan. Kuat mental?",
  },
  {
    id: "ceme",
    name: "Ceme",
    about: "Domino kilat lawan bandar, sebentar saja sudah deg-degan.",
  },
  {
    id: "remi",
    name: "Remi",
    about: "Pungut, buang, susun, lalu tutup sebelum keduluan.",
  },
  {
    id: "sevens",
    name: "Sevens",
    about: "Berawal dari angka 7. Tahan kartumu, bikin lawan mati gaya.",
  },
  {
    id: "cangkul",
    name: "Cangkulan",
    about: "Permainan sejuta umat. Siap-siap nyangkul sampai pegal.",
  },
  {
    id: "bom",
    name: "Kartu Bom",
    about: "Buka paket kalau berani. Duar! Siapa yang kena?",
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
    about: "Kompak sama pasanganmu dan ramal hasil kalian.",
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
    about: "Diam-diam racik kartu menuju 41.",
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
    id: "susun",
    name: "Capsa Susun",
    about: "Putar otak menata kartu, lalu buka bareng dan adu gengsi.",
    modeLabel: "Lama main",
    modes: [
      { id: "5", name: "5 ronde", about: "Kira-kira 10 menit." },
      { id: "3", name: "3 ronde", about: "Singkat, kira-kira 5 menit." },
      { id: "8", name: "8 ronde", about: "Kira-kira 15 menit." },
    ],
  },
  {
    id: "samgong",
    name: "Samgong",
    about: "Tiga kartu, satu angka keramat: 30.",
    modeLabel: "Lama main",
    modes: [
      {
        id: "2",
        name: "2 putaran",
        about: "Tiap orang jadi bandar dua kali.",
      },
      { id: "1", name: "1 putaran", about: "Tiap orang jadi bandar sekali." },
      {
        id: "3",
        name: "3 putaran",
        about: "Tiap orang jadi bandar tiga kali.",
      },
    ],
  },
  {
    id: "padang",
    name: "Nasi Padang",
    about: "Rebutan lauk di meja Padang. Siapa piringnya paling menggoda?",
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
    about: "Buru permata dan jadi juragan perhiasan paling kinclong.",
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
    id: "duel",
    name: "Duel Pendekar",
    about: "Baca pikiran lawan dalam duel jurus satu lawan satu.",
    modeLabel: "Nyawa",
    modes: [
      { id: "normal", name: "Normal", about: "32 nyawa, sekitar 10 menit." },
      { id: "kilat", name: "Kilat", about: "20 nyawa, sekitar 5 menit." },
    ],
  },
  {
    id: "poker",
    name: "Poker",
    about: "Texas Hold'em: pasang muka datar, lalu gertak.",
  },
  {
    id: "werewolf",
    name: "Werewolf",
    about: "Ada serigala di antara kita. Jangan percaya siapa pun.",
  },
  {
    id: "gambar",
    name: "Tebak Gambar",
    about: "Gambar seadanya, tebak sejadinya, ngakak bareng.",
  },
  {
    id: "ludo",
    name: "Ludo",
    about: "Tendang pion teman, lalu kabur pulang ke rumah.",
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
  {
    id: "congklak",
    name: "Congklak",
    about: "Sebar biji, atur siasat, penuhi lumbungmu.",
  },
  {
    id: "xox",
    name: "XOX",
    about: "Kelihatannya simpel, ujungnya panas.",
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
    about: "Naik tangga serasa hoki, digigit ular mulai meratap.",
  },
  {
    id: "pool",
    name: "Billiard",
    about: "Bidik, sodok, ceplung! Kuasai meja hijau.",
  },
  {
    id: "bola",
    name: "Mini Soccer",
    about: "Sentil pionmu, gocek lawan, gooool!",
  },
  {
    id: "catur",
    name: "Catur",
    about: "Adu otak paling klasik. Tumbangkan sang raja.",
  },
  {
    id: "kapal",
    name: "Perang Kapal",
    about: "Sembunyikan armada, tebak, tembak, byur!",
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
    about: "Sambung ubin jadi desa asri, lalu titipkan wargamu.",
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
    about: "Permainan Jawa: macan lapar lawan orang sekampung.",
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
    about: "Permainan Jawa dengan serangan melingkar yang tak terduga.",
  },
  {
    id: "gundu",
    name: "Gundu",
    about: "Main kelereng kayak waktu kecil. Jadilah jagoan gang.",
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
    about: "Lapangan mini, ulah maksimal. Awas nyemplung!",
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
    about: "Gelindingkan sepenuh perasaan, lalu rayakan strike-mu.",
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
    about: "Lompat-lompat berantai sampai ke seberang.",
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
    id: "labirin",
    name: "Pagar Labirin",
    about: "Balapan ke seberang sambil bikin lawan muter-muter.",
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
    about: "Jepit, balik, dan ubah keadaan dalam sekejap.",
    modeLabel: "Papan",
    modes: [
      { id: "8", name: "8×8", about: "Papan penuh, kira-kira 10 menit." },
      { id: "6", name: "6×6", about: "Lebih singkat, kira-kira 5 menit." },
    ],
  },
];

/** Jagat Rempah dengan harga dari model, dinyalakan lewat saklar di lobby */
export const BETA = "Jagat Rempah Beta";
export const gameTitle = (v: Pick<RoomView, "game" | "gameId" | "mode">) => {
  const jagat =
    v.game?.kind === "rempah" ? !!v.game.jagat : v.gameId === "jagat";
  const g = GAMES.find(
    (x) => x.id === (jagat ? "jagat" : (v.game?.kind ?? v.gameId)),
  )!;
  if (jagat) {
    const { learning: next, ...asked } = readJagat(v.mode),
      // Saklar yang diubah sesudah ronde selesai baru berlaku di ronde berikutnya
      learning = v.game?.kind === "rempah" ? !!v.game.jagat?.pasar : next,
      { size, goal } =
        v.game?.kind === "rempah"
          ? { size: v.game.map.size, goal: v.game.goal }
          : asked;
    return `${learning ? BETA : g.name} · ${SIZES[size].name}, ${goal} poin`;
  }
  if (g.id === "juragan")
    return `${g.name} · ${THEMES[v.game?.kind === "juragan" ? v.game.theme : (v.mode.split("-")[0] as ThemeId)].name}`;
  if (g.id === "rempah") {
    const { size, goal } =
      v.game?.kind === "rempah"
        ? { size: v.game.map.size, goal: v.game.goal }
        : lobbyRempah(v.mode);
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
