// Quest Truf: menebak lewat kartu, memotong dengan truf, dan menahan diri saat tebakan sudah pas.
import type { Rng } from "../../../server/src/game";
import { Truf } from "../../../server/src/truf";
import { name } from "../faces";
import { read } from "./alat";
import { YOU, type Chapter, type Meja, type Step } from "./run";

/** Urutan duduk: temanmu yang di seberang, yaitu Bayu */
const IDS = [YOU, "laras", "bayu", "sekar"];
const meja = (rng: Rng): Meja => new Truf(IDS, 4, 0, rng);

/** Lambang: 0 wajik, 1 keriting, 2 hati, 3 sekop. Angka 14 = As, 2 ditulis 15 di dek */
const card = (rank: number, suit: number) => ({
  id: `${rank === 2 ? 15 : rank}-${suit}`,
  rank: rank === 2 ? 15 : rank,
  suit,
});

/** Langsung ke tengah permainan, dengan tangan dan tebakan yang sudah diatur */
function atur(
  g: Meja,
  hands: [number, number][][],
  bids: [number, number][],
  lead: number,
  took = [0, 0, 0, 0],
) {
  g.players.forEach((p: Meja, i: number) => {
    p.hand = hands[i].map(([r, s]) => card(r, s));
    p.bid = card(...bids[i]);
    p.took = took[i];
  });
  Object.assign(g, { phase: "play", trump: 3, cur: lead, broken: false });
  return g;
}

/** Lawan dan teman memainkan kartu sah pertama di tangannya */
const foe = (g: Meja, who: string) =>
  g.act(who, { t: "play", id: g.playable()[0].id });

const play = (say: string, rank: number, suit: number, left: number): Step => ({
  say,
  point: "Main",
  mark: `[aria-label="${name(card(rank, suit) as never)}"]`,
  allow: ["play"],
  only: (m) => m.id === card(rank, suit).id,
  done: (g) => g.view(YOU).hand.length <= left,
  solve: () => ({ t: "play", id: card(rank, suit).id }),
});

const base = { game: "truf" as const, mode: "4" };

export const TRUF: Chapter = {
  id: "truf",
  name: "Truf",
  about: "Tebak jumlah trik bareng teman seberang, lalu penuhi pas.",
  quests: [
    {
      ...base,
      id: "tebak",
      name: "Menebak lewat kartu",
      about: "Nilai tebakan, tim, dan lambang truf.",
      end: "Tebakan tertinggi menentukan lambang truf. Kalau jumlah semua tebakan di atas 13 mainnya atas (rebutan trik), di bawah 13 mainnya bawah (saling menghindar).",
      make: (rng) => ({
        g: meja(rng),
        steps: [
          read(
            "Kamu satu tim dengan Bayu yang duduk di seberang. Satu trik = empat kartu, satu dari tiap orang, pemenangnya mengambil. Sebelum main, semua menebak berapa trik yang bisa diambil.",
          ),
          {
            say: "Tebak dengan menaruh satu kartu: angkanya jumlah trikmu (As = 1, J Q K = 0), lambangnya usulan truf. Pilih satu kartu, lalu tekan Tebak.",
            point: "Tebak",
            allow: ["bid"],
            done: (g) => !!g.view(YOU).mine,
            solve: () => "bot",
          },
          {
            say: "Tebakan dibuka bersamaan. Lambang dari tebakan tertinggi jadi truf, kartu yang bisa mengalahkan lambang lain. Kalau jumlahnya pas 13, penebak tertinggi harus naik atau turun satu.",
            done: (g) => g.phase === "play",
            solve: () => "bot",
          },
          read(
            "Sekarang tiap tim berusaha mengambil trik persis sebanyak jumlah tebakannya. Pas = dapat 10 ditambah jumlah tebakan. Meleset = dikurangi selisihnya.",
          ),
        ],
      }),
    },
    {
      ...base,
      id: "potong",
      name: "Ikuti lambang, lalu potong",
      about: "Aturan trik dan truf.",
      end: "Wajib ikut lambang pembuka kalau punya. Kalau habis, boleh potong dengan truf atau buang kartu. Timmu menebak 2 dan mengambil 2: pas.",
      foe,
      make: (rng) => ({
        g: atur(
          meja(rng),
          [
            [
              [14, 2],
              [3, 0],
              [5, 3],
            ],
            [
              [13, 2],
              [13, 0],
              [4, 1],
            ],
            [
              [4, 2],
              [6, 0],
              [6, 1],
            ],
            [
              [7, 2],
              [14, 0],
              [9, 1],
            ],
          ],
          [
            [2, 3],
            [14, 1],
            [11, 0],
            [12, 2],
          ],
          0,
        ),
        steps: [
          read(
            "Trufnya sekop. Timmu menebak 2 trik, lawan 1. Kamu yang membuka trik pertama.",
          ),
          play(
            "Mainkan As hati. Yang lain wajib ikut hati, jadi As pasti menang. Ketuk kartunya, lalu Main.",
            14,
            2,
            2,
          ),
          play(
            "Kamu menang, jadi kamu membuka lagi. Mainkan 3 wajik dan lihat apa yang terjadi.",
            3,
            0,
            1,
          ),
          play(
            "Sekar menang dengan As wajik dan membuka keriting. Kamu tidak punya keriting, jadi boleh memotong: mainkan 5 sekop.",
            5,
            3,
            0,
          ),
          {
            say: "Truf sekecil apa pun mengalahkan lambang lain.",
            done: (g) => g.phase === "score",
            solve: () => "bot",
          },
          read(
            "Ronde selesai. Lihat poinnya: kedua tim pas menebak. Dalam game asli kartunya 13 per orang.",
          ),
        ],
      }),
    },
    {
      ...base,
      id: "tahan",
      name: "Sudah pas, jangan menang",
      about: "Menghindari trik yang tidak perlu.",
      end: "Di Truf, kelebihan trik sama ruginya dengan kurang. Begitu tebakan timmu pas, buang kartu besarmu saat tidak bisa menang.",
      foe,
      make: (rng) => ({
        g: atur(
          meja(rng),
          [
            [
              [3, 2],
              [14, 2],
            ],
            [
              [5, 2],
              [10, 1],
            ],
            [
              [6, 2],
              [9, 1],
            ],
            [
              [12, 2],
              [4, 1],
            ],
          ],
          [
            [14, 3],
            [14, 0],
            [13, 1],
            [14, 1],
          ],
          3,
          [1, 0, 0, 1],
        ),
        steps: [
          read(
            "Timmu menebak 1 trik dan sudah mengambilnya. Kalau menang lagi, timmu meleset. Sekar yang membuka dengan hati.",
          ),
          play(
            "Kamu wajib ikut hati. Jangan keluarkan As: mainkan 3 hati.",
            3,
            2,
            1,
          ),
          play(
            "Sekar membuka keriting dan kamu tidak punya. Ini kesempatan membuang As hati dengan aman, karena beda lambang tidak bisa menang.",
            14,
            2,
            0,
          ),
          {
            say: "As-mu lewat tanpa mengambil apa pun.",
            done: (g) => g.phase === "score",
            solve: () => "bot",
          },
          read("Timmu pas 1 trik: dapat 11 poin."),
        ],
      }),
    },
  ],
};
