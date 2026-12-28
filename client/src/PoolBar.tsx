// Deretan bola di samping meja: urutan 9-ball dan bola kacau yang masih berlaku, serta penjelasannya.
import { useState, type CSSProperties, type ReactNode } from "react";
import { MAGIC } from "../../server/src/pool-modes";
import type { Magic, MagicId, PoolView } from "../../server/src/protocol";
import { isOut } from "../../server/src/table8";
import { Book, Grid } from "./panduan";
import { ICON, inkOf } from "./pooltable";
import "./pool.css";

export const MagicPic = ({ id }: { id: MagicId }) => (
  <i className="pb-pic" style={{ background: MAGIC[id].color }}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON[id]} fillRule="evenodd" />
    </svg>
  </i>
);
const Ball = ({ n }: { n: number }) => (
  <i
    className={`pb-ball${n > 8 ? " half" : ""}`}
    style={{ "--b": inkOf(n) } as CSSProperties}
  >
    <b>{n}</b>
  </i>
);

/** Ubin bola kacau di lobby */
export const POOL_ART = {
  tint: "#ffd9cf",
  art: (
    <>
      <circle
        cx="21"
        cy="28"
        r="16"
        fill="#1f56b8"
        stroke="#1b1512"
        strokeWidth="1.800"
      />
      <circle cx="21" cy="28" r="7.500" fill="#f6f1e3" />
      <text
        x="21"
        y="32"
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        fill="#1b1512"
      >
        2
      </text>
      <path
        d="M36 1.500l2.600 6.300 6.600-1.600-3.300 5.900 5.300 4.200-6.700 1.200.200 6.800-4.700-4.900-4.700 4.900.200-6.800-6.700-1.200 5.300-4.200-3.300-5.900 6.600 1.600z"
        fill="#ff4b33"
        stroke="#1b1512"
        strokeWidth="1.600"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="13.500" r="3.500" fill="#ffd34d" />
    </>
  ),
};

export function MagicGuide({
  magic,
  balls,
  onClose,
}: {
  magic?: Magic;
  balls?: number[];
  onClose: () => void;
}) {
  const at = (id: MagicId) =>
    Number(
      Object.entries(magic ?? {}).find(
        ([b, x]) => x === id && balls && !isOut(balls, Number(b)),
      )?.[0] ?? 0,
    );
  const all = (Object.keys(MAGIC) as MagicId[]).filter(
    (id) => !magic || at(id),
  );
  return (
    <Book
      title="Bola kacau"
      color="#a32c1c"
      done="Mengerti"
      onClose={onClose}
      chapters={[
        {
          id: "kartu",
          name: "Bola",
          line: magic ? "Yang masih di meja" : "Bola dengan efek sendiri",
          body: (
            <>
              {!magic && (
                <p>
                  Tiap babak beberapa bola diacak punya efek, ditandai lencana
                  berwarna. Bola 8 dan bola 9 selalu biasa.
                </p>
              )}
              <Grid
                wide
                items={all.map((id) => ({
                  art: <MagicPic id={id} />,
                  name: `${MAGIC[id].name}${at(id) > 0 ? `, bola ${at(id)}` : ""}`,
                  about: MAGIC[id].about,
                }))}
              />
              {magic && !all.length && (
                <p>Tidak ada lagi, semuanya bola biasa.</p>
              )}
            </>
          ),
        },
      ]}
    />
  );
}

export function PoolBar({
  game,
}: {
  game: Pick<PoolView, "balls" | "nine" | "magic">;
}) {
  const { balls, nine, magic } = game,
    [open, setOpen] = useState(false);
  if (!nine && !magic) return null;
  const all = nine
      ? [1, 2, 3, 4, 5, 6, 7, 8, 9]
      : Object.keys(magic!).map(Number),
    left = all.filter((n) => !isOut(balls, n));
  const items: ReactNode = left.map((n, i) => (
    <span key={n} className={nine && !i ? "next" : ""}>
      <Ball n={n} />
      {magic?.[n] && <MagicPic id={magic[n]} />}
    </span>
  ));
  const label = nine
    ? `Sisa bola ${left.join(", ")}. Berikutnya bola ${left[0]}`
    : left.map((n) => `Bola ${n} ${MAGIC[magic![n]].name}`).join(", ");
  return (
    <>
      {magic ? (
        <button
          type="button"
          className="pl-bar"
          aria-label={`${label}. Lihat arti bola kacau`}
          onClick={() => setOpen(true)}
        >
          {items}
          <em>?</em>
        </button>
      ) : (
        <div className="pl-bar" role="img" aria-label={label}>
          {items}
        </div>
      )}
      {open && magic && (
        <MagicGuide
          magic={magic}
          balls={balls}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
