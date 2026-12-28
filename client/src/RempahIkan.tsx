// Gunanya ikan di Jalur Rempah: lembar singkat yang terbuka kalau ikan di tangan atau kolamnya diketuk. Contohnya memakai petak pemain sendiri.
import { KUTUB } from "../../server/src/jagat-lingkungan";
import { FISH as CATCH, FISH_MAX } from "../../server/src/rempah-laut";
import {
  chance,
  DOMBA,
  gridOf,
  PADI,
  seasonCrop,
} from "../../server/src/rempah-map";
import { goodName, kata } from "./rasa";
import type { RempahView, RoomView } from "../../server/src/protocol";
import { FishList } from "./JagatKapal";
import { Modal } from "./Modal";
import { act } from "./net";
import { GoodIcon, Pirate, Tile } from "./rempahart";
import { Fish, SEA_ART } from "./RempahLaut";
import "./rempah.css";

/** Barang yang kudapat kalau petak ini dipanen pakai ikan sekarang; sama dengan `reap` di server */
export function feastGain(game: RempahView, you: string, tile: number) {
  const { now, map } = game,
    cell = gridOf(map.size).cells[tile];
  const crop = game.dry.includes(tile)
    ? 0
    : seasonCrop(game.season?.id ?? null, map.good[tile]) *
      (now?.id === "musim" && now.good === map.good[tile] ? 2 : 1) *
      (now?.id === "hujan" && [2, 3, 11, 12].includes(map.num[tile]) ? 2 : 1);
  return game.towns.reduce(
    (a, t) =>
      a +
      (t.p === you && cell.verts.includes(t.v)
        ? (t.big && map.terrain?.[tile] !== KUTUB
            ? now?.id === "festival"
              ? 3
              : 2
            : 1) * crop
        : 0),
    0,
  );
}

