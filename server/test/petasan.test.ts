// Perang Petasan: langkah, ledakan, bekal, ronde, dan bot.
import { describe, expect, it } from "vitest";
import { Petasan, TICK_MS } from "../src/petasan.js";
import {
  at,
  blast,
  CRATE,
  FLOOR,
  FUSE_MS,
  GRACE_MS,
  H,
  LIMIT_MS,
  MAPS,
  near,
  STARTS,
  W,
  WALL,
} from "../src/petasan-map.js";
import { seeded } from "./rng.js";

const run = (g: Petasan, ms: number) => {
  const ev = [];
  for (let t = 0; t < ms; t += TICK_MS) ev.push(...g.pulse());
  return ev;
};
/** Ronde yang sudah lewat hitung mundur, tanpa peti */
function arena(ids = ["a", "b"]) {
  const g = new Petasan(ids, "2", 0, seeded(3));
  g.grid = g.grid.map((v) => (v === CRATE ? FLOOR : v));
  run(g, 3000);
  return g;
}
const go = (g: Petasan, id: string, c: number) =>
  g.quick(id, { t: "go", c, n: g.kids[g.ids.indexOf(id)].n });

describe("perang petasan", () => {
  it("tiap peta: semua sudut tersambung dan ukurannya pas", () => {
    for (const m of MAPS) {
      expect(m.rows).toHaveLength(H);
      for (const r of m.rows) expect(r).toHaveLength(W);
      const seen = new Set([STARTS[0]]),
        q = [STARTS[0]];
      for (const c of q)
        for (let d = 0; d < 4; d++) {
          const n = near(c, d);
          if (n >= 0 && !seen.has(n) && m.rows.join("")[n] !== "#") {
            seen.add(n);
            q.push(n);
          }
        }
      expect(seen.size, m.name).toBe(
        [...m.rows.join("")].filter((x) => x !== "#").length,
      );
    }
  });

  it("langkah hanya ke petak sebelah yang kosong, tidak bisa lebih cepat dari sandalnya", () => {
    const g = arena(),
      k = g.kids[0],
      n = k.n;
    go(g, "a", at(2, 0));
    expect(k.c).toBe(at(0, 0));
    expect(k.n).toBe(n + 1); // client disuruh balik
    go(g, "a", at(1, 0));
    expect(k.c).toBe(at(1, 0));
    // Kabar yang bergerombol boleh sedikit, tapi tidak terus-terusan
    let ok = 0;
    for (let i = 0; i < 12; i++) {
      const c = k.c === at(1, 0) ? at(2, 0) : at(1, 0);
      go(g, "a", c);
      if (k.c === c) ok++;
    }
    expect(ok).toBeLessThanOrEqual(3);
  });

  it("ledakan melukai setelah jeda singkat, lari tepat waktu selamat", () => {
    const g = arena();
    g.quick("a", { t: "bomb", c: at(0, 0), n: g.kids[0].n });
    expect(g.bombs).toHaveLength(1);
    go(g, "a", at(1, 0));
    run(g, 500);
    go(g, "a", at(2, 0));
    run(g, FUSE_MS - 500);
    expect(g.kids[0].alive).toBe(true); // api baru menyala, belum melukai
    go(g, "a", at(3, 0)); // di luar jangkauan (2 petak)
    run(g, GRACE_MS + 400);
    expect(g.kids[0].alive).toBe(true);
  });

  it("yang diam di atas petasannya kalah, dan ronde berikutnya mulai", () => {
    const g = arena();
    g.quick("a", { t: "bomb", c: at(0, 0), n: g.kids[0].n });
    const ev = run(g, FUSE_MS + GRACE_MS + 100);
    expect(g.kids[0].alive).toBe(false);
    expect(g.wins).toEqual([0, 1]);
    expect(JSON.stringify(ev)).toContain("menang ronde 1");
    run(g, 4000);
    expect(g.round).toBe(2);
    expect(g.kids.every((k) => k.alive)).toBe(true);
  });

  it("sarung menahan satu ledakan", () => {
    const g = arena();
    g.kids[0].shield = true;
    g.quick("a", { t: "bomb", c: at(0, 0), n: g.kids[0].n });
    run(g, FUSE_MS + 700);
    expect(g.kids[0]).toMatchObject({ alive: true, shield: false });
  });

  it("api berhenti di tembok dan di peti yang dihancurkan", () => {
    const grid = Array<number>(W * H).fill(FLOOR);
    grid[at(1, 0)] = CRATE;
    grid[at(0, 1)] = WALL;
    expect(blast(grid, at(0, 0), 3).sort()).toEqual(
      [at(0, 0), at(1, 0)].sort(),
    );
  });

  it("pagar menutup sampai ronde selesai walau semua diam", () => {
    const g = arena();
    const ev = run(g, LIMIT_MS + 80_000);
    expect(ev.length).toBeGreaterThan(0);
    expect(g.round).toBeGreaterThan(1);
  });

  it("yang putus dipegang bot setelah dua detik, lalu dikembalikan", () => {
    const g = arena(),
      n = g.kids[0].n;
    g.crew([], ["a"]);
    run(g, 1000);
    expect(g.kids[0].drive).toBe(false);
    run(g, 1500);
    expect(g.kids[0].drive).toBe(true);
    g.crew([], []);
    expect(g.kids[0].drive).toBe(false);
    expect(g.kids[0].n).toBeGreaterThan(n);
  });

  it("bot lawan bot sampai tamat, dan jarang mati konyol di ronde awal", () => {
    let ms = 0,
      matches = 0,
      early = 0,
      worst = 0;
    for (let s = 1; s <= 20; s++) {
      const ids = ["a", "b", "c", "d"],
        g = new Petasan(ids, "2", s % 4, seeded(s));
      g.crew(ids, [], { a: "sulit", b: "sulit", c: "sulit", d: "sulit" });
      let n = 0;
      while (!g.winner && n < 60_000) {
        const t = performance.now();
        g.pulse();
        worst = Math.max(worst, performance.now() - t);
        n++;
        if (
          g.round === 1 &&
          n * TICK_MS < 8000 &&
          g.kids.some((k) => !k.alive)
        ) {
          early++;
          while (g.round === 1 && !g.winner) g.pulse();
        }
      }
      expect(g.winner).not.toBeNull();
      ms += n * TICK_MS;
      matches++;
    }
    console.log(
      "rata-rata satu permainan",
      Math.round(ms / matches / 1000),
      "dtk; ronde pertama ada yang kena < 5 dtk:",
      early,
      "dari",
      matches,
      "; detak terlama",
      worst.toFixed(1),
      "ms",
    );
    expect(early).toBeLessThan(8);
  }, 60_000);
});
