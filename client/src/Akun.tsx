// Masuk, daftar, lupa sandi, dan ganti sandi. Tamu tetap bisa main semuanya; akun cuma membuat koleksinya ikut ke mana-mana.
import { useEffect, useState, type FormEvent } from "react";
import type { Koleksi as Data } from "../../server/src/kosmetik-data";
import {
  changePass,
  login,
  logout,
  refresh,
  register,
  rescue,
  useKoleksi,
} from "./koleksi";
import { Modal } from "./Modal";
import { savedName } from "./net";

type Step = "masuk" | "daftar" | "lupa" | "ganti";
const TITLE: Record<Step, string> = {
  masuk: "Masuk",
  daftar: "Buat akun",
  lupa: "Lupa sandi",
  ganti: "Ganti sandi",
};
const full = (k: Data | null) =>
  !!k && (k.points > 0 || k.dust > 0 || k.items.length > 0);
const dashed = (kode: string) => kode.match(/.{4}/g)!.join("-");

/** Kode yang baru dibuat. Cuma ini jalan kembali kalau sandinya lupa, jadi ditunjukkan sekali secara khusus */
function Kode({ kode, onClose }: { kode: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="akun">
      <h2>Simpan kode pemulihan ini</h2>
      <p>
        Kalau lupa sandi, akunmu cuma bisa dibuka lagi dengan kode ini. Jangan
        bagikan ke siapa pun.
      </p>
      <p className="ks-kode">{dashed(kode)}</p>
      <div className="choices">
        {navigator.clipboard && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              navigator.clipboard.writeText(dashed(kode)).then(
                () => setCopied(true),
                () => {},
              );
            }}
          >
            {copied ? "Tersalin" : "Salin"}
          </button>
        )}
        <button type="button" className="btn primary" onClick={onClose}>
          Sudah kusimpan
        </button>
      </div>
    </div>
  );
}

