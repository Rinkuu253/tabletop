import { describe, expect, it } from "vitest";
import { Werewolf } from "../src/werewolf.js";
import { deckOf, SETS, WOLVES } from "../src/werewolf-data.js";
import { seeded } from "./rng.js";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
function make(n: number, seed = 1, mode = "klasik-1", people: string[] = []) {
  const g = new Werewolf(ids(n), mode, seeded(seed));
  g.crew(
    ids(n).filter((x) => !people.includes(x)),
    [],
  );
  return g;
}
const go = (g: Werewolf) => {
  if (g.actors.length)
    for (const a of [...g.actors]) {
      if (g.actors.includes(a)) g.bot(a);
    }
  else g.step();
};
const by = (g: Werewolf, role: string) =>
  g.players.filter((p) => p.role === role).map((p) => p.id);
/** Malam dengan pilihan tertentu; yang tidak disebut lewat atau menebak sembarang */
function night(g: Werewolf, picks: Record<string, string>) {
  expect(g.phase).toBe("night");
  for (const a of [...g.actors])
    if (picks[a]) g.act(a, { t: "pick", id: picks[a] });
    else g.timeout(a);
}
const toTalk = (g: Werewolf) => {
  while (g.phase !== "talk" && !g.winner) g.step();
};
const toVote = (g: Werewolf) => {
  while (g.phase === "talk") g.step();
};
const wake = (g: Werewolf) => {
  for (const a of [...g.actors]) g.act(a, { t: "ready" });
};

