// Peristiwa alam di Jagat Rempah: cuaca, retakan dan angka asli di papan, tombol di pojok peta, dan penjelasannya.
// Papannya sengaja tidak bergoyang.
import {
  ALAM_LAST,
  lastOf,
  SKY_LAST,
  TITLES,
  WRECKS,
} from "../../server/src/jagat-alam";
import type { ReactNode } from "react";
import type { Langit } from "../../server/src/jagat-alam";
import type { RempahView, RoomView } from "../../server/src/protocol";
import { chance, gridOf } from "../../server/src/rempah-map";
import { goodName, urut } from "./rasa";
import { Modal } from "./Modal";
import { GoodIcon, hex } from "./rempahart";
import "./rempah.css";

const NAMES = TITLES;

export const Cracks = ({ x, y }: { x: number; y: number }) => (
  <g className="jg-crack" transform={`translate(${x} ${y})`}>
    <path d="M-.7-.3L-.42-.18-.36.06-.12-.04.02-.3.2-.24.34-.46.6-.42M-.36.06L-.5.4-.3.62M.2-.24L.4-.02.72.04" />
  </g>
);
/** Bunga padi di bawah tetes air, dan trisula di atas ombak. Dalam kotak -1 sampai 1 */
export const RainArt = () => (
  <g strokeLinecap="round" strokeLinejoin="round">
    <circle r=".94" fill="#d8f3ea" stroke="#d9a520" strokeWidth=".09" />
    <path
      d="M0-.72C.3-.3.42-.12.42.1A.42.42 0 1 1-.42.1C-.42-.12-.3-.3 0-.72z"
      fill="#2f9fb8"
      stroke="#14566b"
      strokeWidth=".06"
    />
    <path
      d="M-.2.12A.22.22 0 0 0 0 .34"
      fill="none"
      stroke="#fff"
      strokeWidth=".08"
    />
    <path
      d="M-.72.42C-.5.78-.2.86 0 .74.2.86.5.78.72.42.42.44.14.52 0 .74-.14.52-.42.44-.72.42z"
      fill="#4f9d45"
      stroke="#25571f"
      strokeWidth=".06"
    />
  </g>
);
/** Mata di dalam matahari, di atas awan yang menipis */
export const ClearArt = () => (
  <g strokeLinecap="round" strokeLinejoin="round">
    <circle r=".94" fill="#bfe3f5" stroke="#d9a520" strokeWidth=".09" />
    <path
      d="M0-.74V-.6M-.44-.58L-.36-.46M.44-.58L.36-.46M-.72-.2L-.6-.16M.72-.2L.6-.16"
      fill="none"
      stroke="#e08a12"
      strokeWidth=".09"
    />
    <path
      d="M-.56.02Q0-.56.56.02 0 .5-.56.02z"
      fill="#fffaf0"
      stroke="#8a5a0c"
      strokeWidth=".07"
    />
    <circle cy="-.01" r=".2" fill="#e08a12" />
    <circle cy="-.01" r=".09" fill="#3a2415" />
    <path
      d="M-.6.62a.15.15 0 0 1 .06-.28.24.24 0 0 1 .42-.02.2.2 0 0 1 .34.02.2.2 0 0 1 .34.02.14.14 0 0 1 .04.26z"
      fill="#fff"
      stroke="#8fb2c6"
      strokeWidth=".04"
    />
  </g>
);
export const StormArt = () => (
  <g strokeLinecap="round" strokeLinejoin="round">
    <circle r=".94" fill="#1b2a55" stroke="#d9a520" strokeWidth=".09" />
    <path
      d="M0 .66V-.62M-.36-.52V-.2A.36.3 0 0 0 .36-.2V-.52"
      fill="none"
      stroke="#ffd34d"
      strokeWidth=".13"
    />
    <path
      d="M-.12-.5L0-.74.12-.5M-.46-.4L-.36-.62-.26-.4M.26-.4L.36-.62.46-.4"
      fill="#ffd34d"
      stroke="#ffd34d"
      strokeWidth=".05"
    />
    <path
      d="M-.74.36C-.56.16-.4.16-.25.36-.08.56.08.56.25.36.4.16.56.16.74.36M-.56.62C-.42.48-.3.48-.18.62-.06.74.06.74.18.62.3.48.42.48.56.62"
      fill="none"
      stroke="#7fd0ea"
      strokeWidth=".1"
    />
  </g>
);
export const SKY_ART: Record<Langit, ReactNode> = {
  hujan: <RainArt />,
  badai: <StormArt />,
  cerah: <ClearArt />,
};
export const WindArt = () => (
  <g className="jg-wind">
    <path d="M-.42-.18H.18A.14.14 0 1 0 .06-.36M-.42.02H.34A.15.15 0 1 1 .2.2M-.42.22H-.02A.12.12 0 1 1-.12.38" />
  </g>
);

