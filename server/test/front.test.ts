// Garis Depan: peta adil, perintah serentak, dan jeda.
import { matchMaker, Server } from "@colyseus/core";
import { Client, type Room } from "@colyseus/sdk";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { CardRoom, useDompet } from "../src/CardRoom.js";
import { Dompet } from "../src/dompet.js";
import { Front } from "../src/front.js";
import {
  CAPITALS,
  CELLS,
  count,
  dist,
  makeMap,
  turned,
} from "../src/front-map.js";
import type { RoomView } from "../src/protocol.js";
import { seeded } from "./rng.js";

const ids = ["a", "b", "c", "d", "e", "f"];
const game = (seed = 1, mode = "3jam") => new Front(ids, mode, seeded(seed));

describe("peta", () => {
  it("besar, sama untuk keenam arah, dan semua daratan tersambung", () => {
    expect(CELLS.length).toBe(217);
    for (let s = 1; s <= 30; s++) {
      const { land } = makeMap(seeded(s));
      for (let i = 1; i < CELLS.length; i++)
        expect(land[turned(i, 1)]).toBe(land[i]);
      expect(land.filter((t) => t !== "laut").length).toBeGreaterThan(170);
      for (const c of CAPITALS) expect(land[c]).toBe("ibukota");
    }
    for (let a = 0; a < 6; a++)
      expect(dist(CAPITALS[a], CAPITALS[(a + 1) % 6])).toBe(5);
  });
});

describe("perintah", () => {
  /** Dua negara bertetangga buatan: petak a milik pemain 0, petak b di sebelahnya milik pemain 1 */
  const pair = () => {
    const g = game();
    const a = CAPITALS[0],
      b = CELLS[a].near.find((n) => g.map.land[n] !== "laut")!;
    const p = g.owner[a],
      q = (p + 1) % 6;
    g.owner[b] = q;
    g.units[a] = [10, 0, 0, 0];
    g.units[b] = [1, 0, 0, 0];
    return { g, a, b, p: ids[p], q: ids[q] };
  };
  const all = (g: Front) => {
    let es: unknown[] = [];
    for (const id of g.actors)
      es = g.act(id, { t: g.phase === "report" ? "next" : "ready" });
    return es;
  };

  it("rahasia sampai semua mengirim, lalu dibuka serentak", () => {
    const { g, a, b, p, q } = pair();
    g.act(p, { t: "move", from: a, to: b, n: [8, 0, 0, 0] });
    expect(g.view(q).me!.draft.moves).toHaveLength(0);
    expect(g.units[b]).toEqual([1, 0, 0, 0]);
    all(g);
    expect(g.phase).toBe("report");
    expect(g.owner[b]).toBe(ids.indexOf(p));
    all(g);
    expect(g.phase).toBe("orders");
    expect(g.round).toBe(2);
  });
  it("pasukan, industri, dan babak dibatasi", () => {
    const { g, a, b, p } = pair();
    expect(() =>
      g.act(p, { t: "move", from: a, to: b, n: [11, 0, 0, 0] }),
    ).toThrow();
    expect(() =>
      g.act(p, { t: "move", from: b, to: a, n: [1, 0, 0, 0] }),
    ).toThrow();
    expect(() => g.act(p, { t: "build", at: a, kind: 2 })).toThrow("babak");
    for (let i = 0; i < 4; i++) g.act(p, { t: "build", at: a, kind: 0 });
    expect(() => g.act(p, { t: "build", at: a, kind: 0 })).toThrow("Industri");
  });
  it("menyerang sekutu harus sengaja berkhianat", () => {
    const { g, a, b, p, q } = pair();
    g.act(p, { t: "pact", with: q });
    g.act(q, { t: "pact", with: p });
    expect(g.view(p).pacts).toHaveLength(1);
    const order = { t: "move", from: a, to: b, n: [8, 0, 0, 0] };
    expect(() => g.act(p, order)).toThrow("sekutumu");
    g.act(p, { ...order, betray: true });
    all(g);
    expect(g.view(p).pacts).toHaveLength(0);
    expect(g.view(p).players[ids.indexOf(p)].traitor).toBe(true);
  });
  it("pesan rahasia cuma terlihat dua pihak", () => {
    const g = game();
    g.act("a", { t: "say", with: "b", text: "serang si C yuk" });
    expect(g.view("b").whispers).toHaveLength(1);
    expect(g.view("c").whispers).toHaveLength(0);
  });
});

