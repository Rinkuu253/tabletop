// Armada Kabut Hitam dan misi penjelajah di Jagat Rempah: gambar di papan, tombol di pojok peta, dan lembarnya. Aturannya di server/src/jagat-armada.ts.
import type { ReactNode } from "react";
import {
  FLEET,
  FLEET_LEAD,
  GUARD_WORTH,
  HERO_POINTS,
  HERO_TIE,
  MISSION_POINTS,
  MISSIONS,
  RANSACK,
  SHARE_COINS,
  type Mission,
} from "../../server/src/jagat-armada";
import { SECRET_POINTS } from "../../server/src/jagat-babak3";
import type { RempahView, RoomView } from "../../server/src/protocol";
import { gridOf, ORE } from "../../server/src/rempah-map";
import { goodName } from "./rasa";
import { Modal } from "./Modal";
import { act } from "./net";
import { nameIn } from "./parts";
import { GoodIcon } from "./rempahart";
import "./rempah.css";

/** Kapal perang berlayar hitam, dalam kotak -1 sampai 1 */
export const FleetArt = () => (
  <g
    stroke="#0c0f18"
    strokeWidth=".06"
    strokeLinejoin="round"
    strokeLinecap="round"
  >
    <path
      d="M-.4.3V-.62M.08.3V-.86M.5.3V-.5"
      stroke="#3a2a22"
      strokeWidth=".09"
    />
    <path
      d="M-.72-.46Q-.4-.3-.12-.46-.06-.1-.14.14-.42.02-.72.14-.62-.16-.72-.46z"
      fill="#2a2338"
    />
    <path
      d="M-.24-.68Q.1-.5.42-.68.5-.24.4.1.08-.04-.24.1-.14-.28-.24-.68z"
      fill="#3a2f52"
    />
    <path
      d="M.34-.36Q.54-.26.76-.36.8-.1.74.12.54.04.34.12.4-.1.34-.36z"
      fill="#2a2338"
    />
    <path d="M.08-.86L.38-.94.08-1.02z" fill="#c4382f" />
    <circle cx=".09" cy="-.32" r=".12" fill="#e9e2f5" stroke="none" />
    <circle cx=".04" cy="-.33" r=".03" fill="#0c0f18" stroke="none" />
    <circle cx=".14" cy="-.33" r=".03" fill="#0c0f18" stroke="none" />
    <path d="M-.9.18H.94Q.84.62.48.66H-.5Q-.8.6-.9.18z" fill="#4a2f2a" />
    <path d="M-.8.34H.86" stroke="#c4382f" strokeWidth=".07" fill="none" />
    <path
      d="M-.5.48h.01M-.2.48h.01M.1.48h.01M.4.48h.01"
      stroke="#ffb52e"
      strokeWidth=".12"
    />
  </g>
);

export function FleetPieces({ game }: { game: RempahView }) {
  const f = game.jagat!.fleet,
    { cells } = gridOf(game.map.size);
  if (!f || f.at < 0) return null;
  const { x, y } = cells[f.at];
  return (
    <g
      className="jg-hero jg-armada"
      style={{ transform: `translate(${x}px, ${y}px)` }}
    >
      <ellipse cy=".42" rx="1.25" ry=".4" className="kabut" />
      <g transform="translate(-.62 -.12) scale(.42)">
        <FleetArt />
      </g>
      <g transform="translate(.62 -.06) scale(.42)">
        <FleetArt />
      </g>
      <g transform="translate(0 .06) scale(.72)">
        <FleetArt />
      </g>
    </g>
  );
}

const sums = (game: RempahView) => {
  const f = game.jagat!.fleet!;
  return { ...f, sum: f.guard.reduce((a, n) => a + n, 0) };
};
const when = (n: number) =>
  n <= 1 ? "tiba putaran depan" : `tiba ${n} putaran lagi`;
