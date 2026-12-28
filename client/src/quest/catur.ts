// Quest Catur: jalan buah, skakmat, lalu rokade dan promosi. Lawannya sudah ditentukan supaya petunjuknya selalu cocok.
import { Catur } from "../../../server/src/catur";
import { Position } from "../../../server/src/catur-rules";
import type { Rng } from "../../../server/src/game";
import { read } from "./alat";
import { YOU, type Chapter, type Meja, type Step } from "./run";

/** Nomor petak: "a1" = 0, "h8" = 63 */
const sq = (s: string) => (Number(s[1]) - 1) * 8 + s.charCodeAt(0) - 97;
const meja = (rng: Rng, fen?: string): Meja =>
  new Catur(
    [YOU, "laras"],
    "180",
    0,
    rng,
    fen ? new Position(fen) : new Position(),
  );

/** Lawan memakai daftar langkah ini berurutan */
const replies =
  (...list: [string, string][]) =>
  (g: Meja, who: string) => {
    // Langkah ke berapa bagi lawan: separuh dari langkah yang sudah jalan
    const [from, to] = list[(g.view(YOU).notes.length - 1) >> 1] ?? [];
    return from
      ? g.act(who, { t: "move", from: sq(from), to: sq(to), up: 0 })
      : g.bot(who, "mudah");
  };

const move = (say: string, from: string, to: string): Step => ({
  say,
  mark: `[aria-label^="${from}"], [aria-label^="${to}"]`,
  allow: ["move"],
  only: (m) => m.from === sq(from) && m.to === sq(to),
  done: (g) => g.view(YOU).last?.[1] === sq(to),
  solve: () => ({ t: "move", from: sq(from), to: sq(to), up: 0 }),
});

const base = { game: "catur" as const, mode: "180" };

export const CATUR: Chapter = {
  id: "catur",
  name: "Catur",
  about: "Jalan buah, skakmat, rokade, dan promosi.",
  quests: [
    {
      ...base,
      id: "gerak",
      name: "Langkah pertama",
      about: "Pion, kuda, dan cara memakan.",
      end: "Pion maju lurus tapi makannya serong. Kuda loncat membentuk huruf L. Gajah serong, benteng lurus, menteri dua-duanya, raja satu petak.",
      foe: replies(["d7", "d5"], ["d8", "d5"], ["d5", "d8"]),
      make: (rng) => ({
        g: meja(rng),
        steps: [
          read(
            "Kamu pegang putih, jalan duluan. Tujuan catur: mengurung raja lawan sampai tidak bisa lolos (skakmat). Ketuk buahmu untuk melihat ke mana dia bisa jalan.",
          ),
          move(
            "Majukan pion di depan rajamu dua petak: ketuk pion e2, lalu e4. Dua petak cuma boleh di langkah pertama pion itu.",
            "e2",
            "e4",
          ),
          move(
            "Lawan menaruh pion di d5. Pion makan serong, jadi pion e4-mu bisa memakannya. Makan d5.",
            "e4",
            "d5",
          ),
          move(
            "Menteri lawan membalas memakan pionmu. Keluarkan kuda b1 ke c3: kuda loncat bentuk L, dan dari c3 dia mengancam menteri itu.",
            "b1",
            "c3",
          ),
          read(
            "Menterinya harus kabur. Itu inti catur: buah kecil yang mengancam buah besar membuat lawan sibuk menyelamatkan diri.",
          ),
        ],
      }),
    },
    {
      ...base,
      id: "mat",
      name: "Skak dan skakmat",
      about: "Cara menang.",
      end: "Skak artinya raja diserang. Kalau tidak bisa lari, ditutup, atau penyerangnya dimakan, itu skakmat dan permainan selesai.",
      make: (rng) => ({
        g: meja(rng, "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1"),
        steps: [
          read(
            "Lihat raja hitam di g8: tiga pionnya sendiri menutup jalan majunya. Baris paling belakang itu rawan.",
          ),
          move(
            "Bawa benteng d1 lurus sampai d8. Raja hitam diskak dan tidak punya tempat lari.",
            "d1",
            "d8",
          ),
        ],
      }),
    },
    {
      ...base,
      id: "khusus",
      name: "Rokade dan promosi",
      about: "Dua langkah istimewa.",
      end: "Rokade mengamankan raja sekaligus mengeluarkan benteng, syaratnya keduanya belum pernah jalan, tidak ada buah di antaranya, dan raja tidak sedang atau lewat petak yang diskak. Pion yang sampai ujung boleh jadi menteri, benteng, gajah, atau kuda.",
      foe: replies(["e8", "d7"]),
      make: (rng) => ({
        g: meja(rng, "4k3/6P1/8/8/8/8/8/4K2R w K - 0 1"),
        steps: [
          move(
            "Rokade: ketuk raja e1, lalu geser dua petak ke g1. Bentengnya otomatis loncat ke sebelah raja.",
            "e1",
            "g1",
          ),
          {
            say: "Pionmu di g7 tinggal satu langkah. Majukan ke g8, lalu pilih jadi buah apa. Biasanya menteri.",
            mark: '[aria-label^="g7"], [aria-label^="g8"]',
            allow: ["move"],
            only: (m) => m.from === sq("g7"),
            done: (g) => g.view(YOU).last?.[1] === sq("g8"),
            solve: () => ({ t: "move", from: sq("g7"), to: sq("g8"), up: 5 }),
          },
        ],
      }),
    },
  ],
};
