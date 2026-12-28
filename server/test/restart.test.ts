// Deploy sungguhan: dua proses server berbagi satu folder simpanan, dan yang lama dimatikan di tengah ronde.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Client, type Room } from "@colyseus/sdk";
import { afterAll, expect, it } from "vitest";
import type { GameId, RoomView } from "../src/protocol.js";
import { SEATS } from "../src/seats.js";

const dir = mkdtempSync(path.join(tmpdir(), "meja-")),
  running = new Set<ChildProcess>();
afterAll(() => {
  for (const p of running) p.kill("SIGKILL");
  rmSync(dir, { recursive: true, force: true });
});

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(
  fn: () => T | Promise<T>,
  what: string,
  ms = 15_000,
): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await wait(40)) {
    const x = await fn();
    if (x) return x;
  }
  throw new Error(`kelamaan: ${what}`);
}
const json = (port: number, at: string) =>
  fetch(`http://127.0.0.1:${port}${at}`).then(
    (r) => r.json(),
    () => null,
  ) as Promise<any>;
async function boot(port: number, data = dir) {
  const p = spawn(
    process.execPath,
    [
      "--import",
      "tsx",
      "--disable-warning=ExperimentalWarning",
      "src/index.ts",
    ],
    {
      cwd: path.join(import.meta.dirname, ".."),
      env: { ...process.env, PORT: `${port}`, DATA_DIR: data },
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
  const s = {
    p,
    port,
    err: "",
    done: new Promise<number | null>((r) =>
      p.on("exit", (c) => {
        running.delete(p);
        r(c);
      }),
    ),
  };
  p.stderr.on("data", (x) => {
    s.err += x;
  });
  running.add(p);
  await until(() => json(port, "/health"), `server ${port} hidup`, 30_000);
  return s;
}

const pid = (x: string) => x.padEnd(20, "x");
function track(room: Room) {
  const t = {
    room,
    view: null as RoomView | null,
    first: null as RoomView | null,
    closed: 0,
    oops: [] as string[],
  };
  room.reconnection.enabled = false;
  room.onMessage("view", (v: RoomView) => {
    t.view = v;
    t.first ??= v;
  });
  room.onMessage("oops", (m: string) => t.oops.push(m));
  for (const k of ["live", "sticker"]) room.onMessage(k, () => {});
  room.onLeave((code) => {
    t.closed = code;
  });
  room.send("sync");
  return t;
}
type Seat = ReturnType<typeof track>;
const enter = (port: number, code: string, who: string) =>
  new Client(`http://127.0.0.1:${port}`)
    .joinById(code, { pid: pid(who), name: who })
    .then(track);

/** Meja berisi dua orang (kalau muat) dan bot, dengan ronde yang sudah berjalan */
async function table(port: number, game: GameId) {
  const a = track(
    await new Client(`http://127.0.0.1:${port}`).create("kartu", {
      pid: pid(`${game}-a`),
      name: "Ani",
      game,
    }),
  );
  await until(() => a.view, game);
  const people = [a, await enter(port, a.view!.code, `${game}-b`)];
  const seats = Math.max(SEATS[game][0], Math.min(3, SEATS[game][1]));
  for (let n = 2; n < seats; n++) a.room.send("addBot");
  await until(() => a.view!.seats.length === seats, `${game} lengkap`);
  a.room.send("start");
  await until(() => people.every((p) => p.view?.game), `${game} mulai`);
  for (const p of people) p.room.send("ready");
  await until(() => people.every((p) => !p.view!.opening), `${game} jalan`);
  return { game, code: a.view!.code, people };
}
/** Yang harus sama persis sebelum dan sesudah pindah */
const core = (v: RoomView) => {
  // `s`: papan game yang jalan terus, perubahannya lewat jalur "live" dan bukan lewat view
  const { remainingMs: _r, s: _s, ...game } = v.game as any;
  return {
    code: v.code,
    you: v.you,
    phase: v.phase,
    gameId: v.gameId,
    mode: v.mode,
    events: v.events,
    game,
    seats: v.seats.map(({ online: _o, ...s }) => s),
  };
};

it("semua game: deploy di tengah ronde, pemain kembali ke kursi, kartu, dan giliran yang sama", async () => {
  const old = await boot(25701),
    games = Object.keys(SEATS) as GameId[];
  const tables = await Promise.all(games.map((g) => table(25701, g)));
  // Meja yang masih di lobby juga ikut pindah
  const lobby = track(
    await new Client("http://127.0.0.1:25701").create("kartu", {
      pid: pid("lobi"),
      name: "Lobi",
      game: "catur",
    }),
  );
  await until(() => lobby.view, "lobby");
  lobby.room.send("level", "sulit");
  await until(() => lobby.view!.level === "sulit", "tingkat bot");
  await wait(2500); // bot sempat jalan
  const fresh = await boot(25702);
  // Selama dua server hidup bersamaan, mejanya tetap milik yang lama
  await wait(1500);
  expect(await json(25702, `/meja/${tables[0].code}`)).toMatchObject({
    ok: false,
    wait: true,
  });
  expect(await json(25702, "/meja/ZZZZ")).toMatchObject({
    ok: false,
    wait: false,
  });
  expect(tables.every((t) => t.people.every((p) => !p.closed))).toBe(true);

  const stop = Date.now();
  old.p.kill("SIGTERM");
  expect(await old.done).toBe(0);
  await until(
    () => tables.every((t) => t.people.every((p) => p.closed)),
    "semua putus",
  );
  expect(new Set(tables.flatMap((t) => t.people.map((p) => p.closed)))).toEqual(
    new Set([4100]),
  );
  for (const t of tables)
    await until(
      async () => (await json(25702, `/meja/${t.code}`))?.ok,
      `${t.game} muncul lagi`,
    );
  console.log(`${tables.length} meja pindah dalam ${Date.now() - stop} ms`);

  await Promise.all(
    tables.map(async (t) => {
      const before = t.people.map((p) => p.view!),
        back: Seat[] = [];
      // Orang pertama kembali: rondenya menunggu yang kedua
      back.push(await enter(25702, t.code, `${t.game}-a`));
      await until(() => back[0].first, t.game);
      if (before[0].phase === "playing")
        expect(back[0].first!.resuming, t.game).toBe(true);
      await wait(1500);
      expect({ ...core(back[0].view!), seats: 0 }, t.game).toEqual({
        ...core({ ...before[0], seats: before[0].seats }),
        seats: 0,
      });
      back.push(await enter(25702, t.code, `${t.game}-b`));
      await until(() => back[1].first, t.game);
      back.forEach((p, i) => {
        const [x, y] = [core(p.first!), core(before[i])];
        x.seats.forEach((s, k) => {
          s.name = y.seats[k].name;
        }); // nama ikut yang diketik saat kembali
        expect(x, t.game).toEqual(y);
      });
      expect(back[1].first!.resuming).toBe(false);
      // Game yang jalan terus tidak punya waktu giliran
      if (t.game !== "petasan")
        expect(back[1].first!.game!.remainingMs).toBeGreaterThan(0);
      t.people = back;
    }),
  );
  const alive = new Client("http://127.0.0.1:25702");
  const l2 = track(
    await alive.joinById(lobby.view!.code, { pid: pid("lobi"), name: "Lobi" }),
  );
  await until(() => l2.view, "lobby kembali");
  expect(l2.view).toMatchObject({
    phase: "lobby",
    gameId: "catur",
    level: "sulit",
    host: lobby.view!.you,
  });

  // Rondenya benar-benar jalan lagi, bukan cuma tampil
  const uno = tables.find((t) => t.game === "satu")!,
    n = uno.people[0].view!.events.at(-1)!.n;
  // Sekali untuk tiap tampilan baru: server memutus yang mengirim lebih dari 20 pesan sedetik
  const done = new Set<RoomView>();
  await until(() => {
    for (const p of uno.people) {
      const v = p.view!,
        g = v.game!;
      if (g.kind !== "satu" || g.turn !== v.you || done.has(v)) continue;
      done.add(v);
      p.room.send("action", { t: g.drawnId ? "pass" : "draw" }); // kartu yang baru diambil bisa dimainkan: giliran menunggu dilewati
    }
    return uno.people[0].view!.events.at(-1)!.n > n + 2;
  }, "UNO jalan terus");
  expect(fresh.err).toBe("");

  // Server mati mendadak: tidak sempat pamit, tapi mejanya tetap diambil penggantinya
  await wait(1500);
  const ludo = tables.find((t) => t.game === "ludo")!,
    you = ludo.people[0].view!.you;
  fresh.p.kill("SIGKILL");
  await fresh.done;
  const third = await boot(25703);
  await until(
    async () => (await json(25703, `/meja/${ludo.code}`))?.ok,
    "diambil setelah mati mendadak",
    20_000,
  );
  const again = await enter(25703, ludo.code, "ludo-a");
  await until(() => again.view, "ludo");
  expect(again.view).toMatchObject({ you, phase: "playing", resuming: true });
  // Temannya tidak kembali: ronde tidak ditahan selamanya
  await until(
    () => !again.view!.resuming,
    "ronde jalan tanpa menunggu lagi",
    18_000,
  );

  expect(statSync(path.join(dir, "meja.db")).mode & 0o077).toBe(0);
  third.p.kill("SIGTERM");
  await third.done;
}, 120_000);

it("ronde yang tidak cocok dengan versi baru dibatalkan dengan kabar, mejanya tetap ada", async () => {
  const data = mkdtempSync(path.join(dir, "lain-")),
    old = await boot(25711, data),
    t = await table(25711, "ludo");
  old.p.kill("SIGTERM");
  await old.done;
  const db = new DatabaseSync(path.join(data, "meja.db")),
    row = db.prepare("SELECT state FROM meja").get() as { state: string };
  db.prepare("UPDATE meja SET state = ?").run(
    JSON.stringify({ ...JSON.parse(row.state), rev: 99 }),
  );
  db.prepare(
    "INSERT INTO meja (code, owner, state, saved_at) VALUES ('RSAK', '', '{}', ?)",
  ).run(Date.now()); // simpanan rusak
  db.close();
  await boot(25712, data);
  const a = await enter(25712, t.code, "ludo-a"),
    b = await enter(25712, t.code, "ludo-b");
  await until(
    () =>
      a.oops.length &&
      b.oops.length &&
      b.view?.seats.filter((s) => s.online).length === 3,
    "kabar",
  );
  expect(a.oops[0]).toContain("tidak bisa diteruskan");
  expect(b.view).toMatchObject({ phase: "lobby", gameId: "ludo", game: null });
  expect(b.view!.seats.map((s) => s.id)).toEqual(
    t.people[0].view!.seats.map((s) => s.id),
  );
  a.room.send("start");
  await until(() => b.view!.phase === "playing", "ronde baru");
  await until(
    async () => (await json(25712, "/meja/RSAK")).wait === false,
    "simpanan rusak dibuang",
  );
  // Semua pamit: simpanannya ikut hilang
  await Promise.all([a.room.leave(), b.room.leave()]);
  await until(async () => {
    const x = await json(25712, `/meja/${t.code}`);
    return !x.ok && !x.wait;
  }, "meja bubar");
}, 60_000);

it("tanpa tempat menyimpan, server jalan seperti biasa", async () => {
  const s = await boot(25721, "/dev/null/tidak-bisa"),
    t = await table(25721, "xox");
  expect(await json(25721, "/health")).toEqual({
    ok: true,
    simpan: "tidak",
    koleksi: false,
  });
  expect(t.people[0].view!.phase).toBe("playing");
  s.p.kill("SIGTERM");
  expect(await s.done).toBe(0);
}, 60_000);
