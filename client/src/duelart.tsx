// Gambar Duel Pendekar: lambang tiap jurus, lambang perguruan, muka kartu, dan kotak di halaman depan. Semua digambar sendiri.
import type { CSSProperties, ReactNode } from "react";
import {
  cardText,
  CARDS,
  SCHOOLS,
  TYPE_NAME,
  type SchoolId,
} from "../../server/src/duel-cards";

const INK = "#10141c",
  PAPER = "#fffdf7",
  GOLD = "#ffd23f";
export const TYPE_COLOR = ["#c8321e", "#2359a3", "#6b3fa0"];
const line = {
  stroke: INK,
  strokeWidth: 4,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const P = ({ d, f = PAPER }: { d: string; f?: string }) => (
  <path d={d} fill={f} {...line} />
);
const L = ({ d, c = PAPER, w = 7 }: { d: string; c?: string; w?: number }) => (
  <>
    <path
      d={d}
      fill="none"
      stroke={INK}
      strokeWidth={w + 6}
      strokeLinecap="round"
    />
    <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />
  </>
);

/** Lambang jurus, kanvas 100x100 */
const GLYPHS: Record<string, ReactNode> = {
  tinju: (
    <>
      <P d="M28 40q0-9 8-9t8 7q1-10 9-10t8 9q2-8 9-7t8 9v22q0 20-24 22-22 1-28-18l-8-13q-3-8 4-10t14 10z" />
      <L d="M44 40v14M61 40v14" c={INK} w={2} />
      <L d="M6 30l12 5M4 52h13M8 74l12-5" c={GOLD} w={5} />
    </>
  ),
  kaki: (
    <>
      <P d="M14 24l20-6 17 34 28-9q12-2 14 8t-10 14l-37 13q-10 2-14-8z" />
      <L d="M70 16l8 14M88 22l-2 14M54 16l1 13" c={GOLD} w={5} />
    </>
  ),
  tameng: (
    <>
      <P d="M50 8l36 12v26q-3 30-36 46-33-16-36-46V20z" />
      <P d="M50 22l22 8v17q-2 18-22 30-20-12-22-30V30z" f={GOLD} />
    </>
  ),
  benteng: (
    <>
      <P d="M16 92V30h-4V10h16v10h12V10h20v10h12V10h16v20h-4v62z" />
      <P d="M40 92V66q0-12 10-12t10 12v26z" f={GOLD} />
      <L d="M24 44h18M58 44h18" c={INK} w={2} />
    </>
  ),
  cakar: (
    <>
      <L d="M20 14Q48 40 40 88" />
      <L d="M46 10Q76 40 64 92" />
      <L d="M72 14Q98 40 88 78" />
    </>
  ),
  taring: (
    <>
      <P d="M10 24q40-18 80 0l-6 12q-34-12-68 0z" f="#c8321e" />
      <P d="M22 30q16 2 16 8-2 26-12 46-6-28-4-54zM78 30q-16 2-16 8 2 26 12 46 6-28 4-54z" />
      <P d="M42 32h16l-8 20z" />
    </>
  ),
  api: (
    <>
      <P
        d="M50 6q6 22 24 34t10 34q-8 20-34 20t-34-20q-6-20 10-36 0 14 10 16-6-28 14-48z"
        f="#ff7a1f"
      />
      <P d="M50 50q18 14 14 28-4 12-14 12t-14-12q-2-14 14-28z" f={GOLD} />
    </>
  ),
  auman: (
    <>
      <P d="M12 36h16l22-20v68L28 64H12z" />
      <L d="M62 36q10 14 0 28M74 24q20 26 0 52" c={GOLD} w={6} />
    </>
  ),
  teratai: (
    <>
      <P
        d="M50 74Q14 72 8 42q28 0 42 32zM50 74q36-2 42-32-28 0-42 32z"
        f="#ff8fb4"
      />
      <P d="M50 76Q26 50 50 14q24 36 0 62z" />
      <L d="M22 86h56" c={GOLD} />
    </>
  ),
  mata: (
    <>
      <P d="M6 50Q50 4 94 50 50 96 6 50z" />
      <circle cx="50" cy="50" r="19" fill={GOLD} {...line} />
      <circle cx="50" cy="50" r="8" fill={INK} />
    </>
  ),
  angin: (
    <>
      <L d="M10 36h48q16 0 16-12T62 14q-9 1-10 9" />
      <L d="M10 54h62q18 0 18 14T74 82q-10-1-12-10" />
      <L d="M14 72h28" c={GOLD} />
    </>
  ),
  tempurung: (
    <>
      <P d="M8 66q2-46 42-46t42 46z" f="#6fcf97" />
      <P d="M36 36h28l10 18-10 12H36L26 54z" f={PAPER} />
      <P d="M14 66h72l-8 14H22z" f={GOLD} />
    </>
  ),
  ombak: (
    <>
      <P
        d="M4 78q10-52 48-58 28-3 36 18-18-12-30 0-12 14 2 26t36-4v28H4z"
        f="#7fd4f5"
      />
      <L d="M16 76q6-24 26-34M32 82q2-12 12-18" w={4} />
    </>
  ),
  sisik: (
    <>
      <L d="M24 84q-20-22 8-32t38-4q22-14 4-30-14-12-30-2" c="#b7e25a" w={15} />
      <circle cx="40" cy="20" r="11" fill="#b7e25a" {...line} />
      <circle cx="37" cy="18" r="2.500" fill={INK} />
      <L d="M28 24l-12 6" c="#ff5a4d" w={3} />
    </>
  ),
  tetes: (
    <>
      <P d="M50 8q32 40 32 58a32 28 0 0 1-64 0q0-18 32-58z" f="#b7e25a" />
      <circle cx="39" cy="62" r="7" fill={INK} />
      <circle cx="61" cy="62" r="7" fill={INK} />
      <L d="M40 80h20" c={INK} w={3} />
    </>
  ),
  asap: (
    <>
      <P
        d="M24 78q-18 0-18-16t18-17q-2-25 24-27 20-1 24 17 22-2 22 20 0 23-24 23z"
        f="#b7e25a"
      />
      <L d="M22 90h16M50 90h28" />
    </>
  ),
  paruh: (
    <>
      <P d="M14 40q4-28 34-28 34 2 42 42l4 24q-20-24-40-22L38 84Q34 60 14 40z" />
      <P d="M54 56q22-6 40 22-2-40-26-48z" f={GOLD} />
      <circle cx="46" cy="34" r="6" fill={INK} />
    </>
  ),
  bulu: (
    <>
      <P d="M88 10Q40 14 24 54q-8 20-4 28 28 4 46-18 20-24 22-54z" />
      <L d="M10 92Q34 56 70 28" c={INK} w={3} />
      <L d="M30 62h18M40 48h20M52 36h18" c={INK} w={2} />
    </>
  ),
};
export const Glyph = ({ art }: { art: string }) => (
  <svg className="dl-glyph" viewBox="0 0 100 100" aria-hidden="true">
    {GLYPHS[art]}
  </svg>
);

/** Lambang perguruan, kanvas 100x100 */
export function Emblem({ school }: { school: SchoolId }) {
  const s = SCHOOLS[school];
  return (
    <svg className="dl-emblem" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill={s.color} {...line} />
      {school === 0 && (
        <>
          <P d="M22 24l16 10h24l16-10 4 30q-4 28-32 32-28-4-32-32z" f={GOLD} />
          <L d="M40 40l6 8M60 40l-6 8M50 36v10" c={INK} w={2} />
          <circle cx="38" cy="56" r="4" fill={INK} />
          <circle cx="62" cy="56" r="4" fill={INK} />
          <P d="M43 68h14l-7 8z" f={INK} />
        </>
      )}
      {school === 1 && (
        <>
          <circle cx="50" cy="22" r="10" fill="#8fe0b0" {...line} />
          <P
            d="M24 38l-12-4 6 16zM76 38l12-4-6 16zM28 70l-10 10 18-2zM72 70l10 10-18-2z"
            f="#8fe0b0"
          />
          <ellipse cx="50" cy="54" rx="28" ry="25" fill="#c9f3da" {...line} />
          <P d="M41 42h18l8 12-8 12H41l-8-12z" f={GOLD} />
        </>
      )}
      {school === 2 && (
        <>
          <L d="M30 80q-18-18 8-26t30-6q16-14-2-26" c={GOLD} w={14} />
          <P d="M70 12q16 8 10 24-14 8-26-4 0-16 16-20z" f={GOLD} />
          <circle cx="68" cy="24" r="4" fill={INK} />
          <L d="M82 34l8 10" c="#ff5a4d" w={3} />
        </>
      )}
      {school === 3 && (
        <>
          <P d="M50 40Q30 14 8 26q14 4 16 14-10 0-14 6 16 2 20 12l20 4 20-4q4-10 20-12-4-6-14-6 2-10 16-14-22-12-42 14z" />
          <P d="M42 44q8-14 16 0l-2 30-6 12-6-12z" f={GOLD} />
        </>
      )}
    </svg>
  );
}

/** Angka utama di kartu kecil */
function badge(id: number): [string, string] | null {
  const c = CARDS[id];
  if (c.dmg) return [`${c.dmg}`, "luka"];
  if (c.block) return [`${c.block}`, "tahan"];
  if (c.pierce) return [`${c.pierce}`, "tembus"];
  if (c.poison) return [`${c.poison}`, "racun"];
  if (c.heal) return [`${c.heal}`, "pulih"];
  if (c.focus) return [`+${c.focus}`, "serang"];
  if (c.energy) return [`+${c.energy}`, "tenaga"];
  if (c.draw) return [`${c.draw}`, "ambil"];
  return null;
}
/** Muka kartu. `full`: dengan seluruh teksnya; tanpa itu cukup angka utamanya */
export function Face({ id, full = false }: { id: number; full?: boolean }) {
  const c = CARDS[id],
    n = badge(id);
  return (
    <span
      className={`dl-face${full ? " full" : ""}`}
      style={
        {
          "--t": TYPE_COLOR[c.type],
          "--s": c.school < 0 ? "#8a6f55" : SCHOOLS[c.school].color,
        } as CSSProperties
      }
    >
      <span className="pic">
        <Glyph art={c.art} />
        <b className="cost">{c.cost}</b>
      </span>
      <span className="kind">{TYPE_NAME[c.type]}</span>
      <strong>{c.name}</strong>
      {full ? (
        <small>{cardText(c).join(". ")}.</small>
      ) : (
        n && (
          <em>
            <b>{n[0]}</b> {n[1]}
          </em>
        )
      )}
    </span>
  );
}

const mv = (to: string, d = 0, o = "100px 120px") => ({
  className: "mv",
  style: { "--to": to, "--o": o, "--d": `${d}ms` } as object,
});
/** Kotak di halaman depan: dua kartu jurus beradu, percikan di tengah; merenggang lalu membentur saat disorot */
export const DuelTile = () => (
  <>
    <path d="M0 150Q100 112 200 150V200H0z" fill="#3b1a12" />
    <g {...mv("translate(-10px, 2px) rotate(-7deg)")}>
      <g transform="translate(58 108) rotate(-16)">
        <rect
          x="-36"
          y="-52"
          width="72"
          height="104"
          rx="9"
          fill="#c8321e"
          {...line}
          strokeWidth="6"
        />
        <g transform="translate(-30 -34) scale(.6)">{GLYPHS.tinju}</g>
        <rect x="-24" y="30" width="48" height="10" rx="5" fill={PAPER} />
      </g>
    </g>
    <g {...mv("translate(10px, 2px) rotate(7deg)", 40)}>
      <g transform="translate(142 108) rotate(16)">
        <rect
          x="-36"
          y="-52"
          width="72"
          height="104"
          rx="9"
          fill="#2359a3"
          {...line}
          strokeWidth="6"
        />
        <g transform="translate(-30 -34) scale(.6)">{GLYPHS.tameng}</g>
        <rect x="-24" y="30" width="48" height="10" rx="5" fill={PAPER} />
      </g>
    </g>
    <g {...mv("scale(1.3)", 90, "100px 62px")}>
      <path
        d="M100 22l9 24 24-12-12 24 25 7-25 8 12 22-23-11-10 24-9-24-24 12 12-23-25-8 26-7-13-24 24 12z"
        fill={GOLD}
        {...line}
        strokeWidth="5"
      />
    </g>
  </>
);