/** Retakan di wilayah gempa, dan angka asli yang dicoret di petak yang angkanya sedang bertukar */
export function AlamPieces({ game }: { game: RempahView }) {
  const a = game.jagat!.alam,
    sky = game.jagat!.langit,
    { cells } = gridOf(game.map.size);
  return (
    <>
      {sky?.tiles.map((c) => (
        <g
          key={`w${c}`}
          className={`jg-cuaca ${sky.kind}${sky.on ? " on" : ""}`}
        >
          <polygon points={hex(cells[c].x, cells[c].y, 0.9)} />
          <g transform={`translate(${cells[c].x - 0.5} ${cells[c].y - 0.34})`}>
            <circle r=".24" />
            {sky.kind === "hujan" ? (
              <text y=".09">x2</text>
            ) : (
              <path d="M-.09-.09L.09.09M-.09.09L.09-.09" />
            )}
          </g>
        </g>
      ))}
      {a && <AlamMarks a={a} cells={cells} />}
    </>
  );
}
function AlamMarks({
  a,
  cells,
}: {
  a: NonNullable<NonNullable<RempahView["jagat"]>["alam"]>;
  cells: { x: number; y: number }[];
}) {
  return (
    <>
      {a.kind === "gempa" &&
        (a.swaps.length ? a.swaps : a.plan)
          .map((s) => s.c)
          .map((c) => (
            <g key={c}>
              <polygon
                className="jg-shaky"
                points={hex(cells[c].x, cells[c].y, 0.92)}
              />
              <Cracks x={cells[c].x} y={cells[c].y} />
            </g>
          ))}
      {a.swaps.map((s) => (
        <g
          key={s.c}
          className={`jg-was${chance(s.to) > chance(s.was) ? " up" : ""}`}
          transform={`translate(${cells[s.c].x + 0.55} ${cells[s.c].y + 0.3})`}
        >
          <circle r=".22" />
          <text y=".09">{s.was}</text>
          <path d="M-.15.12L.15-.12" />
        </g>
      ))}
      {a.plan.map((s) => (
        <g
          key={`n${s.c}`}
          className={`jg-was next${chance(s.to) > chance(s.was) ? " up" : ""}`}
          transform={`translate(${cells[s.c].x + 0.55} ${cells[s.c].y + 0.3})`}
        >
          <circle r=".24" />
          <text y=".09">{s.to}</text>
        </g>
      ))}
    </>
  );
}

const when = (a: NonNullable<NonNullable<RempahView["jagat"]>["alam"]>) =>
  a.swaps.length ? `${a.left} putaran lagi` : "putaran depan";