it("perang penuh bot selalu tamat, dalam batas giliran dan cepat dihitung", () => {
  for (const [seed, mode] of [
    [3, "2jam"],
    [4, "3jam"],
    [5, "4jam"],
  ] as const) {
    const g = game(seed, mode);
    let n = 0;
    const t = Date.now();
    while (!g.winner && n++ < 3000) g.bot(g.actors[0]);
    expect(g.winner).toBeTruthy();
    expect(g.round).toBeGreaterThan(10);
    expect(g.round).toBeLessThanOrEqual(g.turns);
    expect(Math.min(...g.units.map(count))).toBeGreaterThanOrEqual(0);
    expect((Date.now() - t) / n).toBeLessThan(20);
  }
}, 60_000);

describe("jeda", () => {
  const PORT = 25677;
  let server: Server;
  beforeAll(async () => {
    server = new Server({
      greet: false,
      gracefullyShutdown: false,
      transport: new WebSocketTransport(),
    });
    server.define("kartu", CardRoom);
    await server.listen(PORT);
  });
  afterAll(() => server.gracefullyShutdown(false));
  const track = (room: Room) => {
    const t = { room, view: null as RoomView | null, oops: [] as string[] };
    room.onMessage("view", (v: RoomView) => {
      t.view = v;
    });
    room.onMessage("oops", (m: string) => t.oops.push(m));
    room.send("sync");
    return t;
  };
  const until = async (fn: () => unknown, ms = 8000) => {
    for (const end = Date.now() + ms; !fn();) {
      if (Date.now() > end) throw new Error("timeout: " + fn);
      await new Promise((r) => setTimeout(r, 15));
    }
  };
  const client = () => new Client(`http://localhost:${PORT}`);
  const me = { pid: "p".repeat(20), device: "d".repeat(20), name: "Mat" };
  const open = async () => {
    const a = track(await client().create("kartu", { ...me, game: "front" }));
    await until(() => a.view);
    a.room.send("start");
    await until(() => a.view!.game);
    return a;
  };

  it("waktu berhenti, kursi tetap punyamu, paling banyak 3 meja", async () => {
    const codes: string[] = [];
    for (let i = 0; i < 3; i++) {
      const a = await open();
      a.room.send("pause", true);
      await until(() => a.view!.paused);
      a.room.send("action", { t: "ready" });
      await until(() => a.oops.length);
      expect(a.oops[0]).toContain("dijeda");
      codes.push(a.view!.code);
      await a.room.leave();
    }
    await expect(
      client().create("kartu", { ...me, pid: "q".repeat(20), game: "satu" }),
    ).rejects.toThrow("meja aktif");
  }, 30_000);

  it("kembali ke meja yang dijeda, lanjutkan, lalu lepas kursinya", async () => {
    const [room] = await matchMaker.query({ name: "kartu" });
    const a = track(await client().joinById(room.roomId, me));
    await until(() => a.view?.game);
    expect(a.view!.paused).toBe(true);
    expect(a.view!.seats.find((s) => s.id === a.view!.you)!.autopilot).toBe(
      false,
    );
    a.room.send("pause", false);
    await until(() => !a.view!.paused);
    expect(a.view!.game!.remainingMs).toBeGreaterThan(200_000);
    a.room.send("pause", true);
    a.room.send("quit");
    await until(
      () => a.view!.seats.find((s) => s.id === a.view!.you)!.autopilot,
    );
    await a.room.leave();
  }, 30_000);

  it("Jagat Rempah: istirahat antar babak tanpa batas waktu, kursi tetap dipegang, dan cuma host yang bisa melanjutkan untuk semua", async () => {
    const a = track(
      await client().create("kartu", {
        pid: "h".repeat(20),
        device: "h".repeat(20),
        name: "Host",
        game: "jagat",
      }),
    );
    await until(() => a.view);
    const tamu = { pid: "t".repeat(20), device: "t".repeat(20), name: "Tamu" },
      b = track(await client().joinById(a.room.roomId, tamu));
    await until(() => b.view);
    for (let i = 0; i < 2; i++) {
      const n = a.view!.seats.length;
      a.room.send("addBot");
      await until(() => a.view!.seats.length > n);
    }
    a.room.send("start");
    await until(() => a.view!.game);
    const room = matchMaker.getLocalRoomById(a.room.roomId) as any,
      g = room.game;
    g.waits = g.players.map((p: any) => p.id);
    g.enter("rest");
    room.changed();
    // Bot langsung siap, orang ditunggu tanpa hitungan waktu
    await until(() => g.waits.length === 2);
    expect([a.view!.game!.totalMs, room.timers.size]).toEqual([0, 0]);
    await b.room.leave();
    await until(() => !room.seats.find((s: any) => s.name === "Tamu").client);
    expect([
      room.seats.find((s: any) => s.name === "Tamu").gone,
      room.timers.size,
      g.phase,
    ]).toEqual([false, 0, "rest"]);
    const c = track(await client().joinById(a.room.roomId, tamu));
    await until(() => c.view?.game);
    c.room.send("wake", null);
    await until(() => c.oops.length);
    expect([c.oops[0], g.phase]).toEqual([
      "Cuma host yang bisa melanjutkan untuk semua",
      "rest",
    ]);
    a.room.send("wake", null);
    await until(() => g.phase === "roll");
    expect(g.waits).toEqual([]);
    a.room.send("quit");
    c.room.send("quit");
    await a.room.leave();
    await c.room.leave();
  }, 30_000);

  it("Auto di Jagat Rempah: tamu ditolak, yang punya akun jalan sendiri lalu bisa diambil alih lagi", async () => {
    const a = track(
      await client().create("kartu", {
        ...me,
        pid: "j".repeat(20),
        device: "j".repeat(20),
        game: "jagat",
      }),
    );
    await until(() => a.view);
    for (let i = 0; i < 3; i++) a.room.send("addBot");
    await until(() => a.view!.seats.length === 4);
    a.room.send("start");
    await until(() => a.view!.game);
    const mine = () => a.view!.seats.find((s) => s.id === a.view!.you)!;
    const towns = () =>
      (a.view!.game as { towns: { p: string }[] }).towns.filter(
        (t) => t.p === a.view!.you,
      ).length;
    a.room.send("ready");
    const dompet = new Dompet(new DatabaseSync(":memory:"));
    useDompet(dompet);
    a.room.send("auto", true);
    await until(() => a.oops.some((x) => x.includes("akun")));
    expect(mine().auto).toBe(false);
    dompet.register("j".repeat(20), "Mat_1", "segel");
    a.room.send("auto", true);
    await until(() => mine().auto);
    // Urutannya acak: kalau duduk terakhir, tiga bot menaruh kampung dulu
    await until(() => towns() > 0, 20_000);
    a.room.send("auto", false);
    await until(() => !mine().auto);
    a.room.send("quit");
    await a.room.leave();
    useDompet(null);
  }, 40_000);

  it("keluar dari meja yang isinya bot membubarkannya, juga setelah refresh", async () => {
    const open = async (game: string) => {
      const who = {
        pid: `${game}`.padEnd(20, "r"),
        device: `${game}`.padEnd(20, "s"),
        name: "Mat",
      };
      const first = track(await client().create("kartu", { ...who, game }));
      await until(() => first.view);
      // Refresh: koneksi baru mengambil kursinya, yang lama ditutup tanpa pamit
      first.room.reconnection.enabled = false;
      const a = track(await client().joinById(first.view!.code, who));
      await until(() => a.view);
      if (game === "front") a.room.send("start");
      else {
        a.room.send("addBot");
        a.room.send("start");
      }
      await until(() => a.view!.game);
      await a.room.leave();
      return a.view!.code;
    };
    for (const game of ["front", "satu"]) {
      const code = await open(game);
      for (
        const end = Date.now() + 8000;
        (await matchMaker.query({ roomId: code })).length;
      ) {
        expect(Date.now()).toBeLessThan(end);
        await new Promise((r) => setTimeout(r, 30));
      }
    }
  }, 30_000);
});
