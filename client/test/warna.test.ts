import { describe, expect, it } from "vitest";
import * as sor from "../src/sendiri/games/warna/rules";

describe("Sortir Warna", () => {
  it(`semua ${sor.COUNT} level bisa diselesaikan lewat tuangan yang sah`, () => {
    expect(sor.COUNT).toBeGreaterThanOrEqual(500);
    for (let level = 1; level <= sor.COUNT; level++) {
      let s = sor.start(level);
      const n = sor.colorsOf(level),
        count = Array(n).fill(0);
      s.tubes.flat().forEach((c) => count[c]++);
      expect(count).toEqual(Array(n).fill(sor.CAP));
      for (const m of sor.solve(s)!) {
        const [a, b] = m.split(">").map(Number);
        expect(sor.legal(s, a, b)).toBe(true);
        s = sor.apply(s, m);
      }
      expect(sor.done(s)).toBe(true);
    }
  });
  it("lapisan misteri terbuka satu per satu", () => {
    const s = sor.start(20);
    expect(
      sor.mystery(20) && !sor.mystery(21) && sor.start(21).hid.every((n) => !n),
    ).toBe(true);
    s.tubes.forEach((t, i) => {
      if (t.length)
        expect(
          t.slice(s.hid[i]).every((c) => c === t.at(-1)) &&
            (!s.hid[i] || t[s.hid[i] - 1] !== t.at(-1)),
        ).toBe(true);
    });
    const e = s.tubes.findIndex((t) => !t.length),
      n = sor.CAP - s.hid[0],
      t = sor.apply(s, `0>${e}`);
    expect(t.tubes[e]).toHaveLength(n);
    expect(t.hid[0]).toBeLessThan(s.hid[0]);
  });
  it("tahu kapan buntu, dan tabung tambahan membuka jalan", () => {
    const s = {
      tubes: [
        [0, 1, 0, 1],
        [1, 0, 1, 0],
      ],
      hid: [0, 0],
    };
    expect(sor.stuck(s)).toBe(true);
    expect(sor.stuck(sor.apply(s, "+"))).toBe(false);
  });
});
