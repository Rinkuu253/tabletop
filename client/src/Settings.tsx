import { useState, useSyncExternalStore } from "react";
import { buzzer } from "./awake";
import { Modal } from "./Modal";
import { CHOICES, fpsChoice } from "./pace";
import { autoRoll } from "./RollButton";
import { play, sound, volume } from "./sound";
import { stillness } from "./still";
import { setTheme, useTheme } from "./theme";
import { forgetTips } from "./Tips";

const ABOUT: Record<string, string> = {
  auto: "30 fps, khusus Mini Soccer 45.",
  30: "Paling hemat baterai.",
  45: "Tengah-tengah.",
  60: "Paling halus, tapi HP lebih cepat panas.",
};

function Volume({
  label,
  dial,
  onMove,
}: {
  label: string;
  dial: (typeof volume)["music"];
  onMove?: () => void;
}) {
  const v = useSyncExternalStore(dial.watch, dial.get);
  return (
    <label>
      <span>{label}</span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={v}
        aria-valuetext={`${v} persen`}
        onChange={(e) => {
          dial.set(Number(e.target.value));
          onMove?.();
        }}
      />
      <output>{v}</output>
    </label>
  );
}

/** Tombol roda gigi: pengaturan tampilan untuk perangkat ini */
export function Settings() {
  const [open, setOpen] = useState(false);
  const fps = useSyncExternalStore(fpsChoice.watch, fpsChoice.get),
    loud = useSyncExternalStore(sound.watch, sound.get),
    theme = useTheme(),
    rolls = useSyncExternalStore(autoRoll.watch, autoRoll.get),
    quiet = useSyncExternalStore(stillness.watch, stillness.get),
    buzz = useSyncExternalStore(buzzer.watch, buzzer.get);
  const [reset, setReset] = useState(false);
  return (
    <>
      <button
        type="button"
        className="theme"
        aria-label="Pengaturan"
        title="Pengaturan"
        onClick={() => {
          setReset(false);
          setOpen(true);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h9M17.500 7H20M4 17h2.500M11 17h9" />
          <circle cx="15.200" cy="7" r="2.300" />
          <circle cx="8.800" cy="17" r="2.300" />
        </svg>
      </button>
      {open && (
        <Modal
          label="Pengaturan"
          onClose={() => setOpen(false)}
          className="prefs"
        >
          <h2>Pengaturan</h2>
          <fieldset className="modes">
            <legend>Suara</legend>
            <div className="chips">
              {[true, false].map((x) => (
                <label key={String(x)} className={loud === x ? "on" : ""}>
                  <input
                    type="radio"
                    name="sound"
                    checked={loud === x}
                    onChange={() => sound.set(x)}
                  />
                  {x ? "Nyala" : "Mati"}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="volumes" disabled={!loud}>
            <legend>Volume</legend>
            <Volume label="Musik" dial={volume.music} />
            <Volume
              label="Efek suara"
              dial={volume.effects}
              onMove={() => play("step")}
            />
          </fieldset>
          {buzzer.can() && (
            <fieldset className="modes">
              <legend>Getar saat giliranmu</legend>
              <div className="chips">
                {[true, false].map((x) => (
                  <label key={String(x)} className={buzz === x ? "on" : ""}>
                    <input
                      type="radio"
                      name="buzz"
                      checked={buzz === x}
                      onChange={() => buzzer.set(x)}
                    />
                    {x ? "Nyala" : "Mati"}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset className="modes">
            <legend>Tema</legend>
            <div className="chips">
              {(["light", "dark"] as const).map((x) => (
                <label key={x} className={theme === x ? "on" : ""}>
                  <input
                    type="radio"
                    name="look"
                    checked={theme === x}
                    onChange={() => setTheme(x)}
                  />
                  {x === "light" ? "Terang" : "Gelap"}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="modes">
            <legend>Gerakan latar</legend>
            <div className="chips">
              {[false, true].map((x) => (
                <label key={String(x)} className={quiet === x ? "on" : ""}>
                  <input
                    type="radio"
                    name="still"
                    checked={quiet === x}
                    onChange={() => stillness.set(x)}
                  />
                  {x ? "Diam" : "Bergerak"}
                </label>
              ))}
            </div>
            <p>
              Hujan, salju, ombak, dan awan di Jalur Rempah. Pilih Diam kalau
              bikin pusing.
            </p>
          </fieldset>
          <fieldset className="modes">
            <legend>Lempar dadu</legend>
            <div className="chips">
              {[false, true].map((x) => (
                <label key={String(x)} className={rolls === x ? "on" : ""}>
                  <input
                    type="radio"
                    name="dice"
                    checked={rolls === x}
                    onChange={() => autoRoll.set(x)}
                  />
                  {x ? "Otomatis" : "Tekan sendiri"}
                </label>
              ))}
            </div>
            <p>
              {rolls
                ? "Dadunya terlempar sendiri sebentar setelah giliranmu mulai. Membuka Tukar atau kartu menundanya."
                : "Untuk Monopoly, Jalur Rempah, Ludo, dan Ular Tangga."}
            </p>
          </fieldset>
          <fieldset className="modes">
            <legend>Batas fps</legend>
            <div className="chips">
              {[null, ...CHOICES].map((n) => (
                <label key={String(n)} className={fps === n ? "on" : ""}>
                  <input
                    type="radio"
                    name="fps"
                    checked={fps === n}
                    onChange={() => fpsChoice.set(n)}
                  />
                  {n ?? "Otomatis"}
                </label>
              ))}
            </div>
            <p>{ABOUT[String(fps ?? "auto")]}</p>
          </fieldset>
          <button
            className="link tips-again"
            disabled={reset}
            onClick={() => {
              forgetTips();
              setReset(true);
            }}
          >
            {reset
              ? "Tips Monopoly muncul lagi di ronde berikutnya"
              : "Ulangi tips pertama Monopoly"}
          </button>
          <p className="muted">
            Semua pengaturan ini cuma berlaku di perangkat ini. Batas fps untuk
            game bermeja 3D.
          </p>
          <button className="btn" onClick={() => setOpen(false)}>
            Tutup
          </button>
        </Modal>
      )}
    </>
  );
}
