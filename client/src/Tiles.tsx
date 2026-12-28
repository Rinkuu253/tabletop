import { useEffect, useRef, type CSSProperties } from "react";
import { SEATS, seatsText } from "../../server/src/seats";
import type { GameId } from "../../server/src/protocol";
import { ART, Art } from "./Art";

/** Di layar sentuh tidak ada hover, jadi tiap gambar bergerak sekali saat kotaknya masuk layar */
export function useWake(ready = true) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (
      !matchMedia("(hover: none)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const io = new IntersectionObserver(
      (seen) => {
        seen
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            io.unobserve(e.target);
            later(300 + i * 160, () => {
              e.target.classList.add("awake");
              later(1300, () => e.target.classList.remove("awake"));
            });
          });
      },
      { threshold: 0.7 },
    );
    ref.current?.querySelectorAll(".gbox").forEach((x) => io.observe(x));
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [ready]);
  return ref;
}

export function Tiles({
  games,
  value,
  people = 1,
  busy,
  disabled = false,
  className = "",
  onPick,
}: {
  games: { id: GameId; name: string }[];
  value?: GameId;
  /** Jumlah orang di meja; game yang tidak muat tidak bisa dipilih */
  people?: number;
  /** Game yang mejanya sedang dibuat */
  busy?: GameId | null;
  disabled?: boolean;
  /** glide: satu baris yang digeser; dense: tiga sebaris */
  className?: string;
  onPick: (id: GameId) => void;
}) {
  const ref = useWake();
  return (
    <ul className={`gboxes ${className}`} ref={ref}>
      {games.map(({ id, name }) => {
        const max = SEATS[id][1],
          off = people > max;
        return (
          <li key={id}>
            <button
              type="button"
              className={`gbox${off ? " off" : ""}${busy === id ? " going" : ""}`}
              style={{ "--b": ART[id].b, "--t": ART[id].t } as CSSProperties}
              disabled={disabled || off}
              aria-pressed={value ? value === id : undefined}
              onClick={() => onPick(id)}
            >
              <Art id={id} />
              <span>
                <b>{name}</b>
                <small>
                  {busy === id
                    ? "Menyiapkan…"
                    : off
                      ? `Maksimal ${max} pemain`
                      : `${seatsText(id)} pemain`}
                </small>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
