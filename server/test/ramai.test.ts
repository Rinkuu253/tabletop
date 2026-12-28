// Meja lebih dari 6 orang lewat WebSocket sungguhan: Werewolf dan Tebak Gambar.
import { afterAll, beforeAll, expect, it } from "vitest";
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Client, type Room } from "@colyseus/sdk";
import { CardRoom } from "../src/CardRoom.js";
import type {
  ArtPacket,
  GambarView,
  RoomView,
  WerewolfView,
} from "../src/protocol.js";

const PORT = 25671;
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

const pid = (x: string) => x.padEnd(20, "x");
function track(room: Room) {
  const t = {
    room,
    view: null as RoomView | null,
    raw: "",
    oops: [] as string[],
    live: [] as ArtPacket[],
  };
  room.onMessage("view", (v: RoomView) => {
    t.view = v;
    t.raw = JSON.stringify(v);
  });
  room.onMessage("oops", (m: string) => t.oops.push(m));
  room.onMessage("sticker", () => {});
  room.onMessage("live", (m: ArtPacket) => t.live.push(m));
  room.send("sync");
  return t;
}
type T = ReturnType<typeof track>;
async function until(fn: () => unknown, ms = 8000) {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error("timeout: " + fn);
    await new Promise((r) => setTimeout(r, 15));
  }
}
const client = () => new Client(`http://localhost:${PORT}`);
async function table(game: string, n: number): Promise<T[]> {
  const a = track(
    await client().create("kartu", { pid: pid(`${game}0`), name: "P0", game }),
  );
  await until(() => a.view);
  const rest: T[] = [];
  for (let i = 1; i < n; i++)
    rest.push(
      track(
        await client().joinById(a.view!.code, {
          pid: pid(`${game}${i}`),
          name: `P${i}`,
        }),
      ),
    );
  await until(() => [a, ...rest].every((t) => t.view?.seats.length === n));
  return [a, ...rest];
}
const act = (t: T, m: unknown) => t.room.send("action", m);

it("werewolf: 12 orang bisa duduk, yang ke-13 ditolak, dan peran tetap rahasia setelah masuk lagi", async () => {
  const all = await table("werewolf", 12),
    [a] = all;
  await expect(
    client().joinById(a.view!.code, { pid: pid("lebih"), name: "L" }),
  ).rejects.toThrow(/penuh/);
  // Game lain tetap memakai batasnya sendiri
  a.room.send("game", "satu");
  await until(() => a.oops.length);
  expect(a.oops[0]).toContain("maksimal 6");
  a.room.send("start");
  await until(() => all.every((t) => t.view?.game));
  const ww = (t: T) => t.view!.game as WerewolfView;
  for (const t of all) act(t, { t: "ready" });
  await until(() => all.every((t) => ww(t).phase === "night"));
  const wolves = all.filter((t) => ww(t).role === "serigala");
  expect(wolves).toHaveLength(3);
  for (const t of all) {
    const known = ww(t).players.filter((p) => p.role);
    expect(known).toHaveLength(wolves.includes(t) ? 3 : 1);
    expect(t.view!.seats.every((s) => s.score === "")).toBe(true);
  }
  // Refresh: peran yang sama, dan tetap tidak tahu peran orang lain
  const i = all.indexOf(wolves[0]) === 11 ? 10 : 11,
    was = ww(all[i]).role;
  const again = track(
    await client().joinById(a.view!.code, {
      pid: pid(`werewolf${i}`),
      name: "P",
    }),
  );
  await until(() => again.view?.game);
  expect(ww(again).role).toBe(was);
  all[i] = again;
  // Semua memilih: serigala satu mangsa, langsung pagi
  const prey = ww(wolves[0]).targets[0];
  for (const t of all) {
    const g = ww(t);
    act(t, {
      t: "pick",
      id:
        g.role === "serigala"
          ? prey
          : g.role === "penjaga"
            ? g.targets.find((x) => x !== prey)
            : g.targets[0],
    });
  }
  await until(() => ww(a).phase === "dawn");
  expect(ww(a).fallen).toEqual([prey]);
  await Promise.all(all.map((t) => t.room.leave()));
}, 30000);

it("tebak gambar: goresan sampai ke semua, kata tidak bocor, dan yang baru masuk lagi dapat gambarnya", async () => {
  const all = await table("gambar", 4),
    [a] = all;
  a.room.send("start");
  await until(() => all.every((t) => t.view?.game));
  for (const t of all) t.room.send("ready");
  const g = (t: T) => t.view!.game as GambarView;
  const artist = all.find((t) => g(t).artist === t.view!.you)!,
    rest = all.filter((t) => t !== artist);
  for (const t of rest) expect(g(t).choices).toEqual([]);
  const word = g(artist).choices[0];
  act(artist, { t: "word", word });
  await until(() => all.every((t) => g(t).phase === "draw"));
  artist.room.send("live", {
    t: "art",
    ops: [
      ["s", 3, 1, 10, 10, 90, 90],
      ["f", 2, 300, 300],
    ],
  });
  rest[0].room.send("live", { t: "art", ops: [["c"]] });
  await until(() => rest.every((t) => t.live.length));
  for (const t of rest) {
    expect(t.live[0].ops).toHaveLength(2);
    expect(t.raw).not.toContain(`"${word}"`);
  }
  // Goresan tidak mengirim ulang isi meja
  const who = all.indexOf(rest[1]);
  const again = track(
    await client().joinById(a.view!.code, {
      pid: pid(`gambar${who}`),
      name: "P",
    }),
  );
  await until(() => again.view?.game);
  again.room.send("live", { t: "all" });
  await until(() => again.live.some((x) => x.all));
  expect(again.live.find((x) => x.all)!.ops).toHaveLength(2);
  act(rest[0], { t: "guess", text: word });
  await until(() => g(rest[0]).word === word);
  await until(() => g(rest[2]).players.some((p) => p.hit));
  expect(rest[2].raw).not.toContain(word);
  await Promise.all(
    [again, ...all.filter((_, i) => i !== who)].map((t) => t.room.leave()),
  );
}, 30000);
