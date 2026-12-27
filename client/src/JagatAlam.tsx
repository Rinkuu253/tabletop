// Gempa dan Pancaroba di Jagat Rempah: retakan dan angka asli di papan, tombol di pojok peta, dan penjelasannya.
// Papannya sengaja tidak bergoyang.
import { ALAM_LAST } from "../../server/src/jagat-alam";
import type { RempahView, RoomView } from "../../server/src/protocol";
import { chance, goodName, gridOf } from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { hex } from "./rempahart";

const NAMES = { gempa: "Gempa", pancaroba: "Pancaroba" };

export const Cracks = ({ x, y }: { x: number; y: number }) => <g className="jg-crack" transform={`translate(${x} ${y})`}><path d="M-.7-.3L-.42-.18-.36.06-.12-.04.02-.3.2-.24.34-.46.6-.42M-.36.06L-.5.4-.3.62M.2-.24L.4-.02.72.04" /></g>;
export const WindArt = () => <g className="jg-wind"><path d="M-.42-.18H.18A.14.14 0 1 0 .06-.36M-.42.02H.34A.15.15 0 1 1 .2.2M-.42.22H-.02A.12.12 0 1 1-.12.38" /></g>;

/** Retakan di wilayah gempa, dan angka asli yang dicoret di petak yang angkanya sedang bertukar */
export function AlamPieces({ game }: { game: RempahView }) {
  const a = game.jagat!.alam, { cells } = gridOf(game.map.size);
  if (!a) return null;
  return <>
    {a.kind === "gempa" && (a.swaps.length ? a.swaps.map((s) => s.c) : a.area).map((c) => <g key={c}><polygon className="jg-shaky" points={hex(cells[c].x, cells[c].y, 0.92)} /><Cracks x={cells[c].x} y={cells[c].y} /></g>)}
    {a.swaps.map((s) => <g key={s.c} className={`jg-was${chance(s.to) > chance(s.was) ? " up" : ""}`} transform={`translate(${cells[s.c].x + 0.55} ${cells[s.c].y + 0.3})`}><circle r=".22" /><text y=".09">{s.was}</text><path d="M-.15.12L.15-.12" /></g>)}
  </>;
}

const when = (a: NonNullable<NonNullable<RempahView["jagat"]>["alam"]>) => (a.swaps.length ? `${a.left} putaran lagi` : "putaran depan");
export function AlamPill({ game, onOpen }: { game: RempahView; onOpen: () => void }) {
  const a = game.jagat!.alam!;
  return <button type="button" className={`jg-alam${a.swaps.length ? " on" : ""}`} onPointerDown={(e) => e.stopPropagation()} onClick={onOpen}><b>{NAMES[a.kind]}</b><small>{when(a)}</small></button>;
}

export function AlamSheet({ view, game, onClose }: { view: RoomView; game: RempahView; onClose: () => void }) {
  const a = game.jagat!.alam!, { cells } = gridOf(game.map.size), on = a.swaps.length > 0;
  const mine = (c: number) => game.towns.some((t) => t.p === view.you && cells[c].verts.includes(t.v)), hits = a.swaps.filter((s) => mine(s.c)), near = a.area.filter(mine);
  return (
    <Modal label={NAMES[a.kind]} onClose={onClose} className="info rp-sheet jg-sheet">
      <h2>{NAMES[a.kind]} <small>{when(a)}</small></h2>
      {on ? <p>Angka {a.kind === "gempa" ? `${a.swaps.length} petak` : "semua petak selain tambang"} sedang bertukar. Dalam {a.left} putaran semuanya kembali. Angka kecil yang dicoret adalah angka aslinya.</p>
        : <p>{a.kind === "gempa" ? "Putaran depan, sebagian petak yang retak bertukar angka." : "Putaran depan, angka semua petak selain tambang teracak."} Lamanya {ALAM_LAST} putaran, lalu kembali seperti semula.</p>}
      {on && <><h3>Petakmu</h3>{hits.length ? <ul className="jg-list">{hits.map((s) => { const up = chance(s.to) - chance(s.was); return <li key={s.c}><span><b>{goodName(game.map.good[s.c])}</b> {s.was} jadi {s.to}<small>{up > 0 ? "Lebih sering" : up < 0 ? "Lebih jarang" : "Sama sering"} keluar: {chance(s.was)} titik jadi {chance(s.to)}</small></span></li>; })}</ul> : <p className="muted">Tidak ada petakmu yang berubah.</p>}</>}
      {!on && a.kind === "gempa" && <p className="muted">{near.length ? `${near.length} petakmu ada di wilayah itu.` : "Petakmu tidak ada di wilayah itu."}</p>}
      <button className="btn" onClick={onClose}>Tutup</button>
    </Modal>
  );
}
