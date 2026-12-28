// Layar bersama semua game berdua: persiapan sebelum main, hasil di akhir, dan ingatan nama.
import { useState, type CSSProperties } from "react";
import { Party } from "../sendiri/kit";
import { closeDuo } from "../sendiri/route";
import type { Duel } from "./list";
import "./berdua.css";

const KEY = "meja.berdua.nama",
  DEFAULT = ["Pemain 1", "Pemain 2"];
export function useNames(): [string[], (n: string[]) => void] {
  const [names, set] = useState(() => {
    try {
      const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (Array.isArray(x) && x.length === 2) return x.map(String);
    } catch {
      /* mode privat */
    }
    return ["", ""];
  });
  return [
    names.map((n, i) => n.trim() || DEFAULT[i]),
    (n) => {
      set(n);
      try {
        localStorage.setItem(KEY, JSON.stringify(n));
      } catch {
        /* mode privat */
      }
    },
  ];
}

export function Setup({
  duel,
  names,
  onNames,
  modes = [],
  mode = "",
  onMode,
  onStart,
}: {
  duel: Duel;
  names: string[];
  onNames: (n: string[]) => void;
  modes?: { id: string; name: string }[];
  mode?: string;
  onMode?: (m: string) => void;
  onStart: () => void;
}) {
  return (
    <main className="dd-setup" style={{ "--g": duel.g } as CSSProperties}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onStart();
        }}
      >
        <svg
          viewBox="0 0 200 200"
          aria-hidden="true"
          style={{ background: duel.g }}
        >
          <duel.Draw />
        </svg>
        <h1>{duel.name}</h1>
        <p className="muted">{duel.how}</p>
        {[0, 1].map((i) => (
          <label key={i} className={`dd-name${duel.live ? ` live p${i}` : ""}`}>
            Pemain {i + 1}
            <input
              value={names[i] === DEFAULT[i] ? "" : names[i]}
              placeholder={DEFAULT[i]}
              maxLength={12}
              autoComplete="off"
              onChange={(e) =>
                onNames(
                  names.map((n, k) =>
                    k === i ? e.target.value : n === DEFAULT[k] ? "" : n,
                  ),
                )
              }
            />
          </label>
        ))}
        {modes.length > 0 && (
          <div className="dd-modes" role="group" aria-label="Mode">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={m.id === mode}
                onClick={() => onMode?.(m.id)}
              >
                {m.name}
              </button>
            ))}
          </div>
        )}
        <button className="btn primary" autoFocus>
          Mulai
        </button>
        <button type="button" className="link" onClick={closeDuo}>
          Pilih game lain
        </button>
      </form>
    </main>
  );
}

export function Winner({
  title,
  text,
  party = true,
  onAgain,
}: {
  title: string;
  text?: string;
  party?: boolean;
  onAgain: () => void;
}) {
  const [look, setLook] = useState(false);
  if (look)
    return (
      <div className="dd-winner small">
        <button className="btn" onClick={() => setLook(false)}>
          Lihat hasil
        </button>
        <button className="btn primary" onClick={onAgain}>
          Main lagi
        </button>
      </div>
    );
  return (
    <div className="dd-winner">
      {party && <Party />}
      <section role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        <div className="choices">
          <button className="btn" onClick={() => setLook(true)}>
            Lihat papan
          </button>
          <button className="btn primary" autoFocus onClick={onAgain}>
            Main lagi
          </button>
        </div>
        <button className="link" onClick={closeDuo}>
          Pilih game lain
        </button>
      </section>
    </div>
  );
}
