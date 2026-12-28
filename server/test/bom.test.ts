import { describe, expect, it } from "vitest";
import { Bom } from "../src/bom.js";
import { BOM_CARDS, pileOf, type BomKind } from "../src/bom-cards.js";
import { seeded } from "./rng.js";

const make = (hands: BomKind[][], deck: BomKind[], first = 0) => {
  const g = new Bom(
    hands.map((_, i) => "abcdef"[i]),
    "normal",
    first,
    seeded(1),
  );
  g.players.forEach((p, i) => {
    p.hand = hands[i].map((kind, k) => ({ id: `${p.id}${k}`, kind }));
    p.known = deck.map(() => null);
  });
  g.deck = [...deck];
  return g;
};
const kinds = (g: Bom, i: number) =>
  g.players[i].hand.map((c) => c.kind).sort();

describe("kartu bom", () => {
  it("pembagian: semua dapat satu gunting, dan bom di tumpukan cukup sampai tinggal satu orang", () => {
    for (const mode of ["normal", "kilat"])
      for (let n = 2; n <= 6; n++) {
        const g = new Bom("abcdef".slice(0, n).split(""), mode, 0, seeded(n)),
          { bombs } = pileOf(n, mode);
        for (const p of g.players) {
          expect(p.hand).toHaveLength(6);
          expect(p.hand.some((c) => c.kind === "gunting")).toBe(true);
          expect(p.hand.some((c) => c.kind === "bom")).toBe(false);
        }
        expect(g.view("a").bombs).toBe(bombs);
        expect(bombs).toBeGreaterThanOrEqual(n - 1);
      }
  });
  it("membuka paket mengakhiri giliran", () => {
    const g = make([["retur"], ["retur"]], ["panci", "bom"]);
    expect(() => g.act("b", { t: "draw" })).toThrow("Belum giliran");
    g.act("a", { t: "draw" });
    expect(kinds(g, 0)).toEqual(["panci", "retur"]);
    expect(g.turn).toBe("b");
    expect(g.view("a").news).toMatchObject({ how: "open", kind: "panci" });
    expect(g.view("b").news).toBe(null);
  });
  it("bom tanpa gunting: meledak, dan yang tersisa menang", () => {
    const g = make([["retur"], []], ["bom"]);
    g.act("a", { t: "draw" });
    expect(g.phase).toBe("boom");
    expect(g.actors).toEqual([]);
    expect(g.winner).toBe(null);
    g.step();
    expect(g.winner).toBe("b");
    expect(g.seat("a").score).toBe("bertahan 1 paket");
    expect(() => g.act("a", { t: "draw" })).toThrow();
  });
  it("gunting menjinakkan bom, letak barunya cuma diketahui yang menyelipkan", () => {
    const g = make([["gunting"], ["cuti"], []], ["bom", "panci", "sandal"]);
    g.act("a", { t: "draw" });
    expect(g.phase).toBe("bom");
    expect(() => g.act("a", { t: "draw" })).toThrow("Gunting");
    g.act("a", { t: "cut" });
    for (const at of [-1, 3, 1.5, "0", undefined])
      expect(() => g.act("a", { t: "hide", at })).toThrow();
    const ev = g.act("a", { t: "hide", at: 1 });
    expect(g.deck).toEqual(["panci", "bom", "sandal"]);
    expect(g.turn).toBe("b");
    expect(kinds(g, 0)).toEqual([]);
    expect(g.view("a").known).toEqual([{ at: 1, kind: "bom" }]);
    expect(g.view("b").known).toEqual([]);
    expect(g.risk("a")).toBe(0);
    expect(g.risk("b")).toBeCloseTo(1 / 3);
    expect(JSON.stringify(ev)).not.toMatch(/"at"|\d/);
    g.act("b", { t: "draw" });
    expect(g.view("a").known).toEqual([{ at: 0, kind: "bom" }]);
    expect(g.risk("a")).toBe(1);
  });
  it("oper shift menumpuk, cuti cuma menghabiskan satu giliran", () => {
    const g = make(
      [["oper"], ["cuti", "oper"], ["cuti"]],
      ["panci", "panci", "panci", "bom"],
    );
    g.act("a", { t: "play", id: "a0" });
    expect(g.turn).toBe("a");
    expect(g.actors).toEqual([]);
    g.step();
    expect([g.turn, g.left]).toEqual(["b", 2]);
    g.act("b", { t: "play", id: "b0" });
    g.step();
    expect([g.turn, g.left]).toEqual(["b", 1]);
    g.act("b", { t: "play", id: "b1" });
    g.step();
    expect([g.turn, g.left]).toEqual(["c", 3]);
    g.act("c", { t: "draw" });
    g.act("c", { t: "draw" });
    g.act("c", { t: "draw" });
    expect([g.turn, g.left]).toEqual(["a", 1]);
  });
  it("yang meledak saat kena oper shift tidak mewariskan sisa gilirannya", () => {
    const g = make([["oper"], [], []], ["bom", "panci", "bom"]);
    g.act("a", { t: "play", id: "a0" });
    g.step();
    g.act("b", { t: "draw" });
    g.step();
    expect([g.turn, g.left]).toEqual(["c", 1]);
    expect(g.view("a").out).toEqual(["b"]);
  });
  it("retur membatalkan, dan retur atas retur menghidupkannya lagi", () => {
    const g = make(
      [["cuti", "cuti", "retur"], ["retur", "retur"], []],
      ["bom"],
    );
    expect(() => g.act("b", { t: "retur" })).toThrow("Tidak ada");
    g.act("a", { t: "play", id: "a0" });
    expect(g.view("a").canRetur).toBe(false);
    expect(g.view("b").canRetur).toBe(true);
    expect(g.view("c").canRetur).toBe(false);
    expect(() => g.act("a", { t: "retur" })).toThrow("sendiri");
    expect(() => g.act("c", { t: "retur" })).toThrow("tidak punya");
    g.act("b", { t: "retur" });
    g.act("a", { t: "retur" });
    expect(g.pending!.off).toBe(false);
    g.step();
    expect(g.turn).toBe("b");
    const h = make([["cuti"], ["retur"]], ["bom"]);
    h.act("a", { t: "play", id: "a0" });
    h.act("b", { t: "retur" });
    h.step();
    expect(h.turn).toBe("a");
    expect(h.phase).toBe("turn");
  });
  it("sinar X cuma terlihat pemakainya, forklift menghapus catatan semua orang", () => {
    const g = make(
      [["sinar", "oleng"], []],
      ["panci", "bom", "sandal", "kipas"],
    );
    g.act("a", { t: "play", id: "a0" });
    g.step();
    expect(g.view("a").known.map((k) => k.kind)).toEqual([
      "panci",
      "bom",
      "sandal",
    ]);
    expect(g.view("b").known).toEqual([]);
    expect(g.turn).toBe("a");
    g.act("a", { t: "play", id: "a1" });
    g.step();
    expect(g.view("a").known).toEqual([]);
    expect(g.deck).toHaveLength(4);
  });
  it("minta jatah: korban yang memilih kartunya", () => {
    const g = make([["jatah"], ["gunting", "panci"], []], ["bom"]);
    expect(() => g.act("a", { t: "play", id: "a0" })).toThrow("lawan");
    expect(() => g.act("a", { t: "play", id: "a0", target: "c" })).toThrow(
      "habis",
    );
    expect(() => g.act("a", { t: "play", id: "a0", target: "a" })).toThrow();
    g.act("a", { t: "play", id: "a0", target: "b" });
    g.step();
    expect(g.actors).toEqual(["b"]);
    g.act("b", { t: "give", id: "b1" });
    expect(kinds(g, 0)).toEqual(["panci"]);
    expect(kinds(g, 1)).toEqual(["gunting"]);
    expect(g.turn).toBe("a");
    expect(g.view("b").news).toMatchObject({ how: "lost", kind: "panci" });
    expect(g.view("c").news).toBe(null);
  });
  it("kembar 2 mencuri acak, kembar 3 menyebut kartunya", () => {
    const g = make(
      [
        ["panci", "panci", "sandal", "sandal", "sandal", "kipas"],
        ["gunting", "retur"],
      ],
      ["bom"],
    );
    expect(() => g.act("a", { t: "play", id: "a0" })).toThrow("kembar");
    expect(() =>
      g.act("a", { t: "combo", ids: ["a0", "a5"], target: "b" }),
    ).toThrow("sama");
    expect(() =>
      g.act("a", { t: "combo", ids: ["a0", "a0"], target: "b" }),
    ).toThrow();
    expect(() =>
      g.act("a", {
        t: "combo",
        ids: ["a2", "a3", "a4"],
        target: "b",
        want: "bom",
      }),
    ).toThrow("Sebut");
    g.act("a", {
      t: "combo",
      ids: ["a2", "a3", "a4"],
      target: "b",
      want: "gunting",
    });
    g.step();
    expect(kinds(g, 0)).toContain("gunting");
    g.act("a", { t: "combo", ids: ["a0", "a1"], target: "b" });
    g.step();
    expect(kinds(g, 0)).toEqual(["gunting", "kipas", "retur"]);
    expect(g.turn).toBe("a");
  });
  it("pintu belakang membuka paket terbawah", () => {
    const g = make([["belakang"], []], ["bom", "panci", "kaktus"]);
    g.act("a", { t: "play", id: "a0" });
    g.step();
    expect(kinds(g, 0)).toEqual(["kaktus"]);
    expect(g.turn).toBe("b");
    expect(g.deck[0]).toBe("bom");
  });
  it("menolak pesan ngawur dan tidak membocorkan tangan lawan atau urutan tumpukan", () => {
    const g = new Bom(["a", "b", "c"], "normal", 0, seeded(2));
    for (const m of [
      null,
      {},
      { t: "play" },
      { t: "play", id: g.players[1].hand[0].id },
      { t: "combo", ids: "ab" },
      { t: "hide", at: 0 },
      { t: "cut" },
      { t: "give" },
      { t: "retur" },
    ])
      expect(() => g.act("a", m)).toThrow();
    const seen = JSON.stringify(g.view("a"));
    for (const c of g.players[1].hand) expect(seen).not.toContain(`"${c.id}"`);
    // Menukar isi tumpukan dan tangan lawan tidak mengubah apa pun yang dilihat pemain ini
    g.deck.reverse();
    g.players[1].hand.forEach((c) => (c.kind = "kipas"));
    expect(JSON.stringify(g.view("a"))).toBe(seen);
  });
  it("bot dan timeout selalu menyelesaikan ronde, dan tidak ada kartu yang hilang", () => {
    const count = (g: Bom) =>
      g.deck.length +
      g.pile.length +
      g.reserve.length +
      g.players.reduce((a, p) => a + p.hand.length, 0);
    const stats: Record<string, number[]> = {},
      wins = [0, 0, 0, 0];
    for (let s = 1; s <= 450; s++) {
      const n = 2 + (s % 5),
        mode = ["normal", "kilat", "normal-polos", "kilat-polos"][s % 4],
        ids = "abcdef".slice(0, n).split(""),
        rng = seeded(s),
        g = new Bom(ids, mode, s, rng);
      let k = 0,
        opens = 0,
        total = count(g),
        seen = 0;
      for (; k < 600 && !g.winner; k++) {
        const re = g.react(ids)?.() ?? [];
        const ev = re.length
          ? re
          : g.actors.length
            ? s % 7
              ? g.bot(g.actors[0])
              : g.timeout(g.actors[0])
            : g.step();
        opens += ev.filter((e) => e.t === "bom" && e.do === "open").length;
        const held =
          g.phase === "bom" || g.phase === "hide" || g.phase === "boom"
            ? g.winner
              ? 0
              : 1
            : 0;
        const h = g.view("a").happened;
        if (h && h.n > seen) {
          seen = h.n;
          if (h.id === "susulan") total++;
        }
        expect(count(g) + held).toBe(total);
        for (const p of g.players)
          if (!p.out) {
            expect(p.known).toHaveLength(g.deck.length);
            p.known.forEach((x, i) => {
              if (x) expect(x).toBe(g.deck[i]);
            });
          }
      }
      expect(g.winner).toBeTruthy();
      if (n === 4) wins[(ids.indexOf(g.winner!) - (s % n) + n) % n]++;
      (stats[`${mode}${n}`] ??= []).push(k);
      (stats[`${mode}${n} buka`] ??= []).push(opens);
    }
    if (process.env.STAT)
      console.log(
        Object.fromEntries(
          Object.entries(stats)
            .sort()
            .map(([k, v]) => [
              k,
              Math.round(v.reduce((a, b) => a + b) / v.length),
            ]),
        ),
        wins,
      );
  });
});

