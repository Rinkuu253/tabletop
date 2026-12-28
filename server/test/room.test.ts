// Tes lewat WebSocket sungguhan, pakai SDK yang sama dengan client.
import { afterAll, beforeAll, expect, it } from "vitest";
import { matchMaker, Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Client, type Room } from "@colyseus/sdk";
import { CardRoom } from "../src/CardRoom.js";
import type { RoomView } from "../src/protocol.js";

const PORT = 25670;
let server: Server;
const pid = (x: string) => x.padEnd(20, "x");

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

function track(room: Room) {
  const t = {
    room,
    view: null as RoomView | null,
    raw: "",
    oops: [] as string[],
  };
  room.onMessage("view", (v: RoomView) => {
    t.view = v;
    t.raw = JSON.stringify(v);
  });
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
const hand = (t: { view: RoomView | null }) =>
  (t.view!.game as { hand: { id: string }[] }).hand;
const client = () => new Client(`http://localhost:${PORT}`);

it("main berdua: kode room, tangan rahasia, hak host, dan refresh", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("aa"), name: "Ani" }),
  );
  await until(() => a.view);
  expect(a.view!.code).toMatch(/^[A-Z2-9]{4}$/);
  const b = track(
    await client().joinById(a.view!.code, { pid: pid("bb"), name: "Ani" }),
  );
  await until(() => a.view!.seats.length === 2 && b.view);
  expect(a.view!.seats.map((s) => s.name)).toEqual(["Ani", "Ani 2"]);

  b.room.send("start");
  await until(() => b.oops.length);
  expect(b.oops[0]).toContain("host");

  a.room.send("start");
  await until(() => a.view!.game && b.view!.game);
  expect(hand(b)).toHaveLength(7);
  for (const c of hand(b)) expect(a.raw).not.toContain(`"${c.id}"`);
  expect(a.raw).not.toContain(pid("bb"));
  // Berdua: koin, bukan dadu, dan kedua layar melihat hasil yang sama
  const coin = a.view!.events.map((x) => x.e).find((e) => e.t === "opener");
  expect(coin).toMatchObject({ dice: null, p: a.view!.game!.turn });
  expect(b.view!.events.map((x) => x.e)).toContainEqual(coin);

  // refresh: koneksi baru dengan pid yang sama mendapat tangan yang sama
  const before = hand(b).map((c) => c.id);
  const b2 = track(
    await client().joinById(a.view!.code, { pid: pid("bb"), name: "Ani" }),
  );
  await until(() => b2.view?.game);
  expect(b2.view!.seats).toHaveLength(2);
  expect(hand(b2).map((c) => c.id)).toEqual(before);

  // orang ketiga ditolak saat ronde berjalan
  await expect(
    client().joinById(a.view!.code, { pid: pid("cc"), name: "C" }),
  ).rejects.toThrow(/berjalan/);
  await a.room.leave();
  await b2.room.leave();
});

it("koneksi putus mendadak tersambung lagi sendiri", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("dd"), name: "D" }),
  );
  const b = track(
    await client().joinById(a.room.roomId, { pid: pid("ee"), name: "E" }),
  );
  await until(() => a.view?.seats.length === 2);
  a.room.send("start");
  await until(() => b.view?.game);
  await new Promise((r) => setTimeout(r, 5200)); // SDK baru mau reconnect setelah tersambung 5 detik
  const before = JSON.stringify(hand(b).map((c) => c.id));
  (b.room.connection.transport as any).ws.close(4010);
  await until(() => a.view!.seats[1].online === false);
  await until(() => a.view!.seats[1].online === true);
  await until(() => JSON.stringify(hand(b).map((c) => c.id)) === before);
  await a.room.leave();
  await b.room.leave();
}, 20000);

it("bot bermain sendiri setelah pemain keluar di tengah ronde", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("ff"), name: "F" }),
  );
  a.room.send("mode", "uno-mt");
  const b = track(
    await client().joinById(a.room.roomId, { pid: pid("gg"), name: "G" }),
  );
  await until(() => a.view?.seats.length === 2);
  a.room.send("addBot");
  a.room.send("start");
  await until(() => a.view?.game);
  await b.room.leave();
  await until(() => a.view!.seats[1].autopilot);
  await until(() => {
    const g = a.view!.game!;
    if (g.kind === "satu" && g.turn === a.view!.you && g.canDraw) {
      a.room.send("action", { t: "draw" });
      g.canDraw = false;
    }
    return (
      a.view!.events.filter(
        (e) =>
          e.e.t !== "opener" && "p" in e.e && e.e.p === a.view!.seats[1].id,
      ).length > 0
    );
  }, 15000);
  await a.room.leave();
}, 20000);