describe("werewolf", () => {
  it("susunan peran pas untuk 6-12 pemain", () => {
    for (const set of SETS)
      for (let n = 6; n <= 12; n++) {
        const d = deckOf(n, set);
        expect(d).toHaveLength(n);
        expect(d.filter((r) => r === "serigala")).toHaveLength(WOLVES(n));
      }
  });

  it("bot selalu menyelesaikan permainan, dan kedua pihak punya peluang", () => {
    const table: string[] = [];
    for (const set of SETS)
      for (let n = 6; n <= 12; n++) {
        let town = 0,
          days = 0;
        for (let i = 0; i < 200; i++) {
          const g = make(n, i * 31 + n, `${set}-1`);
          for (let k = 0; !g.winner; k++) {
            if (k > 3000) throw new Error("macet");
            go(g);
          }
          if (g.winner === "warga") town++;
          days += g.day;
          const bad = g.players.filter(
            (p) => p.alive && p.role === "serigala",
          ).length;
          expect(g.winner === "warga").toBe(bad === 0);
          expect(g.winners.length).toBe(
            g.winner === "serigala" ? WOLVES(n) : n - WOLVES(n),
          );
        }
        table.push(
          `${set} ${n}: warga ${town / 2}%, ${(days / 200).toFixed(1)} malam`,
        );
      }
    console.log(table.join("\n"));
  });

  it("peran tidak pernah bocor ke yang tidak berhak", () => {
    for (let i = 0; i < 60; i++) {
      const g = make(6 + (i % 7), i, "rame-1");
      while (!g.winner) {
        for (const me of g.players) {
          const v = g.view(me.id);
          for (const p of v.players) {
            const real = g.players.find((x) => x.id === p.id)!;
            const may =
              p.id === me.id ||
              !real.alive ||
              (me.role === "serigala" && real.role === "serigala");
            expect(p.role).toBe(may ? real.role : null);
          }
          if (me.role !== "serigala") {
            expect(v.pack).toEqual([]);
            expect(v.lines.some((l) => l.room === "wolf")).toBe(false);
          }
          if (me.alive)
            expect(v.lines.some((l) => l.room === "ghost")).toBe(false);
          if (me.role !== "penerawang") expect(v.seen).toEqual([]);
          if (g.phase === "night")
            expect(v.players.some((p) => p.ready)).toBe(false);
          expect(v.story).toEqual([]);
          expect(g.seat(me.id).score).toBe("");
        }
        go(g);
      }
    }
  });

  it("penjaga menggagalkan serigala, dan tidak boleh menjaga orang yang sama lagi", () => {
    const g = make(6, 3);
    wake(g);
    const [w] = by(g, "serigala"),
      [k] = by(g, "penjaga"),
      [v] = by(g, "warga");
    night(g, { [w]: v, [k]: v });
    expect(g.phase).toBe("dawn");
    expect(g.players.every((p) => p.alive)).toBe(true);
    toTalk(g);
    toVote(g);
    for (const a of [...g.actors]) g.act(a, { t: "pick", id: "" });
    g.step();
    expect(g.phase).toBe("night");
    expect(() => g.act(k, { t: "pick", id: v })).toThrow("Pilih salah satu");
    expect(() => g.act(w, { t: "pick", id: w })).toThrow();
  });

  it("penerawang tahu hasilnya, orang lain tidak", () => {
    const g = make(8, 5);
    wake(g);
    const [w] = by(g, "serigala"),
      [s] = by(g, "penerawang");
    night(g, { [s]: w });
    expect(g.view(s).seen).toEqual([{ id: w, wolf: true }]);
    expect(g.view(w).seen).toEqual([]);
  });

  it("pemburu yang gugur membawa satu orang", () => {
    const g = make(6, 8, "rame-1");
    wake(g);
    const [w] = by(g, "serigala"),
      [h] = by(g, "pemburu");
    night(g, { [w]: h });
    g.step();
    expect(g.phase).toBe("hunt");
    expect(g.actors).toEqual([h]);
    g.act(h, { t: "pick", id: w });
    g.step();
    expect(g.winner).toBe("warga");
    expect(g.winners).toContain(h);
  });

  it("santet dukun menembus penjagaan dan cuma sekali", () => {
    const g = make(9, 4, "rame-1");
    wake(g);
    const [d] = by(g, "dukun"),
      [k] = by(g, "penjaga"),
      [v] = by(g, "warga");
    expect(g.view(d).curse).toBe(true);
    night(g, { [d]: v, [k]: v });
    expect(g.players.find((p) => p.id === v)!.alive).toBe(false);
    expect(g.view(d).curse).toBe(false);
  });

  it("suara imbang tidak mengusir siapa pun; suara terbanyak mengusir", () => {
    const g = make(6, 2);
    wake(g);
    night(g, {});
    toTalk(g);
    toVote(g);
    const [a, b, ...rest] = g.players.map((p) => p.id);
    g.act(a, { t: "pick", id: b });
    g.act(b, { t: "pick", id: a });
    for (const r of rest)
      g.act(r, { t: "pick", id: rest[0] === r ? a : rest[1] === r ? b : "" });
    expect(g.players.every((p) => p.alive)).toBe(true);
    g.step();
    night(g, {});
    toTalk(g);
    toVote(g);
    for (const x of [...g.actors]) g.act(x, { t: "pick", id: x === a ? b : a });
    expect(g.players.find((p) => p.id === a)!.alive).toBe(false);
  });

  it("obrolan: warga diam di malam hari, serigala berbisik, yang gugur di ruang sendiri", () => {
    const g = make(8, 6, "klasik-1", ids(8));
    wake(g);
    const [w1, w2] = by(g, "serigala"),
      [v, v2] = by(g, "warga");
    expect(() => g.act(v, { t: "say", text: "halo" })).toThrow("Malam");
    g.act(w1, { t: "say", text: "makan yuk" });
    expect(g.view(w2).lines.some((l) => l.text === "makan yuk")).toBe(true);
    expect(g.view(v).lines.some((l) => l.text === "makan yuk")).toBe(false);
    night(g, { [w1]: v, [w2]: v });
    toTalk(g);
    g.act(v, { t: "say", text: "aku arwah" });
    expect(g.view(v2).lines.some((l) => l.text === "aku arwah")).toBe(false);
    expect(() => g.act(v, { t: "point", id: w1 })).toThrow();
    // Semua yang hidup menekan lanjut: langsung memilih
    for (const p of g.players.filter((x) => x.alive))
      g.act(p.id, { t: "ready" });
    expect(g.phase).toBe("vote");
  });

  it("bot serigala menunggu dan mengikuti serigala yang dimainkan orang", () => {
    const probe = make(8, 9),
      [w1, w2] = by(probe, "serigala");
    const g = make(8, 9, "klasik-1", [w1]);
    wake(g);
    g.bot(w2);
    expect(g.actors).toContain(w2);
    const [v] = by(g, "warga");
    g.act(w1, { t: "pick", id: v });
    g.bot(w2);
    expect(g.view(w1).pack).toEqual(
      [
        { by: w1, to: v },
        { by: w2, to: v },
      ].sort((a, b) => ids(8).indexOf(a.by) - ids(8).indexOf(b.by)),
    );
  });
  it("pesan ngawur ditolak tanpa merusak permainan", () => {
    const g = make(6, 1);
    for (const m of [
      null,
      {},
      { t: "pick" },
      { t: "pick", id: {} },
      { t: "claim", id: "p1" },
      { t: "point", id: "p0" },
    ])
      expect(() => g.act("p0", m)).toThrow();
    expect(g.act("p0", { t: "say", text: { a: 1 } })).toEqual([]);
  });
});
