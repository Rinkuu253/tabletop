// Aturan tambahan di darat dan pasar Jalur Rempah: gambarnya, dan gunung serta tikus yang bergerak di atas papan. Aturannya di server/src/rempah-darat.ts.
import { HamaPic } from "./hama";
import { type CSSProperties, type ReactNode } from "react";
import type { RempahView } from "../../server/src/protocol";
import { gridOf } from "../../server/src/rempah-map";
import { onTile, type Box } from "./RempahCamera";

const INK = {
  stroke: "#1b1512",
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
/** Gambar 48 x 48, dipakai di papan, lobby, dan panduan */
export const LAND_ART = {
  gunung: (
    <>
      <path d="M3 43L18 17h12l15 26z" fill="#8a5a3c" {...INK} />
      <path d="M18 17h12l3 6-5 5-4-5-4 6-5-5z" fill="#ff7a2e" {...INK} />
      <path
        d="M24 23v13"
        fill="none"
        stroke="#ffd34d"
        strokeWidth="3.600"
        strokeLinecap="round"
      />
      <path
        d="M16 12a5 5 0 0 1 3-9 7 7 0 0 1 12 1 5 5 0 0 1 1 8z"
        fill="#c9c4bd"
        {...INK}
      />
    </>
  ),
  tikus: (
    <>
      <path
        d="M36 34c9 2 10-8 5-10"
        fill="none"
        {...INK}
        strokeWidth="3.400"
        stroke="#d98a94"
      />
      <path d="M7 36c0-14 8-20 18-20 9 0 14 8 14 20z" fill="#8d8794" {...INK} />
      <circle cx="17" cy="15" r="6" fill="#d98a94" {...INK} />
      <path d="M7 36c-6 0-6-5-2-7l6-9" fill="#8d8794" {...INK} />
      <circle cx="13" cy="26" r="2" />
      <path
        d="M2 32l-1-3M9 33l9-2M9 35l9 1"
        fill="none"
        {...INK}
        strokeWidth="1.300"
      />
    </>
  ),
  harga: (
    <>
      <circle cx="17" cy="27" r="14" fill="#f2b92e" {...INK} />
      <circle
        cx="17"
        cy="27"
        r="9"
        fill="#ffd34d"
        {...INK}
        strokeWidth="1.300"
      />
      <path
        d="M17 21v12M13 24h6a2.500 2.500 0 0 1 0 5h-4"
        fill="none"
        {...INK}
        strokeWidth="2.200"
      />
      <path
        d="M39 21V5M33 11l6-7 6 7"
        fill="none"
        {...INK}
        stroke="#2f9a57"
        strokeWidth="4"
      />
      <path
        d="M39 28v16M33 38l6 7 6-7"
        fill="none"
        {...INK}
        stroke="#d9412f"
        strokeWidth="4"
      />
    </>
  ),
  demam: (
    <>
      <path d="M6 40l12-13 8 7L42 13" fill="none" {...INK} strokeWidth="8" />
      <path
        d="M6 40l12-13 8 7L42 13"
        fill="none"
        {...INK}
        stroke="#e5533a"
        strokeWidth="4.600"
      />
      <path d="M31 10h13v13z" fill="#e5533a" {...INK} />
    </>
  ),
  capek: (
    <>
      <path d="M5 26L24 9l19 17-19 17z" fill="#b98a5a" {...INK} />
      <path
        d="M24 9l-4 10 6 6-5 8 3 10M20 19l-8 5M26 25l9 3"
        fill="none"
        {...INK}
        strokeWidth="2.400"
      />
    </>
  ),
};
export const LandPic = ({ id }: { id: keyof typeof LAND_ART }) => (
  <svg className="rp-pic" viewBox="0 0 48 48" aria-hidden="true">
    {LAND_ART[id]}
  </svg>
);

/** Titik jingga di samping angka: sudah berapa kali petak ini panen sejak angkanya terakhir turun */
export function Wear({ game }: { game: RempahView }) {
  const { cells } = gridOf(game.map.size);
  return (
    <g className="rp-wear">
      {game.land?.wear.flatMap((n, c) =>
        Array.from({ length: n }, (_, i) => (
          <circle
            key={`${c}-${i}`}
            cx={cells[c].x + 0.5}
            cy={cells[c].y + 0.5 - i * 0.18}
            r=".07"
          />
        )),
      )}
    </g>
  );
}

/** Gunung dan tikus: elemen HTML, supaya gerakannya tidak menggambar ulang papan */
export function LandLife({
  view,
  game,
  u,
}: {
  view: Box;
  game: RempahView;
  u: number;
}) {
  const { land } = game;
  if (!land) return null;
  const { cells } = gridOf(game.map.size),
    spot = (c: number, cls: string, body: ReactNode) => (
      <div
        key={cls}
        className={`rp-at ${cls}`}
        style={
          {
            transform: onTile(cells[c], view),
            "--u": `${u}px`,
          } as CSSProperties
        }
      >
        {body}
      </div>
    );
  return (
    <>
      {land.volcano &&
        spot(
          land.volcano.at,
          `rp-gunung${land.volcano.ash ? " ash" : ""}`,
          <>
            <svg viewBox="0 0 48 48">{LAND_ART.gunung}</svg>
            {[0, 1, 2].map((i) => (
              <i key={i} style={{ animationDelay: `${i * -0.9}s` }} />
            ))}
          </>,
        )}
      {land.rat >= 0 &&
        spot(
          land.rat,
          "rp-tikus",
          <i>
            {game.jagat ? (
              <HamaPic />
            ) : (
              <svg viewBox="0 0 48 48">{LAND_ART.tikus}</svg>
            )}
          </i>,
        )}
    </>
  );
}
