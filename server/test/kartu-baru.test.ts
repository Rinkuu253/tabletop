import { describe, expect, it } from "vitest";
import { Bohong } from "../src/bohong.js";
import { BEKAL_KINDS, boxOf, type Bekal } from "../src/bohong-cards.js";
import { Pasar } from "../src/pasar.js";
import {
  isFull,
  needOf,
  PASAR,
  payment,
  rentOf,
  worth,
  type GoodsId,
} from "../src/pasar-cards.js";
import { Receh } from "../src/receh.js";
import { ANSWERS, blanks, PROMPTS, RECEH_HAND } from "../src/receh-cards.js";
import type { Game } from "../src/game.js";
import { seeded } from "./rng.js";

const ids = (n: number) => "abcdefghij".slice(0, n).split("");
const mean = (xs: number[]) =>
  Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
/** Satu langkah: bot, atau timeout untuk sebagian kursi */
const turn = (g: Game, late: boolean) => {
  g.crew?.([], []);
  return g.actors.length
    ? late
      ? g.timeout(g.actors[0])
      : g.bot(g.actors[0])
    : g.step!();
};

describe("juragan pasar", () => {
  const make = (hands: string[][], goal = "normal") => {
    const g = new Pasar(ids(hands.length), goal, 0, seeded(3));
    g.players.forEach((p, i) => {
      p.hand = hands[i].map((kind, k) => ({ id: `${p.id}${k}`, kind }));
    });
    return g;
  };
  const lay = (g: Pasar, i: number, s: GoodsId, n: number, lock = false) => {
    g.players[i].stalls.push({
      g: s,
      lock,
      cards: Array.from({ length: n }, (_, k) => ({
        id: `${s}${i}${k}`,
        kind: s,
      })),
    });
    g.players[i].sets = g.players[i].stalls.filter(isFull).length;
  };
  const cash = (g: Pasar, i: number, ...v: number[]) =>
    v.forEach((x, k) =>
      g.players[i].cash.push({ id: `$${i}${k}`, kind: `u${x}` }),
    );

  it("tiga kartu tiap giliran, lapak penuh menolak barang lagi", () => {
    const g = make([["kopi", "kopi", "kopi", "u1", "u2"], []]);
    expect(() => g.act("b", { t: "end" })).toThrow("Belum giliran");
    expect(() => g.act("a", { t: "bank", id: "a0" })).toThrow("laci");
    g.act("a", { t: "put", id: "a0" });
    g.act("a", { t: "put", id: "a1" });
    expect(() => g.act("a", { t: "put", id: "a2" })).toThrow();
    g.act("a", { t: "bank", id: "a3" });
    expect(() => g.act("a", { t: "bank", id: "a4" })).toThrow("Jatah");
    g.act("a", { t: "end" });
    expect(g.turn).toBe("b");
    expect(g.players[1].hand).toHaveLength(5); // tangan kosong mengambil 5
  });
  it("tagihan: harus cukup, tanpa kembalian, dan uangnya pindah", () => {
    const g = make([["tagih", "u1"], ["u1"]]);
    lay(g, 0, "sandal", 2);
    cash(g, 1, 1, 5);
    lay(g, 1, "akik", 1);
    expect(() =>
      g.act("a", { t: "use", id: "a0", g: "sandal", q: "a" }),
    ).toThrow("lawan");
    expect(() => g.act("a", { t: "use", id: "a0", g: "kopi", q: "b" })).toThrow(
      "lapakmu",
    );
    g.act("a", { t: "use", id: "a0", g: "sandal", q: "b" });
    expect(g.asks[0].n).toBe(4);
    expect(g.actors).toEqual(["b"]);
    expect(() => g.act("a", { t: "end" })).toThrow("Tunggu");
    for (const m of [
      { t: "ok" },
      { t: "pay", ids: ["$10"] },
      { t: "pay", ids: ["$00"] },
      { t: "pay", ids: ["$11", "$11"] },
      { t: "ogah" },
      null,
    ])
      expect(() => g.act("b", m)).toThrow();
    expect(g.view("b").auto).toEqual(["$11"]);
    g.act("b", { t: "pay", ids: ["$11"] });
    expect(worth(g.players[0].cash)).toBe(5);
    expect(worth(g.players[1].cash)).toBe(1);
    expect(g.turn).toBe("a");
    expect(g.plays).toBe(2);
  });
  it("yang tidak punya apa-apa dilewati, yang kurang menyerahkan semuanya", () => {
    const g = make([["utang", "iuran"], [], []]);
    cash(g, 1, 1);
    const ev = g.act("a", { t: "use", id: "a0", q: "c" });
    expect(g.phase).toBe("turn");
    expect(JSON.stringify(ev)).toContain("tidak punya apa-apa");
    g.act("a", { t: "use", id: "a1" });
    expect(g.actors).toEqual(["b"]);
    g.timeout("b");
    expect(worth(g.players[0].cash)).toBe(1);
  });
  it("ogah bisa dibalas ogah, dan pasar ramai menggandakan sekali", () => {
    const g = make([
      ["ramai", "keliling", "ogah", "u1"],
      ["ogah"],
      ["ogah", "ogah"],
    ]);
    lay(g, 0, "ikan", 2);
    cash(g, 1, 10);
    cash(g, 2, 10);
    g.act("a", { t: "use", id: "a0" });
    g.act("a", { t: "use", id: "a1", g: "ikan" });
    expect(g.asks.map((a) => a.n)).toEqual([6, 6]);
    expect(g.boost).toBe(1);
    g.act("b", { t: "ogah" });
    g.act("c", { t: "ogah" });
    expect(g.actors).toEqual(["a"]);
    expect(g.plays).toBe(1);
    g.act("a", { t: "ogah", q: "c" });
    expect(g.actors.sort()).toEqual(["a", "c"]);
    g.act("a", { t: "ok", q: "b" });
    expect(g.actors).toEqual(["c"]);
    g.act("c", { t: "ogah" });
    g.act("a", { t: "ok" });
    expect(worth(g.players[0].cash)).toBe(0);
    expect(g.phase).toBe("turn");
  });
  it("comot dan tukar tidak menyentuh lapak lengkap; borong mental kena gembok", () => {
    const g = make([["comot", "borong", "tukar"], []]);
    lay(g, 1, "kopi", 2);
    lay(g, 1, "ikan", 1);
    lay(g, 1, "akik", 2, true);
    lay(g, 0, "sayur", 1);
    expect(() =>
      g.act("a", { t: "use", id: "a0", q: "b", card: "kopi10" }),
    ).toThrow("lengkap");
    expect(() => g.act("a", { t: "use", id: "a1", q: "b", g: "akik" })).toThrow(
      "gembok",
    );
    expect(() =>
      g.act("a", { t: "use", id: "a1", q: "b", g: "ikan" }),
    ).toThrow();
    g.act("a", { t: "use", id: "a2", q: "b", card: "ikan10", give: "sayur00" });
    g.act("b", { t: "ok" });
    expect(g.players[0].stalls.map((s) => s.g)).toEqual(["ikan"]);
    expect(g.players[1].stalls.some((s) => s.g === "sayur")).toBe(true);
    g.act("a", { t: "use", id: "a1", q: "b", g: "kopi" });
    g.act("b", { t: "ok" });
    expect(g.players[0].stalls.find((s) => s.g === "kopi")!.cards).toHaveLength(
      2,
    );
  });
  it("gembok menambah tagihan dan lepas kalau barangnya dipakai membayar", () => {
    const g = make([["gembok", "u1"], ["utang"]]);
    lay(g, 0, "kopi", 2);
    g.act("a", { t: "use", id: "a0", g: "kopi" });
    expect(rentOf("kopi", 2, true)).toBe(6);
    g.act("a", { t: "end" });
    g.act("b", { t: "use", id: "b0", q: "a" });
    g.act("a", { t: "pay", ids: ["kopi00", "kopi01"] });
    expect(g.players[0].stalls).toEqual([]);
    expect(isFull(g.players[1].stalls[0])).toBe(true);
    expect(g.players[1].stalls[0].lock).toBe(false);
  });
  it("titipan bisa dipindah tanpa jatah, dan menang begitu lapaknya cukup", () => {
    const g = make([["kopi-akik", "u1", "u1", "u1"], []], "kilat");
    lay(g, 0, "sandal", 3);
    lay(g, 0, "kopi", 1);
    lay(g, 0, "akik", 1);
    g.players[0].stalls[1].cards = [];
    g.players[0].stalls.splice(1, 1);
    g.players[0].stalls[1].cards = [{ id: "z", kind: "kopi" }];
    g.players[0].stalls[1].g = "kopi";
    g.act("a", { t: "put", id: "a0", to: "akik" });
    expect(g.winner).toBe(null);
    expect(() => g.act("a", { t: "move", id: "z", to: "akik" })).toThrow();
    g.act("a", { t: "bank", id: "a1" });
    g.act("a", { t: "bank", id: "a2" });
    expect(g.plays).toBe(0);
    g.act("a", { t: "move", id: "a0", to: "kopi" });
    expect(g.winner).toBe("a");
  });
  it("lebih dari 7 kartu harus dibuang", () => {
    const g = make([Array(9).fill("u1"), []]);
    g.act("a", { t: "end" });
    expect(g.phase).toBe("discard");
    expect(() => g.act("a", { t: "discard", ids: ["a0", "a0"] })).toThrow();
    g.act("a", { t: "discard", ids: ["a0", "a1"] });
    expect(g.turn).toBe("b");
  });
  it("saran bayar selalu cukup dan tidak menawarkan yang tidak laku", () => {
    const rng = seeded(5),
      kinds = Object.keys(PASAR);
    for (let i = 0; i < 300; i++) {
      const c = Array.from({ length: Math.floor(rng() * 8) }, (_, k) => ({
          id: `x${k}`,
          kind: kinds[Math.floor(rng() * kinds.length)],
        })),
        n = 1 + Math.floor(rng() * 14),
        got = payment(c, [], n);
      const pick = c.filter((x) => got.includes(x.id));
      expect(worth(pick)).toBeGreaterThanOrEqual(Math.min(n, worth(c)));
      expect(pick.every((x) => PASAR[x.kind].v > 0)).toBe(true);
    }
  });
  it("tangan lawan dan urutan tumpukan tidak pernah terkirim", () => {
    const g = new Pasar(ids(3), "normal", 0, seeded(8)),
      seen = JSON.stringify(g.view("a"));
    g.players[1].hand.forEach((c) => (c.kind = "borong"));
    g.deck.reverse();
    expect(JSON.stringify(g.view("a"))).toBe(seen);
  });
  it("bot menyelesaikan permainan dan tidak ada kartu yang hilang", () => {
    const all = Object.values(PASAR).reduce((a, k) => a + k.n, 0),
      stats: Record<string, number[]> = {},
      wins = Array(4).fill(0);
    let long = 0;
    for (let s = 1; s <= 200; s++) {
      const n = 2 + (s % 4),
        mode = s % 8 < 4 ? "normal" : "kilat",
        g = new Pasar(ids(n), mode, s, seeded(s));
      let k = 0;
      for (; k < 6000 && !g.winner; k++) {
        const ev = turn(g, s % 9 === 0 && g.actors[0] === "a");
        if (JSON.stringify(ev).includes("Terlalu lama")) long++;
        expect(
          g.deck.length +
            g.pile.length +
            g.players.reduce(
              (a, p) =>
                a +
                p.hand.length +
                p.cash.length +
                p.stalls.reduce((b, x) => b + x.cards.length, 0),
              0,
            ),
        ).toBe(all);
        for (const p of g.players) {
          expect(
            p.stalls.every(
              (x) =>
                x.cards.length > 0 &&
                x.cards.length <= needOf(x.g) &&
                x.cards.every((c) => PASAR[c.kind].goods.includes(x.g)),
            ),
          ).toBe(true);
          expect(new Set(p.stalls.map((x) => x.g)).size).toBe(p.stalls.length);
        }
      }
      expect(g.winner).toBeTruthy();
      (stats[`${mode}${n} putaran`] ??= []).push(g.round);
      (stats[`${mode}${n} langkah`] ??= []).push(k);
      if (n === 4) wins[(ids(4).indexOf(g.winner!) - (s % 4) + 4) % 4]++;
    }
    expect(long).toBeLessThan(6);
    if (process.env.STAT)
      console.log(
        Object.fromEntries(
          Object.entries(stats)
            .sort()
            .map(([k, v]) => [k, mean(v)]),
        ),
        wins,
        "terlalu lama",
        long,
      );
  });
});

