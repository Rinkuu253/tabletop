// Meja bundar dilihat dari atas, dengan gambar gamenya di tengah dan pemain di sekelilingnya. Dipakai lobby dan halaman undangan.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { GameId } from "../../server/src/protocol";
import { ART, Art } from "./Art";

export interface Chair {
  id: string;
  name: string;
  bot?: boolean;
  off?: boolean;
  note?: string;
  tool?: ReactNode;
}

/** Ruangan sewarna gamenya */
export const Stage = ({
  id,
  children,
}: {
  id?: GameId;
  children?: ReactNode;
}) => (
  <section
    className="stage2"
    aria-label="Meja"
    style={
      {
        "--g": id ? (ART[id].room ?? ART[id].g) : "var(--brand)",
        "--b": id ? ART[id].b : "var(--brand-dark)",
      } as CSSProperties
    }
  >
    {children}
  </section>
);

const Robot = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M11 1.5h2V5h4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h4zM8.5 9a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zm7 0a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM8.5 14.5v1.7h7v-1.7zM1 9.5h2v5H1zm20 0h2v5h-2z"
    />
  </svg>
);

export function RoundTable({
  id,
  seats,
  max,
  me,
  onEmpty,
}: {
  id: GameId;
  seats: Chair[];
  max: number;
  /** Nomor kursi yang digambar paling bawah */
  me: number;
  /** Kursi kosong bisa ditekan untuk menambah bot */
  onEmpty?: () => void;
}) {
  // Gambarnya bergerak sendiri sesekali, karena di sini tidak ada yang bisa di-hover
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAwake(false);
    const first = setTimeout(() => setAwake(true), 700),
      t = setInterval(() => setAwake((x) => !x), 2600);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [id]);
  return (
    <div className="round-box">
      <ul
        className={`round${Math.max(max, seats.length) > 6 ? " ramai" : ""}${Math.max(max, seats.length) > 8 ? " penuh" : ""}`}
        aria-label="Pemain"
      >
        <li className={`round-top${awake ? " awake" : ""}`} aria-hidden="true">
          <Art key={id} id={id} />
        </li>
        {Array.from(
          { length: Math.max(max, seats.length) },
          (_, i, n = Math.max(max, seats.length)) => {
            const a = Math.PI * (0.5 + (2 * (i - Math.max(0, me))) / n),
              s = seats[i];
            const at = {
              "--x": Math.cos(a).toFixed(3),
              "--y": Math.sin(a).toFixed(3),
              "--c": `var(--s${i % 12})`,
            } as CSSProperties;
            if (!s)
              return (
                <li key={`kosong${i}`} className="chair empty" style={at}>
                  {onEmpty ? (
                    <button
                      type="button"
                      className="face2"
                      aria-label="Tambah bot di kursi kosong"
                      onClick={onEmpty}
                    >
                      +
                    </button>
                  ) : (
                    <span className="face2" />
                  )}
                  <small>{onEmpty ? "Tambah bot" : "Kosong"}</small>
                </li>
              );
            return (
              <li
                key={s.id}
                data-seat={s.id}
                className={`chair${i === me ? " you" : ""}${s.off ? " off" : ""}`}
                style={at}
              >
                <span className="face2" aria-hidden="true">
                  {s.bot ? <Robot /> : [...s.name][0]?.toUpperCase()}
                </span>
                <b>{s.name}</b>
                {s.note && <small>{s.note}</small>}
                {s.tool}
              </li>
            );
          },
        )}
      </ul>
    </div>
  );
}
