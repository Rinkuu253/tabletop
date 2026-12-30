import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import express from "express";
import { matchMaker, Server, ServerError } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { guardMatchmaking, ipFrom, Misses, newcomers } from "./batas.js";
import { CardRoom, useDompet, useStore } from "./CardRoom.js";
import { koleksi } from "./koleksi.js";
import { mancing } from "./mancing.js";
import { Store } from "./store.js";

const port = Number(process.env.PORT ?? 2567);
const clientDir = path.resolve(import.meta.dirname, "../../client/dist");

const store = await Store.open(process.env.DATA_DIR);
useStore(store);
// Tanpa volume, koleksi semua orang hilang tiap deploy. Jadi fiturnya baru menyala setelah volumenya terpasang; KOSMETIK=1 memaksanya untuk mencoba di komputer sendiri
const dompet =
  store && (store.kind === "volume" || process.env.KOSMETIK === "1")
    ? store.dompet
    : null;
useDompet(dompet);
const admit = dompet ? newcomers(dompet) : undefined;
const misses = new Misses();
guardMatchmaking(
  matchMaker.controller,
  misses,
  (message) => new ServerError(429, message),
);
/** Nama file utama halaman; browser yang kembali setelah deploy membandingkannya dengan miliknya */
const web = existsSync(clientDir)
  ? (/\/assets\/index-[\w-]+\.js/.exec(
      readFileSync(path.join(clientDir, "index.html"), "utf8"),
    )?.[0] ?? null)
  : null;

const server = new Server({
  greet: false,
  // Ping rutin menjaga koneksi tidak dianggap idle oleh Cloudflare
  transport: new WebSocketTransport({
    pingInterval: 10_000,
    pingMaxRetries: 3,
    maxPayload: 4 * 1024,
  }),
  express: (app) => {
    app.disable("x-powered-by");
    app.get("/health", (_req, res) => {
      res.json({ ok: true, simpan: store?.kind ?? "tidak", koleksi: !!dompet });
    });
    // Dipakai halaman undangan dan tombol "Kembali ke meja"; client bisa ada di domain lain
    app.get("/meja/:code", (req, res) => {
      res.set({
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      });
      const ip = ipFrom((name) => req.get(name), req.socket.remoteAddress);
      if (misses.full(ip)) {
        res.status(429).json({ error: "Terlalu banyak percobaan" });
        return;
      }
      const room = matchMaker.getLocalRoomById(req.params.code) as
        CardRoom | undefined;
      // Ada simpanannya tapi belum di server ini: sedang pindah, coba lagi sebentar
      const wait = !room && !!store?.has(req.params.code);
      if (!room && !wait) misses.add(ip, req.params.code);
      res.json({ ok: !!room, table: room?.peek() ?? null, web, wait });
    });
    app.post(
      "/koleksi",
      express.text({ limit: "1kb" }),
      koleksi(dompet, admit),
    );
    app.post(
      "/mancing",
      express.text({ limit: "1kb" }),
      mancing(dompet && store!.kolam, admit),
    );
    if (!existsSync(clientDir)) return;
    app.use(
      "/assets",
      express.static(path.join(clientDir, "assets"), {
        immutable: true,
        maxAge: "1y",
      }),
    );
    // Saat deploy, container lama bisa kebagian permintaan file baru. Tanpa no-store, Cloudflare menyimpan 404-nya berjam-jam dan situs jadi kosong
    app.use("/assets", (_req, res) => {
      res.set("Cache-Control", "no-store").sendStatus(404);
    });
    // no-store: Cloudflare menambah umur simpan 4 jam ke file .js, sedangkan yang ini harus selalu versi terbaru
    app.get("/sw.js", (_req, res) => {
      res
        .set("Cache-Control", "no-store")
        .sendFile(path.join(clientDir, "sw.js"), { cacheControl: false });
    });
    app.use(express.static(clientDir, { maxAge: 0 }));
    app.get(
      [
        "/r/:code",
        "/sendiri",
        "/sendiri/:id",
        "/berdua",
        "/berdua/:id",
        "/belajar",
        "/belajar/:id",
        "/latihan",
        "/rempah-learning",
        "/mancing",
      ],
      (_req, res) => {
        res.sendFile(path.join(clientDir, "index.html"));
      },
    );
  },
});

server.define("kartu", CardRoom);
server.onBeforeShutdown(async () => store?.release());
await server.listen(port, "0.0.0.0");
store?.run(CardRoom.restore);
console.log(
  `Meja jalan di port ${port}, disimpan di: ${store?.kind ?? "memori saja"}`,
);
