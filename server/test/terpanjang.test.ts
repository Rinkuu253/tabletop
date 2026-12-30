import { describe, expect, it } from "vitest";
import { gridOf } from "../src/rempah-map.js";
import { longestTrail, type Link, type Trail } from "../src/terpanjang.js";

const G = gridOf("samudra" as never),
  all: Link[] = G.edges.map((e, i) => [i, e.a, e.b] as const),
  free = () => false;
/** Cara lama: coba semua. Cuma sanggup untuk jalur kecil */
function brute(links: Link[], stop: (v: number) => boolean) {
  const used = new Set<number>(),
    go = (v: number): number =>
      used.size && stop(v)
        ? 0
        : links.reduce((top, [e, a, b]) => {
            if (used.has(e) || (a !== v && b !== v)) return top;
            used.add(e);
            const n = 1 + go(a === v ? b : a);
            used.delete(e);
            return Math.max(top, n);
          }, 0);
  return Math.max(0, ...links.flatMap(([, a, b]) => [go(a), go(b)]));
}
function dice(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
/** Jaringan acak yang tumbuh dari satu ruas */
function grow(n: number, rng: () => number, from = 300) {
  const out = [all[from]];
  while (out.length < n) {
    const near = all.filter(
      (l) =>
        !out.includes(l) &&
        out.some((o) => [o[1], o[2]].some((v) => v === l[1] || v === l[2])),
    );
    out.push(near[Math.floor(rng() * near.length)]);
  }
  return out;
}
function sound(t: Trail, links: Link[], stop: (v: number) => boolean) {
  expect(new Set(t.edges).size).toBe(t.edges.length);
  let v = t.from;
  t.edges.forEach((e, i) => {
    const l = links.find((x) => x[0] === e)!;
    expect([l[1], l[2]]).toContain(v);
    if (i) expect(stop(v)).toBe(false);
    v = l[1] === v ? l[2] : l[1];
  });
}

describe("jalur terpanjang", () => {
  it("sama persis dengan mencoba semua kemungkinan di jaringan kecil", () => {
    for (let s = 1; s <= 40; s++) {
      const rng = dice(s),
        links = grow(6 + (s % 16), rng),
        stops = new Set(links.filter(() => rng() < 0.15).map((l) => l[1])),
        stop = (v: number) => stops.has(v),
        t = longestTrail(links, stop);
      sound(t, links, stop);
      expect(t.edges.length).toBe(brute(links, stop));
    }
  });
  it("jaringan rapat 160 ruas selesai cepat, dan menambah ruas tidak memendekkannya", () => {
    const links = all
      .map((l) => ({
        l,
        d: Math.hypot(
          G.verts[l[1]].x - G.verts[all[300][1]].x,
          G.verts[l[1]].y - G.verts[all[300][1]].y,
        ),
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 170)
      .map((x) => x.l);
    let was: Trail | undefined,
      slow = 0;
    for (let n = 160; n <= 170; n++) {
      const t0 = performance.now(),
        t = longestTrail(links.slice(0, n), free, was);
      slow = Math.max(slow, performance.now() - t0);
      sound(t, links, free);
      expect(t.edges.length).toBeGreaterThanOrEqual(was?.edges.length ?? 0);
      was = t;
    }
    // Tiap titik bercabang tiga, selain kedua ujung, pasti menyisakan setengah ruas
    const deg = new Map<number, number>();
    for (const l of links)
      for (const v of [l[1], l[2]]) deg.set(v, (deg.get(v) ?? 0) + 1);
    const odd = [...deg.values()].filter((d) => d % 2).length,
      most = links.length - (odd - 2) / 2;
    if (process.env.LIHAT)
      console.log(
        "dapat",
        was!.edges.length,
        "batas atas",
        most,
        "paling lama ms",
        slow.toFixed(0),
      );
    expect(was!.edges.length).toBeGreaterThan(most * 0.85);
    expect(slow).toBeLessThan(1500);
  });
});
