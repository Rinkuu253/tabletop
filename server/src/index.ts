import { existsSync } from "node:fs";
import path from "node:path";
import express from "express";
import { matchMaker, Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { CardRoom } from "./CardRoom.js";

const port = Number(process.env.PORT ?? 2567);
const clientDir = path.resolve(import.meta.dirname, "../../client/dist");

const server = new Server({
  greet: false,
  // Ping rutin menjaga koneksi tidak dianggap idle oleh Cloudflare
  transport: new WebSocketTransport({ pingInterval: 10_000, pingMaxRetries: 3, maxPayload: 4 * 1024 }),
  express: (app) => {
    app.disable("x-powered-by");
    app.get("/health", (_req, res) => { res.json({ ok: true }); });
    // Dipakai halaman undangan dan tombol "Kembali ke meja"; client bisa ada di domain lain
    app.get("/meja/:code", (req, res) => {
      const room = matchMaker.getLocalRoomById(req.params.code) as CardRoom | undefined;
      res.set({ "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" }).json({ ok: !!room, table: room?.peek() ?? null });
    });
    if (!existsSync(clientDir)) return;
    app.use("/assets", express.static(path.join(clientDir, "assets"), { immutable: true, maxAge: "1y" }));
    // Saat deploy, container lama bisa kebagian permintaan file baru. Tanpa no-store, Cloudflare menyimpan 404-nya berjam-jam dan situs jadi kosong
    app.use("/assets", (_req, res) => { res.set("Cache-Control", "no-store").sendStatus(404); });
    // no-store: Cloudflare menambah umur simpan 4 jam ke file .js, sedangkan yang ini harus selalu versi terbaru
    app.get("/sw.js", (_req, res) => { res.set("Cache-Control", "no-store").sendFile(path.join(clientDir, "sw.js"), { cacheControl: false }); });
    app.use(express.static(clientDir, { maxAge: 0 }));
    app.get(["/r/:code", "/sendiri", "/sendiri/:id"], (_req, res) => { res.sendFile(path.join(clientDir, "index.html")); });
  },
});

server.define("kartu", CardRoom);
await server.listen(port, "0.0.0.0");
console.log(`Meja jalan di port ${port}`);
