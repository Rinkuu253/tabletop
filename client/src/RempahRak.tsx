// Rak dan baki: cara memilih barang di lembar tukar, barter, buang, dan karavan.
// Ketuk barang di rak untuk menaruhnya di baki, ketuk yang di baki untuk mengembalikannya.
import type { ReactNode } from "react";
import { goodName, urut } from "./rasa";
import { GoodIcon, Koin } from "./rempahart";

export interface Taruh {
  g: number;
  /** Sudah di baki */ n: number;
  /** Paling banyak di baki */ max: number;
  /** Keterangan kecil di bawah namanya */ note?: ReactNode;
  /** Harga di kota yang dipilih; tone: terbaik atau termurah */ price?: number;
  tone?: string;
}

export const Rak = ({
  label,
  items,
  onPut,
}: {
  label: string;
  items: Taruh[];
  onPut: (g: number) => void;
}) => (
  <div className="rp-rak" role="group" aria-label={label}>
    {[...items]
      .sort((a, b) => urut(a.g, b.g))
      .map((x) => (
        <button
          key={x.g}
          type="button"
          className={`${x.n ? "on" : ""}${x.max ? "" : " none"}`}
          disabled={x.n >= x.max}
          aria-label={`${label} ${goodName(x.g)}${x.price === undefined ? "" : `, harga ${x.price}`}, sudah ${x.n}`}
          onClick={() => onPut(x.g)}
        >
          <GoodIcon g={x.g} />
          <b>{goodName(x.g)}</b>
          {x.note !== undefined && <small>{x.note}</small>}
          {x.price !== undefined && (
            <i className={`harga${x.tone ?? ""}`}>
              <Koin />
              {x.price}
            </i>
          )}
          {x.n > 0 && <em key={x.n}>{x.n}</em>}
        </button>
      ))}
  </div>
);

/** Baki dari kayu. Dengan `slots` tiap barang menempati satu tempat, tanpa itu barang yang sama ditumpuk */
export function Baki({
  title,
  side,
  empty,
  goods,
  slots,
  icon = (i) => i,
  onTake,
}: {
  title: ReactNode;
  side?: ReactNode;
  empty: string;
  goods: number[];
  slots?: number;
  /** Nomor barang ke nomor gambarnya */ icon?: (i: number) => number;
  onTake?: (i: number) => void;
}) {
  const n = goods.reduce((a, x) => a + x, 0),
    units = goods
      .flatMap((k, i) =>
        slots
          ? Array.from({ length: k }, (_, u) => ({ i, u, k: 1 }))
          : k
            ? [{ i, u: 0, k }]
            : [],
      )
      .sort((a, b) => urut(a.i, b.i));
  return (
    <div className={`baki${slots ? " muat" : ""}`}>
      <p>
        <b>{title}</b>
        {side}
      </p>
      <div>
        {units.map(({ i, u, k }) => {
          const face = (
            <>
              <GoodIcon g={icon(i)} label={!onTake} />
              {!slots && <b key={k}>{k}</b>}
            </>
          );
          return onTake ? (
            <button
              key={`${i}-${u}`}
              type="button"
              aria-label={`Kembalikan 1 ${goodName(icon(i))}`}
              title="Kembalikan 1"
              onClick={() => onTake(i)}
            >
              {face}
            </button>
          ) : (
            <span key={`${i}-${u}`}>{face}</span>
          );
        })}
        {slots &&
          Array.from({ length: Math.max(0, slots - n) }, (_, k) => (
            <u key={`k${k}`} aria-hidden="true" />
          ))}
        {!slots && !n && <small>{empty}</small>}
      </div>
    </div>
  );
}
