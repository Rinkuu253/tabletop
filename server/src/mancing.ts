// POST /mancing: semua aksi di kolam. Isinya JSON tapi dikirim sebagai text/plain, seperti /koleksi.
import type { Request, Response } from "express";
import { ipFrom, type Admit } from "./batas.js";
import { RuleError } from "./game.js";
import type { Kolam } from "./kolam.js";

const text = (x: unknown) => (typeof x === "string" ? x.slice(0, 64) : "");

export const mancing =
  (kolam: Kolam | null, admit?: Admit) => (req: Request, res: Response) => {
    res.set({
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    });
    let m: any;
    try {
      m = JSON.parse(req.body);
    } catch {
      m = null;
    }
    const device = text(m?.device);
    if (!/^[\w-]{16,64}$/.test(device)) {
      res.status(400).json({ error: "Identitas pemain tidak valid" });
      return;
    }
    if (!kolam) {
      res.status(503).json({ error: "Kolamnya sedang tutup" });
      return;
    }
    const after = <T>(x: T) => ({ ...x, kolam: kolam.look(device) });
    try {
      // Selain melihat, semua aksi bisa membuat baris pemain baru di database
      if (m.do !== "lihat" && m.do !== "peringkat")
        admit?.(
          ipFrom((name) => req.get(name), req.socket.remoteAddress),
          device,
        );
      switch (m.do) {
        case "lihat":
          res.json({ kolam: kolam.look(device) });
          return;
        case "lempar":
          res.json(kolam.cast(device, text(m.spot)));
          return;
        case "angkat":
          res.json(after({ catch: kolam.reel(device, m.won === true) }));
          return;
        case "afk":
          res.json({ kolam: kolam.afkStart(device, text(m.spot)) });
          return;
        case "selesai":
          res.json(after({ haul: kolam.afkStop(device) }));
          return;
        case "gacha":
          res.json(after({ pulls: kolam.gacha(device, m.ten === true) }));
          return;
        case "naik":
          res.json({ kolam: kolam.upgrade(device, text(m.rod)) });
          return;
        case "pakai":
          res.json({ kolam: kolam.wear(device, text(m.rod)) });
          return;
        case "peringkat":
          res.json({ board: kolam.board(m.week === true) });
          return;
        default:
          res.status(400).json({ error: "Pesan tidak dikenal" });
      }
    } catch (e) {
      if (e instanceof RuleError) {
        res.status(409).json({ error: e.message });
        return;
      }
      console.error("Mancing:", e);
      res.status(500).json({ error: "Ada error di server" });
    }
  };
