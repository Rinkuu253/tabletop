// Mode hardcore: poin dititipkan, dibayar sesuai sisa chip, dan kembali kalau rondenya hilang.
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Client, type Room } from "@colyseus/sdk";
import { CardRoom, useDompet } from "../src/CardRoom.js";
import { Dompet } from "../src/dompet.js";
import type { RoomView } from "../src/protocol.js";
import { RUGI_HARIAN, TARUHAN, UNTUNG_HARIAN } from "../src/taruhan-data.js";

const limit = TARUHAN.poker!;
const device = (x: string) => x.padEnd(20, "x");
function wallet() {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE meja (code TEXT PRIMARY KEY)");
  const dompet = new Dompet(db);
  const give = (who: string, n: number) => {
    dompet.player(device(who));
    db.prepare("UPDATE pemain SET poin = ? WHERE id = ?").run(
      n,
      dompet.playerOf(device(who)),
    );
  };
  const points = (who: string) => dompet.look(device(who)).points;
  const sit = (round: string, ...who: string[]) =>
    dompet.hold(
      round,
      "ABCD",
      who.map((w) => ({ seat: w, name: w, device: device(w) })),
      limit,
    );
  return { db, dompet, give, points, sit };
}

it("titip, bayar sekali, dan batal utuh", () => {
  const w = wallet();
  w.give("a", 1000);
  w.give("b", 100);
  expect(w.sit("r1", "a", "b")).toEqual([1000, 500]);
  expect([w.points("a"), w.points("b")]).toEqual([800, 0]);
  w.dompet.settle("r1", { a: 1500, b: 0 });
  expect([w.points("a"), w.points("b")]).toEqual([1100, 0]);
  expect(w.dompet.settle("r1", { a: 1500, b: 0 }).size).toBe(0);
  expect(w.points("a")).toBe(1100);
  w.sit("r2", "a");
  w.dompet.settle("r2", null);
  expect(w.points("a")).toBe(1100);
});

it("satu yang tidak cukup membatalkan semuanya", () => {
  const w = wallet();
  w.give("a", 1000);
  w.give("b", 1);
  expect(() => w.sit("r1", "a", "b")).toThrow("b: Butuh minimal");
  expect(w.points("a")).toBe(1000);
});

it("batas kalah dan untung harian", () => {
  const w = wallet();
  w.give("a", 5000);
  w.give("b", 5000);
  // Dua meja sekaligus tidak melewati batas kalah
  for (let i = 0; i < RUGI_HARIAN / limit.bawa; i++) w.sit(`t${i}`, "a");
  expect(() => w.sit("lagi", "a")).toThrow("batas kalah");
  for (let i = 0; i < RUGI_HARIAN / limit.bawa; i++)
    w.dompet.settle(`t${i}`, { a: 0 });
  expect(w.points("a")).toBe(5000 - RUGI_HARIAN);
  w.sit("r", "b");
  const got = w.dompet.settle("r", { b: 100_000 }).get("b")!;
  expect(got).toMatchObject({ capped: true, out: limit.bawa + UNTUNG_HARIAN });
  expect(() => w.sit("s", "b")).toThrow("Untung hari ini");
});

it("titipan dari meja yang hilang dikembalikan", () => {
  const w = wallet();
  w.give("a", 300);
  w.db.exec("INSERT INTO meja VALUES ('ABCD')");
  w.sit("r1", "a");
  w.dompet.orphans(-1);
  expect(w.points("a")).toBe(100);
  w.db.exec("DELETE FROM meja");
  w.dompet.orphans(-1);
  expect(w.points("a")).toBe(300);
});

// ---------- lewat room ----------

const PORT = 25691;
let server: Server;
const room = wallet();
beforeAll(async () => {
  useDompet(room.dompet);
  server = new Server({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport(),
  });
  server.define("kartu", CardRoom);
  await server.listen(PORT);
});
afterAll(async () => {
  await server.gracefullyShutdown(false);
  useDompet(null);
});

function track(r: Room) {
  const t = { room: r, view: null as RoomView | null, oops: [] as string[] };
  r.onMessage("view", (v: RoomView) => (t.view = v));
  r.onMessage("oops", (m: string) => t.oops.push(m));
  r.send("sync");
  return t;
}
async function until(fn: () => unknown, ms = 8000) {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error("timeout: " + fn);
    await new Promise((r) => setTimeout(r, 15));
  }
}

it("meja hardcore: tanpa bot, harus setuju, lalu poin jadi chip", async () => {
  const client = () => new Client(`http://localhost:${PORT}`);
  const opts = (x: string) => ({
    pid: x.padEnd(20, "p"),
    device: device(x),
    name: x,
  });
  room.give("ani", 500);
  room.give("budi", 500);
  const a = track(
    await client().create("kartu", { ...opts("ani"), game: "poker" }),
  );
  await until(() => a.view);
  a.room.send("addBot");
  a.room.send("hardcore", true);
  await until(() => a.view!.stake!.on);
  expect(a.view!.seats).toHaveLength(1);
  expect(a.view!.stake).toMatchObject({ bring: limit.bawa, why: null });
  a.room.send("addBot");
  await until(() => a.oops.length);
  const b = track(await client().joinById(a.view!.code, opts("budi")));
  await until(() => a.view!.seats.length === 2 && b.view);
  a.room.send("start");
  await until(() => a.oops.length > 1);
  expect(a.oops[1]).toContain("belum setuju");
  expect(room.points("ani")).toBe(500);
  b.room.send("agree");
  await until(() => a.view!.stake!.agreed.length);
  a.room.send("start");
  await until(() => a.view!.game);
  expect([room.points("ani"), room.points("budi")]).toEqual([300, 300]);
  await a.room.leave();
  await b.room.leave();
  // Ditinggal semua: chip tersisa dibayarkan, yang sudah jadi blind hangus
  await until(() => room.points("ani") + room.points("budi") > 600);
  expect(room.points("ani") + room.points("budi")).toBeLessThanOrEqual(1000);
});
