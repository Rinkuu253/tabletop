// Tiap game harus bisa disimpan di tengah ronde lalu diteruskan persis sama. Game atau mode baru ikut teruji sendiri.
import { describe, expect, it } from "vitest";
import type { Game } from "../src/game.js";
import { GAMES } from "../src/games.js";
import { Recap } from "../src/recap.js";
import { rempahMode, rulesOf, SIZE_IDS, SIZES } from "../src/rempah-map.js";
import { maxFor } from "../src/seats.js";
import { decode, encode, stale, type Round } from "../src/snapshot.js";
import type { GameId } from "../src/protocol.js";
import { seeded } from "./rng.js";

/** Satu langkah: yang ditunggu jalan sebagai bot, atau gamenya jalan sendiri */
function move(g: Game, recap: Recap | null) {
  const id = g.actors[0],
    es = id ? g.bot(id) : g.step!();
  recap?.add(es);
  return es;
}
const look = (g: Game, ids: string[]) =>
  JSON.stringify([
    g.turn,
    g.winner,
    g.actors,
    g.seq,
    g.clockMs,
    ids.map((id) => [g.seat(id), g.view(id)]),
  ]);

for (const [id, entry] of Object.entries(GAMES) as [
  GameId,
  (typeof GAMES)[GameId],
][]) {
  describe(id, () => {
    const modes =
      entry.modes.length > 6
        ? entry.modes.filter(
            (_, i) => i % Math.ceil(entry.modes.length / 6) === 0,
          )
        : entry.modes.length
          ? [...entry.modes]
          : [""];
    // Daftar modenya cuma berisi yang polos; di sini semua aturan tambahannya ikut diuji
    if (id === "rempah")
      modes.push(
        ...SIZE_IDS.map((s) => rempahMode(s, SIZES[s].goals[0], rulesOf(s))),
      );
    it.each(modes)(
      "mode '%s' diteruskan persis sama",
      (mode) => {
        const ids = Array.from({ length: maxFor(id, mode) }, (_, i) => `p${i}`);
        // Dihitung supaya salinannya mulai dari titik acak yang sama
        let calls = 0;
        const base = seeded(7),
          rng = () => {
            calls++;
            return base();
          };
        const g = entry.create(ids, mode, 1, rng),
          recap = new Recap(id, g, ids);
        g.crew?.(ids.slice(1), []);
        let twin: Round | null = null;
        // Bot catur tingkat sulit berpikir lama; isi mejanya sama dengan tingkat lain
        const moves = mode.startsWith("sulit") ? 6 : 60;
        for (let n = 0; n < moves && !g.winner; n++) {
          if (n < 3 || n % 9 === 0) {
            const text = encode({ game: g, recap } satisfies Round, rng),
              copy = seeded(7);
            for (let i = 0; i < calls; i++) copy();
            if (n < 3 || n % 18 === 0)
              expect(
                stale(text, id, mode, ids, seeded(n), entry.rev ?? 0),
              ).toBe("");
            twin = decode<Round>(text, copy);
            expect(look(twin.game, ids)).toBe(look(g, ids));
          }
          // Salinannya dimainkan berdampingan dengan yang asli: kejadian dan isi mejanya tidak boleh berbeda
          expect(move(twin!.game, twin!.recap)).toEqual(move(g, recap));
          expect(look(twin!.game, ids)).toBe(look(g, ids));
        }
        if (g.winner)
          expect(
            stale(
              encode({ game: g, recap }, rng),
              id,
              mode,
              ids,
              seeded(1),
              entry.rev ?? 0,
            ),
          ).toBe("");
      },
      60_000,
    );
  });
}

it("Map, Set, rujukan silang, dan angka aneh selamat; class asing dan fungsi ditolak", () => {
  const rng = seeded(1),
    a: any = {
      n: [undefined, NaN, Infinity, -0],
      m: new Map([["x", new Set([1])]]),
      b: Int8Array.of(-3, 4),
      rng,
    };
  a.me = a;
  a.twin = a.n;
  const b = decode<any>(encode(a, rng), rng);
  expect(b.me).toBe(b);
  expect(b.twin).toBe(b.n);
  expect(b.rng).toBe(rng);
  expect(b.n).toEqual(a.n);
  expect(b.m).toEqual(a.m);
  expect(b.b).toEqual(a.b);
  class Asing {}
  expect(() => encode(new Asing(), rng)).toThrow("Asing");
  expect(() => encode({ f: () => 1 }, rng)).toThrow("Tidak bisa disimpan");
});

it("ronde basi ketahuan: bentuk berubah, rev naik, atau mode hilang", () => {
  const ids = ["a", "b"],
    rng = seeded(2),
    g = GAMES.ludo.create(ids, "cepat", 0, rng) as any;
  const save = () => encode({ game: g, recap: null }, rng);
  expect(stale(save(), "ludo", "cepat", ids, rng, 0)).toBe("");
  expect(stale(save(), "ludo", "cepat", ids, rng, 1)).toContain("aturan");
  expect(stale(save(), "ludo", "ngebut", ids, rng, 0)).toContain("mode");
  delete g.players;
  expect(stale(save(), "ludo", "cepat", ids, rng, 0)).toContain("players");
  expect(stale("rusak", "ludo", "cepat", ids, rng, 0)).toContain("gagal");
});