export function AlamPill({
  game,
  onOpen,
}: {
  game: RempahView;
  onOpen: () => void;
}) {
  const a = game.jagat!.alam!;
  return (
    <button
      type="button"
      className={`jg-alam${a.swaps.length ? " on" : ""}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onOpen}
    >
      <b>{NAMES[a.kind]}</b>
      <small>{when(a)}</small>
    </button>
  );
}

export function SkyPill({
  game,
  onOpen,
}: {
  game: RempahView;
  onOpen: () => void;
}) {
  const s = game.jagat!.langit!;
  return (
    <button
      type="button"
      className={`jg-alam jg-sky ${s.kind}${s.on ? " on" : ""}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onOpen}
    >
      <svg viewBox="-1 -1 2 2" aria-hidden="true">
        {SKY_ART[s.kind]}
      </svg>
      <span>
        <b>{NAMES[s.kind]}</b>
        <small>{s.on ? `${s.left} putaran lagi` : "putaran depan"}</small>
      </span>
    </button>
  );
}
export function SkySheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const { kind, on, left, tiles, peek } = game.jagat!.langit!,
    { cells } = gridOf(game.map.size),
    mine = tiles.filter((c) =>
      game.towns.some((t) => t.p === view.you && cells[c].verts.includes(t.v)),
    ),
    risk = game.jagat!.risk.filter((e) =>
      game.routes.some((r) => r.e === e && r.p === view.you),
    ).length;
  return (
    <Modal
      label={NAMES[kind]}
      onClose={onClose}
      className="info rp-sheet jg-sheet"
    >
      <h2>
        {NAMES[kind]}{" "}
        <small>{on ? `${left} putaran lagi` : "putaran depan"}</small>
      </h2>
      {kind === "cerah" ? (
        <>
          <p>
            {on
              ? "Kabutnya sedang tipis untuk semua orang."
              : `Putaran depan kabutnya menipis untuk semua orang, lamanya ${lastOf(kind)} putaran.`}{" "}
            Bentuk daratan dan jenis petak di baliknya terlihat samar. Angka,
            harta, dan isi tambangnya tetap rahasia, dan petaknya belum terbuka.
          </p>
          {on && peek.some((x) => x.good >= 0) && (
            <p className="jg-barang" aria-label="Petak di balik kabut">
              {[...new Set(peek.map((x) => x.good))]
                .filter((g) => g >= 0)
                .sort(urut)
                .map((g) => (
                  <span key={g}>
                    <GoodIcon g={g} />
                    {peek.filter((x) => x.good === g).length} petak{" "}
                    {goodName(g).toLowerCase()}
                  </span>
                ))}
            </p>
          )}
          <p className="jg-note">
            Waktu yang pas untuk memilih arah jalur, kampung, atau kartu
            Teropong.
          </p>
        </>
      ) : kind === "hujan" ? (
        <p>
          {on
            ? "Hujan sedang turun."
            : `Hujan turun putaran depan, lamanya ${SKY_LAST} putaran.`}{" "}
          Petak bertanda <b>x2</b> panen dua kali lipat dari dadu, untuk semua
          yang tinggal di sana. Tempatnya diundi dari seluruh peta, jadi bisa
          juga di petak kosong atau di balik kabut. Kampung baru di petak
          bertanda langsung ikut dapat.
        </p>
      ) : (
        <>
          <p>
            {on
              ? "Badai sedang mengamuk."
              : `Badai datang putaran depan dan berlangsung ${SKY_LAST} putaran.`}{" "}
            Yang terjadi:
          </p>
          <ul className="jg-list">
            <li>
              <span>
                <b>Jembatan tanpa besi</b>
                <small>
                  {on
                    ? "Yang ditandai sudah dihantam di awal badai"
                    : `Yang dilingkari merah hancur, paling banyak ${WRECKS} tiap pemain. Yang diperkuat 1 besi selamat`}
                </small>
              </span>
            </li>
            <li>
              <span>
                <b>Panen</b>
                <small>
                  Petak bertanda silang tidak panen. Tambang dan petak di
                  sebelah benteng aman
                </small>
              </span>
            </li>
            <li>
              <span>
                <b>Laut gelap</b>
                <small>
                  Jalur baru di situ tambah 1 kayu, dan kolamnya tidak bisa
                  dijala
                </small>
              </span>
            </li>
          </ul>
          {!on && (
            <p className="jg-note">
              {risk
                ? `${risk} jembatanmu terancam. Perkuat dengan besi di giliranmu.`
                : "Tidak ada jembatanmu yang terancam."}
            </p>
          )}
        </>
      )}
      {kind !== "cerah" && (
        <>
          {" "}
          <h3>Petakmu</h3>
          {mine.length ? (
            <p>
              {mine
                .map((c) => `${goodName(game.map.good[c])} ${game.map.num[c]}`)
                .join(", ")}{" "}
              {kind === "hujan" ? "panen dua kali lipat" : "tidak panen"}.
            </p>
          ) : (
            <p className="muted">Tidak ada petakmu yang kena.</p>
          )}
        </>
      )}{" "}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

export function AlamSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const a = game.jagat!.alam!,
    { cells } = gridOf(game.map.size),
    on = a.swaps.length > 0;
  const mine = (c: number) =>
      game.towns.some((t) => t.p === view.you && cells[c].verts.includes(t.v)),
    hits = (on ? a.swaps : a.plan).filter((s) => mine(s.c));
  return (
    <Modal
      label={NAMES[a.kind]}
      onClose={onClose}
      className="info rp-sheet jg-sheet"
    >
      <h2>
        {NAMES[a.kind]} <small>{when(a)}</small>
      </h2>
      {on ? (
        <p>
          Angka{" "}
          {a.kind === "gempa"
            ? `${a.swaps.length} petak`
            : "semua petak selain tambang"}{" "}
          sedang bertukar. Dalam {a.left} putaran semuanya kembali. Angka kecil
          yang dicoret adalah angka aslinya.
        </p>
      ) : (
        <p>
          {a.kind === "gempa"
            ? "Putaran depan, petak yang retak bertukar angka."
            : "Putaran depan, angka semua petak selain tambang berganti."}{" "}
          Angka kecil di petaknya adalah angka barunya. Lamanya {ALAM_LAST}{" "}
          putaran, lalu kembali seperti semula.
        </p>
      )}
      <h3>Petakmu</h3>
      {hits.length ? (
        <ul className="jg-list">
          {hits.map((s) => {
            const up = chance(s.to) - chance(s.was);
            return (
              <li key={s.c}>
                <span>
                  <b>{goodName(game.map.good[s.c])}</b> {s.was} jadi {s.to}
                  <small>
                    {up > 0
                      ? "Lebih sering"
                      : up < 0
                        ? "Lebih jarang"
                        : "Sama sering"}{" "}
                    keluar: {chance(s.was)} titik jadi {chance(s.to)}
                  </small>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">Tidak ada petakmu yang berubah.</p>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
