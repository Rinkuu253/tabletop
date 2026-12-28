// Halaman untuk yang membuka link undangan: lihat meja dan gamenya dulu, isi nama, langsung duduk.
import { useEffect, useState } from "react";
import type { Peek } from "../../server/src/protocol";
import { GAMES, gameTitle } from "./GamePicker";
import { hasSeat, join, oops, peek, saveName, savedName, useNet } from "./net";
import { RoundTable, Stage, type Chair } from "./RoundTable";
import { ThemeToggle } from "./theme";

const EVERY_MS = 4000;

/** undefined = belum tahu, null = mejanya sudah tidak ada. Dicek berkala supaya daftar pemainnya selalu baru. */
export function usePeek(code: string) {
  const [table, setTable] = useState<Peek | null | undefined>(undefined);
  useEffect(() => {
    if (!code) return;
    let on = true,
      timer: ReturnType<typeof setTimeout>;
    const look = async () => {
      let next: Peek | null | undefined;
      try {
        next = await peek(code);
      } catch {
        next = undefined;
      } // server tidak terjangkau: pakai yang terakhir diketahui
      if (!on) return;
      if (next !== undefined) setTable(next);
      if (next !== null) timer = setTimeout(look, EVERY_MS);
    };
    void look();
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [code]);
  return table;
}

export function Invite({ code, table }: { code: string; table?: Peek }) {
  const net = useNet();
  const [name, setName] = useState(savedName);
  const busy = net.status === "connecting";
  const back = hasSeat(code);
  const game = table && GAMES.find((g) => g.id === table.gameId)!;
  const title = table && gameTitle({ ...table, game: null });
  const playing = !back && table?.phase === "playing",
    full = !back && !playing && !!table && table.seats.length >= table.maxSeats;
  const room = !!table && table.seats.length < table.maxSeats;
  const seats: Chair[] = (table?.seats ?? []).map((s, i) => ({
    id: `${i}`,
    name: s.name,
    bot: s.bot,
    note: s.name === table!.host ? "Host" : s.bot ? "Bot" : "",
  }));
  // Kursi yang menunggu tamu ini, dengan nama yang sedang diketik
  if (room && !playing && !back)
    seats.push({
      id: "aku",
      name: name.trim() || "Kamu",
      note: name.trim() ? "Kamu" : "Kursimu",
    });

  /** Sudah menekan tombolnya selagi ronde jalan: langsung duduk begitu ada tempat */
  const [queued, setQueued] = useState(false);
  const blocked = playing || full;
  useEffect(() => {
    if (!queued || blocked || busy || !table) return;
    if (/dikeluarkan/.test(net.error ?? "")) return setQueued(false);
    void join(name.trim(), code);
  }, [queued, table]); // kalau keduluan, dicoba lagi tiap kabar meja yang baru
  return (
    <main className="room2 guest">
      <Stage id={table?.gameId}>
        {table && (
          <RoundTable
            id={table.gameId}
            seats={seats}
            max={table.maxSeats}
            me={room && !playing && !back ? seats.length - 1 : 0}
          />
        )}
      </Stage>
      <div className="corner-end">
        <ThemeToggle />
      </div>
      <div className="desk">
        <div className="desk-body">
          <a
            className="lockup"
            href="https://satuinti.my.id"
            target="_blank"
            rel="noopener"
          >
            <img src="/logo.png" alt="" width="52" height="52" />
            <span>
              SATU <b>INTI</b>
            </span>
          </a>
          <h1>
            {game
              ? `${table.host ?? "Temanmu"} ngajak kamu main ${game.name}`
              : "Kamu diajak main"}
          </h1>
          <p className="muted">
            Meja {code}
            {title && title !== game?.name && `, ${title}`}
          </p>
          {net.error && (
            <p className="error" role="alert">
              {net.error}
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) return;
              if (!name.trim()) {
                oops("Isi nama dulu");
                document.getElementById("name")?.focus();
                return;
              }
              saveName(name.trim());
              if (blocked) setQueued(!queued);
              else void join(name.trim(), code);
            }}
          >
            <label htmlFor="name">Nama kamu</label>
            <input
              id="name"
              value={name}
              maxLength={14}
              autoComplete="nickname"
              onChange={(e) => setName(e.target.value)}
            />
            <button className="btn primary" disabled={busy}>
              {busy
                ? "Menyambung…"
                : queued
                  ? "Batal menunggu"
                  : blocked
                    ? "Masukkan aku nanti"
                    : back
                      ? "Kembali ke kursimu"
                      : "Gabung ke meja"}
            </button>
            {(playing || full) && (
              <p className="muted" role="status">
                {queued
                  ? `Kamu masuk otomatis begitu ${playing ? "rondenya selesai" : "ada kursi kosong"}. Biarkan halaman ini terbuka.`
                  : playing
                    ? "Rondenya sedang jalan. Tekan tombolnya untuk masuk otomatis setelah selesai."
                    : "Mejanya penuh. Tekan tombolnya untuk masuk otomatis begitu ada kursi kosong."}
              </p>
            )}
          </form>
          <a className="link" href="/">
            Buka meja sendiri
          </a>
        </div>
      </div>
    </main>
  );
}