describe("bohong dong", () => {
  const make = (hands: Bekal[][]) => {
    const g = new Bohong(ids(hands.length), "normal", 0, seeded(2));
    g.players.forEach((p, i) => {
      p.hand = hands[i].map((kind, k) => ({ id: `${p.id}${k}`, kind }));
    });
    return g;
  };
  const settle = (g: Bohong) => {
    while (g.phase === "window") g.act(g.actors[0], { t: "trust" });
  };
  it("pembagian rata dan jenisnya cukup", () => {
    for (const mode of ["normal", "kilat"])
      for (let n = 3; n <= 6; n++) {
        const b = boxOf(n, mode),
          g = new Bohong(ids(n), mode, 0, seeded(n));
        expect(g.players.every((p) => p.hand.length === b.deal)).toBe(true);
        expect(b.kinds).toBeLessThanOrEqual(BEKAL_KINDS.length);
      }
  });
  it("yang ketahuan bohong mengangkut sekotak, penuduh mulai lagi", () => {
    const g = make([
      ["tempe", "telur", "sosis"],
      ["telur"],
      ["sosis", "sosis"],
    ]);
    expect(() => g.act("a", { t: "play", ids: ["a0"] })).toThrow("Sebutkan");
    expect(() =>
      g.act("a", { t: "play", ids: ["a0"], claim: "campur" }),
    ).toThrow();
    expect(() => g.act("a", { t: "pass" })).toThrow("kosong");
    expect(() =>
      g.act("a", { t: "play", ids: ["b0"], claim: "tempe" }),
    ).toThrow();
    g.act("a", { t: "play", ids: ["a0", "a1"], claim: "tempe" });
    expect(() => g.act("a", { t: "lie" })).toThrow("sendiri");
    g.act("b", { t: "trust" });
    expect(g.phase).toBe("window");
    expect(g.view("b").canAccuse).toBe(false);
    g.act("c", { t: "lie" });
    expect(g.view("b").proof).toMatchObject({
      by: "c",
      cards: [],
      lie: false,
      loser: "",
    });
    expect(() => g.act("b", { t: "lie" })).toThrow();
    g.step();
    expect(g.view("b").proof).toMatchObject({
      cards: ["tempe", "telur"],
      lie: true,
      loser: "a",
    });
    g.step();
    expect(g.players[0].hand).toHaveLength(3);
    expect(g.turn).toBe("c");
    expect(g.claim).toBe(null);
    expect(g.view("a").fresh).toHaveLength(2);
    expect(g.view("b").fresh).toEqual([]);
  });
  it("salah tuduh mengangkut sendiri, nasi campur selalu jujur", () => {
    const g = make([["campur", "tempe", "sosis"], ["telur"], ["sosis"]]);
    g.act("a", { t: "play", ids: ["a0", "a1"], claim: "tempe" });
    g.act("b", { t: "lie" });
    g.step();
    g.step();
    expect(g.players[1].hand).toHaveLength(3);
    expect(g.turn).toBe("a");
  });
  it("semua lewat: kotak diangkat, pengirim terakhir memulai lagi", () => {
    const g = make([["tempe", "telur"], ["telur"], ["sosis"]]);
    g.act("a", { t: "play", ids: ["a0"], claim: "tempe" });
    settle(g);
    expect(g.turn).toBe("b");
    g.act("b", { t: "pass" });
    g.act("c", { t: "pass" });
    expect(g.turn).toBe("a");
    expect(g.pile).toEqual([]);
    expect(g.claim).toBe(null);
  });
  it("kartu habis: menang setelah tidak ada yang menuduh, atau tuduhannya salah", () => {
    const g = make([["tempe"], ["telur"], ["sosis"]]);
    g.act("a", { t: "play", ids: ["a0"], claim: "tempe" });
    expect(g.winner).toBe(null);
    settle(g);
    expect(g.winner).toBe("a");
    const h = make([["tempe"], ["telur"], ["sosis"]]);
    h.act("a", { t: "play", ids: ["a0"], claim: "tempe" });
    h.act("b", { t: "lie" });
    h.step();
    h.step();
    expect(h.winner).toBe("a");
    const k = make([["telur"], ["telur"], ["sosis"]]);
    k.act("a", { t: "play", ids: ["a0"], claim: "tempe" });
    k.act("b", { t: "lie" });
    k.step();
    k.step();
    expect(k.winner).toBe(null);
    expect(k.players[0].hand).toHaveLength(1);
  });
  it("isi kiriman tidak bocor sebelum dibuka, di tampilan maupun di kabarnya", () => {
    const go = (kind: Bekal) => {
      const g = make([["tempe", "telur", "sosis"], ["telur"], ["sosis"]]);
      g.players[0].hand[0].kind = kind;
      const ev = g.act("a", { t: "play", ids: ["a0"], claim: "tempe" });
      const ac = g.act("c", { t: "lie" });
      return JSON.stringify([ev, ac, g.view("b"), g.seat("a")]);
    };
    expect(go("tempe")).toBe(go("sosis"));
  });
  it("bot menyelesaikan permainan, jumlah kartunya tetap", () => {
    const stats: Record<string, number[]> = {};
    let caught = 0,
      wrong = 0,
      long = 0;
    for (let s = 1; s <= 400; s++) {
      const n = 3 + (s % 4),
        mode = s % 8 < 4 ? "normal" : "kilat",
        g = new Bohong(ids(n), mode, s, seeded(s));
      let k = 0;
      for (; k < 9000 && !g.winner; k++) {
        const t = JSON.stringify(turn(g, s % 11 === 0 && g.actors[0] === "a"));
        caught += Number(t.includes("ketahuan"));
        wrong += Number(t.includes("salah tuduh"));
        long += Number(t.includes("Terlalu lama"));
        expect(
          new Set(g.players.flatMap((p) => p.hand.map((c) => c.id))).size,
        ).toBe(g.players.reduce((a, p) => a + p.hand.length, 0));
      }
      expect(g.winner).toBeTruthy();
      (stats[`${mode}${n} kiriman`] ??= []).push(
        (g as unknown as { turns: number }).turns,
      );
    }
    expect(long).toBeLessThan(12);
    expect(caught / (caught + wrong)).toBeGreaterThan(0.35);
    if (process.env.STAT)
      console.log(
        Object.fromEntries(
          Object.entries(stats)
            .sort()
            .map(([k, v]) => [k, mean(v)]),
        ),
        { caught, wrong, long },
      );
  });
});

