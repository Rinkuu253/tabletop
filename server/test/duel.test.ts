// Bot lawan bot: tingkat yang lebih sulit memang lebih sering menang, dan tidak menahan server.
import { describe, expect, it } from "vitest";
import { NO_LEVEL } from "../src/bots.js";
import { GAMES } from "../src/games.js";
import type { GameId } from "../src/protocol.js";
import { duel, play } from "./duel.js";
import { seeded } from "./rng.js";

const ids = Object.keys(GAMES) as GameId[];
// Catur diuji di papan.test.ts; Werewolf main tim, diuji di bawah
const solo = ids.filter(
  (id) =>
    !NO_LEVEL[id] && id !== "catur" && id !== "werewolf" && id !== "jagat",
);
/** Banyaknya ronde Sulit lawan Mudah. Game yang banyak untung-untungannya butuh lebih banyak, yang lama dihitung cukup sedikit */
const ROUNDS: Partial<Record<GameId, number>> = {
  blackjack: 400,
  rempah: 4,
  pool: 8,
  halma: 8,
  xox: 6,
  truf: 12,
  empatsatu: 6,
  samgong: 400,
  susun: 40,
  bom: 24,
  gaple: 24,
};

describe("Sulit lebih sering menang dari Mudah", () => {
  it.each(solo.filter((id) => id !== "satu"))(
    "%s",
    (id) => {
      const d = duel(id, "sulit", "mudah", ROUNDS[id] ?? 16);
      console.log(
        id,
        "menang",
        d.share.toFixed(2),
        "adilnya",
        d.fair,
        "satu langkah rata-rata",
        d.avg.toFixed(1),
        "ms, terlama",
        d.max.toFixed(0),
        "ms",
      );
      expect(d.share).toBeGreaterThan(d.fair * 1.15);
      expect(d.avg).toBeLessThan(400);
    },
    120_000,
  );
  // Bedanya tipis di Sikat, jadi yang dibandingkan yang cepat dihitung supaya rondenya bisa banyak
  it(
    "satu: Mudah lebih jarang menang dari Sedang",
    () =>
      expect(duel("satu", "mudah", "sedang", 1200).share).toBeLessThan(0.235),
    120_000,
  );
});

// Satu game Jagat di peta 120 petak terlalu panjang untuk diadu berkali-kali, jadi yang dijaga lama langkahnya
it("jagat: langkah bot Sulit tidak menahan server", () => {
  const rng = seeded(3),
    g = GAMES.jagat.create(["p0", "p1", "p2", "p3"], "jagat-40", 0, rng) as any;
  let n = 0,
    sum = 0;
  while (!g.winner && n < 120) {
    const id = g.actors[0],
      t = performance.now();
    g.bot(id, id === "p0" ? "sulit" : "sedang");
    if (id === "p0") {
      n++;
      sum += performance.now() - t;
    }
  }
  expect(sum / n).toBeLessThan(400);
}, 120_000);

it("werewolf: tim yang botnya lebih pintar lebih sering menang", () => {
  const warga = (wolf: "mudah" | "sulit", folk: "mudah" | "sulit") => {
    let n = 0;
    for (let k = 0; k < 150; k++) {
      const who = Array.from({ length: 10 }, (_, i) => `p${i}`),
        g = GAMES.werewolf.create(who, "rame-1", 0, seeded(k)) as any;
      play(
        g,
        who,
        Object.fromEntries(
          g.players.map((p: any) => [
            p.id,
            p.role === "serigala" ? wolf : folk,
          ]),
        ),
        seeded(k + 9),
      );
      n += Number(g.winner === "warga");
    }
    return n / 150;
  };
  const pintar = warga("mudah", "sulit"),
    bodoh = warga("sulit", "mudah");
  console.log("warga menang", pintar, "lawan", bodoh);
  expect(pintar).toBeGreaterThan(bodoh + 0.2);
}, 60_000);