export function Akun({
  start = "masuk",
  onClose,
}: {
  start?: "masuk" | "daftar";
  onClose: () => void;
}) {
  const k = useKoleksi(),
    user = k?.akun ?? null;
  const [step, setStep] = useState<Step>(start),
    [nama, setNama] = useState(() => user ?? savedName().replace(/\W/g, "")),
    [sandi, setSandi] = useState(""),
    [baru, setBaru] = useState(""),
    [kode, setKode] = useState("");
  const [see, setSee] = useState(false),
    [gabung, setGabung] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [got, setGot] = useState("");
  const to = (s: Step) => {
    setStep(s);
    setError("");
    setSandi("");
    setBaru("");
  };
  const run = (f: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    f()
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (step === "masuk") {
        await login(nama, sandi, gabung);
        onClose();
      } else if (step === "daftar") {
        const x = await register(nama, sandi);
        setGot(x.kode);
      } else if (step === "lupa")
        setGot((await rescue(kode, baru, gabung)).kode);
      else setGot((await changePass(sandi, baru)).kode);
    });
  };
  const pass = (
    id: string,
    label: string,
    value: string,
    set: (x: string) => void,
    fresh: boolean,
  ) => (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={see ? "text" : "password"}
        value={value}
        maxLength={72}
        required
        minLength={fresh ? 8 : undefined}
        autoComplete={fresh ? "new-password" : "current-password"}
        autoCapitalize="none"
        spellCheck={false}
        onChange={(e) => set(e.target.value)}
      />
      {fresh && <small className="muted">Minimal 8 karakter.</small>}
    </>
  );
  const inside = user && step !== "ganti" && !got && !busy;
  return (
    <Modal
      label={got ? "Kode pemulihan" : inside ? "Akun" : TITLE[step]}
      className="ask"
      onClose={onClose}
    >
      {got ? (
        <Kode kode={got} onClose={onClose} />
      ) : inside ? (
        <div className="akun">
          <h2>{user}</h2>
          <p>
            Kamu sudah masuk. Poin dan koleksimu ikut ke HP atau laptop mana pun
            yang masuk dengan akun ini.
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="choices">
            <button
              type="button"
              className="btn"
              onClick={() => run(() => logout().then(onClose))}
            >
              Keluar
            </button>
            <button type="button" className="btn primary" onClick={onClose}>
              Tutup
            </button>
          </div>
          <button type="button" className="link" onClick={() => to("ganti")}>
            Ganti sandi
          </button>
        </div>
      ) : (
        <form className="akun" onSubmit={submit}>
          {step === "masuk" || step === "daftar" ? (
            <div
              className="sides"
              role="group"
              aria-label="Masuk atau buat akun"
            >
              {(["masuk", "daftar"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={step === s}
                  onClick={() => to(s)}
                >
                  {TITLE[s]}
                </button>
              ))}
            </div>
          ) : (
            <h2>{TITLE[step]}</h2>
          )}
          {step === "daftar" && (
            <p>
              {full(k)
                ? "Poin dan koleksimu sekarang langsung masuk ke akun ini."
                : "Poin dan koleksimu tersimpan di akun, jadi bisa dibuka di HP mana pun."}{" "}
              Tidak perlu email.
            </p>
          )}
          {step === "lupa" && (
            <p>
              Masukkan kode pemulihan yang kamu simpan waktu daftar. Setelah ini
              kodenya diganti yang baru.
            </p>
          )}
          {step === "ganti" && (
            <p>HP dan laptop lain yang memakai akun ini akan keluar.</p>
          )}
          {(step === "masuk" || step === "daftar") && (
            <>
              <label htmlFor="ak-nama">Nama akun</label>
              <input
                id="ak-nama"
                value={nama}
                maxLength={14}
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setNama(e.target.value.replace(/\W/g, ""))}
              />
              {step === "daftar" && (
                <small className="muted">
                  3 sampai 14 huruf, angka, atau garis bawah.
                </small>
              )}
            </>
          )}
          {step === "lupa" && (
            <>
              <label htmlFor="ak-kode">Kode pemulihan</label>
              <input
                id="ak-kode"
                value={kode}
                maxLength={16}
                required
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="XXXX-XXXX-XXXX"
                onChange={(e) => setKode(e.target.value.toUpperCase())}
              />
            </>
          )}
          {step === "ganti" && (
            <input
              type="text"
              autoComplete="username"
              value={user ?? ""}
              readOnly
              hidden
            />
          )}
          {step !== "lupa" &&
            pass(
              "ak-sandi",
              step === "ganti" ? "Sandi sekarang" : "Sandi",
              sandi,
              setSandi,
              step === "daftar",
            )}
          {(step === "lupa" || step === "ganti") &&
            pass("ak-baru", "Sandi baru", baru, setBaru, true)}
          <label className="akun-cek">
            <input
              type="checkbox"
              checked={see}
              onChange={(e) => setSee(e.target.checked)}
            />
            Lihat sandi
          </label>
          {(step === "masuk" || step === "lupa") && !user && full(k) && (
            <label className="akun-cek">
              <input
                type="checkbox"
                checked={gabung}
                onChange={(e) => setGabung(e.target.checked)}
              />
              <span>
                Gabungkan koleksi tamu di HP ini ({k!.points} poin,{" "}
                {k!.items.length} item) ke akun. Matikan kalau ini HP orang
                lain.
              </span>
            </label>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="choices">
            <button
              type="button"
              className="btn"
              onClick={() =>
                step === "lupa"
                  ? to("masuk")
                  : step === "ganti"
                    ? to("masuk")
                    : onClose()
              }
            >
              {step === "lupa" || step === "ganti" ? "Kembali" : "Batal"}
            </button>
            <button className="btn primary" disabled={busy}>
              {busy
                ? "Sebentar…"
                : step === "daftar"
                  ? "Daftar"
                  : step === "masuk"
                    ? "Masuk"
                    : "Simpan sandi"}
            </button>
          </div>
          {step === "masuk" && (
            <button type="button" className="link" onClick={() => to("lupa")}>
              Lupa sandi?
            </button>
          )}
        </form>
      )}
    </Modal>
  );
}

