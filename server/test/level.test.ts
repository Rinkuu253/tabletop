// Tingkat bot: tidak mengintip, bisa disimpan, dan nama yang tidak kembar. Kuatnya diuji di duel.test.ts
import { describe, expect, it } from "vitest";
import { botName, levelFor, levelsOf, NO_LEVEL } from "../src/bots.js";
import { GAMES } from "../src/games.js";
import { duplicate, type Ponderable } from "../src/ponder.js";
import type { GameId } from "../src/protocol.js";
import { maxFor, SEATS } from "../src/seats.js";
import { decode, encode } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const ids = Object.keys(GAMES) as GameId[];
// Bot Jagat Rempah tidak membayangkan permainan: langkahnya langsung dari kebiasaannya, jadi tidak ada yang perlu ditebak acak
const solo = ids.filter(
  (id) =>
    !NO_LEVEL[id] && id !== "catur" && id !== "werewolf" && id !== "jagat",
);
describe("bot yang membayangkan permainan tidak mengintip", () => {
  const games = solo.filter(
    (id) =>
      "blur" in
      GAMES[id].create(
        Array.from(
          { length: maxFor(id, GAMES[id].modes[0] ?? "") },
          (_, i) => `p${i}`,
        ),
        GAMES[id].modes[0] ?? "",
        0,
        seeded(1),
      ),
  );
  it("ada yang diuji", () => expect(games.length).toBeGreaterThanOrEqual(8));
  it.each(games)(
    "%s: yang ditebak acak hanya yang tidak terlihat olehnya",
    (id) => {
      const who = Array.from(
          { length: Math.min(4, SEATS[id][1]) },
          (_, i) => `p${i}`,
        ),
        rng = seeded(5),
        g = GAMES[id].create(
          who,
          GAMES[id].modes[0] ?? "",
          0,
          rng,
        ) as Ponderable;
      let changed = 0;
      for (let n = 0; n < 120 && !g.winner; n++) {
        const a = g.actors[0];
        if (!a) {
          g.step!();
          continue;
        }
        const twin = duplicate(g, rng, seeded(n)),
          look = (x: typeof g) => JSON.stringify(x.view(a)),
          sizes = (x: typeof g) => who.map((p) => x.seat(p).cards);
        twin.blur(a, seeded(n + 1));
        expect(look(twin)).toBe(look(g));
        expect(sizes(twin)).toEqual(sizes(g));
        if (
          who.some(
            (p) =>
              p !== a &&
              JSON.stringify(twin.view(p)) !== JSON.stringify(g.view(p)),
          )
        )
          changed++;
        g.bot(a);
      }
      // Di Ludo dan Desa Nelayan tidak ada yang disembunyikan dari tampilan siapa pun: yang ditebak cuma dadu atau tempat yang belum dibuka
      if (id !== "ludo" && id !== "nelayan") expect(changed).toBeGreaterThan(5);
    },
    60_000,
  );
});

it("ronde dengan bot Sulit bisa disimpan dan dibaca lagi", () => {
  for (const id of solo) {
    const who = Array.from({ length: SEATS[id][0] }, (_, i) => `p${i}`),
      rng = seeded(3),
      g = GAMES[id].create(who, GAMES[id].modes[0] ?? "", 0, rng);
    for (let n = 0; n < 6 && !g.winner; n++) {
      const a = g.actors[0];
      if (a) g.bot(a, "sulit");
      else g.step!();
    }
    const twin = decode<{ g: typeof g }>(encode({ g }, rng), rng).g;
    for (const p of who) expect(twin.view(p)).toEqual(g.view(p));
  }
}, 60_000);

it("nama bot acak dan tidak pernah kembar di satu meja", () => {
  const first = new Set(
    Array.from({ length: 40 }, (_, s) => botName([], seeded(s))),
  );
  expect(first.size).toBeGreaterThan(15);
  for (let s = 0; s < 20; s++) {
    const taken = ["ujang", "Sari"],
      rng = seeded(s);
    for (let i = 0; i < 100; i++) taken.push(botName(taken, rng));
    expect(new Set(taken.map((n) => n.toLowerCase())).size).toBe(taken.length);
  }
});
it("tingkat yang tidak ada di suatu game turun ke yang terdekat", () => {
  expect(levelsOf("catur")).toEqual(["pemula", "mudah", "sedang", "sulit"]);
  expect(levelsOf("satu")).toEqual(["mudah", "sedang", "sulit"]);
  expect(levelsOf("ular")).toEqual([]);
  expect(levelFor("satu", "pemula")).toBe("mudah");
  expect(levelFor("catur", "pemula")).toBe("pemula");
  expect(levelFor("ular", "sulit")).toBe("sedang");
});
