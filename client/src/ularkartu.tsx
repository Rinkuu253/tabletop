// Kartu iseng Ular Tangga: gambarnya, baris kartu di tangan, lembar untuk memainkannya, dan panduannya.
import { useState, type ReactNode } from "react";
import type { IsengId, RoomView, UlarView } from "../../server/src/protocol";
import { GIFTS, HOLD, ISENG, START } from "../../server/src/ular-kartu";
import { Modal } from "./Modal";
import { Book, Box, Grid, Steps } from "./panduan";
import { act } from "./net";
import { nameIn } from "./parts";
import "./ular.css";

const INK = {
  stroke: "#1b1512",
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const Pin = ({
  x,
  y,
  c,
  k = 1,
}: {
  x: number;
  y: number;
  c: string;
  k?: number;
}) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path
      d="M0 14C-4 8-10 4-10-4a10 10 0 0 1 20 0C10 4 4 8 0 14z"
      fill={c}
      {...INK}
    />
    <circle cy="-4" r="4" fill="#fff" {...INK} strokeWidth="1.200" />
  </g>
);
const Snaky = ({ c = "#5fae4b" }: { c?: string }) => (
  <>
    <path
      d="M10 40c-6-9 6-12 12-10s14-1 9-9"
      fill="none"
      {...INK}
      strokeWidth="10"
    />
    <path
      d="M10 40c-6-9 6-12 12-10s14-1 9-9"
      fill="none"
      stroke={c}
      strokeWidth="6.500"
      strokeLinecap="round"
    />
    <ellipse cx="30" cy="14" rx="9.500" ry="8.500" fill={c} {...INK} />
    <circle
      cx="26.500"
      cy="12"
      r="2.600"
      fill="#fff"
      {...INK}
      strokeWidth="1"
    />
    <circle
      cx="33.500"
      cy="12"
      r="2.600"
      fill="#fff"
      {...INK}
      strokeWidth="1"
    />
    <path
      d="M30 20v5l-2 3M30 25l2 3"
      fill="none"
      stroke="#d9412f"
      strokeWidth="1.800"
      strokeLinecap="round"
    />
  </>
);
export const ISENG_ART: Record<IsengId, { tint: string; art: ReactNode }> = {
  tukar: {
    tint: "#d7e6fb",
    art: (
      <>
        <Pin x={12} y={27} c="#d9412f" k={0.95} />
        <Pin x={36} y={27} c="#2f6fd0" k={0.95} />
        <path
          d="M14 8c5-5 15-5 20-1M35 2v6h-6M34 45c-5 3-15 3-20-1M13 49v-6h6"
          fill="none"
          {...INK}
          strokeWidth="2.600"
        />
      </>
    ),
  },
  pasang: { tint: "#d5efdc", art: <Snaky /> },
  kebal: {
    tint: "#ffeec2",
    art: (
      <>
        <path
          d="M24 4l17 6v13c0 11-7 18-17 22C14 41 7 34 7 23V10z"
          fill="#f2b92e"
          {...INK}
        />
        <path d="M24 9l12 4v10c0 8-5 13-12 16z" fill="#ffdf83" />
        <g transform="translate(9 9) scale(.62)">
          <Snaky c="#8a55c4" />
        </g>
        <path
          d="M13 15l22 21"
          stroke="#d9412f"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  pilih: {
    tint: "#e9dffb",
    art: (
      <>
        <rect
          x="7"
          y="17"
          width="26"
          height="26"
          rx="6"
          fill="#fff"
          {...INK}
          transform="rotate(-8 20 30)"
        />
        {[
          [13, 25],
          [13, 31],
          [13, 37],
          [26, 23],
          [26, 29],
          [26, 35],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.300" fill="#1b1512" />
        ))}
        <path
          d="M36 3l2.500 6 6 2.500-6 2.500-2.500 6-2.500-6-6-2.500 6-2.500z"
          fill="#f2b92e"
          {...INK}
        />
      </>
    ),
  },
  dorong: {
    tint: "#ffd9cf",
    art: (
      <>
        <Pin x={13} y={25} c="#5b2f8c" />
        <path d="M46 20H33v-5L22 25l11 10v-5h13z" fill="#d9412f" {...INK} />
        <path d="M4 43h20" {...INK} />
      </>
    ),
  },
  tidur: {
    tint: "#dfe3ee",
    art: (
      <>
        <path
          d="M30 28A17 17 0 1 1 22 6a14 14 0 0 0 8 22z"
          fill="#ffd97a"
          {...INK}
        />
        <path
          d="M28 6h10L28 17h10M37 22h8l-8 9h8"
          fill="none"
          {...INK}
          strokeWidth="2.800"
        />
      </>
    ),
  },
  dobel: {
    tint: "#cfeeee",
    art: (
      <>
        <rect
          x="4"
          y="12"
          width="21"
          height="21"
          rx="5"
          fill="#fff"
          {...INK}
          transform="rotate(-10 14 22)"
        />
        <circle cx="10" cy="19" r="2.200" />
        <circle cx="19" cy="26" r="2.200" />
        <circle cx="14.500" cy="22.500" r="2.200" />
        <circle cx="33" cy="32" r="13" fill="#d9412f" {...INK} />
        <text
          x="33"
          y="37"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill="#fff"
        >
          2x
        </text>
      </>
    ),
  },
};
export const IsengPic = ({ id }: { id: IsengId }) => (
  <i className="uk-pic" style={{ background: ISENG_ART[id].tint }}>
    <svg viewBox="0 0 48 50" aria-hidden="true">
      {ISENG_ART[id].art}
    </svg>
  </i>
);

/** `placing`: sedang memilih petak untuk ular kecil */
export function IsengHand({
  view,
  game,
  busy,
  placing,
  onPlace,
}: {
  view: RoomView;
  game: UlarView;
  busy: boolean;
  placing: boolean;
  onPlace: (on: boolean) => void;
}) {
  const { hand, canPlay } = game.iseng!,
    [open, setOpen] = useState<IsengId | null>(null);
  const ready = canPlay && !busy,
    card = open && hand.includes(open) ? ISENG[open] : null,
    close = () => setOpen(null);
  /** Lawan yang tidak bisa dikenai kartu ini */
  const immune = (p: UlarView["players"][number]) =>
    open === "tidur"
      ? game.iseng!.players.some((q) => q.id === p.id && q.tidur)
      : open === "dorong"
        ? p.pos < 2
        : p.pos === game.players.find((q) => q.id === view.you)?.pos;
  const play = (more: { q?: string; n?: number } = {}) => {
    act({ t: "iseng", card: card!.id, ...more });
    close();
  };
  if (placing)
    return (
      <div className="uk-place">
        <IsengPic id="pasang" />
        <span>
          <b>Ketuk petak yang menyala</b>untuk menaruh ular kecil
        </span>
        <button type="button" className="btn" onClick={() => onPlace(false)}>
          Batal
        </button>
      </div>
    );
  return (
    <div
      className="uk-hand"
      role="group"
      aria-label={`Kartu isengmu, ${hand.length}`}
    >
      {hand.map((id, i) => (
        <button
          key={i}
          type="button"
          className={ready ? "" : "idle"}
          onClick={() => setOpen(id)}
        >
          <IsengPic id={id} />
          <span>{ISENG[id].name}</span>
        </button>
      ))}
      {Array.from({ length: HOLD - hand.length }, (_, i) => (
        <i key={`kosong${i}`} className="none" aria-hidden="true" />
      ))}
      {card && (
        <Modal label={card.name} onClose={close} className="uk-sheet">
          <header>
            <IsengPic id={card.id} />
            <div>
              <h2>{card.name}</h2>
              <p>{card.about}</p>
            </div>
          </header>
          {!ready ? (
            <p className="muted">
              {game.canRoll && !busy
                ? "Kamu sudah memainkan satu kartu. Lempar dadu dulu."
                : "Kartu dimainkan di giliranmu, sebelum melempar dadu."}
            </p>
          ) : card.pick === "lawan" ? (
            <div className="uk-foes">
              {game.players.map(
                (p, i) =>
                  p.id !== view.you && (
                    <button
                      key={p.id}
                      type="button"
                      className="btn"
                      disabled={immune(p)}
                      onClick={() => play({ q: p.id })}
                    >
                      <i className={`dot p${i}`} />
                      <span>{nameIn(view, p.id)}</span>
                      <small>petak {p.pos}</small>
                    </button>
                  ),
              )}
            </div>
          ) : card.pick === "angka" ? (
            <div className="uk-dice">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="btn"
                  onClick={() => play({ n })}
                >
                  {n}
                </button>
              ))}
            </div>
          ) : card.pick === "petak" ? (
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                close();
                onPlace(true);
              }}
            >
              Pilih petaknya
            </button>
          ) : (
            <button
              type="button"
              className="btn primary"
              onClick={() => play()}
            >
              Pakai kartu ini
            </button>
          )}
          <button type="button" className="btn" onClick={close}>
            {ready ? "Simpan dulu" : "Tutup"}
          </button>
        </Modal>
      )}
    </div>
  );
}

export function IsengGuide({ onClose }: { onClose: () => void }) {
  return (
    <Book
      title="Kartu iseng"
      color="#6a3ea1"
      done="Mengerti"
      onClose={onClose}
      chapters={[
        {
          id: "kartu",
          name: "Kartu",
          line: "Senjata buat ngisengin",
          body: (
            <>
              <Box title="Caranya" tint="sun">
                <Steps
                  items={[
                    [
                      "cards",
                      `Mulai dengan ${START} kartu`,
                      `Paling banyak ${HOLD} di tangan.`,
                    ],
                    ["bolt", "Mainkan satu", "Sebelum melempar dadu."],
                    [
                      "gift",
                      "Cari petak kado",
                      `Ada ${GIFTS}. Berhenti di situ dapat kartu baru.`,
                    ],
                  ]}
                />
              </Box>
              <Grid
                wide
                items={Object.values(ISENG).map((c) => ({
                  art: <IsengPic id={c.id} />,
                  name: c.name,
                  about: c.about,
                }))}
              />
            </>
          ),
        },
      ]}
    />
  );
}
