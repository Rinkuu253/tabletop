// Pesan dari browser bisa berisi apa saja. Untuk setiap game: bot main sebentar, lalu pesan mereka yang sah
// dikirim lagi dengan satu isian diganti nilai aneh. Yang ditolak harus ditolak dengan sopan (RuleError) dan
// tidak mengubah apa pun: dulu pesan yang dibayar dulu baru ditolak bisa memberi koin gratis di Jagat Raya.
import { describe, expect, it } from "vitest";
import { RuleError, type Game } from "../src/game.js";
import { GAMES } from "../src/games.js";
import type { GameId } from "../src/protocol.js";
import { minFor } from "../src/seats.js";
import { decode, encode } from "../src/snapshot.js";

const ODD = [
  "length",
  "0",
  "map",
  "__proto__",
  "constructor",
  -1,
  0.5,
  1e9,
  NaN,
  null,
  undefined,
  true,
  [],
  [0],
  ["length"],
  {},
];
const STEPS = 160,
  EVERY = 8;

const seeded = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe("isian aneh dari browser", () => {
  for (const id of Object.keys(GAMES) as GameId[])
    it(
      id,
      () => {
        const mode = GAMES[id].modes[0] ?? "",
          ids = ["a", "b", "c", "d", "e", "f"].slice(0, minFor(id, mode, 2)),
          rng = seeded(11),
          pick = seeded(5);
        const game = GAMES[id].create(ids, mode, 0, rng) as any;
        const sent = new Map<string, any>();
        const proto = Object.getPrototypeOf(game);
        // Catatan langkah dan jeda animasi boleh ikut kosong waktu pesannya ditolak
        const text = (g: any) => {
          for (const [k, v] of [
            ["ev", []],
            ["lagMs", 0],
          ] as const)
            if (Object.hasOwn(g, k)) g[k] = v;
          return encode(g, rng);
        };
        let poking = false;
        const poke = (saved: string, who: string, m: any) => {
          const g = decode<Game>(saved, rng);
          let error: unknown = null;
          try {
            g.act(who, m);
          } catch (e) {
            error = e;
          }
          if (!error) return;
          const what = JSON.stringify(m);
          expect(error, `${what} -> ${error}`).toBeInstanceOf(RuleError);
          expect(text(g) === text(decode(saved, rng)), `${what} mengubah`).toBe(
            true,
          );
        };
        const act = proto.act;
        try {
          proto.act = function (who: string, m: any) {
            if (!poking && typeof m?.t === "string")
              sent.set(m.t, structuredClone(m));
            return act.call(this, who, m);
          };
          for (let k = 0; k < STEPS && !game.winner; k++) {
            const who = game.actors[0];
            if (who && k % EVERY === 0) {
              const saved = encode(game, rng);
              for (const m of [null, "x", {}, { t: "constructor" }])
                poke(saved, who, m);
              for (const [t, m] of [...sent]) {
                const fields = Object.keys(m).filter((f) => f !== "t");
                for (const f of fields.length ? fields : ["id"])
                  poke(saved, who, {
                    ...m,
                    t,
                    [f]: ODD[Math.floor(pick() * ODD.length)],
                  });
              }
            }
            if (who) game.bot(who, "mudah");
            else if (game.step) game.step();
            else break;
          }
        } finally {
          proto.act = act;
        }
      },
      20000,
    );
});
