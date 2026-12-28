// Tiap quest harus bisa ditamatkan dengan mengikuti petunjuknya.
import { describe, expect, it } from "vitest";
import { QUESTS } from "../src/quest";
import { Run } from "../src/quest/run";

describe("quest", () => {
  it("kuncinya unik", () => {
    expect(new Set(QUESTS.map((q) => q.key)).size).toBe(QUESTS.length);
  });
  for (const q of QUESTS)
    it(q.key, () => {
      const run = new Run(q);
      const done = run.solve();
      expect({ done, step: run.at, say: run.step?.say }).toEqual({
        done: true,
        step: run.steps.length,
        say: undefined,
      });
      // Layar menerima tampilan meja tanpa error
      expect(() => run.g.view("kamu")).not.toThrow();
      expect(run.ids).toContain("kamu");
      expect(run.ids.map((id) => run.g.seat(id))).toHaveLength(run.ids.length);
    });
});

describe("pilihan lain di langkah quest", () => {
  const start = (key: string) => new Run(QUESTS.find((q) => q.key === key)!);
  it("tambang mana pun yang digali tetap menghasilkan", () => {
    const n = start("jagat-tambang").g.view("kamu").jagat.digs.length;
    for (let i = 0; i < n; i++) {
      const run = start("jagat-tambang");
      run.next();
      run.act({ t: "dig", tile: run.g.view("kamu").jagat.digs[i] });
      run.act({ t: "end" });
      while (run.waiting) run.bot();
      run.act({ t: "roll" });
      expect(run.done).toBe(true);
    }
  });
  it("tawaran yang tidak bisa dipenuhi bot ditolak, tidak macet", () => {
    const run = start("dasar-dagang");
    run.next();
    run.act({ t: "bank", give: 0, get: 1 });
    run.act({ t: "offer", give: [1, 0, 0, 0, 0], get: [0, 0, 9, 0, 0] });
    for (let k = 0; k < 5 && run.waiting; k++) run.bot();
    expect(run.g.trade).toBeNull();
  });
});
