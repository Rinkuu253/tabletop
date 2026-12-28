import { describe, expect, it } from "vitest";
import { doodle, DOODLES, repertoire } from "../src/doodles.js";
import { Gambar } from "../src/gambar.js";
import {
  addOp,
  allow,
  ART_H,
  ART_W,
  DARE_INKS,
  GAMBAR_MODES,
  gambarMode,
  INK_MAX,
  inkUsed,
  isOp,
  plain,
  readGambar,
  WORDS,
  type ArtOp,
  type Dare,
} from "../src/gambar-data.js";
import { seeded } from "./rng.js";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
function make(n = 3, seed = 1, bots: string[] = [], mode = "1-60") {
  const g = new Gambar(ids(n), mode, 0, seeded(seed));
  g.crew(bots, []);
  return g;
}
const line: ArtOp = ["s", 0, 1, 10, 10, 50, 50];
const start = (g: Gambar) => {
  const a = g.artist;
  g.act(a, { t: "word", word: g.view(a).choices[0] });
  return a;
};

describe("tebak gambar", () => {
  it("daftar kata: tidak ada yang kembar, dan gambar bot semuanya ada di daftar", () => {
    const all = WORDS.flat();
    expect(new Set(all.map(plain)).size).toBe(all.length);
    for (const w of all) expect(w).toMatch(/^[a-z]+([ -][a-z]+)*$/);
    for (const w of Object.keys(DOODLES)) expect(all).toContain(w);
    console.log(
      WORDS.map((x) => x.length),
      "kata,",
      Object.keys(DOODLES).length,
      "gambar bot",
    );
  });
  it("semua gambar bot sah dan tetap di dalam kanvas", () => {
    for (const w of Object.keys(DOODLES))
      for (const o of doodle(w, seeded(w.length)))
        expect(isOp(o), w).toBe(true);
  });
  it("bot memainkan sampai selesai, dan sebagian besar gambar tertebak", () => {
    let hit = 0,
      all = 0,
      when = 0;
    for (let i = 0; i < 40; i++) {
      const n = 3 + (i % 6),
        g = make(n, i, ids(n), "2-80");
      for (let k = 0; !g.winner; k++) {
        if (k > 9000) throw new Error("macet");
        const was = g.phase;
        if (g.actors.length) g.bot(g.actors[0]);
        else g.step();
        if (was === "draw" && g.phase === "reveal") {
          all += n - 1;
          hit += g.players.filter((p) => p.hit).length;
        }
        g.packets();
      }
      const top = Math.max(...g.players.map((p) => p.score));
      if (g.winner !== "draw")
        expect(g.players.find((p) => p.id === g.winner)!.score).toBe(top);
      when += g.players.reduce((a, p) => a + p.score, 0) / n;
    }
    console.log(
      `bot menebak benar ${Math.round((100 * hit) / all)}%, rata-rata skor ${Math.round(when / 40)}`,
    );
  });
  it("kata rahasia tidak pernah sampai ke yang masih menebak", () => {
    const g = make(4);
    const a = g.artist;
    expect(g.view("p1").choices).toEqual([]);
    start(g);
    g.quick(a, { t: "art", ops: [line] });
    expect(g.view(a).word).toBe(g.word);
    const leak = (id: string) => JSON.stringify(g.view(id)).includes(g.word);
    expect(leak("p1")).toBe(false);
    const ev = g.act("p1", { t: "guess", text: g.word.toUpperCase() });
    expect(JSON.stringify(ev)).not.toContain(g.word);
    expect(g.view("p1").word).toBe(g.word);
    expect(leak("p2")).toBe(false);
    // Yang sudah tahu tidak bisa membocorkan
    expect(() => g.act("p1", { t: "guess", text: "x" })).toThrow("dibocorkan");
    expect(() => g.act(a, { t: "guess", text: g.word })).toThrow("tidak boleh");
    expect(() => g.act("p2", { t: "guess", text: `itu ${g.word} ya` })).toThrow(
      "katanya saja",
    );
  });
  it("huruf dibuka bertahap, paling banyak sepertiga", () => {
    const g = make(3);
    start(g);
    g.quick(g.artist, { t: "art", ops: [line] });
    const open = () => g.view("p1").mask.filter((c) => /[a-z]/.test(c)).length;
    for (let i = 0; i < 29; i++) g.step();
    expect(open()).toBe(0);
    for (let i = 0; i < 30; i++) g.step();
    expect(open()).toBeGreaterThan(0);
    expect(open()).toBeLessThanOrEqual(
      Math.max(1, Math.floor(plain(g.word).length / 3)),
    );
  });
  it("semua sudah menebak: langsung lanjut, dan yang cepat dapat lebih banyak", () => {
    const g = make(3);
    const a = start(g);
    g.quick(a, { t: "art", ops: [line] });
    const [x, y] = ids(3).filter((i) => i !== a);
    g.act(x, { t: "guess", text: g.word });
    for (let i = 0; i < 10; i++) g.step();
    g.act(y, { t: "guess", text: g.word.replace(/ /g, "") });
    expect(g.phase).toBe("reveal");
    const s = Object.fromEntries(g.players.map((p) => [p.id, p.score]));
    expect(s[x]).toBeGreaterThan(s[y]);
    expect(s[a]).toBe(Math.round((s[x] + s[y]) / 2));
    g.step();
    expect(g.artist).not.toBe(a);
  });
  it("goresan: hanya dari penggambar, yang ngawur dibuang, nomornya berurutan", () => {
    const g = make(3);
    const a = start(g);
    g.quick("p1", { t: "art", ops: [line] });
    expect(g.packets()).toEqual([]);
    g.quick(a, {
      t: "art",
      ops: [
        line,
        ["s", 99, 1, 0, 0],
        ["m", 60, 60],
        ["m", -5, 2],
        "x",
        ["f", 3, 5, 5],
        ["u"],
      ],
    });
    const [p] = g.packets() as any[];
    expect(p).toMatchObject({
      n: 0,
      ops: [line, ["m", 60, 60], ["f", 3, 5, 5], ["u"]],
    });
    expect((g.quick("p1", { t: "all" }) as any).ops).toEqual([
      ["s", 0, 1, 10, 10, 50, 50, 60, 60],
    ]);
    g.quick(a, { t: "art", ops: [line] });
    expect((g.packets() as any[])[0].n).toBe(4);
    for (const m of [null, { t: "art" }, { t: "art", ops: {} }])
      expect(g.quick(a, m)).toBeUndefined();
  });
  it("kanvas kosong atau penggambar pergi: gilirannya dilewati", () => {
    const g = make(3);
    const a = start(g);
    const drawing = () => (g.phase as string) === "draw";
    let n = 0;
    while (drawing()) {
      g.step();
      n++;
    }
    expect(n).toBe(25);
    g.step();
    start(g);
    g.crew([], [g.artist]);
    n = 0;
    while (drawing()) {
      g.step();
      n++;
    }
    expect(n).toBe(6);
    expect(a).toBe("p0");
  });
  it("addOp: bersihkan bisa dibatalkan", () => {
    const l: ArtOp[] = [];
    addOp(l, line);
    addOp(l, ["c"]);
    addOp(l, ["u"]);
    expect(l).toEqual([line]);
    expect(isOp(["s", 0, 0, ART_W, ART_H])).toBe(true);
  });
  it("tantangan: mode terbaca balik, dan tanpa tantangan tidak ada yang berubah", () => {
    expect(GAMBAR_MODES[0]).toBe("2-80");
    expect(new Set(GAMBAR_MODES).size).toBe(72);
    for (const m of GAMBAR_MODES) {
      const x = readGambar(m);
      expect(gambarMode(x.rounds, x.seconds, x.dares)).toBe(m);
    }
    expect(make(3).view("p1").dare).toBeNull();
  });
  const dared = (mode: string) => {
    const g = make(3, 1, [], mode);
    const a = start(g);
    return {
      g,
      draw: (...ops: ArtOp[]) => {
        g.quick(a, { t: "art", ops });
        return (g.quick(a, { t: "all" }) as any).ops as ArtOp[];
      },
    };
  };
  it("satu warna: warna lain ditolak bersama sambungannya, penghapus boleh", () => {
    const { g, draw } = dared("1-60-w"),
      ink = g.view("p1").dare!.ink!,
      other = (ink + 2) % 14;
    expect(DARE_INKS).toContain(ink);
    expect(
      draw(["s", other, 1, 5, 5], ["m", 9, 9], ["f", other, 5, 5]),
    ).toEqual([]);
    expect(
      draw(
        ["s", ink, 1, 5, 5],
        ["s", other, 1, 7, 7],
        ["m", 9, 9],
        ["s", 1, 2, 5, 5],
        ["f", ink, 5, 5],
      ),
    ).toEqual([
      ["s", ink, 1, 5, 5],
      ["s", 1, 2, 5, 5],
      ["f", ink, 5, 5],
    ]);
  });
  it("irit tinta: terpotong saat habis, dan membatalkan mengembalikan tintanya", () => {
    const { draw } = dared("1-60-t");
    draw(["s", 0, 1, 0, 0, 800, 0], ["m", 0, 0, 100, 0]);
    let all = draw(["m", 200, 0, 300, 0]);
    expect(inkUsed(all)).toBe(INK_MAX);
    expect(all[0].slice(-2)).toEqual([200, 0]);
    expect(draw(["s", 0, 0, 5, 5], ["m", 9, 9], ["f", 3, 5, 5])).toEqual(all);
    expect(draw(["s", 1, 3, 5, 5, 600, 5]).length).toBe(2);
    all = draw(["u"], ["u"], ["s", 0, 3, 0, 0, 100, 0]);
    expect(inkUsed(all)).toBe(400);
  });
  it("sekali tarik: cuma satu garis, boleh diulang setelah dibatalkan atau dibersihkan", () => {
    const { draw } = dared("1-60-s");
    expect(draw(line)).toEqual([line]);
    const long = [...line, 60, 60] as ArtOp;
    expect(
      draw(["m", 60, 60], line, ["m", 9, 9], ["f", 3, 5, 5], ["s", 1, 1, 5, 5]),
    ).toEqual([long]);
    expect(draw(["u"], line)).toEqual([line]);
    expect(draw(["c"], line, line)).toEqual([line, ["c"], line]);
  });
  it("gambar bot mematuhi semua tantangan, dan rondenya sampai selesai", () => {
    for (const dare of [
      { id: "warna", ink: 8 },
      { id: "tinta" },
      { id: "sekali" },
    ] as Dare[]) {
      const words = repertoire(dare);
      expect(words.length).toBeGreaterThan(20);
      for (const w of words)
        for (let i = 0; i < 5; i++) {
          const ops = doodle(w, seeded(i), dare),
            list: ArtOp[] = [];
          for (const o of ops) {
            const x = allow(list, o, dare);
            expect(x, `${dare.id} ${w}`).toEqual(o);
            addOp(list, x!);
          }
          expect(list.length).toBeGreaterThan(0);
        }
    }
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const g = make(4, i, ids(4), "2-60-wts");
      for (let k = 0; !g.winner; k++) {
        expect(k).toBeLessThan(9000);
        if (g.actors.length) g.bot(g.actors[0]);
        else g.step();
        seen.add(g.view("p1").dare!.id);
        g.packets();
      }
    }
    expect(seen.size).toBe(3);
  });
});
