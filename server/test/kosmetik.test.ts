import { DatabaseSync } from "node:sqlite";
import { Server } from "@colyseus/core";
import { Client, type Room } from "@colyseus/sdk";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { CardRoom, useDompet } from "../src/CardRoom.js";
import { Dompet } from "../src/dompet.js";
import { GAMES } from "../src/games.js";
import {
  BOT_RATE,
  CASE_PRICE,
  DAY_CAP,
  draw,
  EPIC_BY,
  FIRST_BONUS,
  ITEMS,
  LEGENDARY_BY,
  minutesOf,
  pointsFor,
  TIER,
  TIERS,
} from "../src/kosmetik-data.js";
import type { GameId, RoomView } from "../src/protocol.js";
import { seeded } from "./rng.js";

const A = "a".repeat(20),
  B = "b".repeat(20),
  C = "c".repeat(20);
const make = (seed = 1) => {
  const t = { now: Date.UTC(2026, 11, 25, 5) };
  return {
    t,
    d: new Dompet(new DatabaseSync(":memory:"), seeded(seed), () => t.now),
  };
};
let rounds = 0;
/** Mengisi poin tanpa menunggu hari berganti */
const rich = (x: ReturnType<typeof make>, device: string, cases: number) => {
  for (let n = 0; n < cases * CASE_PRICE; n += DAY_CAP) {
    x.t.now += 86_400_000;
    x.d.pay(`isi${rounds++}`, [{ device, n: DAY_CAP }]);
  }
};

describe("peti", () => {
  it("91 item dengan id unik, dan peluangnya berjumlah 100%", () => {
    expect(new Set(ITEMS.map((x) => x.id)).size).toBe(91);
    expect(TIERS.reduce((n, t) => n + TIER[t].odds, 0)).toBeCloseTo(1);
    expect(TIERS.map((t) => ITEMS.filter((x) => x.tier === t).length)).toEqual([
      30, 18, 17, 14, 12,
    ]);
  });
  it("sebarannya sesuai, dan jaminannya tidak pernah lewat", () => {
    const rng = seeded(5),
      n = 200_000,
      got = Object.fromEntries(TIERS.map((t) => [t, 0]));
    let pity = { epic: 0, legendary: 0 },
      epic = 0,
      legendary = 0;
    for (let i = 0; i < n; i++) {
      const x = draw(pity, rng);
      pity = x.pity;
      got[x.item.tier]++;
      epic++;
      legendary++;
      if (x.item.tier === "legendary") legendary = 0;
      if (x.item.tier === "legendary" || x.item.tier === "epic") epic = 0;
      expect(epic).toBeLessThan(EPIC_BY);
      expect(legendary).toBeLessThan(LEGENDARY_BY);
    }
    const pct = TIERS.map((t) => (got[t] / n) * 100);
    [47.8, 27.8, 13.4, 8.6, 2.4].forEach((want, i) =>
      expect(Math.abs(pct[i] - want)).toBeLessThan(0.5),
    );
  });
});

describe("rumus poin", () => {
  it("contoh di dokumen: Tuan Tanah berempat 243, 203, 162", () => {
    const m = minutesOf("juragan", "normal-30"),
      ms = m * 60_000;
    expect([1, 2, 3].map((p) => pointsFor(m, ms, 4, p))).toEqual([
      243, 203, 162,
    ]);
  });
  it("lawan bot menurut tingkat dan jumlahnya, ronde kependekan sesuai porsinya, mengulur waktu percuma", () => {
    const bot = (level: keyof typeof BOT_RATE, n = 1, place = 0) =>
      pointsFor(20, 1e9, 1, place, { n, level });
    expect(
      (["pemula", "mudah", "sama", "sedang", "sulit"] as const).map((l) =>
        bot(l),
      ),
    ).toEqual([18, 24, 30, 36, 48]);
    expect([1, 2, 5, 9].map((n) => bot("sulit", n))).toEqual([48, 53, 67, 72]);
    expect(bot("sulit", 1, 1)).toBe(72);
    // Dengan jumlah lawan yang sama, menukar satu bot dengan orang selalu lebih untung
    for (const l of Object.keys(BOT_RATE) as (keyof typeof BOT_RATE)[])
      for (let n = 1; n < 12; n++)
        expect(
          pointsFor(20, 1e9, 2, 0, { n: n - 1, level: l }),
        ).toBeGreaterThan(bot(l, n));
    expect(pointsFor(20, 5 * 60_000, 2, 0)).toBe(30);
    expect(pointsFor(20, 10 * 60_000, 2, 0)).toBe(60);
    expect(pointsFor(20, 1e9, 2, 0)).toBe(60);
  });
  it("mode billiard baru ikut jumlah babaknya", () =>
    expect(["bo1", "9-bo3", "9k-bo5"].map((m) => minutesOf("pool", m))).toEqual(
      [10, 20, 30],
    ));
  it("semua game dan mode punya lama yang masuk akal", () => {
    for (const [id, g] of Object.entries(GAMES))
      for (const m of g.modes.length ? g.modes : [""])
        expect(minutesOf(id as GameId, m), `${id} ${m}`).toBeGreaterThanOrEqual(
          5,
        );
  });
});

