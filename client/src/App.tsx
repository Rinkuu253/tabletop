import { useEffect, useState } from "react";
import type { RoomView } from "../../server/src/protocol";
import { GamePicker } from "./GamePicker";
import { codeFromUrl, create, join, leave, oops, saveName, savedName, send, useNet } from "./net";
import { Table } from "./Table";

export function App() {
  const net = useNet();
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
      {net.status === "reconnecting" && <div className="banner" role="status">Koneksi putus, menyambung lagi…</div>}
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

  const go = (fn: () => void) => {
    if (!name.trim()) { oops("Isi nama dulu"); document.getElementById("name")?.focus(); return; }
    saveName(name.trim());
    fn();
  };
  const joining = code.length === 4;

  return (
    <main className="home">
      <h1>Meja</h1>
      <p className="lead">{invited ? `Kamu diajak main di meja ${codeFromUrl()}.` : "Main kartu bareng, langsung dari browser."}</p>
      {net.error && <p className="error" role="alert">{net.error}</p>}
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

async function share(code: string) {
  const url = `${location.origin}/r/${code}`;
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "Main kartu yuk", url });
    else { await navigator.clipboard.writeText(url); oops("Link meja disalin"); }
  } catch (e) {
    if ((e as Error).name !== "AbortError") prompt("Salin link ini:", url);
  }
}

function Lobby({ view }: { view: RoomView }) {
  const host = view.host === view.you;
  // Game dengan jumlah kursi tetap mengisi kursi kosong dengan bot
  const short = view.seats.length < view.minSeats && view.minSeats < view.maxSeats;
  const full = view.seats.length >= view.maxSeats;
  const hostName = view.seats.find((s) => s.id === view.host)?.name;
  return (
    <main className="lobby">
      <header>
        <div><p className="muted">Kode meja</p><h1 className="code">{view.code}</h1></div>
        <button className="btn" onClick={() => share(view.code)}>Bagikan link</button>
      </header>
      <section aria-label="Pemain">
        <ul className="players">
          {view.seats.map((s) => (
            <li key={s.id} className={s.online ? "" : "off"}>
              <span>{s.name}{s.id === view.you && " (kamu)"}</span>
              <span className="muted">{s.id === view.host ? "Host" : s.bot ? "Bot" : s.online ? "" : "Terputus"}</span>
              {host && s.bot && <button className="link" onClick={() => send("removeBot", s.id)} aria-label={`Keluarkan ${s.name}`}>Keluarkan</button>}
            </li>
          ))}
        </ul>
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
