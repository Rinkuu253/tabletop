// Catur, Perang Kapal, dan Halma.
import { describe, expect, it } from "vitest";
import {
  evaluate,
  from,
  LEVELS,
  note,
  Position,
  square,
  think,
  to,
  type Level,
} from "../src/catur-rules.js";
import { Catur, CATUR_MODES, readCatur } from "../src/catur.js";
import type { Game } from "../src/game.js";
import { camp, HOLES, NEXT, opposite, reach } from "../src/halma-board.js";
import { FREE_ROUND, Halma } from "../src/halma.js";
import {
  ARMS,
  cellsOf,
  FLEET,
  kapalMode,
  randomFleet,
  readKapal,
  sound,
  type Ship,
} from "../src/kapal-map.js";
import { Kapal, KAPAL_MODES } from "../src/kapal.js";
import { seeded } from "./rng.js";

const ids = (n: number) => ["a", "b", "c", "d", "e", "f"].slice(0, n);
function play<G extends Game>(
  g: G,
  check: (g: G) => void = () => {},
  max = 6000,
) {
  let n = 0;
  while (!g.winner) {
    if (++n > max) throw new Error("macet");
    g.bot(g.actors[0]);
    check(g);
  }
  return n;
}
const texts = (ev: any[]) =>
  ev
    .filter((e) => e.t === "log")
    .map((e) => e.text)
    .join(" | ");
const at = (s: string) => s.charCodeAt(0) - 97 + (Number(s[1]) - 1) * 8;
/** "e2e4 e7e5"; huruf kelima = promosi */
const go = (g: Catur, line: string) =>
  line
    .split(" ")
    .map((m) =>
      g.act(g.turn, {
        t: "move",
        from: at(m),
        to: at(m.slice(2)),
        up: m[4] ? " nbrq".indexOf(m[4]) + 1 : 0,
      }),
    )
    .at(-1)!;
const chess = (fen?: string, mode = "sedang-60") =>
  new Catur(["a", "b"], mode, 0, seeded(3), new Position(fen));

