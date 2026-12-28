// Gambar Juragan Permata: permata, perhiasan, perajin, dan kotaknya di halaman depan. Semua digambar sendiri.
import type { ReactNode } from "react";
import { CARDS, GEMS, type Perk } from "../../server/src/permata-cards";

const INK = "#10141c",
  GOLD = "#f2b01e",
  GOLD2 = "#a86a08",
  SKIN = "#e0a477",
  PAPER = "#fffdf7";
const line = {
  stroke: INK,
  strokeWidth: 4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
/** Tiap permata punya potongan sendiri, jadi tetap bisa dibedakan tanpa warnanya. Kotaknya 40x40: garis luar, lalu bidang gelap dan kilaunya */
const CUT: [string, string, string][] = [
  ["M9 6H31L38 16 20 37 2 16z", "M2 16H38L20 37z", "M9 6L14 16 20 6z"],
  [
    "M12 2H28L36 10V30L28 38H12L4 30V10z",
    "M12 11H28V29H12z",
    "M12 2L12 11H28L28 2z",
  ],
  [
    "M20 3C31 3 38 10 38 20S31 37 20 37 2 30 2 20 9 3 20 3z",
    "M6 27C14 34 28 33 36 22 34 32 28 37 20 37 14 37 8 33 6 27z",
    "M9 15C11 9 16 7 22 7 20 11 13 13 9 15z",
  ],
  [
    "M20 1L37 11V29L20 39 3 29V11z",
    "M20 20L37 11V29L20 39z",
    "M20 1L3 11 20 20z",
  ],
  [
    "M20 1C26 11 35 17 35 26A15 13 0 0 1 5 26C5 17 14 11 20 1z",
    "M35 26A15 13 0 0 1 7 31C17 34 28 30 34 21z",
    "M18 9C15 15 10 19 10 25 13 21 18 17 18 9z",
  ],
];
const shape = (g: number) => (
  <>
    <path
      d={CUT[g][0]}
      fill={GEMS[g].c}
      stroke={INK}
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <path d={CUT[g][1]} fill={GEMS[g].d} opacity=".55" />
    <path d={CUT[g][2]} fill="#fff" opacity=".6" />
  </>
);
/** `n`: angka di atas permatanya */
export const Gem = ({ g, n }: { g: number; n?: number | string }) => (
  <svg className="pm-gem" viewBox="0 0 40 40" aria-hidden="true">
    {shape(g)}
    {n !== undefined && (
      <text
        x="20"
        y={g === 0 ? 18 : g === 4 ? 24 : 21}
        fontSize="25"
        fontWeight="800"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#fff"
        stroke={INK}
        strokeWidth="6"
        paintOrder="stroke"
        strokeLinejoin="round"
      >
        {n}
      </text>
    )}
  </svg>
);
const Stone = ({
  g,
  x,
  y,
  s,
}: {
  g: number;
  x: number;
  y: number;
  s: number;
}) => (
  <g transform={`translate(${x - 20 * s} ${y - 20 * s}) scale(${s})`}>
    {shape(g)}
  </g>
);

/** Perhiasan di kanvas 100x100, urut TYPES */
const JEWEL: ((g: number) => ReactNode)[] = [
  (g) => (
    <>
      <circle
        cx="50"
        cy="64"
        r="25"
        fill="none"
        stroke={INK}
        strokeWidth="17"
      />
      <circle
        cx="50"
        cy="64"
        r="25"
        fill="none"
        stroke={GOLD}
        strokeWidth="9"
      />
      <path
        d="M31 53a25 25 0 0 1 12-13"
        fill="none"
        stroke="#fff3c4"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M34 38L42 46H58L66 38z" fill={GOLD2} {...line} />
      <Stone g={g} x={50} y={25} s={1.05} />
    </>
  ),
  (g) => (
    <>
      <path
        d="M12 8Q16 54 50 58T88 8"
        fill="none"
        stroke={INK}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M12 8Q16 54 50 58T88 8"
        fill="none"
        stroke={GOLD}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="1 8"
      />
      <circle cx="25" cy="44" r="7" fill={GOLD} {...line} />
      <circle cx="75" cy="44" r="7" fill={GOLD} {...line} />
      <Stone g={g} x={50} y={71} s={1.15} />
    </>
  ),
  (g) => (
    <>
      <ellipse
        cx="50"
        cy="52"
        rx="38"
        ry="28"
        fill="none"
        stroke={INK}
        strokeWidth="22"
      />
      <ellipse
        cx="50"
        cy="52"
        rx="38"
        ry="28"
        fill="none"
        stroke={GOLD}
        strokeWidth="14"
      />
      <path
        d="M18 40a38 28 0 0 1 22-14"
        fill="none"
        stroke="#fff3c4"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <Stone g={g} x={22} y={70} s={0.62} />
      <Stone g={g} x={50} y={78} s={0.85} />
      <Stone g={g} x={78} y={70} s={0.62} />
    </>
  ),
  (g) => (
    <>
      {[27, 73].map((x) => (
        <g key={x}>
          <path
            d={`M${x} 36V20a9 9 0 1 1 9 8`}
            fill="none"
            stroke={INK}
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={`M${x} 36V20a9 9 0 1 1 9 8`}
            fill="none"
            stroke={GOLD}
            strokeWidth="4.500"
            strokeLinecap="round"
          />
          <circle cx={x} cy="42" r="7" fill={GOLD} {...line} />
          <Stone g={g} x={x} y={69} s={0.95} />
        </g>
      ))}
    </>
  ),
];
export const Jewel = ({ type, g }: { type: number; g: number }) => (
  <svg className="pm-art" viewBox="0 0 100 100" aria-hidden="true">
    {JEWEL[type](g)}
  </svg>
);
/** Lambang jenis perhiasan tanpa permata tertentu, untuk pesanan */
export const TypeIcon = ({ type }: { type: number }) => (
  <Jewel type={type} g={0} />
);

const TOOLS: ReactNode[] = [
  <>
    <path d="M64 82L88 58" {...line} strokeWidth="11" />
    <path
      d="M64 82L88 58"
      stroke="#c98a4a"
      strokeWidth="5"
      strokeLinecap="round"
    />
  </>,
  <>
    <circle cx="78" cy="72" r="17" fill="#aebaca" {...line} />
    <circle cx="78" cy="72" r="5" fill={INK} />
  </>,
  <>
    <path d="M66 88L82 62" {...line} strokeWidth="11" />
    <path
      d="M66 88L82 62"
      stroke="#c98a4a"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path d="M70 54L94 66 88 76 66 64z" fill="#aebaca" {...line} />
  </>,
  <path
    d="M60 72Q66 58 80 64 94 60 94 74 92 88 78 84 64 90 60 72z"
    fill="#fff3c4"
    {...line}
  />,
  <>
    <path d="M62 88L78 70" {...line} strokeWidth="11" />
    <path
      d="M62 88L78 70"
      stroke="#d9381e"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path d="M75 66L92 52 84 74z" fill="#dbe2ea" {...line} />
  </>,
];
const Crew = ({ g, tool }: { g: number; tool: number }) => (
  <>
    <path d="M10 98Q10 66 42 66T74 98z" fill={GEMS[g].d} {...line} />
    <path d="M30 68V98H54V68" fill={PAPER} {...line} />
    <circle cx="42" cy="42" r="21" fill={SKIN} {...line} />
    <path
      d="M20 38Q20 14 42 14T64 38Q42 28 20 38z"
      fill={GEMS[g].c}
      {...line}
    />
    <circle cx="51" cy="44" r="7" fill="#dff3ff" {...line} strokeWidth="3" />
    <path d="M58 42L64 38" {...line} strokeWidth="3" />
    <path d="M33 43v2" {...line} strokeWidth="5" />
    <path d="M35 54Q42 59 49 55" fill="none" {...line} strokeWidth="3" />
    {TOOLS[tool]}
  </>
);
const PERK: Record<Perk, ReactNode> = {
  pendulang: (
    <>
      <path d="M8 46H92Q84 84 50 84T8 46z" fill="#c98a4a" {...line} />
      <ellipse cx="50" cy="46" rx="42" ry="15" fill="#7a4a1e" {...line} />
      <path
        d="M18 48Q50 62 82 48"
        fill="none"
        stroke="#7cc9e8"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <Stone g={2} x={36} y={38} s={0.55} />
      <Stone g={3} x={62} y={36} s={0.6} />
    </>
  ),
  penawar: (
    <>
      <path d="M12 14H88V64H52L34 84V64H12z" fill={PAPER} {...line} />
      <path
        d="M32 40H62"
        stroke="#d9381e"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M70 28V52"
        stroke="#d9381e"
        strokeWidth="9"
        strokeLinecap="round"
      />
    </>
  ),
  peti: (
    <>
      <path
        d="M12 44V28Q12 14 28 14H72Q88 14 88 28V44z"
        fill="#a3621b"
        {...line}
      />
      <path d="M12 44H88V84H12z" fill="#c98a4a" {...line} />
      <path d="M28 14V84M72 14V84" stroke={GOLD} strokeWidth="8" />
      <rect x="40" y="36" width="20" height="22" rx="4" fill={GOLD} {...line} />
      <path d="M50 44V50" {...line} />
    </>
  ),
  penukar: (
    <>
      <path
        d="M16 38Q22 14 50 14T80 30"
        fill="none"
        stroke={INK}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M16 38Q22 14 50 14T80 30"
        fill="none"
        stroke={GOLD}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M92 20L84 46 62 32z" fill={GOLD} {...line} />
      <path
        d="M84 62Q78 86 50 86T20 70"
        fill="none"
        stroke={INK}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M84 62Q78 86 50 86T20 70"
        fill="none"
        stroke="#d9381e"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M8 80L16 54 38 68z" fill="#d9381e" {...line} />
    </>
  ),
};
export const PerkIcon = ({ perk }: { perk: Perk }) => (
  <svg className="pm-art" viewBox="0 0 100 100" aria-hidden="true">
    {PERK[perk]}
  </svg>
);
export function CardArt({ id }: { id: number }) {
  const c = CARDS[id];
  return c.row ? (
    <Jewel type={c.type} g={c.gem} />
  ) : c.perk ? (
    <PerkIcon perk={c.perk} />
  ) : (
    <svg className="pm-art" viewBox="0 0 100 100" aria-hidden="true">
      <Crew g={c.gem} tool={id % 5} />
    </svg>
  );
}

/** Kotak di halaman depan: cincin besar di bantal beludru, permatanya melompat saat disorot. Bergerak lewat kelas .mv di style.css */
const mv = (to: string, d = 0) => ({
  className: "mv",
  style: { "--to": to, "--o": "100px 60px", "--d": `${d}ms` } as object,
});
export const PermataTile = () => (
  <>
    <path d="M0 128Q100 96 200 128V200H0z" fill="#2a130b" />
    <path
      d="M22 150Q100 104 178 150L190 200H10z"
      fill="#b3203c"
      {...line}
      strokeWidth="5"
    />
    <path
      d="M52 150Q100 128 148 150"
      fill="none"
      stroke="#6d0c22"
      strokeWidth="13"
      strokeLinecap="round"
    />
    <circle
      cx="100"
      cy="112"
      r="42"
      fill="none"
      stroke={INK}
      strokeWidth="25"
    />
    <circle
      cx="100"
      cy="112"
      r="42"
      fill="none"
      stroke={GOLD}
      strokeWidth="15"
    />
    <path
      d="M68 94a37 37 0 0 1 16-17"
      fill="none"
      stroke="#fff3c4"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path d="M30 156Q100 118 170 156L176 176Q100 140 24 176z" fill="#d63352" />
    <path d="M74 66L88 80H112L126 66z" fill={GOLD2} {...line} strokeWidth="5" />
    <g {...mv("translate(0, -12px) scale(1.12)")}>
      <Stone g={0} x={100} y={46} s={1.75} />
    </g>
    <g {...mv("translate(-8px, -10px) rotate(-14deg)", 60)}>
      <Stone g={2} x={30} y={62} s={0.95} />
    </g>
    <g {...mv("translate(8px, -10px) rotate(14deg)", 90)}>
      <Stone g={3} x={171} y={64} s={0.95} />
    </g>
    <g {...mv("translate(-6px, 6px)", 120)}>
      <Stone g={4} x={38} y={112} s={0.75} />
    </g>
    <g {...mv("translate(6px, 6px)", 150)}>
      <Stone g={1} x={164} y={114} s={0.75} />
    </g>
  </>
);
