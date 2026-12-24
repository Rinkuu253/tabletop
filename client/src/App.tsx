import { useEffect, useRef, useState } from "react";
import type { RoomView } from "../../server/src/protocol";
import { GamePicker } from "./GamePicker";
import { Kick, Kicked } from "./Kick";
import { Modal } from "./Modal";
import { codeFromUrl, create, join, lastTable, leave, oops, saveName, savedName, send, useNet } from "./net";
import { useNotices } from "./notices";
import { StickerButton, Stickers } from "./Stickers";
import { Table } from "./Table";
import { Settings } from "./Settings";
import { ThemeToggle } from "./theme";

export function App() {
  const net = useNet();
  const notice = useNotices(net.view);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!net.oops) return;
    setToast(net.oops.msg);
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [net.oops]);

  return (
    <>
      {!net.view ? <Home /> : net.view.phase === "lobby" ? <Lobby view={net.view} /> : <Table view={net.view} />}
      {net.view && <Stickers view={net.view} />}
      {net.status === "reconnecting" && <div className="banner" role="status">Koneksi putus, menyambung lagi…</div>}
      <div className="notices" role="status">{notice && !toast && <div className="toast">{notice}</div>}</div>
      {toast && <div className="toast" role="alert">{toast}</div>}
    </>
  );
}

function Home() {
  const net = useNet();
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState(codeFromUrl);
  const invited = !!codeFromUrl();
  const busy = net.status === "connecting";
  const [back, setBack] = useState<string | null>(null);
  useEffect(() => {
    if (invited) return;
    let on = true;
    void lastTable().then((c) => { if (on) setBack(c); });
    return () => { on = false; };
  }, [invited, net.error]);

  const go = (fn: () => void) => {
    if (!name.trim()) { oops("Isi nama dulu"); document.getElementById("name")?.focus(); return; }
    saveName(name.trim());
    fn();
  };
  const joining = code.length === 4;

  return (
    <main className="home">
      <div className="corner-end"><ThemeToggle /></div>
      <a className="lockup" href="https://satuinti.my.id" target="_blank" rel="noopener"><img src="/logo.png" alt="" width="52" height="52" /><span>SATU <b>INTI</b></span></a>
      <h1>Meja</h1>
      <p className="lead">{invited ? `Kamu diajak main di meja ${codeFromUrl()}.` : "Main game meja bareng, langsung dari browser."}</p>
      {net.error && <p className="error" role="alert">{net.error}</p>}
      {back && <button className="btn primary" disabled={busy} onClick={() => go(() => join(name, back))}>Kembali ke meja {back}</button>}
      <form onSubmit={(e) => { e.preventDefault(); go(() => (joining ? join(name, code) : create(name))); }}>
        <label htmlFor="name">Nama kamu</label>
        <input id="name" value={name} maxLength={14} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
        <label htmlFor="code">Kode meja</label>
        <input id="code" className="code-input" value={code} maxLength={4} placeholder="ABCD" autoCapitalize="characters" autoComplete="off" spellCheck={false}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
        <button className="btn primary" disabled={busy || !joining}>{busy ? "Menyambung…" : "Masuk ke meja"}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => go(() => create(name))}>Buat meja baru</button>
      </form>
    </main>
  );
}

const linkOf = (code: string) => `${location.origin}/r/${code}`;

/** false = clipboard tidak bisa dipakai, tampilkan link untuk disalin sendiri */
async function share(code: string): Promise<boolean> {
  const url = linkOf(code);
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "Main yuk", url });
    else { await navigator.clipboard.writeText(url); oops("Link meja disalin"); }
    return true;
  } catch (e) {
    return (e as Error).name === "AbortError"; // batal berbagi bukan kegagalan
  }
}

function LinkModal({ code, onClose }: { code: string; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.select(); }, []);
  const copy = () => {
    input.current?.select();
    // Cara lama ini masih jalan saat clipboard API diblokir, misalnya di browser dalam aplikasi chat
    if (document.execCommand("copy")) { onClose(); oops("Link meja disalin"); }
  };
  return (
    <Modal label="Bagikan link" onClose={onClose} className="ask">
      <h2>Bagikan link</h2>
      <p>Kirim link ini ke teman, atau sebutkan kode <b>{code}</b>.</p>
      <input ref={input} readOnly aria-label="Link meja" value={linkOf(code)} onFocus={(e) => e.target.select()} />
      <div className="choices">
        <button className="btn" onClick={onClose}>Tutup</button>
        <button className="btn primary" onClick={copy}>Salin</button>
      </div>
    </Modal>
  );
}

function Lobby({ view }: { view: RoomView }) {
  const [linking, setLinking] = useState(false);
  const host = view.host === view.you;
  // Game dengan jumlah kursi tetap mengisi kursi kosong dengan bot
  const short = view.seats.length < view.minSeats && view.minSeats < view.maxSeats;
  const full = view.seats.length >= view.maxSeats;
  const hostName = view.seats.find((s) => s.id === view.host)?.name;
  return (
    <main className="lobby">
      <header>
        <div><p className="muted">Kode meja</p><h1 className="code">{view.code}</h1></div>
        <span className="top-end"><StickerButton /><Settings /><ThemeToggle /><button className="btn" onClick={async () => { if (!(await share(view.code))) setLinking(true); }}>Bagikan link</button></span>
        {linking && <LinkModal code={view.code} onClose={() => setLinking(false)} />}
      </header>
      <section aria-label="Pemain">
        <h2 className="count">Pemain <span className="muted">{view.seats.length} dari {view.maxSeats}</span></h2>
        <ul className="players">
          {view.seats.map((s) => (
            <li key={s.id} data-seat={s.id} className={s.online ? "" : "off"}>
              <span>{s.name}{s.id === view.you && " (kamu)"}</span>
              <span className="muted">{s.id === view.host ? "Host" : s.bot ? "Bot" : s.online ? "" : "Terputus"}</span>
              {host && !s.bot && s.id !== view.you && <Kick seat={s} />}
              {host && s.bot && <button className="link" onClick={() => send("removeBot", s.id)} aria-label={`Keluarkan ${s.name}`}>Keluarkan</button>}
            </li>
          ))}
        </ul>
        {host && <Kicked view={view} />}
        {host && !full && <button className="btn" onClick={() => send("addBot")}>Tambah bot</button>}
      </section>
      <GamePicker view={view} />
      <footer>
        {host
          ? <button className="btn primary" disabled={short} onClick={() => send("start")}>{short ? "Tunggu 1 pemain lagi" : view.seats.length < view.minSeats ? "Mulai, sisanya diisi bot" : "Mulai main"}</button>
          : <p>Menunggu {hostName ?? "host"} memulai.</p>}
        <button className="link" onClick={leave}>Keluar dari meja</button>
      </footer>
    </main>
  );
}
