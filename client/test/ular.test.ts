import { expect, test } from "vitest";
import { rng } from "../src/sendiri/save";
import {
  ahead,
  fresh,
  H,
  okRocks,
  okRun,
  steer,
  step,
  W,
  type Dir,
  type Run,
} from "../src/sendiri/games/ular/rules";

test("tepi tembus, dan putar balik dua langkah tidak hilang", () => {
  expect(ahead(W - 1, "right")).toBe(0);
  expect(ahead(0, "up")).toBe((H - 1) * W);
  let r = fresh("santai", rng(1));
  expect(steer(r, "left")).toBe(r);
  r = steer(steer(r, "up"), "left");
  expect(r.turns).toEqual(["up", "left"]);
  expect(steer(r, "down").turns).toHaveLength(2);
});
test("menabrak badan mati, mengikuti ujung ekor tidak", () => {
  const base = fresh("santai", rng(1)),
    sq = (body: number[], dir: Dir, grow = 0): Run => ({
      ...base,
      body,
      dir,
      grow,
      food: 200,
    });
  const loop = [20, 21, 21 + W, 20 + W]; // kotak 2x2, ekor tepat di bawah kepala
  expect(step(sq(loop, "down")).run.dead).toBe("");
  expect(step(sq(loop, "down", 1)).run.dead).toBe("badan");
  expect(step({ ...sq([20, 19, 18], "right"), rocks: [21] }).run.dead).toBe(
    "batu",
  );
  expect(
    step({ ...sq([20, 19, 18], "right"), rocks: [21], star: 1 }).run.star,
  ).toBe(1);
});
test("batu tidak pernah mengurung, jatuh di ular, atau menindih buah", () => {
  let most = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const rand = rng(seed);
    let r = fresh("ngebut", rand);
    for (let i = 0; i < 1500 && !r.dead; i++) {
      // Bot serakah: arah aman yang paling dekat ke buah
      const gap = (k: number) => {
        const x = Math.abs((k % W) - (r.food % W)),
          y = Math.abs(Math.floor(k / W) - Math.floor(r.food / W));
        return Math.min(x, W - x) + Math.min(y, H - y);
      };
      const go = (["up", "down", "left", "right"] as Dir[])
        .filter((d) => {
          const k = ahead(r.body[0], d);
          return !r.body.includes(k) && !r.rocks.includes(k);
        })
        .sort((a, b) => gap(ahead(r.body[0], a)) - gap(ahead(r.body[0], b)))[0];
      if (go) r = steer(r, go);
      const n = step(r, rand);
      if (n.events.includes("rock"))
        expect(n.run.body).not.toContain(n.run.rocks.at(-1));
      r = n.run;
      expect(okRocks(r.rocks)).toBe(true);
      expect(r.rocks).not.toContain(r.food);
      expect(new Set(r.rocks).size).toBe(r.rocks.length);
    }
    most = Math.max(most, r.eaten);
    expect(r.dead ? true : okRun(r)).toBe(true);
  }
  expect(most).toBeGreaterThan(20);
});