it("capsa: ganti game di lobby, batas 4 kursi, dan tangan rahasia", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("hh"), name: "H" }),
  );
  await until(() => a.view);
  for (let i = 0; i < 4; i++) a.room.send("addBot");
  await until(() => a.view!.seats.length === 5);
  // Bot yang kelebihan mengalah
  a.room.send("game", "capsa");
  await until(() => a.view!.gameId === "capsa" && a.view!.seats.length === 4);
  a.room.send("removeBot", a.view!.seats[3].id);
  await until(() => a.view!.seats.length === 3);
  const b = track(
    await client().joinById(a.view!.code, { pid: pid("ii"), name: "I" }),
  );
  await expect(
    client().joinById(a.view!.code, { pid: pid("jj"), name: "J" }),
  ).rejects.toThrow(/penuh/);
  a.room.send("game", "__proto__");
  a.room.send("start");
  await until(() => b.view?.game);
  const g = b.view!.game!;
  if (g.kind !== "capsa") throw new Error("salah game");
  expect(g.hand).toHaveLength(13);
  const table =
    a.view!.game!.kind === "capsa"
      ? (a.view!.game!.table?.cards.map((c) => c.id) ?? [])
      : [];
  for (const c of g.hand)
    if (!table.includes(c.id)) expect(a.raw).not.toContain(`"${c.id}"`);
  a.room.send("action", { t: "play", cards: { length: 1 } });
  await until(() => a.oops.length);
  await a.room.leave();
  await b.room.leave();
}, 20000);

it("satu meja bergiliran memainkan game baru, dan kursi kosong mahjong diisi bot", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("kk"), name: "K" }),
  );
  await until(() => a.view);
  a.room.send("start");
  await until(() => a.oops.length); // UNO butuh 2 orang

  a.room.send("game", "blackjack");
  a.room.send("start");
  await until(() => a.view!.game?.kind === "blackjack");
  const g = () =>
    a.view!.game as Extract<
      NonNullable<RoomView["game"]>,
      { kind: "blackjack" }
    >;
  a.room.send("action", { t: "bet", n: 15 });
  await until(() => a.oops.length);
  a.room.send("action", { t: "bet", n: 100 });
  await until(() => g().phase !== "bet");
  expect(g().players[0].hands[0].cards).toHaveLength(2);
  if (g().phase === "play") {
    expect(g().dealer).toHaveLength(1);
    a.room.send("action", { t: "stand" });
  }
  await until(() => g().phase === "show", 15000);
  await a.room.leave();

  const b = track(
    await client().create("kartu", { pid: pid("ll"), name: "L" }),
  );
  await until(() => b.view);
  b.room.send("game", "juragan");
  await until(() => b.view!.mode === "uno-d");
  b.room.send("mode", "wni-20");
  await until(() => b.view!.mode === "wni-20");
  b.room.send("game", "mahjong");
  b.room.send("start");
  await until(() => b.view!.game?.kind === "mahjong");
  expect(b.view!.seats).toHaveLength(4);
  // Dadu pembuka menunjuk bandar, dan bandar memegang 14 ubin
  const opener = b.view!.events.map((x) => x.e).find((e) => e.t === "opener")!;
  if (opener.t !== "opener" || !opener.dice) throw new Error("tidak ada dadu");
  expect(opener.p).toBe(
    b.view!.seats[(opener.dice[0] + opener.dice[1] - 1) % 4].id,
  );
  expect(b.view!.game!.turn).toBe(opener.p);
  expect(b.view!.game!.remainingMs).toBeGreaterThan(b.view!.game!.totalMs);
  expect(hand(b)).toHaveLength(opener.p === b.view!.you ? 14 : 13);
  // Ikut menjawab tawaran dan giliran; kalau diam, server menunggu sampai waktunya habis dan tes ini kadang gagal
  let answered: RoomView | null = null;
  await until(() => {
    const v = b.view!,
      m = v.game!;
    if (m.kind === "mahjong" && answered !== v) {
      answered = v;
      if (m.claim) b.room.send("action", { t: "pass" });
      else if (m.turn === v.you && !m.winner)
        b.room.send("action", { t: "discard", id: m.hand[0].id });
    }
    return m.winner || v.events.filter((e) => e.e.t === "discard").length >= 3;
  }, 25000);
  await b.room.leave();
}, 50000);

