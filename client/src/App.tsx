import { useEffect, useState } from "react";
import type { Mode, RoomView } from "../../server/src/protocol";
import { MODES } from "./cards";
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
      <form onSubmit={(e) => { e.preventDefault(); go(() => (joining ? join(name, code) : create(name, "normal"))); }}>
        <label htmlFor="name">Nama kamu</label>
        <input id="name" value={name} maxLength={14} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
        <label htmlFor="code">Kode meja</label>
        <input id="code" className="code-input" value={code} maxLength={4} placeholder="ABCD" autoCapitalize="characters" autoComplete="off" spellCheck={false}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
        <button className="btn primary" disabled={busy || !joining}>{busy ? "Menyambung…" : "Masuk ke meja"}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => go(() => create(name, "normal"))}>Buat meja baru</button>
      </form>
    </main>
  );
}

export function ModePicker({ view }: { view: RoomView }) {
  const host = view.host === view.you;
  return (
    <fieldset className="modes" disabled={!host}>
      <legend>Mode</legend>
      {MODES.map((m) => (
        <label key={m.id} className={m.id === view.mode ? "on" : ""}>
          <input type="radio" name="mode" checked={m.id === view.mode} onChange={() => send("mode", m.id satisfies Mode)} />
          <b>{m.name}</b><span>{m.about}</span>
        </label>
      ))}
    </fieldset>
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
      <ModePicker view={view} />
      <footer>
        {host
          ? <button className="btn primary" disabled={view.seats.length < 2} onClick={() => send("start")}>{view.seats.length < 2 ? "Tunggu 1 pemain lagi" : "Mulai main"}</button>
          : <p>Menunggu {hostName ?? "host"} memulai.</p>}
        <button className="link" onClick={leave}>Keluar dari meja</button>
      </footer>
    </main>
  );
}
