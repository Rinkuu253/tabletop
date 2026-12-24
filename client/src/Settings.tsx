import { useState, useSyncExternalStore } from "react";
import { Modal } from "./Modal";
import { CHOICES, fpsChoice } from "./pace";

const ABOUT: Record<string, string> = {
  auto: "30 fps, khusus Mini Soccer 45.", 30: "Paling hemat baterai.", 45: "Tengah-tengah.", 60: "Paling halus, tapi HP lebih cepat panas.",
};

/** Tombol roda gigi: pengaturan tampilan untuk perangkat ini */
export function Settings() {
  const [open, setOpen] = useState(false);
  const fps = useSyncExternalStore(fpsChoice.watch, fpsChoice.get);
  return (
    <>
      <button type="button" className="theme" aria-label="Pengaturan tampilan" title="Pengaturan tampilan" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17.500 7H20M4 17h2.500M11 17h9" /><circle cx="15.200" cy="7" r="2.300" /><circle cx="8.800" cy="17" r="2.300" /></svg>
      </button>
      {open && (
        <Modal label="Pengaturan tampilan" onClose={() => setOpen(false)} className="prefs">
          <h2>Tampilan</h2>
          <fieldset className="modes">
            <legend>Batas fps</legend>
            <div className="chips">
              {[null, ...CHOICES].map((n) => (
                <label key={String(n)} className={fps === n ? "on" : ""}><input type="radio" name="fps" checked={fps === n} onChange={() => fpsChoice.set(n)} />{n ?? "Otomatis"}</label>
              ))}
            </div>
            <p>{ABOUT[String(fps ?? "auto")]}</p>
          </fieldset>
          <p className="muted">Berlaku untuk gerakan 3D di Mahjong, Ludo, Congklak, dan Mini Soccer, cuma di perangkat ini. Teman semeja boleh pakai angka lain; posisi bola tetap sama.</p>
          <button className="btn" onClick={() => setOpen(false)}>Tutup</button>
        </Modal>
      )}
    </>
  );
}