it("host mengeluarkan pemain: lobby, tengah ronde, larangan masuk, dan izin", async () => {
  const device = (x: string) => x.padEnd(20, "d");
  const a = track(
    await client().create("kartu", {
      pid: pid("k1"),
      device: device("d1"),
      name: "Host",
    }),
  );
  await until(() => a.view);
  const code = a.view!.code,
    enter = (p: string, d: string) =>
      client().joinById(code, { pid: pid(p), device: device(d), name: p });
  const b = track(await enter("k2", "d2")),
    c = track(await enter("k3", "d3"));
  await until(() => a.view!.seats.length === 3 && b.view && c.view);
  const idOf = (n: string) => a.view!.seats.find((s) => s.name === n)!.id;

  b.room.send("kick", idOf("k3")); // bukan host
  await until(() => b.oops.length);
  expect(a.view!.seats).toHaveLength(3);
  a.room.send("kick", a.view!.you); // diri sendiri
  await until(() => a.oops.length);
  expect(a.view!.seats).toHaveLength(3);

  let bye = 0;
  b.room.onLeave((x) => {
    bye = x;
  });
  a.room.send("kick", idOf("k2"));
  await until(() => bye && a.view!.seats.length === 2);
  expect(bye).toBe(4002);
  expect(a.view!.kicked).toMatchObject([{ name: "k2" }]);
  expect(a.raw).not.toContain(pid("k2"));
  await expect(enter("k2", "zz")).rejects.toThrow(/dikeluarkan/); // identitas yang sama
  await expect(enter("k9", "d2")).rejects.toThrow(/dikeluarkan/); // tab baru di browser yang sama
  a.room.send("unkick", a.view!.kicked[0].id);
  await until(() => !a.view!.kicked.length);
  const b2 = track(await enter("k2", "d2"));
  await until(() => a.view!.seats.length === 3 && b2.view);

  // Tengah ronde: kursinya tetap ada dan ronde jalan terus tanpa dia
  a.room.send("start");
  await until(() => a.view!.phase === "playing");
  let out = 0;
  c.room.onLeave((x) => {
    out = x;
  });
  a.room.send("kick", idOf("k3"));
  await until(() => out);
  expect(a.view!.seats).toHaveLength(3);
  await until(() => a.view!.seats.find((s) => s.name === "k3")!.autopilot);
  await expect(enter("k3", "d3")).rejects.toThrow(/dikeluarkan/);
  a.room.send("unkick", a.view!.kicked[0].id);
  await until(() => !a.view!.kicked.length);
  const c2 = track(await enter("k3", "d3"));
  await until(() => c2.view?.game); // diizinkan: dapat kursinya lagi
  expect(c2.view!.seats).toHaveLength(3);
  for (const t of [a, b2, c2]) await t.room.leave();
}, 20_000);

it("game yang tidak muat untuk orang di meja ditolak", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("m1"), name: "M1" }),
  );
  await until(() => a.view);
  const rest = await Promise.all(
    [2, 3, 4, 5].map((n) =>
      client()
        .joinById(a.view!.code, { pid: pid(`m${n}`), name: `M${n}` })
        .then(track),
    ),
  );
  await until(() => a.view!.seats.length === 5);
  a.room.send("game", "juragan");
  await until(() => a.oops.length);
  expect(a.oops[0]).toContain("maksimal 4");
  expect(a.view!.gameId).toBe("satu");
  expect(a.view!.seats).toHaveLength(5);
  for (const t of [a, ...rest]) await t.room.leave();
});

