// Tiap kombinasi aturan Sikat yang boleh dipilih, dengan tiap lama main, dimainkan bot sampai selesai lewat kontrak Game.
import { describe, expect, it } from "vitest";
import { GAMES } from "../src/games.js";
import { LIMIT, GOALS, goalOf, rulesOf, UNO_MODES } from "../src/uno-rules.js";
import type { SatuView } from "../src/protocol.js";
import { seeded } from "./rng.js";

function finish(mode: string, count: number, seed: number) {
  const rng = seeded(seed),
    ids = Array.from({ length: count }, (_, i) => `p${i}`),
    g = GAMES.satu.create(ids, mode, seed % count, rng);
  let outs = 0;
  for (let i = 0; !g.winner; i++) {
    if (i > 40_000)
      throw new Error(`macet: ${mode}, ${count} pemain, seed ${seed}`);
    const late = rng() < 0.3 ? g.react!(ids) : null;
    const events = late
      ? late()
      : g.actors.length
        ? g.bot(g.actors[0])
        : g.step!();
    outs += events.filter((e) => e.t === "out").length;
    if (rulesOf(mode).mercy && ids.some((id) => g.seat(id).cards >= LIMIT))
      throw new Error(`lewat batas: ${mode}`);
  }
  const match = (g.view(g.winner) as SatuView).match;
  if (goalOf(mode))
    expect(match!.scores[g.winner!]).toBeGreaterThanOrEqual(goalOf(mode));
  else expect(match).toBeNull();
  return outs;
}

describe.each(GOALS)("target %i", (goal) => {
  const modes = UNO_MODES.filter((m) => goalOf(m) === goal);
  it("semua kombinasi selesai", () => {
    let outs = 0;
    modes.forEach((m, i) => {
      for (const count of goal ? [2 + (i % 5)] : [2, 4, 6])
        outs += finish(m, count, i * 11 + count);
    });
    expect(outs).toBeGreaterThan(10);
  }, 120_000);
});
