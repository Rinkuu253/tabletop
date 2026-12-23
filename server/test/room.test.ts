// Tes lewat WebSocket sungguhan, pakai SDK yang sama dengan client.
import { afterAll, beforeAll, expect, it } from "vitest";
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Client, type Room } from "@colyseus/sdk";
import { CardRoom } from "../src/CardRoom.js";
import type { RoomView } from "../src/protocol.js";

const PORT = 25670;
let server: Server;
const pid = (x: string) => x.padEnd(20, "x");

beforeAll(async () => {
  server = new Server({ greet: false, gracefullyShutdown: false, transport: new WebSocketTransport() });
  server.define("kartu", CardRoom);
  await server.listen(PORT);
});
afterAll(() => server.gracefullyShutdown(false));

function track(room: Room) {
  const t = { room, view: null as RoomView | null, raw: "", oops: [] as string[] };
  room.onMessage("view", (v: RoomView) => { t.view = v; t.raw = JSON.stringify(v); });
  room.onMessage("oops", (m: string) => t.oops.push(m));
  room.send("sync");
  return t;
}
async function until(fn: () => unknown, ms = 8000) {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error("timeout: " + fn);
    await new Promise((r) => setTimeout(r, 15));
  }
}
const client = () => new Client(`http://localhost:${PORT}`);

it("main berdua: kode room, tangan rahasia, hak host, dan refresh", async () => {
  const a = track(await client().create("kartu", { pid: pid("aa"), name: "Ani" }));
  await until(() => a.view);
  expect(a.view!.code).toMatch(/^[A-Z2-9]{4}$/);
  const b = track(await client().joinById(a.view!.code, { pid: pid("bb"), name: "Ani" }));
  await until(() => a.view!.seats.length === 2 && b.view);
  expect(a.view!.seats.map((s) => s.name)).toEqual(["Ani", "Ani 2"]);

  b.room.send("start");
  await until(() => b.oops.length);
  expect(b.oops[0]).toContain("host");

  a.room.send("start");
  await until(() => a.view!.game && b.view!.game);
  expect(b.view!.game!.hand).toHaveLength(7);
  for (const c of b.view!.game!.hand) expect(a.raw).not.toContain(`"${c.id}"`);
  expect(a.raw).not.toContain(pid("bb"));

  // refresh: koneksi baru dengan pid yang sama mendapat tangan yang sama
  const hand = b.view!.game!.hand.map((c) => c.id);
  const b2 = track(await client().joinById(a.view!.code, { pid: pid("bb"), name: "Ani" }));
  await until(() => b2.view?.game);
  expect(b2.view!.seats).toHaveLength(2);
  expect(b2.view!.game!.hand.map((c) => c.id)).toEqual(hand);

  // orang ketiga ditolak saat ronde berjalan
  await expect(client().joinById(a.view!.code, { pid: pid("cc"), name: "C" })).rejects.toThrow(/berjalan/);
  await a.room.leave();
  await b2.room.leave();
});

it("koneksi putus mendadak tersambung lagi sendiri", async () => {
  const a = track(await client().create("kartu", { pid: pid("dd"), name: "D" }));
  const b = track(await client().joinById(a.room.roomId, { pid: pid("ee"), name: "E" }));
  await until(() => a.view?.seats.length === 2);
  a.room.send("start");
  await until(() => b.view?.game);
  await new Promise((r) => setTimeout(r, 5200)); // SDK baru mau reconnect setelah tersambung 5 detik
  const hand = JSON.stringify(b.view!.game!.hand.map((c) => c.id));
  (b.room.connection.transport as any).ws.close(4010);
  await until(() => a.view!.seats[1].online === false);
  await until(() => a.view!.seats[1].online === true);
  await until(() => JSON.stringify(b.view!.game!.hand.map((c) => c.id)) === hand);
  await a.room.leave();
  await b.room.leave();
}, 20000);

it("bot bermain sendiri setelah pemain keluar di tengah ronde", async () => {
  const a = track(await client().create("kartu", { pid: pid("ff"), name: "F", mode: "attack" }));
  const b = track(await client().joinById(a.room.roomId, { pid: pid("gg"), name: "G" }));
  await until(() => a.view?.seats.length === 2);
  a.room.send("addBot");
  a.room.send("start");
  await until(() => a.view?.game);
  await b.room.leave();
  await until(() => a.view!.seats[1].autopilot);
  await until(() => {
    const g = a.view!.game!;
    if (g.kind === "satu" && g.turn === a.view!.you && g.canDraw) { a.room.send("action", { t: "draw" }); g.canDraw = false; }
    return a.view!.events.filter((e) => "p" in e.e && e.e.p === a.view!.seats[1].id).length > 0;
  }, 15000);
  await a.room.leave();
}, 20000);

it("capsa: ganti game di lobby, batas 4 kursi, dan tangan rahasia", async () => {
  const a = track(await client().create("kartu", { pid: pid("hh"), name: "H" }));
  await until(() => a.view);
  for (let i = 0; i < 4; i++) a.room.send("addBot");
  await until(() => a.view!.seats.length === 5);
  a.room.send("game", "capsa");
  await until(() => a.oops.length);
  expect(a.view!.gameId).toBe("satu");
  a.room.send("removeBot", a.view!.seats[4].id);
  a.room.send("removeBot", a.view!.seats[3].id);
  await until(() => a.view!.seats.length === 3);
  a.room.send("game", "capsa");
  await until(() => a.view!.gameId === "capsa");
  const b = track(await client().joinById(a.view!.code, { pid: pid("ii"), name: "I" }));
  await expect(client().joinById(a.view!.code, { pid: pid("jj"), name: "J" })).rejects.toThrow(/penuh/);
  a.room.send("game", "__proto__");
  a.room.send("start");
  await until(() => b.view?.game);
  const g = b.view!.game!;
  if (g.kind !== "capsa") throw new Error("salah game");
  expect(g.hand).toHaveLength(13);
  const table = a.view!.game!.kind === "capsa" ? a.view!.game!.table?.cards.map((c) => c.id) ?? [] : [];
  for (const c of g.hand) if (!table.includes(c.id)) expect(a.raw).not.toContain(`"${c.id}"`);
  a.room.send("action", { t: "play", cards: { length: 1 } });
  await until(() => a.oops.length > 1);
  await a.room.leave();
  await b.room.leave();
}, 20000);