it("stiker sampai ke semua orang dan dibatasi, rekap baru dikirim setelah selesai", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("s1"), name: "Ani" }),
  );
  await until(() => a.view);
  const b = track(
    await client().joinById(a.view!.code, { pid: pid("s2"), name: "Budi" }),
  );
  await until(() => b.view && a.view!.seats.length === 2);
  const got: { p: string; k: number }[] = [];
  a.room.onMessage("sticker", (m) => got.push(m));
  b.room.onMessage("sticker", (m) => got.push(m));
  for (const k of [2, 3, 99, -1, "x"]) b.room.send("sticker", k);
  await until(() => got.length === 2);
  await new Promise((r) => setTimeout(r, 150));
  expect(got).toEqual([
    { p: b.view!.you, k: 2 },
    { p: b.view!.you, k: 2 },
  ]);

  a.room.send("game", "xox");
  a.room.send("mode", "luas");
  a.room.send("start");
  await until(() => a.view!.phase === "playing" && b.view!.game);
  expect(a.view!.recap).toBeNull();
  for (let n = 0; a.view!.phase === "playing"; n++) {
    await until(() => a.view!.game!.turn === b.view!.game!.turn);
    const t = a.view!.game!.turn === a.view!.you ? a : b,
      moves = (a.view!.game as any).moves.length,
      x = Math.floor(moves / 2);
    t.room.send("action", { t: "put", x, y: t === a ? 0 : 1 });
    await until(
      () =>
        (a.view!.game as any).moves.length > moves || a.view!.phase === "over",
    );
    if (n > 30)
      throw new Error("tidak selesai: " + a.oops.concat(b.oops).join());
  }
  await until(() => a.view!.phase === "over");
  const r = a.view!.recap!;
  expect(r.players[0].id).toBe(a.view!.game!.winner);
  expect(r.players.map((p) => p.name).sort()).toEqual(["Ani", "Budi"]);
  expect(r.rows.at(-1)!.label).toBe("Rata-rata mikir");
  a.room.send("start");
  await until(() => a.view!.phase === "playing");
  expect(a.view!.recap).toBeNull();
  await a.room.leave();
  await b.room.leave();
}, 20000);

it("layar pembuka: urutan main dimulai dari yang jalan, dan selesai begitu semua orang siap", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("o1"), name: "Ani" }),
  );
  await until(() => a.view);
  const b = track(
    await client().joinById(a.view!.code, { pid: pid("o2"), name: "Budi" }),
  );
  await until(() => b.view && a.view!.seats.length === 2);
  a.room.send("game", "juragan");
  a.room.send("addBot");
  a.room.send("start");
  await until(() => a.view!.opening && b.view!.opening);
  const o = a.view!.opening!,
    ids = a.view!.seats.map((s) => s.id),
    at = ids.indexOf(a.view!.game!.turn);
  expect(o.order).toEqual([...ids.slice(at), ...ids.slice(0, at)]);
  expect(o.p).toBe(o.order[0]);
  expect(a.view!.game!.remainingMs).toBeGreaterThan(
    a.view!.game!.totalMs + 5000,
  );
  a.room.send("ready");
  await until(() => b.view!.opening?.ready.length === 1);
  expect(a.view!.opening).not.toBeNull();
  b.room.send("ready");
  await until(() => !a.view!.opening && !b.view!.opening);
  expect(a.view!.game!.remainingMs).toBeLessThanOrEqual(a.view!.game!.totalMs);
  await a.room.leave();
  await b.room.leave();
});

it("UNO sampai 200 poin: menang ronde bukan akhir, ronde berikutnya mulai sendiri", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("un"), name: "U" }),
  );
  await until(() => a.view);
  a.room.send("mode", "uno-d-201");
  a.room.send("mode", "uno-d-200");
  a.room.send("addBot");
  a.room.send("start");
  await until(() => a.view?.game);
  expect(a.view!.mode).toBe("uno-d-200");
  // Tangan diatur supaya rondenya selesai dalam satu langkah
  const g = (matchMaker.getLocalRoomById(a.room.roomId) as any).game,
    s = g.s,
    you = a.view!.you,
    p = s.players.findIndex((x: { id: string }) => x.id === you);
  s.turn = p;
  s.drawnId = null;
  s.color = "cabai";
  s.players[p].hand = [{ id: "x1", color: "cabai", value: "1" }];
  s.players[1 - p].hand = [
    { id: "x2", color: null, value: "wild" },
    { id: "x3", color: "cabai", value: "7" },
  ];
  a.room.send("action", { t: "play", cardId: "x1" });
  const match = () =>
    (
      a.view!.game as {
        match: {
          round: number;
          scores: Record<string, number>;
          last: { p: string; n: number } | null;
        };
      }
    ).match;
  await until(() => match().last);
  expect(a.view).toMatchObject({
    phase: "playing",
    recap: null,
    game: { winner: null, turn: "" },
  });
  expect(match()).toMatchObject({ round: 1, last: { p: you, n: 57 } });
  await until(() => match().round === 2, 12000);
  expect(match()).toMatchObject({ last: null, scores: { [you]: 57 } });
  expect(hand(a)).toHaveLength(7);
  await a.room.leave();
}, 25000);