export function FleetPill({
  game,
  onOpen,
}: {
  game: RempahView;
  onOpen: () => void;
}) {
  const { left, need, sum } = sums(game);
  return (
    <button
      type="button"
      className={`jg-alam jg-sky armada${sum >= need ? " aman" : ""}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onOpen}
    >
      <svg viewBox="-1.05 -1.1 2.1 2" aria-hidden="true">
        <FleetArt />
      </svg>
      <span>
        <b>
          Pertahanan {sum}/{need}
        </b>
        <small>{when(left)}</small>
      </span>
    </button>
  );
}

export function FleetSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const { left, need, share, guard, sum } = sums(game),
    me = game.players.findIndex((p) => p.id === view.you),
    turn = game.turn === view.you && game.phase === "main" && !game.winner;
  const have = (i: number) =>
      i < ORE ? game.hand[i] : game.jagat!.metals[i - ORE],
    short = share[me] - guard[me];
  return (
    <Modal label={FLEET} onClose={onClose} className="info rp-sheet jg-sheet">
      <h2>
        {FLEET} <small>{when(left)}</small>
      </h2>
      <div className={`jg-tahan${sum >= need ? " aman" : ""}`}>
        <svg viewBox="-1.05 -1.1 2.1 2" aria-hidden="true">
          <FleetArt />
        </svg>
        <div>
          <b>
            {sum >= need
              ? "Pertahanan sudah cukup"
              : `Kurang ${need - sum} lagi`}
          </b>
          <i>
            <u style={{ width: `${Math.min(100, (sum / need) * 100)}%` }} />
          </i>
          <small>
            {sum} dari {need}
          </small>
        </div>
      </div>
      <div className="jg-cols">
        <section>
          <h3>Bagian tiap pemain</h3>
          <ul className="jg-bela">
            {game.players.map((p, i) => (
              <li key={p.id} className={i === me ? "you" : ""}>
                <span>
                  <u style={{ background: `var(--s${i})` }} />
                  {i === me ? "Kamu" : nameIn(view, p.id)}
                </span>
                <b className={guard[i] >= share[i] ? "ok" : ""}>
                  {guard[i]}/{share[i]}
                </b>
              </li>
            ))}
          </ul>
          <p className="muted">
            Bagian dihitung waktu armadanya terlihat. Makin banyak bandar dan
            keraton, makin besar. Tiap benteng dihitung 1 tanpa dibayar.
          </p>
        </section>
        <section>
          <h3>
            Setor{" "}
            <small>
              {!turn
                ? "di giliranmu"
                : short > 0
                  ? `bagianmu kurang ${short}`
                  : "bagianmu sudah cukup"}
            </small>
          </h3>
          <div className="jg-setor">
            {GUARD_WORTH.map(([i, n]) => (
              <button
                key={i}
                type="button"
                className="btn"
                disabled={!turn || !have(i)}
                aria-label={`Setor 1 ${goodName(i)}, pertahanan tambah ${n}`}
                onClick={() => act({ t: "bela", item: i })}
              >
                <GoodIcon g={i} />
                <span>
                  {goodName(i)} <small>punya {have(i)}</small>
                </span>
                <b>+{n}</b>
              </button>
            ))}
          </div>
        </section>
      </div>
      <ul className="jg-hasil">
        <li>
          <b>Cukup:</b> yang paling banyak melebihi bagiannya dapat{" "}
          {HERO_POINTS} poin, atau {HERO_TIE} poin kalau seri. Semua yang
          memenuhi bagiannya dapat {SHARE_COINS} koin.
        </li>
        <li>
          <b>Kurang:</b> yang paling kurang dari bagiannya kehilangan 1 bandar,
          kembali jadi kampung. Kalau tidak punya bandar, hilang {RANSACK}{" "}
          barang.
        </li>
      </ul>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

const INK = {
  stroke: "#1b1512",
  strokeWidth: 2.2,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
/** Lambang tiap misi, 48 x 48 */
export const MISSION_ART: Record<Mission, ReactNode> = {
  peta: (
    <>
      <path
        d="M4 11l13-5 14 5 13-5v31l-13 5-14-5-13 5z"
        fill="#f3dfb0"
        {...INK}
      />
      <path d="M17 6v31M31 11v31" {...INK} strokeWidth="1.400" />
      <path
        d="M9 31c5-10 9-5 14-11s8-3 13-9"
        fill="none"
        stroke="#b3261e"
        strokeWidth="2.600"
        strokeDasharray="4 3"
      />
    </>
  ),
  harta: (
    <>
      <path d="M6 24h36v16H6z" fill="#a4682f" {...INK} />
      <path d="M6 24c0-16 36-16 36 0z" fill="#c4843f" {...INK} />
      <rect
        x="19"
        y="20"
        width="10"
        height="11"
        rx="2"
        fill="#ffd34d"
        {...INK}
      />
    </>
  ),
  ikan: (
    <>
      <path d="M31 24l13-9v18z" fill="#3f7fc4" {...INK} />
      <path
        d="M4 24c6-14 24-14 30 0-6 14-24 14-30 0z"
        fill="#5fa3e0"
        {...INK}
      />
      <circle cx="12" cy="21" r="2.200" fill="#1b1512" />
    </>
  ),
  tanah: (
    <>
      <path d="M4 40L18 12l8 14 6-9 12 23z" fill="#8d8794" {...INK} />
      <path
        d="M18 12l5 9-4 2-4-1-2 1z"
        fill="#fff"
        {...INK}
        strokeWidth="1.400"
      />
      <circle cx="38" cy="10" r="5" fill="#ffd34d" {...INK} />
    </>
  ),
  kota: (
    <>
      <path d="M8 40V22h12v18zM28 40V22h12v18z" fill="#fff3da" {...INK} />
      <path d="M5 23l9-8 9 8zM25 23l9-8 9 8z" fill="#c4432f" {...INK} />
      <path d="M18 40V14h12v26z" fill="#fff8ea" {...INK} />
      <path d="M15 15L24 4l9 11z" fill="#2f7f8f" {...INK} />
    </>
  ),
  logam: (
    <>
      <path d="M12 42L32 14" {...INK} stroke="#7a4522" strokeWidth="5" />
      <path
        d="M14 10C26 4 38 8 44 22 34 14 26 12 14 10z"
        fill="#9aa3b5"
        {...INK}
      />
      <path d="M6 40l6-8 8 8z" fill="#ffd34d" {...INK} />
    </>
  ),
  pulau: (
    <>
      <path d="M3 38c6-14 36-14 42 0z" fill="#f1dfb0" {...INK} />
      <path
        d="M22 32c0-8 0-12 3-17"
        fill="none"
        stroke="#7a4522"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M25 15C18 6 9 9 8 16c6-3 11-2 17-1zM25 15c4-9 14-9 17-1-7-1-11 0-17 1z"
        fill="#3f9a55"
        {...INK}
      />
    </>
  ),
};
export const MissionPic = ({ id }: { id: Mission }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    {MISSION_ART[id]}
  </svg>
);

/** Semua misi ronde ini dan kemajuan tiap pemain */
export function MissionSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const { quests, secrets } = game.jagat!,
    me = game.players.findIndex((p) => p.id === view.you);
  return (
    <Modal
      label="Misi penjelajah"
      onClose={onClose}
      className="info rp-sheet jg-sheet"
    >
      {secrets.length > 0 && (
        <>
          <h2>Misi rahasiamu</h2>
          <p>
            Cuma kamu yang lihat. Dihitung sejak babak 3, masing-masing{" "}
            <b>{SECRET_POINTS} poin</b>.
          </p>
          <ul className="jg-rahasia">
            {secrets.map((s) => (
              <li key={s.name} className={s.done ? "done" : ""}>
                <b>{s.name}</b>
                <span>{s.note}</span>
                <em>{s.done ? `+${SECRET_POINTS}` : `${s.at}/${s.goal}`}</em>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>Misi penjelajah</h2>
      <p>
        Yang pertama selesai dapat <b>{MISSION_POINTS[0]} poin</b>, yang kedua{" "}
        <b>{MISSION_POINTS[1]} poin</b>. Dihitung otomatis.
      </p>
      <ul className="jg-misi">
        {quests.map((q) => {
          const { name, about, goal } = MISSIONS[q.id],
            done = q.by.includes(view.you),
            shut = !done && q.by.length >= MISSION_POINTS.length;
          return (
            <li key={q.id} className={done ? "done" : shut ? "shut" : ""}>
              <MissionPic id={q.id} />
              <div>
                <b>{name}</b>
                <p>{about}</p>
                <ol>
                  {game.players.map((p, i) => (
                    <li
                      key={p.id}
                      className={i === me ? "you" : ""}
                      title={nameIn(view, p.id)}
                    >
                      <small>{i === me ? "Kamu" : nameIn(view, p.id)}</small>
                      <i>
                        <u
                          style={{
                            width: `${Math.min(100, (q.at[i] / goal) * 100)}%`,
                            background: `var(--s${i})`,
                          }}
                        />
                      </i>
                      <span>
                        {Math.min(goal, q.at[i])}/{goal}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
              <em>
                {done
                  ? `+${MISSION_POINTS[q.by.indexOf(view.you)]}`
                  : shut
                    ? "habis"
                    : `+${MISSION_POINTS[q.by.length]}`}
              </em>
            </li>
          );
        })}
      </ul>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
export const missionsLeft = (game: RempahView) =>
  game.jagat!.quests.filter((q) => q.by.length < MISSION_POINTS.length).length +
  game.jagat!.secrets.filter((s) => !s.done).length;
export const FleetRules = () => (
  <ul>
    <li>
      Mulai babak 2, <b>{FLEET}</b> terlihat {FLEET_LEAD} putaran sebelum tiba.
      Kekuatannya dan bagian tiap pemain langsung tertulis.
    </li>
    <li>
      Ketuk tombol <b>Pertahanan</b> di pojok peta, lalu setor di giliranmu:{" "}
      {GUARD_WORTH.map(([i, n]) => `${goodName(i).toLowerCase()} ${n}`).join(
        ", ",
      )}
      . Tiap benteng dihitung 1.
    </li>
    <li>
      Bagianmu 2, ditambah separuh dari jumlah bandarmu. Keraton dihitung dua
      bandar.
    </li>
    <li>
      <b>Kalau cukup,</b> yang paling banyak melebihi bagiannya dapat{" "}
      {HERO_POINTS} poin ({HERO_TIE} kalau seri), dan semua yang memenuhi
      bagiannya dapat {SHARE_COINS} koin.
    </li>
    <li>
      <b>Kalau kurang,</b> yang paling kurang dari bagiannya kehilangan 1 bandar
      yang panennya paling sedikit. Keraton aman. Yang tidak punya bandar
      kehilangan {RANSACK} barang.
    </li>
  </ul>
);
