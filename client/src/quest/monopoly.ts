// Quest Tuan Tanah (papan klasik): beli, bangun, dan ambil alih. Dadunya diatur.
import type { Rng } from "../../../server/src/game";
import { Juragan } from "../../../server/src/juragan";
import { read } from "./alat";
import { YOU, type Chapter, type Meja, type Step } from "./run";

const meja = (rng: Rng, own: Record<number, number> = {}): Meja => {
  const g: Meja = new Juragan([YOU, "laras"], "normal", 0, rng, "30");
  for (const [tile, p] of Object.entries(own))
    g.own[Number(tile)] = { p, level: 0 };
  return g;
};

/** Lawan: bayar sewa kalau kena, tidak pernah membeli */
const foe = (g: Meja, who: string) =>
  g.phase === "offer" ? g.act(who, { t: "skip" }) : g.bot(who);

const roll = (say: string, dice: [number, number]): Step => ({
  say,
  point: "Lempar dadu",
  allow: ["roll"],
  dice,
  done: (_g, ev) => ev.some((e) => e.t === "roll" && e.p === YOU),
  solve: () => ({ t: "roll" }),
});
const buy = (
  say: string,
  point: string,
  done: NonNullable<Step["done"]>,
): Step => ({
  say,
  point,
  allow: ["buy"],
  done,
  solve: () => ({ t: "buy" }),
});

const base = { game: "juragan" as const, mode: "normal-30", foe };

export const MONOPOLY: Chapter = {
  id: "juragan",
  name: "Tuan Tanah",
  about: "Beli petak, bangun rumah, dan ambil alih punya lawan.",
  quests: [
    {
      ...base,
      id: "beli",
      name: "Beli petak",
      about: "Lempar dadu, jalan, beli, tagih sewa.",
      end: "Siapa pun yang berhenti di petakmu membayar sewa. Di akhir putaran terakhir, yang paling kaya menang.",
      foeDice: [[1, 2]],
      make: (rng) => ({
        g: meja(rng),
        steps: [
          roll("Giliranmu. Tekan Lempar dadu.", [1, 2]),
          buy(
            "Kamu di Cirebon yang belum ada pemiliknya. Beli.",
            "Beli",
            (g) => g.own[3]?.p === 0,
          ),
          {
            say: "Sekarang lihat Laras jalan. Dia berhenti di petakmu.",
            done: (_g, ev) => ev.some((e) => e.t === "roll" && e.p === "laras"),
            solve: () => "bot",
          },
          read(
            "Sewanya otomatis masuk ke uangmu. Satu warna yang lengkap membuat sewanya jauh lebih mahal.",
          ),
        ],
      }),
    },
    {
      ...base,
      id: "bangun",
      name: "Bangun rumah",
      about: "Naikkan sewa petakmu.",
      end: "Bangunan naik satu tingkat tiap kali kamu berhenti di petakmu sendiri, sampai jadi landmark yang tidak bisa diambil alih.",
      foeDice: [[1, 2]],
      make: (rng) => ({
        g: meja(rng, { 1: 0, 3: 0 }),
        steps: [
          read(
            "Kamu sudah punya Tegal dan Cirebon, satu warna lengkap. Kalau berhenti di petakmu sendiri, kamu boleh membangun.",
          ),
          roll("Lempar dadunya.", [1, 2]),
          buy("Bangun di Cirebon.", "Bangun", (g) => g.own[3]?.level === 1),
          {
            say: "Tunggu Laras. Dia mendarat di rumah barumu.",
            done: (_g, ev) => ev.some((e) => e.t === "roll" && e.p === "laras"),
            solve: () => "bot",
          },
          read("Sewa yang dia bayar jauh lebih besar daripada petak kosong."),
        ],
      }),
    },
    {
      ...base,
      id: "alih",
      name: "Ambil alih",
      about: "Membeli paksa petak lawan.",
      end: "Sesudah membayar sewa, petak lawan boleh kamu beli paksa dengan harga lebih mahal. Makin tinggi bangunannya, makin aman petaknya.",
      make: (rng) => ({
        g: meja(rng, { 6: 1 }),
        steps: [
          roll(
            "Solo punya Laras, enam langkah di depanmu. Lempar dadu.",
            [2, 4],
          ),
          buy(
            "Kamu sudah membayar sewanya. Sekarang ambil alih Solo.",
            "Ambil alih",
            (g) => g.own[6]?.p === 0,
          ),
          read("Solo sekarang punyamu, dan Laras menerima uangnya."),
        ],
      }),
    },
  ],
};
