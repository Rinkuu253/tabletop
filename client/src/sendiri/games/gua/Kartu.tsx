import { Icon } from "./art";
import type { Card } from "./rules";
import { spec, words } from "./rules";

/** Muka kartu. `teks`: tampilkan keterangannya; `off`: tidak bisa dimainkan sekarang */
export function KartuMuka({
  c,
  teks = true,
  off = false,
}: {
  c: Pick<Card, "k" | "plus">;
  teks?: boolean;
  off?: boolean;
}) {
  const s = spec(c);
  return (
    <span
      className={`tg-card k-${s.kelas} t-${s.tipe} r-${s.rare}${off ? " off" : ""}${teks ? "" : " tg-mini"}${c.plus ? " plus" : ""}`}
    >
      {s.tenaga >= 0 && <i className="tg-cost">{s.tenaga}</i>}
      {s.minyak !== 0 && (
        <i className="tg-oil">{s.minyak < 0 ? "semua" : s.minyak}</i>
      )}
      <span className="tg-art">
        <Icon kartu={c.k} />
      </span>
      <b>{s.name}</b>
      {teks && <small>{words(c)}</small>}
    </span>
  );
}
