import { describe, expect, it } from "vitest";
import {
  CARDS,
  FOES,
  JIMAT,
  TOKOH,
  type TokohId,
} from "../src/sendiri/games/gua/data";
import * as G from "../src/sendiri/games/gua/rules";
import { playRun } from "./gua-bot";

const tokoh = Object.keys(TOKOH) as TokohId[];
const fight = (foes: Parameters<typeof G.start>[1], hand: G.Card[]) => {
  const r = G.newRun(3, "tambang");
  G.start(r, foes);
  r.fight!.hand = hand;
  return r;
};

describe("Turun Gua", () => {
  it("tangga selalu bisa dicapai di setiap lantai", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = G.newRun(seed, tokoh[seed % 3]);
      for (let lantai = 1; lantai <= 6; lantai++) {
        const seen = new Set([r.di]),
          todo = [r.di];
        while (todo.length)
          for (const j of G.near(todo.pop()!))
            if (!seen.has(j) && r.peta[j].isi !== "dinding") {
              seen.add(j);
              todo.push(j);
            }
        expect(
          seen.has(r.peta.findIndex((p) => p.isi === "tangga")),
          `seed ${seed} lantai ${lantai}`,
        ).toBe(true);
        expect(r.peta).toHaveLength(G.W * G.H);
        if (lantai < 6) {
          r.lantai = lantai + 1;
          G.descend(r);
        }
      }
    }
  });

  it("satu langkah ke petak baru memakan minyak", () => {
    const r = G.newRun(5),
      was = r.minyak,
      to = G.near(r.di).find((i) => G.canStep(r, i))!;
    r.peta[to].isi = "kosong";
    G.step(r, to);
    expect([r.di, r.minyak]).toEqual([to, was - 1]);
  });

  it("pukulan mengenai musuh terdepan dan memakan tenaga", () => {
    const r = fight(["kelelawar", "kelelawar"], [{ id: 900, k: "pukul" }]),
      [a, b] = r.fight!.foes,
      hp = [a.hp, b.hp],
      t = r.fight!.tenaga;
    G.playCard(r, 900);
    expect([hp[0] - a.hp, hp[1] - b.hp, t - r.fight!.tenaga]).toEqual([
      6, 0, 1,
    ]);
    expect(() => G.playCard(r, 900)).toThrow();
  });

  it("tameng menahan serangan, dan tenaga yang habis menolak kartu", () => {
    const r = fight(["kelelawar"], [{ id: 900, k: "tangkis" }]),
      was = r.fight!.tameng;
    G.playCard(r, 900);
    expect(r.fight!.tameng - was).toBe(5);
    r.fight!.hand = [{ id: 901, k: "pukul" }];
    r.fight!.tenaga = 0;
    expect(G.cannotPlay(r, r.fight!.hand[0])).not.toBe("");
  });

  it("simpanan di tengah pertarungan melanjutkan permainan yang sama persis", () => {
    const a = fight(["kelelawar", "payung"], [{ id: 900, k: "pukul" }]),
      b = JSON.parse(JSON.stringify(a)) as G.Run;
    for (const r of [a, b]) {
      G.playCard(r, 900);
      G.endTurn(r);
    }
    expect(b).toEqual(a);
  });

  it("seed yang sama menghasilkan gua yang sama, seed lain tidak", () => {
    expect(G.newRun(8)).toEqual(G.newRun(8));
    expect(G.newRun(9).peta).not.toEqual(G.newRun(8).peta);
  });

  it("setiap kartu, jimat, dan musuh punya keterangan", () => {
    for (const k of Object.keys(CARDS) as (keyof typeof CARDS)[])
      for (const plus of [false, true]) {
        const s = G.words({ k, plus });
        expect(s, k).not.toMatch(/undefined|NaN/);
        if (CARDS[k].kelas !== "sial") expect(s.length, k).toBeGreaterThan(3);
      }
    for (const j of Object.values(JIMAT))
      expect(j.about.length).toBeGreaterThan(5);
    for (const f of Object.values(FOES))
      expect(f.moves.length).toBeGreaterThan(0);
  });

  it.each(tokoh)(
    "%s bisa dimainkan sampai selesai",
    (t) => {
      for (let s = 1; s <= 4; s++)
        expect(["menang", "mati"]).toContain(
          playRun(s, t, {}, s === 4 ? 5 : 0).phase,
        );
    },
    30_000,
  );
});
