// Quest Mahjong: susun tangan jadi, ambil buangan orang, dan riichi.
import type { Rng } from "../../../server/src/game";
import { Mahjong } from "../../../server/src/mahjong";
import { read } from "./alat";
import { YOU, type Chapter, type Meja, type Step } from "./run";

/** Jenis ubin: 0-8 Karakter, 9-17 Lingkaran, 18-26 Bambu, 27-30 Angin, 31-33 Naga */
const TIMUR = 27,
  SELATAN = 28,
  BARAT = 29,
  UTARA = 30,
  MERAH = 31;
/** 1-9 Karakter = 0-8; 4 dan 7 Karakter menyelesaikan 5-6 */
const EMPAT = 3;

/** Tanganmu dan urutan ubin yang akan diambil diatur; sisanya acak */
function meja(rng: Rng, hand: number[], draws: number[]): Meja {
  const g: Meja = new Mahjong([YOU, "laras", "bayu", "sekar"], 0, rng);
  const pool = [...g.wall, ...g.players.flatMap((p: Meja) => p.hand)];
  const take = (kind: number) => {
    const i = pool.findIndex((t) => t.kind === kind);
    return pool.splice(i, 1)[0];
  };
  const mine = hand.map(take),
    next = draws.map(take);
  g.players.forEach((p: Meja, i: number) => {
    p.hand = i ? pool.splice(0, 13) : mine;
  });
  // Dinding diambil dari ujung belakang
  g.wall = [...pool, ...next.reverse()];
  g.drawn = mine[mine.length - 1].id;
  return g;
}

/** Lawan tidak pernah mengambil buanganmu, dan membuang ubin yang baru diambilnya */
const foe = (g: Meja, who: string) =>
  g.act(
    who,
    g.phase === "claim" ? { t: "pass" } : { t: "discard", id: g.drawn },
  );

const kindOf = (g: Meja, id: string) =>
  g.view(YOU).hand.find((t: Meja) => t.id === id)?.kind;
const idOf = (g: Meja, kind: number) =>
  g.view(YOU).hand.find((t: Meja) => t.kind === kind).id;

const discard = (say: string, name: string, kind: number): Step => ({
  say,
  mark: `[aria-label="${name}"]`,
  allow: ["discard"],
  only: (m, g) => kindOf(g, m.id) === kind,
  done: (g) => !g.view(YOU).hand.some((t: Meja) => t.kind === kind),
  solve: (g) => ({ t: "discard", id: idOf(g, kind) }),
});

const SET = [0, 1, 2, 12, 13, 14, 24, 25, 26, 4, 5, 20, 20];
const base = { game: "mahjong" as const, foe };

export const MAHJONG: Chapter = {
  id: "mahjong",
  name: "Mahjong",
  about: "Susun 4 set dan 1 pasang sebelum yang lain.",
  quests: [
    {
      ...base,
      id: "jadi",
      name: "Tangan jadi",
      about: "Ambil satu, buang satu, sampai tsumo.",
      end: "Tangan jadi = 4 set (berurutan seperti 1-2-3, atau tiga kembar) ditambah 1 pasang. Menang dari ubin yang kamu ambil sendiri disebut tsumo.",
      make: (rng) => ({
        g: meja(rng, [...SET, UTARA], [SELATAN, BARAT, TIMUR, EMPAT]),
        steps: [
          read(
            "Tanganmu sudah hampir jadi: 1-2-3 Karakter, 4-5-6 Lingkaran, 7-8-9 Bambu, sepasang 3 Bambu, dan 5-6 Karakter yang menunggu 4 atau 7.",
          ),
          discard(
            "Kamu pegang 14 ubin, jadi harus buang satu. Angin Utara sendirian tidak berguna: ketuk dua kali untuk membuangnya.",
            "Angin Utara",
            UTARA,
          ),
          {
            say: "Tunggu yang lain ambil dan buang. Begitu ubin yang kamu tunggu datang, tekan Tsumo.",
            point: "Tsumo",
            allow: ["hu"],
            done: (g) => !!g.winner,
            solve: () => ({ t: "hu" }),
          },
        ],
      }),
    },
    {
      ...base,
      id: "ambil",
      name: "Pon dan chi",
      about: "Mengambil buangan orang.",
      end: "Pon mengambil buangan siapa saja untuk tiga kembar. Chi mengambil buangan pemain di kirimu untuk deret. Set yang diambil terbuka dan dilihat semua orang.",
      make: (rng) => ({
        g: meja(
          rng,
          [0, 1, 2, 12, 13, 14, 4, 5, MERAH, MERAH, 20, 20, UTARA, 17],
          [MERAH, SELATAN, BARAT, EMPAT],
        ),
        steps: [
          discard(
            "Buang dulu 9 Lingkaran yang sendirian (ketuk dua kali).",
            "9 Lingkaran",
            17,
          ),
          {
            say: "Laras membuang Naga Merah, dan kamu sudah punya sepasang. Tekan Pon.",
            point: "Pon",
            allow: ["pon"],
            done: (g) => g.view(YOU).players[0].melds.length === 1,
            solve: () => ({ t: "pon" }),
          },
          discard(
            "Sesudah mengambil, kamu buang satu. Buang Angin Utara.",
            "Angin Utara",
            UTARA,
          ),
          {
            say: "Tunggu Sekar, pemain di kirimu. Kalau buangannya menyambung deretmu, tekan Chi.",
            point: "Chi",
            allow: ["chi"],
            done: (g) => g.view(YOU).players[0].melds.length === 2,
            solve: () => ({ t: "chi", i: 0 }),
          },
          read(
            "Dua set sudah terbuka. Mengambil buangan mempercepat, tapi lawan jadi tahu arahmu dan kamu tidak bisa riichi lagi.",
          ),
        ],
      }),
    },
    {
      ...base,
      id: "riichi",
      name: "Riichi dan ron",
      about: "Umumkan tinggal satu, lalu menang dari buangan.",
      end: "Riichi hanya bisa kalau tanganmu masih tertutup dan tinggal menunggu. Nilainya bertambah, tapi sesudah itu ubin yang kamu ambil otomatis dibuang kalau bukan yang ditunggu. Menang dari buangan orang disebut ron.",
      make: (rng) => ({
        g: meja(rng, [...SET, UTARA], [EMPAT, SELATAN, BARAT]),
        steps: [
          {
            say: "Tanganmu tinggal menunggu. Tekan Riichi, lalu buang Angin Utara (ketuk dua kali).",
            point: "Riichi",
            mark: '[aria-label="Angin Utara"]',
            allow: ["discard"],
            only: (m, g) => m.riichi === true && kindOf(g, m.id) === UTARA,
            done: (g) => g.view(YOU).players[0].riichi,
            solve: (g) => ({ t: "discard", id: idOf(g, UTARA), riichi: true }),
          },
          {
            say: "Laras membuang 4 Karakter, ubin yang kamu tunggu. Tekan Ron.",
            point: "Ron",
            allow: ["hu"],
            done: (g) => !!g.winner,
            solve: () => ({ t: "hu" }),
          },
        ],
      }),
    },
  ],
};