describe("kartu receh", () => {
  it("daftar kartunya rapi: tidak kembar, tanpa titik, dan cukup untuk 10 orang", () => {
    expect(new Set(ANSWERS).size).toBe(ANSWERS.length);
    expect(new Set(PROMPTS).size).toBe(PROMPTS.length);
    expect(ANSWERS.length).toBeGreaterThan(280);
    for (const p of PROMPTS) {
      expect([1, 2]).toContain(blanks(p));
      expect(p.length).toBeLessThan(90);
    }
    for (const a of ANSWERS) {
      expect(a.trim()).toBe(a);
      expect(a).not.toMatch(/[.{}_]$|[{}]/);
      expect(a.length).toBeLessThan(62);
    }
  });
  const make = (prompt = "Ada ___.") => {
    const g = new Receh(ids(4), 2, 0, seeded(4));
    g.prompt = prompt;
    return g;
  };
  it("juri tidak ikut mengirim, dan tidak bisa tahu siapa pengirimnya", () => {
    const g = make();
    expect(g.actors).toEqual(["b", "c", "d"]);
    expect(() =>
      g.act("a", { t: "send", ids: [g.players[0].hand[0].id] }),
    ).toThrow("juri");
    for (const m of [
      { t: "send", ids: [] },
      { t: "send", ids: [g.players[2].hand[0].id] },
      { t: "pick", at: 0 },
      { t: "laugh", at: 0 },
      null,
    ])
      expect(() => g.act("b", m)).toThrow();
    for (const i of [1, 2, 3])
      g.act("bcd"[i - 1], { t: "send", ids: [g.players[i].hand[0].id] });
    expect(g.phase).toBe("judge");
    expect(g.view("a").answers).toHaveLength(3);
    expect(g.view("a").answers.some((x) => x.mine)).toBe(false);
    expect(g.view("b").answers.filter((x) => x.mine)).toHaveLength(1);
    // Menukar nama pengirim tidak mengubah apa pun di layar juri
    const seen = JSON.stringify(g.view("a")),
      [x, y] = g.sent;
    [x.p, y.p] = [y.p, x.p];
    expect(JSON.stringify(g.view("a"))).toBe(seen);
    expect(() => g.act("b", { t: "pick", at: 0 })).toThrow("juri");
    expect(() => g.act("a", { t: "pick", at: 9 })).toThrow();
    const own = g.sent.findIndex((s) => s.p === "b");
    expect(() => g.act("b", { t: "laugh", at: own })).toThrow("sendiri");
    g.act("a", { t: "pick", at: own });
    expect(g.players[1].score).toBe(1);
    expect(g.actors).toEqual([]);
    g.step();
    expect(g.turn).toBe("b");
    expect(g.players.every((p) => p.hand.length === RECEH_HAND)).toBe(true);
  });
  it("kalimat berisi dua tempat butuh dua kartu; ganti kartu cuma sekali", () => {
    const g = make("Ada ___ dan ___."),
      h = g.players[1].hand.map((c) => c.id);
    expect(() => g.act("b", { t: "send", ids: [h[0]] })).toThrow("2");
    g.act("b", { t: "swap" });
    expect(g.players[1].hand).toHaveLength(7);
    expect(() => g.act("b", { t: "swap" })).toThrow("terpakai");
    g.act("b", {
      t: "send",
      ids: g.players[1].hand.slice(0, 2).map((c) => c.id),
    });
    expect(g.view("b").sent).toHaveLength(2);
    expect(g.view("c").sent).toEqual([]);
  });
  it("juri bot memilih yang paling ditertawakan", () => {
    const g = make();
    for (const i of [1, 2, 3])
      g.act("bcd"[i - 1], { t: "send", ids: [g.players[i].hand[0].id] });
    const at = g.sent.findIndex((s) => s.p === "c");
    g.act("b", { t: "laugh", at });
    g.bot("a");
    expect(g.won).toEqual({ at, p: "c" });
  });
  it("selesai untuk 3 sampai 10 pemain", () => {
    for (let s = 1; s <= 64; s++) {
      const n = 3 + (s % 8),
        g = new Receh(ids(n), [3, 5, 8][s % 3], s, seeded(s));
      let k = 0;
      for (; k < 5000 && !g.winner; k++) turn(g, false);
      expect(g.winner).toBeTruthy();
    }
  });
});