describe("dompet", () => {
  it("bonus harian, batas harian, dan ronde yang sama tidak dibayar dua kali", () => {
    const { d, t } = make();
    expect(d.pay("r1", [{ device: A, n: 30 }]).get(A)).toEqual({
      n: 30 + FIRST_BONUS,
      first: true,
      total: 80,
    });
    expect(d.pay("r1", [{ device: A, n: 30 }]).size).toBe(0);
    expect(d.pay("r2", [{ device: A, n: 30 }]).get(A)).toMatchObject({
      n: 30,
      first: false,
      total: 110,
    });
    expect(d.pay("r3", [{ device: A, n: 5000 }]).get(A)!.total).toBe(DAY_CAP);
    expect(d.pay("r4", [{ device: A, n: 30 }]).get(A)).toMatchObject({
      n: 0,
      why: expect.stringContaining("penuh"),
    });
    t.now += 86_400_000;
    expect(d.pay("r5", [{ device: A, n: 30 }]).get(A)).toMatchObject({
      n: 80,
      first: true,
      total: DAY_CAP + 80,
    });
  });
  it("ronde sekejap tidak mengambil bonus harian, tapi juga tidak menghanguskannya", () => {
    const { d } = make();
    expect(d.pay("s1", [{ device: A, n: 2 }]).get(A)).toEqual({
      n: 2,
      first: false,
      total: 2,
    });
    expect(d.pay("s2", [{ device: A, n: 30 }]).get(A)).toMatchObject({
      n: 80,
      first: true,
    });
    expect(d.pay("s3", [{ device: A, n: 30 }]).get(A)).toMatchObject({
      n: 30,
      first: false,
    });
  });
  it("hari berganti tengah malam WIB", () => {
    const { d, t } = make();
    t.now = Date.UTC(2026, 11, 25, 16, 59);
    d.pay("x1", [{ device: A, n: 10 }]);
    t.now = Date.UTC(2026, 11, 25, 17, 1);
    expect(d.pay("x2", [{ device: A, n: 10 }]).get(A)!.first).toBe(true);
  });
  it("buka peti: poin berkurang, dobel jadi serpihan, dan poin kurang ditolak", () => {
    const x = make(3),
      { d } = x;
    expect(() => d.open(A)).toThrow("kurang 100");
    rich(x, A, 100);
    const start = d.look(A).points;
    let dust = 0;
    const have = new Set<string>();
    for (let i = 1; i <= 100; i++) {
      const r = d.open(A),
        tier = ITEMS.find((it) => it.id === r.item)!.tier;
      expect(r.dust).toBe(have.has(r.item) ? TIER[tier].dust : 0);
      dust += r.dust;
      have.add(r.item);
      expect(r.koleksi).toMatchObject({ points: start - i * CASE_PRICE, dust });
    }
    expect(new Set(d.look(A).items)).toEqual(have);
  });
  it("tukar serpihan dan memakai item", () => {
    const x = make(4),
      { d } = x;
    rich(x, A, 100);
    for (let i = 0; i < 100; i++) d.open(A);
    const k = d.look(A),
      lack = ITEMS.find(
        (it) => !k.items.includes(it.id) && TIER[it.tier].cost <= k.dust,
      )!;
    expect(() => d.wear(A, lack.slot, lack.id)).toThrow("belum kamu punya");
    expect(d.craft(A, lack.id).dust).toBe(k.dust - TIER[lack.tier].cost);
    expect(() => d.craft(A, lack.id)).toThrow("sudah kamu punya");
    expect(() => d.craft(A, "ngawur")).toThrow("tidak ada");
    expect(d.wear(A, lack.slot, lack.id).worn).toEqual({
      [lack.slot]: lack.id,
    });
    expect(() =>
      d.wear(A, lack.slot === "dadu" ? "pion" : "dadu", lack.id),
    ).toThrow("belum");
    expect(() => d.wear(A, "__proto__", null)).toThrow("tidak ada");
    expect(d.worn(A)).toEqual({ [lack.slot]: lack.id });
    expect(d.wear(A, lack.slot, null).worn).toEqual({});
  });
  it("kode pindah menggabungkan dua koleksi", () => {
    const x = make(6),
      { d } = x;
    rich(x, A, 9);
    rich(x, B, 9);
    for (let i = 0; i < 8; i++) {
      d.open(A);
      d.open(B);
    }
    const a = d.look(A),
      b = d.look(B),
      code = d.code(A);
    expect(() => d.link(B, "SALAHSALAH")).toThrow("tidak cocok");
    const both = d.link(
      B,
      `${code.slice(0, 4)}-${code.slice(4).toLowerCase()}`,
    );
    expect(new Set(both.items)).toEqual(new Set([...a.items, ...b.items]));
    expect(both.points).toBe(a.points + b.points);
    const twice = b.items
      .filter((i) => a.items.includes(i))
      .reduce(
        (n, i) => n + TIER[ITEMS.find((it) => it.id === i)!.tier].dust,
        0,
      );
    expect(both.dust).toBe(a.dust + b.dust + twice);
    expect(d.look(A)).toEqual(both);
    expect(d.who(A)).toBe(d.who(B));
    expect(d.link(B, code)).toEqual(both);
    expect(d.link(C, code)).toEqual(both);
  });
});