/** Jagat Rempah: ikan itu makanan, jadi menggantikan padi atau domba */
function FoodSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const fish = game.players.find((p) => p.id === view.you)?.fish ?? 0,
    turn = game.turn === view.you && game.phase === "main" && !game.winner;
  return (
    <Modal label="Gunanya ikan" onClose={onClose} className="info rp-sheet">
      <h2>{kata("1 ikan = 1 padi atau 1 domba")}</h2>
      <div className="rp-ikan">
        <span>
          <Fish />
          <b>1</b>
        </span>
        <i>=</i>
        <span>
          <GoodIcon g={PADI} label />
          <b>1</b>
        </span>
        <i>/</i>
        <span>
          <GoodIcon g={DOMBA} label />
          <b>1</b>
        </span>
      </div>
      <p>
        Kamu punya <b>{fish} ikan</b>. Ikan itu makanan simpanan.{" "}
        {kata("Pakai waktu bahan bangunanmu kurang padi atau domba.")} Tidak
        dihitung waktu angka 7, jadi aman ditimbun.
      </p>
      <FishList />
      <p>
        Kampung atau jalurmu di tepi kolam panen tiap angkanya keluar, dan
        kapalmu bisa menjala tanpa dadu. Titik di bawah kolam adalah sisa
        isinya. Kalau habis, kolamnya pindah putaran depan ke tempat yang sudah
        ditandai. Simpananmu muat {FISH_MAX} ikan.
      </p>
      {!(turn && fish) && (
        <p className="rp-kapan">
          {fish
            ? "Bisa dipakai di giliranmu, setelah lempar dadu."
            : "Kamu belum punya ikan."}
        </p>
      )}
      <div className="choices">
        {[PADI, DOMBA].map((g) => (
          <button
            key={g}
            className="btn primary jg-rent"
            disabled={!turn || !fish}
            onClick={() => act({ t: "masak", get: g })}
          >
            <GoodIcon g={g} /> Jadi 1 {goodName(g).toLowerCase()}
          </button>
        ))}
      </div>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
export function FishSheet(props: {
  view: RoomView;
  game: RempahView;
  onUse: () => void;
  onClose: () => void;
}) {
  return props.game.jagat ? (
    <FoodSheet {...props} />
  ) : (
    <HarvestSheet {...props} />
  );
}

function HarvestSheet({
  view,
  game,
  onUse,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onUse: () => void;
  onClose: () => void;
}) {
  const { map } = game,
    me = game.players.find((p) => p.id === view.you),
    fish = me?.fish ?? 0,
    ready = game.spots.feast.length > 0;
  const mine = ready
    ? game.spots.feast
    : gridOf(map.size).cells.flatMap((_, c) =>
        map.num[c] && c !== game.pirate && feastGain(game, view.you, c)
          ? [c]
          : [],
      );
  // Yang paling jarang keluar paling jelas memperlihatkan gunanya
  const tile = [...mine].sort(
      (a, b) => chance(map.num[a]) - chance(map.num[b]),
    )[0],
    good = tile === undefined ? 2 : map.good[tile],
    num = tile === undefined ? 4 : map.num[tile],
    n = tile === undefined ? 1 : feastGain(game, view.you, tile);
  const what = goodName(good).toLowerCase(),
    turn = game.turn === view.you && !game.winner;
  const why = !fish
    ? "Kamu belum punya ikan."
    : !turn
      ? "Bisa dipakai nanti di giliranmu, setelah lempar dadu."
      : game.phase === "roll"
        ? "Lempar dadu dulu, setelah itu ikannya bisa dipakai."
        : game.phase !== "main"
          ? "Bisa dipakai setelah lempar dadu."
          : mine.length
            ? "Giliran ini sudah pakai ikan. Bisa lagi giliran berikutnya."
            : "Belum ada petakmu yang bisa dipanen sekarang.";
  return (
    <Modal label="Gunanya ikan" onClose={onClose} className="info rp-sheet">
      <h2>1 ikan = 1 petakmu langsung panen</h2>
      <div
        className="rp-ikan"
        role="img"
        aria-label={`1 ikan ditambah petak ${what} ${num} jadi ${n} ${what}`}
      >
        <span>
          <Fish />
          <b>1</b>
        </span>
        <i>+</i>
        <svg viewBox="-1 -1.1 2 2.35">
          <Tile x={0} y={0} good={good} num={num} />
        </svg>
        <i>=</i>
        <span>
          <GoodIcon g={good} />
          <b>+{n}</b>
        </span>
      </div>
      <p>
        <b>{tile === undefined ? "Contohnya" : "Contoh punyamu"}:</b> petak{" "}
        {what} angka {num} baru panen kalau dadunya {num}. Bayar 1 ikan, {n}{" "}
        {what} langsung jadi milikmu tanpa menunggu dadu. Pas buat waktu
        barangmu kurang satu.
      </p>
      <ul className="rp-kabar-list">
        <li>
          <svg className="rp-pic" viewBox="-.5 -.5 1 1" aria-hidden="true">
            <Pirate x={0} y={0} />
          </svg>
          <div>
            <b>Kalau disimpan, jadi pelindung</b>
            <p>
              Waktu perompak atau gurita mau merampas barangmu, yang diambil 1
              ikan.
            </p>
          </div>
        </li>
        <li>
          <svg className="rp-pic" viewBox="0 0 48 48" aria-hidden="true">
            {SEA_ART.ikan}
          </svg>
          <div>
            <b>Dapatnya dari kolam</b>
            <p>
              Kampung atau jalurmu di tepi kolam dapat {CATCH} ikan tiap angka
              kolamnya keluar. Muat {FISH_MAX}.
            </p>
          </div>
        </li>
      </ul>
      {!ready && <p className="rp-kapan">{why}</p>}
      <div className="choices">
        {ready ? (
          <>
            <button className="btn" onClick={onClose}>
              Simpan dulu
            </button>
            <button
              className="btn primary"
              onClick={() => {
                onClose();
                onUse();
              }}
            >
              Panen sekarang
            </button>
          </>
        ) : (
          <button className="btn primary wide" onClick={onClose}>
            Mengerti
          </button>
        )}
      </div>
    </Modal>
  );
}
