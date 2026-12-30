// Quest Sikat: cocokkan dan bilang SIKAT, tantang +4, lalu aturan rumah. Kartunya diatur supaya petunjuknya selalu cocok.
import type { Rng } from "../../../server/src/game";
import { Satu } from "../../../server/src/games";
import { cardName } from "../cards";
import { read } from "./alat";
import { YOU, type Chapter, type Meja, type Step } from "./run";

type Kartu = [color: string | null, value: string];
let no = 0;
const card = ([color, value]: Kartu) => ({ id: `q${no++}`, color, value });

/** `turn`: 0 = kamu, 1 = Laras. `deck` diambil dari ujung depan daftarnya */
function meja(
  rng: Rng,
  mode: string,
  mine: Kartu[],
  theirs: Kartu[],
  top: Kartu,
  turn = 0,
  deck: Kartu[] = [],
): Meja {
  const g: Meja = new Satu([YOU, "laras"], mode, 0, rng);
  const s = g.s;
  s.players[0].hand = mine.map(card);
  s.players[1].hand = theirs.map(card);
  s.discard = [card(top)];
  s.color = top[0];
  s.turn = turn;
  s.deck = [...s.deck, ...deck.map(card).reverse()];
  return g;
}

/** Laras mengambil kartu, lalu lewat kalau kartunya bisa dipakai */
const draws = (g: Meja, who: string) =>
  g.act(who, { t: g.view(who).drawnId ? "pass" : "draw" });

const find = (g: Meja, [color, value]: Kartu) =>
  g.view(YOU).hand.find((c: Meja) => c.color === color && c.value === value);
const same = (a: Kartu) => cardName({ color: a[0], value: a[1] } as never);

const play = (say: string, kartu: Kartu, color?: string): Step => ({
  say,
  mark: `[aria-label^="${same(kartu)}"]`,
  allow: ["play"],
  only: (m, g) => m.cardId === find(g, kartu)?.id,
  done: (g) => !find(g, kartu),
  solve: (g) => ({ t: "play", cardId: find(g, kartu).id, color }),
});

const BIRU: Kartu[] = [
  ["telang", "9"],
  ["telang", "8"],
  ["telang", "6"],
  ["telang", "4"],
];
const base = { game: "satu" as const };

export const UNO: Chapter = {
  id: "satu",
  name: "Sikat",
  about: "Kartu aksi, bilang SIKAT!, tantang +4, dan aturan rumah.",
  quests: [
    {
      ...base,
      id: "dasar",
      name: "Sampai kartumu habis",
      about: "Cocokkan warna atau angka, dan jangan lupa SIKAT!",
      end: "Kalau lupa bilang SIKAT! dan ketahuan sebelum pemain berikutnya jalan, kamu ambil 2 kartu.",
      mode: "uno-d",
      foe: draws,
      make: (rng) => ({
        g: meja(
          rng,
          "uno-d",
          [
            ["cabai", "skip"],
            ["cabai", "5"],
            ["kunyit", "5"],
            [null, "wild"],
            ["pandan", "1"],
          ],
          BIRU,
          ["cabai", "2"],
          0,
          BIRU,
        ),
        steps: [
          read(
            "Kartu yang boleh dimainkan: warnanya sama, atau angka/gambarnya sama dengan kartu teratas. Yang pertama habis menang.",
          ),
          play(
            "Mainkan Lewati merah (ketuk dua kali). Laras dilewati, jadi kamu jalan lagi.",
            ["cabai", "skip"],
          ),
          play("Sekarang merah 5: warnanya sama.", ["cabai", "5"]),
          play("Kuning 5 boleh walau beda warna, karena angkanya sama.", [
            "kunyit",
            "5",
          ]),
          {
            say: "Sisa dua kartu. Sebelum memainkan yang satu, tekan SIKAT!",
            point: "SIKAT",
            allow: ["call"],
            done: (g) => g.s.players[0].called,
            solve: () => ({ t: "call" }),
          },
          play(
            "Mainkan kartu Bebas, lalu pilih Hijau supaya kartu terakhirmu cocok.",
            [null, "wild"],
            "pandan",
          ),
          play("Tinggal satu. Habiskan!", ["pandan", "1"]),
        ],
      }),
    },
    {
      ...base,
      id: "tantang",
      name: "Tantang +4",
      about: "Menghukum yang menggertak.",
      end: "+4 hanya boleh dipakai kalau pemainnya tidak punya warna yang sedang berjalan. Kalau tantanganmu salah, kamu yang ambil 6. +2 dan +4 membuat korbannya kehilangan giliran.",
      mode: "uno-d",
      foe: (g, who) => {
        const hand = g.view(who).hand,
          four = hand.find((c: Meja) => c.value === "wild4");
        return four
          ? g.act(who, { t: "play", cardId: four.id, color: "pandan" })
          : draws(g, who);
      },
      make: (rng) => ({
        g: meja(
          rng,
          "uno-d",
          [
            ["pandan", "draw2"],
            ["cabai", "7"],
            ["kunyit", "1"],
            ["telang", "3"],
          ],
          [[null, "wild4"], ["cabai", "3"], ...BIRU],
          ["cabai", "4"],
          1,
        ),
        steps: [
          {
            say: "Laras melempar +4 padahal warnanya merah. Curiga dia masih punya merah? Tekan Tantang!",
            point: "Tantang",
            allow: ["dare"],
            done: (_g, ev) => ev.some((e) => e.t === "dare"),
            solve: () => ({ t: "dare" }),
          },
          play(
            "Benar! Dia punya merah, jadi dia yang ambil 4 dan kamu tetap jalan. Warnanya sekarang hijau: mainkan +2 hijau.",
            ["pandan", "draw2"],
          ),
          read("Laras ambil 2 dan dilewati. Giliranmu lagi."),
        ],
      }),
    },
    {
      ...base,
      id: "rumah",
      name: "Tumpuk dan 7",
      about: "Aturan rumah paket Rame.",
      end: "Aturan rumah dipilih di lobby. Selain Tumpuk dan 7/0 ada Serobot: punya kartu yang persis sama dengan yang teratas, boleh dilempar walau bukan giliranmu.",
      mode: "uno-tdjs",
      foe: (g, who) => {
        const two = g
          .view(who)
          .hand.find((c: Meja) => c.value === "draw2" && c.color === "cabai");
        return two && !g.view(who).pending
          ? g.act(who, { t: "play", cardId: two.id })
          : draws(g, who);
      },
      make: (rng) => ({
        g: meja(
          rng,
          "uno-tdjs",
          [
            ["kunyit", "draw2"],
            ["kunyit", "7"],
            ["telang", "1"],
            ["telang", "2"],
            ["telang", "3"],
          ],
          [
            ["cabai", "draw2"],
            ["pandan", "9"],
            ["telang", "5"],
          ],
          ["cabai", "4"],
          1,
        ),
        steps: [
          play(
            "Laras menyerangmu dengan +2. Di aturan Tumpuk kamu boleh membalas: mainkan +2 kuning, hukumannya jadi 4 untuk dia.",
            ["kunyit", "draw2"],
          ),
          play(
            "Dia tidak bisa membalas, jadi ambil 4. Sekarang mainkan 7 kuning: di aturan 7 dan 0, angka 7 menukar tanganmu dengan lawan.",
            ["kunyit", "7"],
          ),
          read(
            "Tanganmu dan tangan Laras bertukar. Pakai 7 saat kartumu lebih banyak dari lawan, bukan seperti sekarang.",
          ),
        ],
      }),
    },
  ],
};