describe("item yang dihapus", () => {
  it("diganti serpihan seharga tukarnya, sekali saja", () => {
    const db = new DatabaseSync(":memory:"),
      d = new Dompet(db);
    d.code(A);
    const id = d.who(A),
      add = db.prepare("INSERT INTO koleksi (pemain, item) VALUES (?, ?)");
    add.run(id, "gerbong-jendela");
    add.run(id, "gerbong-naga-api");
    add.run(id, "dadu-kayu");
    new Dompet(db);
    new Dompet(db);
    expect(d.look(A)).toMatchObject({
      items: ["dadu-kayu"],
      dust: TIER.common.cost + TIER.legendary.cost,
    });
  });
});

describe("di meja sungguhan", () => {
  const PORT = 25671;
  let server: Server, d: Dompet;
  beforeAll(async () => {
    d = new Dompet(new DatabaseSync(":memory:"));
    useDompet(d);
    server = new Server({
      greet: false,
      gracefullyShutdown: false,
      transport: new WebSocketTransport(),
    });
    server.define("kartu", CardRoom);
    await server.listen(PORT);
  });
  afterAll(async () => {
    useDompet(null);
    await server.gracefullyShutdown(false);
  });
  const until = (fn: () => unknown) =>
    vi.waitUntil(fn, { timeout: 15_000, interval: 15 });
  const track = (room: Room) => {
    const t = { room, view: null as RoomView | null };
    room.onMessage("view", (v: RoomView) => {
      t.view = v;
    });
    for (const k of ["oops", "live", "sticker"]) room.onMessage(k, () => {});
    room.send("sync");
    return t;
  };
  type Seat = ReturnType<typeof track>;
  const client = () => new Client(`http://127.0.0.1:${PORT}`);
  /** Catur: putih langsung menyerah, jadi rondenya selesai seketika */
  async function play(devices: string[], bot = false) {
    const a = track(
      await client().create("kartu", {
        pid: `${devices[0]}-1`,
        device: devices[0],
        name: "A",
        game: "catur",
      }),
    );
    await until(() => a.view);
    const all: Seat[] = [a];
    for (const [i, x] of devices.slice(1).entries())
      all.push(
        track(
          await client().joinById(a.view!.code, {
            pid: `${x}-${i + 2}`,
            device: x,
            name: "B",
          }),
        ),
      );
    if (bot) a.room.send("addBot");
    await until(() => all.every((p) => p.view?.seats.length === 2));
    a.room.send("start");
    await until(() => all.every((p) => p.view?.game));
    for (const p of all) p.room.send("ready");
    await until(() => all.every((p) => !p.view!.opening));
    return all;
  }
  const quit = async (all: Seat[]) => {
    const loser = all[0];
    loser.room.send("action", { t: "resign" });
    await until(() => all.every((p) => p.view!.phase === "over"));
  };

  it("dua orang dapat poin, melawan bot juga menurut tingkatnya", async () => {
    const all = await play([A, B]);
    await quit(all);
    for (const p of all) expect(p.view!.prize).not.toBeNull();
    // Rondenya cuma sekejap, jadi porsinya kecil sekali dan bonus hariannya belum terpakai
    expect(all[1].view!.prize!.n).toBeLessThan(60);
    const solo = await play([C], true);
    const real = Date.now,
      clock = vi
        .spyOn(Date, "now")
        .mockImplementation(() => real() + 3_600_000); // seolah rondenya lama
    try {
      await quit(solo);
    } finally {
      clock.mockRestore();
    }
    const n =
      pointsFor(minutesOf("catur", solo[0].view!.mode), 1e9, 1, 0, {
        n: 1,
        level: "sedang",
      }) + FIRST_BONUS;
    expect(solo[0].view!.prize).toMatchObject({ n, alone: true, first: true });
    expect(d.look(C).points).toBe(n);
    for (const p of [...all, ...solo]) await p.room.leave();
  }, 40_000);
  it("dua tab dari browser yang sama tidak dapat poin", async () => {
    const all = await play([C, C]);
    await quit(all);
    for (const p of all) {
      expect(p.view!.prize).toMatchObject({
        n: 0,
        why: expect.stringContaining("browser lain"),
      });
      await p.room.leave();
    }
  }, 40_000);
});
