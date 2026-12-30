import { describe, expect, it } from "vitest";
import { Rempah } from "../src/rempah.js";
import { GAMES } from "../src/games.js";

function ready(id: "jagat" | "rempah") {
  let x = 7;
  const g = GAMES[id].create(
    ["a", "b", "c"],
    "",
    0,
    () => (x = (x * 48271) % 2147483647) / 2147483647,
  ) as Rempah;
  while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
  g.phase = "main";
  const me = g.players[g.cur];
  me.goods = me.goods.map(() => 0);
  return { g, me, id: g.turn };
}

describe.each(["rempah", "jagat"] as const)("dagang borongan %s", (kind) => {
  it("tukar beberapa kali dalam satu kiriman, satu baris kabar", () => {
    const { g, me, id } = ready(kind);
    me.goods[0] = 40;
    const r = (g as any).swap((g as any).cur, 0, 1);
    const ev = g.act(id, { t: "bank", give: 0, get: 1, n: 3 });
    expect(me.goods[0]).toBe(40 - 3 * r);
    expect(me.goods[1]).toBe(3);
    const lines = ev.filter((e) => e.t === "log" && /di pasar/.test(e.text));
    expect(lines).toHaveLength(1);
    expect((lines[0] as any).text).toContain(`tukar ${3 * r} `);
    expect((lines[0] as any).text).toContain("jadi 3 ");
  });
  it("berhenti begitu barangnya habis", () => {
    const { g, me, id } = ready(kind);
    const r = (g as any).swap((g as any).cur, 0, 1);
    me.goods[0] = 2 * r;
    g.act(id, { t: "bank", give: 0, get: 1, n: 50 });
    expect(me.goods.slice(0, 2)).toEqual([0, 2]);
  });
  it("jumlah ngawur dan yang tidak mampu ditolak utuh", () => {
    const { g, me, id } = ready(kind);
    me.goods[0] = 1;
    for (const n of [0, -1, 1.5, 100, "3", null, 3])
      expect(() => g.act(id, { t: "bank", give: 0, get: 1, n })).toThrow();
    expect(me.goods.slice(0, 2)).toEqual([1, 0]);
  });
});
