// POST /koleksi: progres quest tutorial, melihat koleksi, buka peti, tukar serpihan, ganti yang dipakai, pindah browser, dan akun.
// Isinya JSON tapi dikirim sebagai text/plain, supaya client di domain lain tidak perlu izin CORS dulu.
import type { Request, Response } from "express";
import { Akun, type Isian } from "./akun.js";
import { ipFrom, type Admit } from "./batas.js";
import type { Dompet } from "./dompet.js";
import { RuleError } from "./game.js";

const text = (x: unknown) => (typeof x === "string" ? x.slice(0, 80) : "");
const ipOf = (req: Request) =>
  ipFrom((name) => req.get(name), req.socket.remoteAddress);
/** Aksi yang bisa membuat baris pemain baru di database */
const CREATES = ["buka", "tukar", "pakai", "kode"];

export const koleksi = (dompet: Dompet | null, admit?: Admit) => {
  const akun = dompet && new Akun(dompet);
  return async (req: Request, res: Response) => {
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
    if (!dompet || !akun) {
      res.status(503).json({ error: "Koleksi sedang tidak bisa dibuka" });
      return;
    }
    const isian: Isian = {
      nama: text(m.nama).trim(),
      sandi: text(m.sandi),
      baru: text(m.baru),
      kode: text(m.kode),
      gabung: m.gabung !== false,
    };
    try {
      if (CREATES.includes(m.do)) admit?.(ipOf(req), device);
      switch (m.do) {
        case "lihat":
          res.json({ koleksi: dompet.look(device) });
          return;
        case "belajar":
          res.json({ selesai: dompet.quests(device) });
          return;
        case "lulus":
          res.json({ selesai: dompet.passQuest(device, text(m.quest)) });
          return;
        case "buka":
          res.json(dompet.open(device));
          return;
        case "tukar":
          res.json({ koleksi: dompet.craft(device, text(m.item)) });
          return;
        case "pakai":
          res.json({
            koleksi: dompet.wear(
              device,
              text(m.slot),
              m.item === null ? null : text(m.item),
            ),
          });
          return;
        case "kode":
          // Kode ini juga bisa mereset sandi. Akun cuma melihatnya saat daftar atau ganti sandi,
          // supaya browser yang masih masuk tidak bisa dipakai mengambil alih akunnya
          if (dompet.look(device).akun)
            throw new RuleError(
              "Kode pemulihan akun cuma muncul saat daftar atau ganti sandi",
            );
          res.json({ kode: dompet.code(device) });
          return;
        case "sambung":
          res.json({ koleksi: dompet.link(device, isian.kode) });
          return;
        case "daftar":
        case "masuk":
        case "ganti":
        case "lupa":
          res.json(
            await akun[m.do as "daftar" | "masuk" | "ganti" | "lupa"](
              ipOf(req),
              device,
              isian,
            ),
          );
          return;
        case "keluar":
          res.json({ koleksi: dompet.leave(device) });
          return;
        default:
          res.status(400).json({ error: "Pesan tidak dikenal" });
      }
    } catch (e) {
      if (e instanceof RuleError) {
        res.status(409).json({ error: e.message });
        return;
      }
      console.error("Koleksi:", e);
      res.status(500).json({ error: "Ada error di server" });
    }
  };
};