/** Tombol di halaman depan. Seperti koleksi, baru muncul kalau server memang menyimpannya */
export function AkunDoor() {
  const k = useKoleksi(),
    [open, setOpen] = useState(false);
  useEffect(() => {
    refresh().catch(() => {
      /* tanpa internet, atau belum dinyalakan */
    });
  }, []);
  if (!k) return null;
  return (
    <>
      <button type="button" className="akun-door" onClick={() => setOpen(true)}>
        {k.akun ? `Akun ${k.akun}` : "Tamu · Masuk / daftar"}
      </button>
      {open && <Akun onClose={() => setOpen(false)} />}
    </>
  );
}

/** Ajakan di halaman koleksi untuk yang masih tamu */
export function AkunNudge() {
  const [open, setOpen] = useState<"masuk" | "daftar" | null>(null);
  return (
    <section className="ks-tamu">
      <p>
        <b>Kamu main sebagai tamu.</b> Koleksimu cuma ada di browser ini. Buat
        akun supaya tidak hilang dan bisa dibuka di HP lain.
      </p>
      <div>
        <button type="button" className="btn" onClick={() => setOpen("masuk")}>
          Masuk
        </button>
        <button
          type="button"
          className="btn primary"
          onClick={() => setOpen("daftar")}
        >
          Buat akun
        </button>
      </div>
      {open && <Akun start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

/** Di HP: siapa kamu, di pojok kanan atas. Nama di meja dan akunnya diatur dari sini */
export function ProfilDoor({
  name,
  onName,
}: {
  name: string;
  onName: (name: string) => void;
}) {
  const k = useKoleksi(),
    [open, setOpen] = useState<"profil" | "masuk" | "daftar" | null>(null),
    [draft, setDraft] = useState("");
  const shown = name.trim(),
    akun = k?.akun;
  return (
    <>
      <button
        type="button"
        className="me phone-only"
        aria-label={`Profil ${shown || "tamu"}`}
        onClick={() => {
          setDraft(shown);
          setOpen("profil");
        }}
      >
        <span className="me-face" aria-hidden="true">
          {shown ? [...shown][0].toUpperCase() : "?"}
        </span>
        <span className="me-text">
          <b>{shown || "Isi nama"}</b>
          {k && <small>{akun ? "Akun" : "Tamu"}</small>}
        </span>
      </button>
      {open === "profil" && (
        <Modal label="Profil" className="ask" onClose={() => setOpen(null)}>
          <form
            className="akun"
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim()) {
                onName(draft.trim());
                setOpen(null);
              }
            }}
          >
            <h2>Profil</h2>
            <label htmlFor="me-nama">Nama kamu di meja</label>
            <input
              id="me-nama"
              value={draft}
              maxLength={14}
              autoComplete="nickname"
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="choices">
              <button
                type="button"
                className="btn"
                onClick={() => setOpen(null)}
              >
                Batal
              </button>
              <button className="btn primary" disabled={!draft.trim()}>
                Simpan
              </button>
            </div>
          </form>
          {k && (
            <div className="me-akun">
              <p>
                {akun ? (
                  <>
                    Masuk sebagai <b>{akun}</b>. Poin dan koleksimu tersimpan di
                    akun ini.
                  </>
                ) : (
                  <>
                    <b>Kamu masih tamu.</b> Buat akun supaya poin dan koleksimu
                    tidak hilang.
                  </>
                )}
              </p>
              <div className="choices">
                {akun ? (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setOpen("masuk")}
                  >
                    Atur akun
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setOpen("masuk")}
                    >
                      Masuk
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setOpen("daftar")}
                    >
                      Buat akun
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}
      {(open === "masuk" || open === "daftar") && (
        <Akun start={open} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