it("semua orang hilang: ronde dijeda, meja ditunggu, dan pemiliknya dapat kursinya lagi", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("hl"), name: "H" }),
  );
  await until(() => a.view);
  const code = a.room.roomId,
    room = () => matchMaker.getLocalRoomById(code) as any;
  a.room.send("addBot");
  a.room.send("start");
  await until(() => a.view!.game);
  const you = a.view!.you,
    seq = () => room().game.seq;
  const real = room().allowReconnection.bind(room());
  room().allowReconnection = (c: unknown) => real(c, 0.2); // jatah 60 detik dipersingkat
  a.room.reconnection.enabled = false;
  (a.room.connection.transport as any).ws.close(4010);
  await until(() => room().seats[0].gone);
  const before = seq();
  await new Promise((r) => setTimeout(r, 3000));
  expect(room()).toBeTruthy();
  expect(seq()).toBe(before);
  await expect(
    client().joinById(code, { pid: pid("orang"), name: "H" }),
  ).rejects.toThrow(/berjalan/);
  const back = track(
    await client().joinById(code, { pid: pid("hl"), name: "H" }),
  );
  await until(() => back.view?.game);
  expect(back.view!.you).toBe(you);
  expect(room().timers.size).toBeGreaterThan(0); // jalan lagi
  await back.room.leave();

  // Pamit dari meja yang tidak ditunggu siapa-siapa: langsung bubar
  const b = track(
    await client().create("kartu", { pid: pid("pm"), name: "P" }),
  );
  await until(() => b.view);
  const gone = b.room.roomId;
  await b.room.leave();
  await until(() => !matchMaker.getLocalRoomById(gone));
}, 20000);

it("game yang dipilih di halaman depan langsung terpasang, yang tidak dikenal diabaikan", async () => {
  const a = track(
    await client().create("kartu", {
      pid: pid("pilih1"),
      name: "Ani",
      game: "ludo",
    }),
  );
  await until(() => a.view);
  expect([a.view!.gameId, a.view!.mode, a.view!.maxSeats]).toEqual([
    "ludo",
    "cepat",
    4,
  ]);
  const b = track(
    await client().create("kartu", {
      pid: pid("pilih2"),
      name: "Budi",
      game: "constructor",
    }),
  );
  await until(() => b.view);
  expect(b.view!.gameId).toBe("satu");
  await Promise.all([a.room.leave(), b.room.leave()]);
});

it("link undangan memperlihatkan game dan nama, tanpa id atau rahasia", async () => {
  const a = track(
    await client().create("kartu", {
      pid: pid("intip1"),
      name: "Ani",
      game: "capsa",
    }),
  );
  a.room.send("addBot");
  await until(() => a.view?.seats.length === 2);
  const seen = (matchMaker.getLocalRoomById(a.view!.code) as CardRoom).peek();
  expect(seen).toEqual({
    gameId: "capsa",
    mode: "",
    phase: "lobby",
    paused: false,
    rests: false,
    maxSeats: 4,
    host: "Ani",
    seats: [
      { name: "Ani", bot: false },
      { name: a.view!.seats[1].name, bot: true },
    ],
  });
  await a.room.leave();
});