describe("catur: aturan", () => {
  const perft = (p: Position, d: number): number => {
    const ms = p.legal();
    if (d === 1) return ms.length;
    let n = 0;
    for (const m of ms) {
      const key = p.key;
      p.make(m);
      n += perft(p, d - 1);
      p.unmake();
      if (p.key !== key) throw new Error("sidik tidak kembali");
    }
    return n;
  };
  it("jumlah langkah sama dengan angka baku", () => {
    // Posisi uji yang lazim dipakai untuk memeriksa pembuat langkah catur
    const known: [string, number[]][] = [
      [
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        [20, 400, 8902, 197281],
      ],
      [
        "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
        [48, 2039, 97862],
      ],
      ["8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", [14, 191, 2812, 43238]],
      [
        "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1",
        [6, 264, 9467],
      ],
      [
        "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8",
        [44, 1486, 62379],
      ],
    ];
    for (const [fen, counts] of known)
      counts.forEach((n, i) => expect(perft(new Position(fen), i + 1)).toBe(n));
  }, 60_000);
  it("sidik posisi sama walau dicapai lewat urutan lain", () => {
    const walk = (line: string) => {
      const p = new Position();
      for (const m of line.split(" "))
        p.make(
          p.legal().find((x) => from(x) === at(m) && to(x) === at(m.slice(2)))!,
        );
      return p.key;
    };
    expect(walk("g1f3 g8f6 b1c3")).toBe(walk("b1c3 g8f6 g1f3"));
    expect(walk("e2e4 g8f6")).not.toBe(walk("e2e3 g8f6"));
  });
  it("skakmat, dan hanya yang jalan yang menerima daftar langkah", () => {
    const g = chess();
    expect(g.view("a").moves).toHaveLength(20);
    expect(g.view("b").moves).toHaveLength(0);
    expect(() =>
      g.act("b", { t: "move", from: at("e7"), to: at("e5") }),
    ).toThrow("giliran");
    expect(() => go(g, "e2e5")).toThrow("tidak sah");
    const ev = go(g, "f2f3 e7e5 g2g4 d8h4");
    expect([g.winner, g.end]).toEqual(["b", "mat"]);
    expect(texts(ev)).toContain("skakmat");
    expect(ev.at(-1)).toEqual({ t: "win", p: "b" });
    expect(g.view("a").notes).toEqual(["f3", "e5", "g4", "Mh4#"]);
  });
  it("rokade, en passant, dan promosi memindahkan buah yang benar", () => {
    const g = chess("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    go(g, "e1g1 e8c8");
    const spots = (side: number, k: number) =>
      g
        .view("a")
        .men.filter((m) => m.side === side && m.k === k)
        .map((m) => square(m.at))
        .sort();
    expect([spots(0, 6), spots(0, 4), spots(1, 6), spots(1, 4)]).toEqual([
      ["g1"],
      ["a1", "f1"],
      ["c8"],
      ["d8", "h8"],
    ]);
    const e = chess("4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1");
    go(e, "d7d5 e5d6");
    expect(e.view("a").men).toHaveLength(3);
    expect(e.view("a").taken[0]).toEqual([1]);
    const p = chess("7k/P7/8/8/8/8/8/K7 w - - 0 1");
    expect(() => go(p, "a7a8")).toThrow("tidak sah");
    go(p, "a7a8q");
    expect(p.view("a").men.find((m) => m.at === at("a8"))!.k).toBe(5);
    expect(p.view("b").check).toBe(at("h8"));
  });
  it("papan yang dikirim selalu sama dengan posisi mesinnya", () => {
    for (let s = 0; s < 6; s++) {
      const g = new Catur(["a", "b"], "60", s, seeded(s));
      play(g, () => {
        const b = new Int8Array(64);
        for (const m of g.view("a").men) b[m.at] = m.side ? -m.k : m.k;
        expect(b).toEqual((g as any).pos.board);
      });
    }
  }, 60_000);
  it("seri: pat, posisi berulang, buah kurang, dan 50 langkah", () => {
    const pat = chess("7k/5Q2/8/6K1/8/8/8/8 w - - 0 1");
    go(pat, "g5g6");
    expect([pat.winner, pat.end]).toEqual(["draw", "pat"]);
    const same = chess();
    go(same, "g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1");
    expect(same.winner).toBeNull();
    go(same, "f6g8");
    expect(same.end).toBe("ulang");
    const few = chess("7k/8/8/8/8/8/6p1/K6B w - - 0 1");
    go(few, "h1g2");
    expect(few.end).toBe("kurang");
    const long = chess("7k/8/8/8/8/8/R7/K7 w - - 99 80");
    go(long, "a2b2");
    expect(long.end).toBe("limapuluh");
    expect(long.seat("a").score).toBe("Seri");
  });
  it("menyerah dan tawaran seri", () => {
    const g = chess();
    g.act("b", { t: "resign" });
    expect([g.winner, g.end]).toEqual(["a", "menyerah"]);
    const d = chess();
    d.act("a", { t: "offer" });
    expect(() => d.act("a", { t: "accept" })).toThrow("Tidak ada");
    expect(d.view("b").offer).toBe("a");
    d.act("b", { t: "decline" });
    expect(() => d.act("a", { t: "offer" })).toThrow("Tunggu");
    d.act("b", { t: "offer" });
    go(d, "e2e4");
    expect(d.view("a").offer).toBeNull();
    const ok = chess();
    ok.act("b", { t: "offer" });
    ok.act("a", { t: "accept" });
    expect([ok.winner, ok.end]).toEqual(["draw", "sepakat"]);
    // Bot yang unggul menteri menolak, yang kalah jauh menerima
    const lead = chess("3qk3/8/8/8/8/8/8/4K3 w - - 0 1");
    lead.act("a", { t: "offer" });
    expect(texts(lead.react(["b"])!())).toContain("menolak");
    const lost = chess("4k3/8/8/8/8/8/8/3QK3 w - - 0 1");
    lost.act("a", { t: "offer" });
    lost.react(["b"])!();
    expect(lost.end).toBe("sepakat");
    expect(chess().react(["b"])).toBeNull();
  });
  it("notasi membedakan dua buah yang bisa ke petak sama", () => {
    const p = new Position("4k3/8/8/8/8/8/8/R3K2R w - - 0 1"),
      q = new Position("4k3/8/8/8/8/8/4K3/R6R w - - 0 1");
    const find = (x: Position, a: string, b: string) =>
      x.legal().find((m) => from(m) === at(a) && to(m) === at(b))!;
    expect(note(p, find(p, "a1", "a8"))).toBe("Ba8+");
    expect(note(q, find(q, "a1", "d1"))).toBe("Bad1");
  });
});

describe("catur: bot", () => {
  it("menemukan skakmat dan tidak meninggalkan menterinya", () => {
    const mate = new Position("6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1");
    for (const l of ["sedang", "sulit"] as Level[])
      expect(square(to(think(mate, l, seeded(1)).move))).toBe("a8");
    const two = new Position("kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1"); // mat dalam dua: Ra6
    expect(square(to(think(two, "sulit", seeded(1)).move))).toBe("a6");
    const hang = new Position("4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1");
    for (const l of ["mudah", "sedang", "sulit"] as Level[]) {
      let ate = 0;
      for (let s = 0; s < 10; s++)
        if (square(to(think(hang, l, seeded(s)).move)) === "d5") ate++;
      expect(ate).toBeGreaterThan(7);
    }
    expect(evaluate(new Position())).toBe(0);
  });
  it("tiap tingkat lebih kuat dari yang di bawahnya, dan cukup cepat untuk server", () => {
    const order: Level[] = ["pemula", "mudah", "sedang", "sulit"];
    let slowest = 0;
    for (let i = 1; i < order.length; i++) {
      let score = 0;
      const games = 6;
      for (let s = 0; s < games; s++) {
        const rng = seeded(s * 7 + i),
          pos = new Position(),
          seen = new Map([[pos.key, 1]]),
          strong = s % 2 ? 1 : -1;
        let result = 0;
        for (let n = 0; n < 160; n++) {
          const ms = pos.legal();
          if (!ms.length) {
            result = pos.check ? -pos.side : 0;
            break;
          }
          if (pos.half >= 100 || pos.bare || [...seen.values()].includes(3))
            break;
          const t = performance.now(),
            m = think(
              pos,
              order[pos.side === strong ? i : i - 1],
              rng,
              seen,
            ).move;
          slowest = Math.max(slowest, performance.now() - t);
          pos.make(m);
          seen.set(pos.key, (seen.get(pos.key) ?? 0) + 1);
          // Belum mat tapi sudah unggul jauh dianggap menang, supaya tesnya tidak lama
          if (n === 159) {
            const v = evaluate(pos) * pos.side;
            result = Math.abs(v) > 400 ? Math.sign(v) : 0;
          }
        }
        score += result === strong ? 1 : result ? 0 : 0.5;
      }
      console.log(
        `${LEVELS[order[i]].name} lawan ${LEVELS[order[i - 1]].name}: ${score} dari ${games}`,
      );
      expect(score).toBeGreaterThan(games * 0.6);
    }
    console.log("langkah bot paling lama", slowest.toFixed(0), "ms");
    expect(slowest).toBeLessThan(1500);
  }, 240_000);
  it("mode menentukan waktu per langkah", () => {
    expect(readCatur(CATUR_MODES[0])).toBe(60);
    expect(chess(undefined, "20").clockMs).toBe(20_000);
    expect(readCatur("ngawur")).toBe(60);
  });
});

describe("perang kapal", () => {
  const line: Ship[] = FLEET.map((_, k) => ({ at: k * 10, down: false }));
  const make = (mode: string, first = 0, seed = 1) => {
    const k = readKapal(mode);
    return new Kapal(["a", "b"], k.mode, first, seeded(seed), k.arms);
  };
  const ready = (mode: string) => {
    const g = make(mode);
    for (const id of g.ids) {
      g.act(id, { t: "lay", ships: line });
      g.act(id, { t: "ready" });
    }
    return g;
  };
  it("armada acak selalu sah; susunan yang menimpa atau keluar laut ditolak", () => {
    for (let s = 0; s < 300; s++)
      expect(sound(randomFleet(seeded(s)))).toBe(true);
    const g = new Kapal(["a", "b"], "klasik", 0, seeded(1));
    const bad = (k: number, s: any) => () =>
      g.act("a", { t: "lay", ships: line.map((x, i) => (i === k ? s : x)) });
    expect(bad(1, { at: 0, down: true })).toThrow("tidak sah");
    expect(bad(0, { at: 97, down: false })).toThrow("tidak sah");
    expect(bad(0, { at: 1.5 })).toThrow("tidak sah");
    expect(() => g.act("a", { t: "fire", at: [3] })).toThrow("belum mulai");
    g.act("a", { t: "ready" });
    expect(g.actors).toEqual(["b"]);
    expect(() => g.act("a", { t: "lay", ships: line })).toThrow("sudah siap");
  });
  it("letak kapal lawan tidak pernah terkirim sebelum tenggelam", () => {
    for (const mode of KAPAL_MODES)
      for (let s = 0; s < 3; s++) {
        const g = make(mode, s, s);
        play(g, () => {
          if (g.winner) return;
          for (const id of g.ids) {
            const foe = g.view(id).players.find((p) => p.id !== id)!,
              hits = new Set(foe.shots.map((x) => x.at));
            foe.ships.forEach((x, k) => {
              if (x.spot)
                expect(
                  cellsOf(x.spot, FLEET[k].len).every((c) => hits.has(c)),
                ).toBe(true);
            });
          }
        });
        expect(g.view("a").players[1].ships.every((x) => x.spot)).toBe(true); // setelah selesai semuanya dibuka
      }
  });
  it("beruntun: kena berarti menembak lagi; klasik selalu bergantian", () => {
    const g = ready("beruntun");
    g.act("a", { t: "fire", at: [0] });
    expect(g.turn).toBe("a");
    expect(() => g.act("a", { t: "fire", at: [0] })).toThrow("sudah ditembak");
    expect(() => g.act("a", { t: "fire", at: [100] })).toThrow("luar");
    g.act("a", { t: "fire", at: [99] });
    expect(g.turn).toBe("b");
    const k = ready("klasik");
    k.act("a", { t: "fire", at: [0] });
    expect(k.turn).toBe("b");
  });
  it("salvo: tembakan sebanyak kapal yang tersisa", () => {
    const g = ready("salvo");
    expect(() => g.act("a", { t: "fire", at: [1] })).toThrow("5 petak");
    expect(() => g.act("a", { t: "fire", at: [1, 1, 2, 3, 4] })).toThrow(
      "5 petak",
    );
    const ev = g.act("a", { t: "fire", at: [40, 41, 90, 91, 92] });
    expect(texts(ev)).toContain("menenggelamkan kapal patroli");
    expect(g.view("b").rounds).toBe(4);
  });
  it("menang setelah semua kapal tenggelam", () => {
    const g = ready("beruntun"),
      all = line.flatMap((s, k) => cellsOf(s, FLEET[k].len));
    all.forEach((c) => g.act("a", { t: "fire", at: [c] }));
    expect(g.winner).toBe("a");
    expect(g.seat("b").score).toBe("0 kapal tersisa");
  });
  const arm = (g: Kapal, id: string, a: string, at: number) =>
    g.act(id, { t: "arm", arm: a, at });
  it("nama mode memuat senjatanya, dan mode tanpa senjata tetap yang pertama", () => {
    expect(KAPAL_MODES.length).toBe(24);
    expect(new Set(KAPAL_MODES).size).toBe(24);
    expect(KAPAL_MODES.slice(0, 3)).toEqual(["beruntun", "klasik", "salvo"]);
    for (const m of KAPAL_MODES) {
      const k = readKapal(m);
      expect(kapalMode(k.mode, k.arms)).toBe(m);
    }
  });
  it("radar: hasilnya cuma untuk pemakainya, dan giliran tidak berpindah", () => {
    const g = ready("klasik-rbt"),
      ev = arm(g, "a", "radar", 0);
    expect(g.turn).toBe("a");
    expect(g.view("a").seen.map((x) => x.at)).toEqual([
      0, 1, 2, 10, 11, 12, 20, 21, 22,
    ]); // digeser dari pojok
    expect(g.view("a").seen.every((x) => x.ship)).toBe(true);
    expect(g.view("a").players[1].ships.every((x) => x.spot === null)).toBe(
      true,
    );
    expect(g.view("b").seen).toEqual([]);
    expect(ev.find((e) => e.t === "arm")).toMatchObject({
      arm: "radar",
      at: [],
    });
    expect(g.view("b").players[0].arms).toEqual(["bom", "torpedo"]);
    expect(() => arm(g, "a", "radar", 55)).toThrow("sudah dipakai");
    g.act("a", { t: "fire", at: [99] });
    expect(() => arm(g, "a", "bom", 55)).toThrow("Belum giliran");
  });
  it("torpedo dan bom area: petak yang sudah ditembak dilewati, dan giliran selalu pindah walau mode beruntun", () => {
    const g = ready("beruntun-rbt");
    g.act("a", { t: "fire", at: [0] });
    const ev = arm(g, "a", "torpedo", 7),
      fell = ev.find((e) => e.t === "arm") as any;
    expect(fell.at.map((x: any) => x.at)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(fell.at.filter((x: any) => x.hit).length).toBe(4);
    expect(texts(ev)).toContain("menenggelamkan kapal induk");
    expect(g.turn).toBe("b");
    g.act("b", { t: "fire", at: [99] });
    expect(() => arm(g, "a", "bom", -1)).toThrow("luar");
    expect(() => arm(g, "a", "nuklir", 5)).toThrow("tidak ada");
    arm(g, "a", "bom", 44);
    expect(g.view("a").players[1].shots.length).toBe(19);
    expect(g.turn).toBe("b");
  });
  it("bom di petak yang semuanya sudah ditembak ditolak dan tidak terpakai", () => {
    const g = ready("klasik-bt");
    arm(g, "a", "bom", 55);
    g.act("b", { t: "fire", at: [99] });
    (g as any).navy[0].arms.push("bom");
    expect(() => arm(g, "a", "bom", 55)).toThrow("sudah ditembak");
    expect(g.view("a").players[0].arms).toContain("bom");
  });
  it("tanpa pilihan senjata, tidak ada yang bisa dipakai; senjata bisa menamatkan permainan", () => {
    const g = ready("klasik");
    for (const a of ARMS)
      expect(() => arm(g, "a", a.id, 5)).toThrow("tidak ada");
    const k = ready("beruntun-t");
    for (const [i, s] of line.entries())
      if (i)
        for (const c of cellsOf(s, FLEET[i].len))
          k.act("a", { t: "fire", at: [c] });
    expect(arm(k, "a", "torpedo", 0).at(-1)).toEqual({ t: "win", p: "a" });
    expect(k.actors).toEqual([]);
  });
  it("bot memakai semua senjatanya, dan radar langsung ada gunanya", () => {
    const used = { radar: 0, bom: 0, torpedo: 0 };
    for (let s = 0; s < 40; s++) {
      const g = make("klasik-rbt", 0, s);
      play(g);
      for (const p of g.view("a").players)
        for (const a of ARMS) if (!p.arms.includes(a.id)) used[a.id]++;
    }
    for (const a of ARMS) expect(used[a.id]).toBeGreaterThan(20);
  });
  it("bot menembak masuk akal", () => {
    for (const mode of [
      "beruntun",
      "klasik",
      "salvo",
      "beruntun-rbt",
      "klasik-rbt",
      "salvo-rbt",
    ]) {
      let shots = 0,
        first = 0;
      for (let s = 0; s < 200; s++) {
        const g = make(mode, 0, s);
        play(g);
        shots += g.recap([g.winner!]).rows[0].v[0];
        if (g.winner === "a") first++;
      }
      console.log(
        "perang kapal",
        mode,
        "tembakan pemenang",
        (shots / 200).toFixed(1),
        "yang duluan menang",
        first,
        "/ 200",
      );
      expect(shots / 200).toBeLessThan(60);
      expect(first).toBeGreaterThan(75);
      expect(first).toBeLessThan(145);
    }
  }, 60_000);
});

describe("halma", () => {
  it("papan 121 lubang, sudut berisi 10 atau 6, tetangga timbal balik", () => {
    expect(HOLES).toHaveLength(121);
    for (let c = 0; c < 6; c++) {
      expect(camp(c, 10)).toHaveLength(10);
      expect(camp(c, 6)).toHaveLength(6);
    }
    expect(new Set([0, 1, 2, 3, 4, 5].flatMap((c) => camp(c, 10))).size).toBe(
      60,
    );
    NEXT.forEach((ns, h) =>
      ns.forEach((n, d) => {
        if (n >= 0) expect(NEXT[n][(d + 3) % 6]).toBe(h);
      }),
    );
  });
  it("lompat beruntun, tidak melompati dua pion berjejer", () => {
    const h = HOLES.findIndex(([x, y]) => x === 0 && y === 0),
      a = NEXT[h][0],
      b = NEXT[a][0],
      c = NEXT[b][0],
      d = NEXT[c][0];
    const one = reach((x) => x === a || x === c, h);
    expect(one.get(d)).toEqual([h, b, d]);
    expect(reach((x) => x === a || x === b, h).has(c)).toBe(false);
  });
  it("pion yang sudah masuk tujuan tidak boleh keluar", () => {
    const g = new Halma(["a", "b"], 6, 0, seeded(1)) as any,
      s = g.sides[0],
      goal = camp(opposite(0), 6);
    g.sides[1].pawns = camp(1, 6);
    s.pawns = [goal.at(-1)!, ...camp(0, 6).slice(1)];
    const out = NEXT[s.pawns[0]].find(
      (n: number) => n >= 0 && !goal.includes(n),
    )!;
    expect(() => g.act("a", { t: "move", pawn: 0, to: out })).toThrow(
      "tidak bisa",
    );
  });
  it("pion lawan yang tidak mau keluar berhenti menghalangi mulai putaran 30", () => {
    const setup = (round: number) => {
      const g = new Halma(["a", "b"], 6, 0, seeded(1)) as any,
        goal = camp(3, 6),
        lazy = goal[0],
        gate = goal.at(-1)!;
      const out = NEXT[gate].find((n) => n >= 0 && !goal.includes(n))!;
      g.sides[0].pawns = [out, ...goal.slice(1, -1), 60];
      g.sides[1].pawns = [lazy, ...camp(1, 6).slice(1)];
      g.round = round;
      g.act("a", { t: "move", pawn: 0, to: gate });
      return g.winner;
    };
    expect(setup(FREE_ROUND - 1)).toBeNull();
    expect(setup(FREE_ROUND)).toBe("a");
  });
  it("bot menyelesaikan permainan 2-6 pemain", () => {
    for (const men of [6, 10])
      for (let n = 2; n <= 6; n++) {
        let rounds = 0,
          most = 0,
          slow = 0;
        const games = 4,
          wins: Record<string, number> = {};
        for (let s = 0; s < games; s++) {
          const g = new Halma(ids(n), men, s, seeded(s));
          play(g, () => {
            const all = g.view().players.flatMap((p) => p.pawns);
            expect(new Set(all).size).toBe(men * n);
          });
          rounds += g.round;
          most = Math.max(most, g.round);
          wins[g.winner!] = (wins[g.winner!] ?? 0) + 1;
          const t = performance.now();
          new Halma(ids(n), men, 0, seeded(s)).bot();
          slow = Math.max(slow, performance.now() - t);
        }
        console.log(
          "halma",
          men,
          "pion",
          n,
          "pemain: putaran",
          (rounds / games).toFixed(0),
          "paling lama",
          most,
          wins,
          slow.toFixed(0),
          "ms",
        );
        expect(most).toBeLessThan(120);
      }
  }, 120_000);
});
