// Host mengeluarkan pemain, dari lobby, tengah permainan, atau layar hasil.
import { useState } from "react";
import type { RoomView, SeatView } from "../../server/src/protocol";
import { Confirm, Modal } from "./Modal";
import { send } from "./net";

export function Kick({
  seat,
  playing = false,
}: {
  seat: SeatView;
  playing?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button
        className="link"
        onClick={() => setAsking(true)}
        aria-label={`Keluarkan ${seat.name}`}
      >
        Keluarkan
      </button>
      {asking && (
        <Confirm
          title={`Keluarkan ${seat.name}?`}
          text={`${playing ? "Kursinya dimainkan otomatis sampai ronde selesai. " : ""}${seat.name} tidak bisa masuk lagi kecuali kamu izinkan.`}
          yes="Keluarkan"
          onYes={() => {
            setAsking(false);
            send("kick", seat.id);
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
}

/** Daftar yang sudah dikeluarkan, dengan tombol untuk membatalkannya */
export function Kicked({ view }: { view: RoomView }) {
  if (!view.kicked.length) return null;
  return (
    <ul className="players kicked" aria-label="Dikeluarkan">
      {view.kicked.map((k) => (
        <li key={k.id}>
          <span className="muted">{k.name}</span>
          <span className="muted">Dikeluarkan</span>
          <button
            className="link"
            onClick={() => send("unkick", k.id)}
            aria-label={`Izinkan ${k.name} masuk lagi`}
          >
            Izinkan
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Tombol pemain di bar atas selama ronde berjalan; hanya untuk host dan hanya kalau ada orang lain */
export function PlayersMenu({ view }: { view: RoomView }) {
  const [open, setOpen] = useState(false);
  const people = view.seats.filter((s) => !s.bot && s.id !== view.you);
  if (!people.length && !view.kicked.length) return null;
  return (
    <>
      <button
        className="theme"
        aria-label="Pemain di meja"
        title="Pemain di meja"
        onClick={() => setOpen(true)}
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="9" cy="8" r="3.500" />
          <path d="M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.8 3.500 2.800 3.500 5.500" />
        </svg>
      </button>
      {open && (
        <Modal
          label="Pemain di meja"
          onClose={() => setOpen(false)}
          className="prefs"
        >
          <h2>Pemain</h2>
          <ul className="players">
            {people
              .filter((s) => !view.kicked.some((k) => k.id === s.id))
              .map((s) => (
                <li key={s.id}>
                  <span>{s.name}</span>
                  <span className="muted">
                    {s.autopilot ? "Sudah keluar" : s.online ? "" : "Terputus"}
                  </span>
                  <Kick seat={s} playing />
                </li>
              ))}
          </ul>
          <Kicked view={view} />
          <button className="btn" onClick={() => setOpen(false)}>
            Tutup
          </button>
        </Modal>
      )}
    </>
  );
}