it("perang kapal: letak armada lawan tidak pernah terkirim, dan susunan tetap ada setelah refresh", async () => {
  const a = track(
    await client().create("kartu", {
      pid: pid("ka"),
      name: "K",
      game: "kapal",
    }),
  );
  await until(() => a.view);
  const b = track(
    await client().joinById(a.view!.code, { pid: pid("kb"), name: "L" }),
  );
  await until(() => a.view!.seats.length === 2 && b.view);
  a.room.send("start");
  await until(() => a.view!.game && b.view!.game);
  const seas = (t: { view: RoomView | null }) => {
    const g = t.view!.game!;
    if (g.kind !== "kapal") throw new Error("salah game");
    return g;
  };
  const ships = [0, 1, 2, 3, 4].map((k) => ({ at: 50 + k * 10, down: false }));
  a.room.send("ready");
  b.room.send("ready");
  b.room.send("action", { t: "lay", ships });
  b.room.send("action", { t: "ready" });
  a.room.send("action", { t: "ready" });
  await until(() => seas(a).phase === "fire" && seas(b).phase === "fire");
  const foe = seas(a).players.find((p) => p.id !== a.view!.you)!;
  expect(foe.ships.every((s) => s.spot === null)).toBe(true);
  // Armada A sendiri acak dan boleh memakai petak 50, jadi yang diperiksa hanya sisa pesannya
  const sent = JSON.parse(a.raw) as RoomView,
    others = sent.game as ReturnType<typeof seas>;
  others.players = others.players.filter((p) => p.id !== sent.you);
  expect(others.players).toHaveLength(1);
  for (const s of ships)
    expect(JSON.stringify(sent)).not.toContain(`"at":${s.at}`);
  const b2 = track(
    await client().joinById(a.view!.code, { pid: pid("kb"), name: "L" }),
  );
  await until(() => b2.view?.game);
  expect(
    seas(b2)
      .players.find((p) => p.id === b2.view!.you)!
      .ships.map((s) => s.spot),
  ).toEqual(ships);
  await a.room.leave();
  await b2.room.leave();
}, 20000);

it("truf: host menukar pasangan sebelum main, dan yang berhadapan satu tim", async () => {
  const a = track(
    await client().create("kartu", {
      pid: pid("ta"),
      name: "Ani",
      game: "truf",
    }),
  );
  await until(() => a.view);
  a.room.send("game", "truf");
  const b = track(
    await client().joinById(a.view!.code, { pid: pid("tb"), name: "Budi" }),
  );
  await until(() => b.view && a.view!.seats.length === 2);
  a.room.send("pairs");
  await until(() => a.oops.length);
  expect(a.oops[0]).toContain("keempat kursi");
  a.room.send("addBot");
  a.room.send("addBot");
  await until(() => a.view!.seats.length === 4);
  const mate = () => a.view!.seats[2].name,
    seen = new Set([mate()]);
  for (let i = 0; i < 2; i++) {
    const old = mate();
    a.room.send("pairs");
    await until(() => mate() !== old);
    seen.add(mate());
    expect(a.view!.host).toBe(a.view!.you);
  }
  expect(seen.size).toBe(3); // tiap orang sempat jadi pasangan host
  while (mate() !== "Budi") {
    const old = mate();
    a.room.send("pairs");
    await until(() => mate() !== old);
  }
  a.room.send("start");
  await until(
    () => a.view!.game?.kind === "truf" && b.view!.game?.kind === "truf",
  );
  const g = a.view!.game as Extract<RoomView["game"], { kind: "truf" }>,
    team = (id: string) => g.players.find((p) => p.id === id)!.team;
  expect(team(a.view!.you)).toBe(team(b.view!.you));
  for (const c of hand(b)) expect(a.raw).not.toContain(`"${c.id}"`);
  await a.room.leave();
  await b.room.leave();
});

it("tingkat bot: host yang memilih, ikut pindah game, dan tidak bisa diganti di tengah ronde", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("lv"), name: "Ani" }),
  );
  await until(() => a.view);
  const b = track(
    await client().joinById(a.view!.code, { pid: pid("lw"), name: "Budi" }),
  );
  await until(() => b.view);
  expect(a.view!.level).toBe("sedang");
  b.room.send("level", "sulit");
  await until(() => b.oops.length);
  expect(a.view!.level).toBe("sedang");
  a.room.send("level", "constructor");
  a.room.send("level", "sulit");
  await until(() => b.view!.level === "sulit");
  a.room.send("addBot");
  a.room.send("addBot");
  await until(() => a.view!.seats.length === 4);
  expect(new Set(a.view!.seats.map((s) => s.name)).size).toBe(4);
  a.room.send("game", "catur");
  await until(() => a.view!.gameId === "catur");
  expect(a.view!.level).toBe("sulit");
  a.room.send("level", "pemula");
  await until(() => a.view!.level === "pemula");
  a.room.send("game", "gaple");
  await until(() => a.view!.gameId === "gaple");
  expect(a.view!.level).toBe("mudah");
  a.room.send("start");
  await until(() => a.view!.game);
  a.room.send("level", "sulit");
  a.room.send("sync");
  await new Promise((r) => setTimeout(r, 200));
  expect(a.view!.level).toBe("mudah");
  await a.room.leave();
  await b.room.leave();
});