describe("kartu bom: kartu baru dan kejadian", () => {
  it("tunjuk hidung memilih korban dan menumpuk; putar balik membalik arah", () => {
    const g = make(
      [["hidung"], ["balik"], ["hidung"]],
      ["panci", "panci", "panci", "panci", "bom"],
    );
    expect(() => g.act("a", { t: "play", id: "a0" })).toThrow("lawan");
    g.act("a", { t: "play", id: "a0", target: "c" });
    g.step();
    expect([g.turn, g.left]).toEqual(["c", 2]);
    g.act("c", { t: "play", id: "c0", target: "b" });
    g.step();
    expect([g.turn, g.left]).toEqual(["b", 4]);
    g.act("b", { t: "play", id: "b0" });
    g.step();
    expect([g.turn, g.left, g.dir]).toEqual(["b", 3, -1]);
    for (let i = 0; i < 3; i++) g.act("b", { t: "draw" });
    expect(g.turn).toBe("a");
  });
  it("rapikan rak: susunan baru cuma diketahui yang menyusun", () => {
    const g = make([["rapi"], []], ["bom", "panci", "sandal", "kipas"]);
    g.players[1].known = ["bom", null, null, "kipas"];
    g.act("a", { t: "play", id: "a0" });
    g.step();
    expect(g.phase).toBe("sort");
    expect(g.view("a").known.map((k) => k.kind)).toEqual([
      "bom",
      "panci",
      "sandal",
    ]);
    for (const order of [[0, 1], [0, 0, 1], [0, 1, 3], "012"])
      expect(() => g.act("a", { t: "sort", order })).toThrow();
    g.act("a", { t: "sort", order: [1, 0, 2] });
    expect(g.deck).toEqual(["panci", "bom", "sandal", "kipas"]);
    expect(g.turn).toBe("a");
    expect(g.phase).toBe("turn");
    expect(g.view("a").known.map((k) => k.kind)).toEqual([
      "panci",
      "bom",
      "sandal",
    ]);
    expect(g.view("b").known).toEqual([{ at: 3, kind: "kipas" }]);
  });
  it("tukar loker menukar seluruh tangan, juga dengan tangan kosong", () => {
    const g = make([["tukar", "panci"], []], ["bom"]);
    g.act("a", { t: "play", id: "a0", target: "b" });
    g.step();
    expect(kinds(g, 0)).toEqual([]);
    expect(kinds(g, 1)).toEqual(["panci"]);
    expect(g.view("a").news).toMatchObject({ how: "swap", who: "b" });
  });
  it("kejadian datang setelah beberapa paket, dan bisa dimatikan", () => {
    for (const mode of ["normal", "normal-polos"]) {
      const g = new Bom(["a", "b", "c"], mode, 0, seeded(5));
      g.deck = Array<BomKind>(30).fill("panci");
      for (const p of g.players) p.known = g.deck.map(() => null);
      expect(g.view("a").soon).toBe(mode === "normal" ? 4 : null);
      const seen: string[] = [];
      for (let i = 0; i < 20; i++) {
        g.act(g.turn, { t: "draw" });
        const h = g.view("a").happened;
        if (h && seen.at(-1) !== `${h.n}`) seen.push(`${h.n}`);
      }
      expect(seen.length).toBe(mode === "normal" ? 4 : 0);
    }
  });
  it("tiap kejadian melakukan yang dijanjikan", () => {
    const fresh = () => {
      const g = make(
        [["gunting", "panci"], ["panci"], ["kipas"]],
        ["panci", "bom", "sandal"],
      );
      g.reserve = ["cuti", "sinar", "balik"];
      return g;
    };
    const run = (g: Bom, id: string) => (g as any).apply(id) as boolean;
    let g = fresh();
    g.players[0].known = ["panci", null, null];
    run(g, "gempa");
    expect(g.view("a").known).toEqual([]);
    g = fresh();
    run(g, "susulan");
    expect(g.view("a").bombs).toBe(2);
    expect(g.players[0].known).toHaveLength(4);
    g = fresh();
    run(g, "thr");
    expect(g.players.map((p) => p.hand.length)).toEqual([3, 2, 2]);
    expect(g.reserve).toEqual([]);
    g = fresh();
    run(g, "razia");
    expect(kinds(g, 0)).toEqual(["gunting"]);
    expect(g.players[1].hand).toEqual([]);
    g = fresh();
    run(g, "lampu");
    expect(g.view("a")).toMatchObject({ dark: true, risk: null });
    g = fresh();
    g.players[1].hand.push({ id: "r", kind: "retur" });
    g.players[0].hand.push({ id: "s", kind: "cuti" });
    run(g, "kunci");
    g.act("a", { t: "play", id: "s" });
    expect(g.view("b").canRetur).toBe(false);
    expect(() => g.act("b", { t: "retur" })).toThrow("tidak bisa");
    g = fresh();
    run(g, "arus");
    expect(g.view("a").next).toBe("c");
  });
});
