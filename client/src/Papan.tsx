// Kerangka yang sama untuk Catur, Perang Kapal, dan Halma: papan besar, daftar pemain, kabar, dan tombol. Gayanya di papan.css.
import { useEffect, useState, type ReactNode } from "react";
import type { GameView, RoomView } from "../../server/src/protocol";
import { Modal } from "./Modal";
import { Frame, nameIn, presence, sayLog, Timer, TopBar, useViewport } from "./parts";
import "./papan.css";

export interface Row { id: string; chip: ReactNode; info?: ReactNode; score?: ReactNode }

function Players({ view, game, rows }: { view: RoomView; game: GameView; rows: Row[] }) {
  return (
    <ul className={`pp-players${rows.length > 3 ? " many" : ""}`}>
      {rows.map((r) => {
        const active = game.turn === r.id && !game.winner, note = presence(view.seats.find((s) => s.id === r.id));
        return (
          <li key={r.id} data-seat={r.id} className={active ? "active" : ""}>
            <span className="chip" aria-hidden="true">{r.chip}</span>
            <span className="who">{nameIn(view, r.id)}</span>
            {r.score !== undefined && <b>{r.score}</b>}
            {(note || r.info) && <small>{note || r.info}</small>}
            {active && <Timer game={game} />}
          </li>
        );
      })}
    </ul>
  );
}

/** `side`: isi panel di laptop; kalau kosong, kabar terakhir yang tampil. `guide`: panduannya, menerima cara menutup dan kalimat pengingat */
export function Papan({ view, game, room, rows, board, title, hint, side, tools, guide, children }: {
  view: RoomView; game: GameView; room: string; rows: Row[]; board: ReactNode; title: string; hint: string; side?: ReactNode; /** Baris tambahan di atas tombol utama */ tools?: ReactNode;
  guide: (close: () => void, alert: string) => ReactNode; children?: ReactNode;
}) {
  const { w, h } = useViewport(), portrait = h > w;
  const [open, setOpen] = useState(false);
  const top = <TopBar view={view}><button className="link" onClick={() => setOpen(true)}>Panduan</button></TopBar>;
  const players = <Players view={view} game={game} rows={rows} />;
  const status = <div className="pp-status" role="status"><strong>{title}</strong><span>{hint}</span></div>;
  const buttons = <div className="pp-actions">{children}</div>;
  const said = view.events.map((x) => sayLog(x.e, view)).filter(Boolean);
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80} room={room}>
      {portrait
        ? <div className="papan">{top}{players}<div className="pp-stage">{board}</div><div className="pp-dock">{status}{tools}{buttons}</div></div>
        : <div className="papan"><div className="pp-stage">{board}</div><aside className="pp-panel">{top}{players}{side ?? <ul className="log" aria-hidden="true">{said.slice(-6).map((s, i) => <li key={i}>{s}</li>)}</ul>}{status}{tools}{buttons}</aside></div>}
      {open && guide(() => setOpen(false), game.turn === view.you && !game.winner ? "Giliranmu." : "")}
    </Frame>
  );
}

export interface Chapter { id: string; name: string; body: ReactNode }
/** Buku panduan berbab. `alert`: meja sedang menunggu pemain, padahal panduan menutupi papannya */
export function Book({ title, chapters, onClose, alert = "", done = "Tutup" }: { title: string; chapters: Chapter[]; onClose: () => void; alert?: string; done?: string }) {
  const [tab, setTab] = useState(chapters[0].id);
  return (
    <Modal label={title} onClose={onClose} className="guide">
      <header>
        <h2>{title}</h2>
        <div className="chips" role="group" aria-label="Bab">{chapters.map((t) => <button key={t.id} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.name}</button>)}</div>
      </header>
      <div className="g-body" key={tab} tabIndex={0}>{chapters.find((t) => t.id === tab)!.body}</div>
      <footer><button className={`btn${alert || done !== "Tutup" ? " primary" : ""}`} onClick={onClose}>{alert ? `${alert} Kembali ke meja` : done}</button></footer>
    </Modal>
  );
}

/** Pilihan yang dibatalkan begitu `key` berganti, supaya tidak terbawa ke giliran berikutnya */
export function usePick<T>(key: unknown, empty: T) {
  const state = useState<T>(empty), set = state[1];
  useEffect(() => { set(empty); }, [key]);
  return state;
}
