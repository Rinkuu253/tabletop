// POST /koleksi: melihat koleksi, buka peti, tukar serpihan, ganti yang dipakai, dan pindah browser.
// Isinya JSON tapi dikirim sebagai text/plain, supaya client di domain lain tidak perlu izin CORS dulu.
import type { Request, Response } from "express";
import type { Dompet } from "./dompet.js";
import { RuleError } from "./game.js";

const text = (x: unknown) => (typeof x === "string" ? x.slice(0, 80) : "");

export const koleksi = (dompet: Dompet | null) => (req: Request, res: Response) => {
  res.set({ "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" });
  let m: any;
  try { m = JSON.parse(req.body); } catch { m = null; }
  const device = text(m?.device);
  if (!/^[\w-]{16,64}$/.test(device)) { res.status(400).json({ error: "Identitas pemain tidak valid" }); return; }
  if (!dompet) { res.status(503).json({ error: "Koleksi sedang tidak bisa dibuka" }); return; }
  try {
    switch (m.do) {
      case "lihat": res.json({ koleksi: dompet.look(device) }); return;
      case "buka": res.json(dompet.open(device)); return;
      case "tukar": res.json({ koleksi: dompet.craft(device, text(m.item)) }); return;
      case "pakai": res.json({ koleksi: dompet.wear(device, text(m.slot), m.item === null ? null : text(m.item)) }); return;
      case "kode": res.json({ kode: dompet.code(device) }); return;
      case "sambung": res.json({ koleksi: dompet.link(device, text(m.kode)) }); return;
      default: res.status(400).json({ error: "Pesan tidak dikenal" });
    }
  } catch (e) {
    if (e instanceof RuleError) { res.status(409).json({ error: e.message }); return; }
    console.error("Koleksi:", e);
    res.status(500).json({ error: "Ada error di server" });
  }
};