it("Jalur Rempah: peta kecil mengeluarkan bot yang berlebih, tapi tidak pernah orang", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("ra"), name: "Ani" }),
  );
  await until(() => a.view);
  a.room.send("game", "rempah");
  a.room.send("mode", "besar-14-pm");
  await until(() => a.view!.maxSeats === 6);
  const more = [];
  for (const x of ["rb", "rc", "rd"])
    more.push(
      track(await client().joinById(a.view!.code, { pid: pid(x), name: x })),
    );
  a.room.send("addBot");
  a.room.send("addBot");
  await until(() => a.view!.seats.length === 6);
  a.room.send("mode", "sedang-10");
  await until(() => a.view!.mode === "sedang-10");
  expect(a.view!.seats.map((s) => s.bot)).toEqual([false, false, false, false]);
  a.room.send("mode", "besar-14");
  await until(() => a.view!.maxSeats === 6);
  more.push(
    track(
      await client().joinById(a.view!.code, { pid: pid("re"), name: "re" }),
    ),
  );
  await until(() => a.view!.seats.length === 5);
  a.room.send("mode", "kecil-8");
  await until(() => a.oops.length);
  expect(a.oops[0]).toContain("maksimal 4");
  expect(a.view!).toMatchObject({ mode: "besar-14", maxSeats: 6 });
  for (const x of [a, ...more]) await x.room.leave();
});

it("Jalur Rempah tim: acak tim, jumlah pemain harus pas, dan kemenangan dihitung untuk setim", async () => {
  const a = track(
    await client().create("kartu", { pid: pid("ta"), name: "Ani" }),
  );
  await until(() => a.view);
  a.room.send("game", "rempah");
  a.room.send("mode", "besar-14-t");
  for (let i = 0; i < 3; i++) a.room.send("addBot");
  await until(
    () => a.view!.seats.length === 4 && a.view!.mode === "besar-14-t",
  );
  expect(a.view!.minSeats).toBe(4);
  const pal = () =>
      a.view!.seats[
        (a.view!.seats.findIndex((s) => s.id === a.view!.you) + 2) % 4
      ].id,
    old = pal();
  a.room.send("pairs");
  await until(() => pal() !== old);
  a.room.send("addBot");
  await until(() => a.view!.seats.length === 5);
  expect(a.view!.minSeats).toBe(6);
  a.room.send("start");
  await until(() => a.view!.game);
  expect(a.view!.game).toMatchObject({ kind: "rempah", extra: ["tim"] });
  expect((a.view!.game as { players: unknown[] }).players).toHaveLength(6);
  await a.room.leave();
});

it("siap lagi: cuma setelah ronde selesai, bisa dibatalkan, dan kosong lagi di ronde baru", async () => {
  const a = track(
    await client().create("kartu", {
      pid: pid("ga"),
      name: "Ani",
      game: "catur",
    }),
  );
  await until(() => a.view);
  const b = track(
    await client().joinById(a.view!.code, { pid: pid("gb"), name: "Budi" }),
  );
  await until(() => a.view!.seats.length === 2 && b.view);
  b.room.send("again");
  a.room.send("start");
  await until(() => a.view!.phase === "playing" && !a.view!.opening);
  expect(a.view!.again).toEqual([]);
  a.room.send("action", { t: "resign" });
  await until(() => a.view!.phase === "over");
  b.room.send("again");
  await until(() => a.view!.again.length);
  expect(a.view!.again).toEqual([b.view!.you]);
  b.room.send("again");
  await until(() => !a.view!.again.length);
  b.room.send("again");
  a.room.send("start");
  await until(() => a.view!.phase === "playing");
  expect(a.view!.again).toEqual([]);
  await a.room.leave();
  await b.room.leave();
}, 20_000);
