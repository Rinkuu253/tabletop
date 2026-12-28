// Empat musim di Jagat Rempah: penanda di pojok peta, tanda di petak, dan lembar setahun penuh
import { gridOf, GOODS, SEASON_IDS, type SeasonId } from "../../server/src/rempah-map";
import { MUSIM, swing, YEAR_PART } from "../../server/src/jagat-musim";
import type { RempahView } from "../../server/src/protocol";
import { Modal } from "./Modal";
import { GoodIcon } from "./rempahart";
import { SeasonPic } from "./RempahMusim";

const names = (gs: number[]) => gs.map((g) => GOODS[g].toLowerCase()).join(" dan ");
const Swings = ({ id }: { id: SeasonId }) => <span className="rp-panen jg-ayun">{MUSIM[id].up.map((g) => <i key={g} className="naik"><GoodIcon g={g} /><b>x2</b></i>)}{MUSIM[id].down.map((g) => <i key={g} className="turun"><GoodIcon g={g} /><b>x1</b></i>)}</span>;

export function MusimPill({ game, onOpen }: { game: RempahView; onOpen: () => void }) {
  const { id, left } = game.jagat!.musim!, x = MUSIM[id];
  return (
    <button key={id} type="button" className={`rp-musim jg-musim ${id}`} onPointerDown={(e) => e.stopPropagation()} onClick={onOpen} aria-label={`Musim ${x.name}, ${left} putaran lagi. Panen naik: ${names(x.up)}. Turun: ${names(x.down)}. Wilayah ramah: ${x.land}`}>
      <SeasonPic id={id} /><span><b>{x.name}</b><small>{left} putaran lagi</small></span><Swings id={id} />
    </button>
  );
}

/** Tanda di petak yang ada penghuninya: panennya sedang naik atau turun. Petak lain cukup dibaca dari penanda di pojok */
export function MusimMarks({ game }: { game: RempahView }) {
  const { cells, verts } = gridOf(game.map.size), id = game.jagat!.musim?.id, lived = new Set(game.towns.flatMap((t) => verts[t.v].cells));
  return <>{[...lived].map((c) => { const n = swing(game.map, id, c); return n !== 0 && <g key={`${id}${c}`} className={`jg-ayunan${n > 0 ? " naik" : ""}`} transform={`translate(${cells[c].x + 0.52} ${cells[c].y - 0.34})`}><circle r=".22" />{n > 0 ? <path d="M-.1.05L0-.08.1.05" /> : <path d="M-.1-.05L0 .08.1-.05" />}</g>; })}</>;
}

/** Setahun penuh, mulai dari `from` */
export const Tahun = ({ from = "semi", left }: { from?: SeasonId; left?: number }) => (
  <ul className="rp-tahun">{SEASON_IDS.map((_, i) => SEASON_IDS[(SEASON_IDS.indexOf(from) + i) % 4]).map((id, i) => { const x = MUSIM[id]; return (
    <li key={id} className={`${id}${left && !i ? " on" : ""}`}><SeasonPic id={id} /><div><b>{x.name}{left !== undefined && i < 2 && <small>{i ? `${left} putaran lagi` : left === 1 ? "putaran terakhir" : `sisa ${left} putaran`}</small>}</b><Swings id={id} /><p><b>{x.land}:</b> {x.perk}{x.note && ` ${x.note}`}</p></div></li>); })}</ul>
);
export const MusimRules = () => <ul><li><b>x2, sedang naik:</b> semua bangunan panen 2 dari petak itu. Kampung jadi sebanyak bandar.</li><li><b>x1, sedang turun:</b> semua bangunan cuma panen 1. Bandar dan keraton jadi sebanyak kampung.</li><li>Lamanya {YEAR_PART} putaran tiap musim. Urutannya tetap, musim pertamanya diacak.</li></ul>;

export function MusimSheet({ game, onClose }: { game: RempahView; onClose: () => void }) {
  const { id, next, left } = game.jagat!.musim!;
  return (
    <Modal label="Musim" onClose={onClose} className="info rp-sheet jg-sheet">
      <h2>Musim {MUSIM[id].name.toLowerCase()}, lalu {MUSIM[next].name.toLowerCase()}</h2>
      <Tahun from={id} left={left} />
      <MusimRules />
      <button className="btn" onClick={onClose}>Tutup</button>
    </Modal>
  );
}
