// Empat musim di Jagat Rempah: penanda di pojok peta, tanda di petak, dan lembar setahun penuh
import { gridOf, SEASON_IDS, type SeasonId } from "../../server/src/rempah-map";
import { goodName, kata } from "./rasa";
import {
  MUSIM,
  musimOf,
  swing,
  YEAR_PART,
  type Iklim,
} from "../../server/src/jagat-musim";
import type { RempahView } from "../../server/src/protocol";
import { Modal } from "./Modal";
import { GoodIcon } from "./rempahart";
import { SeasonPic } from "./RempahMusim";
import "./rempah.css";

const names = (gs: number[]) =>
  gs.map((g) => goodName(g).toLowerCase()).join(" dan ");
const Swings = ({ x }: { x: Iklim }) => (
  <span className="rp-panen jg-ayun">
    {x.up.map((g) => (
      <i key={g} className="naik">
        <GoodIcon g={g} />
        <b>x2</b>
      </i>
    ))}
    {x.down.map((g) => (
      <i key={g} className="turun">
        <GoodIcon g={g} />
        <b>x1</b>
      </i>
    ))}
  </span>
);

export function MusimPill({
  game,
  onOpen,
}: {
  game: RempahView;
  onOpen: () => void;
}) {
  const { id, left } = game.jagat!.musim!,
    x = musimOf(game.map.size, id),
    long = left ? `${left} putaran lagi` : "sepanjang ronde";
  return (
    <button
      key={id}
      type="button"
      className={`rp-musim jg-musim ${id}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onOpen}
      aria-label={`Musim ${x.name}, ${long}. Panen naik: ${names(x.up)}. Turun: ${names(x.down)}. Wilayah ramah: ${x.land}`}
    >
      <SeasonPic id={id} />
      <span>
        <b>{x.name}</b>
        <small>{long}</small>
      </span>
      <Swings x={x} />
    </button>
  );
}

/** Tanda di petak yang ada penghuninya: panennya sedang naik atau turun. Petak lain cukup dibaca dari penanda di pojok */
export function MusimMarks({ game }: { game: RempahView }) {
  const { cells, verts } = gridOf(game.map.size),
    id = game.jagat!.musim?.id,
    lived = new Set(game.towns.flatMap((t) => verts[t.v].cells));
  return (
    <>
      {[...lived].map((c) => {
        const n = swing(game.map, id, c);
        return (
          n !== 0 && (
            <g
              key={`${id}${c}`}
              className={`jg-ayunan${n > 0 ? " naik" : ""}`}
              transform={`translate(${cells[c].x + 0.52} ${cells[c].y - 0.34})`}
            >
              <circle r=".22" />
              {n > 0 ? (
                <path d="M-.1.05L0-.08.1.05" />
              ) : (
                <path d="M-.1-.05L0 .08.1-.05" />
              )}
            </g>
          )
        );
      })}
    </>
  );
}

/** Setahun penuh, mulai dari `from` */
export const Tahun = ({
  from = "semi",
  left,
}: {
  from?: SeasonId;
  left?: number;
}) => (
  <ul className="rp-tahun">
    {SEASON_IDS.map(
      (_, i) => SEASON_IDS[(SEASON_IDS.indexOf(from) + i) % 4],
    ).map((id, i) => {
      const x = MUSIM[id];
      return (
        <li key={id} className={`${id}${left && !i ? " on" : ""}`}>
          <SeasonPic id={id} />
          <div>
            <b>
              {x.name}
              {left !== undefined && i < 2 && (
                <small>
                  {i
                    ? `${left} putaran lagi`
                    : left === 1
                      ? "putaran terakhir"
                      : `sisa ${left} putaran`}
                </small>
              )}
            </b>
            <Swings x={x} />
            <p>
              <b>{x.land}:</b> {kata(x.perk)}
              {x.note && ` ${kata(x.note)}`}
            </p>
          </div>
        </li>
      );
    })}
  </ul>
);
/** Peta yang musimnya tidak pernah berganti: satu musim saja */
export const MusimTetap = ({ x, id }: { x: Iklim; id: SeasonId }) => (
  <ul className="rp-tahun satu">
    <li className={`${id} on`}>
      <SeasonPic id={id} />
      <div>
        <b>
          {x.name}
          <small>sepanjang ronde</small>
        </b>
        <Swings x={x} />
        <p>
          <b>{x.land}:</b> {kata(x.perk)}
        </p>
      </div>
    </li>
  </ul>
);
export const MusimRules = ({ still = false }: { still?: boolean }) => (
  <ul>
    <li>
      <b>x2, sedang naik:</b> semua bangunan panen 2 dari petak itu. Kampung
      jadi sebanyak bandar.
    </li>
    <li>
      <b>x1, sedang turun:</b> semua bangunan cuma panen 1. Bandar dan keraton
      jadi sebanyak kampung.
    </li>
    <li>
      {still
        ? "Musim di peta ini tidak pernah berganti, jadi bisa dihitung sejak kampung pertama."
        : `Lamanya ${YEAR_PART} putaran tiap musim. Urutannya tetap, musim pertamanya diacak.`}
    </li>
  </ul>
);

export function MusimSheet({
  game,
  onClose,
}: {
  game: RempahView;
  onClose: () => void;
}) {
  const { id, next, left } = game.jagat!.musim!,
    x = musimOf(game.map.size, id);
  return (
    <Modal label="Musim" onClose={onClose} className="info rp-sheet jg-sheet">
      <h2>
        {left
          ? `Musim ${x.name.toLowerCase()}, lalu ${MUSIM[next].name.toLowerCase()}`
          : x.name}
      </h2>
      {left ? <Tahun from={id} left={left} /> : <MusimTetap x={x} id={id} />}
      <MusimRules still={!left} />
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
