// Gambar Juragan Pasar: barang dagangan, kartu aksi, dan kotaknya di halaman depan. Semua digambar sendiri.
import type { CSSProperties, ReactNode } from "react";
import {
  GOODS,
  GOODS_IDS,
  needOf,
  PASAR,
  rentOf,
  type GoodsId,
  type PasarAct,
} from "../../server/src/pasar-cards";

const INK = "#10141c",
  PAPER = "#fffdf7",
  RED = "#d9381e",
  YELLOW = "#f2b01e",
  GREEN = "#2b8449",
  SKIN = "#e8b48a",
  STEEL = "#c9d2de";
const line = {
  stroke: INK,
  strokeWidth: 4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const note = (x: number, y: number, r = 0, s = 1) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect
      x="-25"
      y="-14"
      width="50"
      height="28"
      rx="3"
      fill="#8fd19e"
      {...line}
    />
    <circle r="7" fill={PAPER} />
    <path d="M-18-7v14M18-7v14" stroke={GREEN} strokeWidth="4" />
  </g>
);

const THING: Record<GoodsId, ReactNode> = {
  kopi: (
    <>
      <path d="M22 12H68V82H22z" fill="#5a3018" {...line} />
      <path
        d="M22 22H68M22 72H68"
        stroke={YELLOW}
        strokeWidth="4"
        strokeDasharray="5 4"
      />
      <ellipse
        cx="45"
        cy="46"
        rx="14"
        ry="17"
        fill={PAPER}
        transform="rotate(24 45 46)"
      />
      <path
        d="M51 31Q38 44 40 61"
        fill="none"
        stroke="#5a3018"
        strokeWidth="5"
      />
      <path d="M58 64H86V80Q86 90 72 90T58 80z" fill={PAPER} {...line} />
      <path
        d="M66 56q-4-6 0-11M77 56q-4-6 0-11"
        fill="none"
        stroke={PAPER}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  gorengan: (
    <>
      <path d="M8 58H92L82 90H18z" fill={PAPER} {...line} />
      <path d="M20 68H80M23 78H77" stroke="#c3c8d0" strokeWidth="3" />
      <path d="M14 56Q14 30 34 30T54 56z" fill="#e79a2a" {...line} />
      <path d="M50 57L70 20 92 57z" fill="#c9701a" {...line} />
      <path
        d="M34 40l6 5M24 46l5 3M69 36l4 8M64 47l3 3"
        stroke="#7a3d08"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  sayur: (
    <>
      <path
        d="M50 62C20 60 8 40 18 22 26 26 30 24 32 14 44 8 58 8 68 14 70 24 74 26 82 22 92 40 80 60 50 62z"
        fill="#6fc04a"
        {...line}
      />
      <path
        d="M50 60V22M50 44L32 30M50 44L68 30M50 54L28 46M50 54L72 46"
        stroke="#d6f2ba"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M40 60H60L56 92H44z" fill="#e9f5d5" {...line} />
      <path d="M36 68H64" stroke={RED} strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  ikan: (
    <>
      <g transform="rotate(-14 50 50)">
        <path
          d="M8 40Q34 14 68 36L90 20 86 46 92 68 68 54Q36 76 8 50z"
          fill="#d6c08d"
          {...line}
        />
        <circle cx="24" cy="41" r="6" fill={PAPER} {...line} strokeWidth="3" />
        <path
          d="M38 32Q46 44 38 58M50 34v22M60 38v14"
          fill="none"
          stroke="#8a7238"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M22 82l1 0M40 88l1 0M58 82l1 0M76 88l1 0"
        stroke={PAPER}
        strokeWidth="7"
        strokeLinecap="round"
      />
    </>
  ),
  sandal: (
    <>
      {[
        [34, -10],
        [66, 10],
      ].map(([x, r]) => (
        <g key={x} transform={`translate(${x} 50) rotate(${r})`}>
          <path
            d="M0-40C16-40 17-20 13-4 11 8 18 38 0 38S-11 8-13-4C-17-20-16-40 0-40z"
            fill="#f6f1e4"
            {...line}
          />
          <path
            d="M-13 4Q-8-14 0-20 8-14 13 4"
            fill="none"
            stroke={INK}
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M-13 4Q-8-14 0-20 8-14 13 4"
            fill="none"
            stroke="#2b5c9e"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      ))}
    </>
  ),
  daster: (
    <>
      <path
        d="M36 10L50 20 64 10 88 26 78 42 70 36 82 90H18L30 36 22 42 12 26z"
        fill="#e58fc0"
        {...line}
      />
      <path d="M36 10Q50 30 64 10" fill="none" {...line} />
      {[
        [42, 42],
        [58, 42],
        [50, 56],
        [36, 66],
        [64, 66],
        [50, 78],
        [30, 82],
        [70, 82],
      ].map(([x, y]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y})`} fill={YELLOW}>
          <circle r="5.500" />
          <circle r="2" fill="#8b1f58" />
        </g>
      ))}
    </>
  ),
  panci: (
    <>
      <path d="M4 48H96" stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <path d="M5 48H95" stroke={RED} strokeWidth="6" strokeLinecap="round" />
      <path
        d="M18 40H82V76Q82 88 70 88H30Q18 88 18 76z"
        fill="#aebaca"
        {...line}
      />
      <path
        d="M70 50V74"
        stroke={PAPER}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M14 40Q50 12 86 40z" fill={STEEL} {...line} />
      <circle cx="50" cy="20" r="7" fill={RED} {...line} />
    </>
  ),
  akik: (
    <>
      <path
        d="M28 62a24 20 0 1 0 44 0"
        fill="none"
        stroke={INK}
        strokeWidth="17"
      />
      <path
        d="M28 62a24 20 0 1 0 44 0"
        fill="none"
        stroke={YELLOW}
        strokeWidth="9"
      />
      <path d="M20 38Q22 12 50 12T80 38 50 66 20 38z" fill={YELLOW} {...line} />
      <ellipse cx="50" cy="38" rx="22" ry="18" fill="#16b39c" {...line} />
      <path
        d="M36 36Q42 26 54 27"
        stroke={PAPER}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M50 50q10-1 14-9"
        stroke="#0a6d62"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
};
const hand = (x: number, y: number, r = 0, s = 1) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path
      d="M-34-12H-8Q4-20 14-14L30-8Q38-4 32 2H16L28 6Q34 12 26 15L-4 18H-34z"
      fill={SKIN}
      {...line}
    />
  </g>
);
const DO: Record<PasarAct, { c: string; draw: ReactNode }> = {
  tagih: {
    c: "#c23a5e",
    draw: (
      <>
        <path
          d="M22 6H78V88L69 80 60 88 50 80 40 88 31 80 22 88z"
          fill={PAPER}
          {...line}
        />
        <path d="M33 24H67M33 38H56" {...line} />
        <path d="M32 56H68V70H32z" fill={RED} />
      </>
    ),
  },
  keliling: {
    c: "#a8305a",
    draw: (
      <>
        <path d="M12 28L46 40V60L12 72z" fill={RED} {...line} />
        <path d="M46 38Q62 34 62 50T46 62z" fill={PAPER} {...line} />
        <path d="M20 70L28 92H38L32 66" fill={STEEL} {...line} />
        <path
          d="M70 34Q80 50 70 66M80 24Q96 50 80 76"
          fill="none"
          stroke={PAPER}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </>
    ),
  },
  ramai: {
    c: "#e07b1a",
    draw: (
      <>
        {[
          [22, 40, "#2b5c9e"],
          [78, 40, GREEN],
          [50, 30, RED],
        ].map(([x, y, c]) => (
          <g key={x as number}>
            <path
              d={`M${Number(x) - 20} 92V${Number(y) + 34}q0-16 20-16t20 16V92z`}
              fill={c as string}
              {...line}
            />
            <circle cx={x} cy={y} r="13" fill={SKIN} {...line} />
          </g>
        ))}
        <path d="M45 28v1M56 28v1" {...line} strokeWidth="5" />
        <path d="M44 35Q50 41 57 35" fill="none" {...line} strokeWidth="3" />
      </>
    ),
  },
  iuran: {
    c: "#5b7d2a",
    draw: (
      <>
        <path
          d="M62 6L46 56"
          stroke={INK}
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M62 6L46 56"
          stroke="#c98a4a"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M34 50L58 58 52 92Q32 90 16 80z" fill={YELLOW} {...line} />
        <path d="M38 66L30 82M46 69L42 86" {...line} strokeWidth="3" />
        {note(74, 66, 14, 0.8)}
      </>
    ),
  },
  utang: {
    c: "#7b4bb0",
    draw: (
      <>
        <path
          d="M16 10H76Q84 10 84 18V90H24Q16 90 16 82z"
          fill="#2b5c9e"
          {...line}
        />
        <path d="M26 10V90" {...line} />
        <path d="M36 24H74V48H36z" fill={PAPER} {...line} strokeWidth="3" />
        <path d="M42 36H68" {...line} strokeWidth="3" />
        <path
          d="M38 60Q30 44 14 46M70 74l14 12M84 74L70 86"
          fill="none"
          stroke={PAPER}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  comot: {
    c: "#1b5fa8",
    draw: (
      <>
        <path d="M54 60H94V92H54z" fill="#cf9a5f" {...line} />
        <path d="M54 72H94" {...line} />
        <circle cx="66" cy="54" r="9" fill={RED} {...line} />
        <circle cx="82" cy="54" r="9" fill={YELLOW} {...line} />
        <path
          d="M4 20Q40 8 60 26L66 44 56 48 50 38 48 50 38 48 38 40 28 44Q12 44 4 40z"
          fill={SKIN}
          {...line}
        />
        <path d="M2 14H18V46H2z" fill={INK} />
      </>
    ),
  },
  tukar: {
    c: "#13857b",
    draw: (
      <>
        <path
          d="M14 40Q18 12 50 12T84 32"
          fill="none"
          stroke={INK}
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M14 40Q18 12 50 12T84 32"
          fill="none"
          stroke={YELLOW}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M94 22L86 46 66 32z" fill={YELLOW} {...line} />
        <path
          d="M86 60Q82 88 50 88T16 68"
          fill="none"
          stroke={INK}
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M86 60Q82 88 50 88T16 68"
          fill="none"
          stroke={RED}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M6 78L14 54 34 68z" fill={RED} {...line} />
      </>
    ),
  },
  borong: {
    c: "#b3261a",
    draw: (
      <>
        <path d="M14 12H86L94 36H6z" fill={PAPER} {...line} />
        {[0, 2, 4].map((i) => (
          <path
            key={i}
            d={`M${14 + i * 14.4} 12H${28.4 + i * 14.4}L${23.6 + i * 17.6} 36H${6 + i * 17.6}z`}
            fill={YELLOW}
            {...line}
            strokeWidth="3"
          />
        ))}
        <path d="M14 36V90M86 36V90" {...line} />
        <path d="M10 62H90V90H10z" fill="#cf9a5f" {...line} />
        <circle cx="32" cy="54" r="9" fill={RED} {...line} />
        <circle cx="50" cy="52" r="10" fill={GREEN} {...line} />
        <circle cx="69" cy="54" r="9" fill={YELLOW} {...line} />
      </>
    ),
  },
  kulakan: {
    c: "#a3621b",
    draw: (
      <>
        <path
          d="M30 6L46 70M46 70H84"
          fill="none"
          stroke={INK}
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle cx="50" cy="82" r="10" fill={INK} />
        <circle cx="50" cy="82" r="4" fill={STEEL} />
        <path d="M46 34H84V64H52z" fill="#e2b67f" {...line} />
        <path d="M46 8H78V34H46z" fill="#cf9a5f" {...line} />
        <path d="M58 8V20H66V8M64 34V46H72V34" fill={PAPER} />
        <path d="M20 6H32" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      </>
    ),
  },
  ogah: {
    c: "#20263a",
    draw: (
      <>
        <circle cx="50" cy="50" r="42" fill={RED} {...line} />
        <path
          d="M32 60V32Q32 26 37 26T42 32V22Q42 16 47 16T52 22V20Q53 15 58 16T62 22V28Q63 24 68 25T72 31V60Q72 82 52 82 38 82 30 68L20 54Q18 47 24 46T32 54z"
          fill={SKIN}
          {...line}
        />
      </>
    ),
  },
  gembok: {
    c: "#3c5470",
    draw: (
      <>
        <path
          d="M30 46V30Q30 10 50 10T70 30V46"
          fill="none"
          stroke={INK}
          strokeWidth="17"
        />
        <path
          d="M30 46V30Q30 10 50 10T70 30V46"
          fill="none"
          stroke={STEEL}
          strokeWidth="9"
        />
        <rect
          x="16"
          y="42"
          width="68"
          height="50"
          rx="9"
          fill={YELLOW}
          {...line}
        />
        <circle cx="50" cy="62" r="7" fill={INK} />
        <path
          d="M50 62V78"
          stroke={INK}
          strokeWidth="7"
          strokeLinecap="round"
        />
      </>
    ),
  },
};
const CASH_C: Record<number, string> = {
  1: "#dfe7d2",
  2: "#d7e3ea",
  3: "#f1dcc0",
  4: "#d2ead9",
  5: "#efd2da",
  10: "#ffd97a",
};

export const Thing = ({ g }: { g: GoodsId }) => (
  <svg className="ps-icon" viewBox="0 0 100 100" aria-hidden="true">
    {THING[g]}
  </svg>
);

/** Label kartu untuk pembaca layar */
export const labelOf = (kind: string) => {
  const k = PASAR[kind];
  return k.type === "titip" && k.goods.length === 2
    ? `Titipan ${GOODS[k.goods[0]].name} atau ${GOODS[k.goods[1]].name}`
    : k.name;
};

export function PasarFace({ kind }: { kind: string }) {
  const k = PASAR[kind];
  if (k.type === "uang")
    return (
      <span
        className="ps-face duit"
        style={{ "--c": CASH_C[k.v] } as CSSProperties}
      >
        <i>
          <b>{k.v}</b>ribu
        </i>
      </span>
    );
  const v = k.v > 0 && <em aria-hidden="true">{k.v}</em>;
  if (k.type === "aksi")
    return (
      <span
        className="ps-face"
        style={{ "--c": DO[k.act!].c } as CSSProperties}
      >
        <span className="art">
          <svg className="ps-icon" viewBox="0 0 100 100" aria-hidden="true">
            {DO[k.act!].draw}
          </svg>
        </span>
        <b>{k.name}</b>
        {v}
      </span>
    );
  if (k.type === "titip" && k.goods.length === 2) {
    const [a, b] = k.goods;
    return (
      <span className="ps-face">
        <span className="art duo">
          {[a, b].map((g) => (
            <i key={g} style={{ background: GOODS[g].c }}>
              <Thing g={g} />
            </i>
          ))}
        </span>
        <b>
          {GOODS[a].name} / {GOODS[b].name}
        </b>
        {v}
      </span>
    );
  }
  if (k.type === "titip")
    return (
      <span className="ps-face">
        <span className="art all">
          {GOODS_IDS.map((g) => (
            <i key={g} style={{ background: GOODS[g].c }}>
              <Thing g={g} />
            </i>
          ))}
        </span>
        <b>{k.name}</b>
      </span>
    );
  const g = k.goods[0];
  return (
    <span className="ps-face" style={{ "--c": GOODS[g].c } as CSSProperties}>
      <span className="art">
        <Thing g={g} />
      </span>
      <b>{k.name}</b>
      <span className="rent" aria-hidden="true">
        {GOODS[g].rent.map((_, i) => (
          <u key={i}>{rentOf(g, i + 1)}</u>
        ))}
      </span>
      {v}
    </span>
  );
}
export const Pips = ({ g, n }: { g: GoodsId; n: number }) => (
  <span className="ps-pips" aria-hidden="true">
    {Array.from({ length: needOf(g) }, (_, i) => (
      <i key={i} className={i < n ? "on" : ""} />
    ))}
  </span>
);

const Mv = ({
  to,
  o = "100px 100px",
  d = 0,
  children,
}: {
  to: string;
  o?: string;
  d?: number;
  children: ReactNode;
}) => (
  <g
    className="mv"
    style={{ "--to": to, "--o": o, "--d": `${d}ms` } as CSSProperties}
  >
    {children}
  </g>
);
const put = (g: GoodsId, x: number, y: number, s: number, r = 0) => (
  <g
    transform={`translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-50 -50)`}
  >
    {THING[g]}
  </g>
);
/** Kotak di halaman depan, kanvas 200x200 */
export const PasarTile = () => (
  <>
    <path d="M0 150H200V200H0z" fill="#c9a26b" />
    <path d="M20 60V170M180 60V170" stroke="#5b3413" strokeWidth="9" />
    <path d="M26 72H174V130H26z" fill="#0c4a46" />
    <Mv to="translate(0, -9px) rotate(-6deg)" o="66px 110px">
      {put("daster", 62, 98, 0.62)}
    </Mv>
    <Mv to="translate(0, -12px)" d={60}>
      {put("panci", 118, 106, 0.52)}
    </Mv>
    <Mv to="translate(4px, -9px) rotate(8deg)" o="156px 110px" d={110}>
      {put("ikan", 156, 108, 0.46, 18)}
    </Mv>
    <path
      d="M10 128H190V178H10z"
      fill="#e2913a"
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path d="M10 144H190" stroke={INK} strokeWidth="4" />
    <g transform="rotate(-4 66 162)">
      <rect x="28" y="150" width="78" height="24" rx="3" fill={PAPER} />
      <text
        x="67"
        y="163"
        fontSize="13"
        fontWeight="800"
        textAnchor="middle"
        dominantBaseline="central"
        fill={RED}
      >
        NGUTANG?
      </text>
    </g>
    <Mv to="rotate(16deg) translate(0, -6px)" o="150px 160px" d={80}>
      {note(150, 162, -10, 0.9)}
    </Mv>
    <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
      {Array.from({ length: 8 }, (_, i) => {
        const a = 24 + i * 19,
          b = 4 + i * 24;
        return (
          <path
            key={i}
            d={`M${a} 18H${a + 19}L${b + 24} 58a12 12 0 0 1-24 0z`}
            fill={i % 2 ? PAPER : RED}
          />
        );
      })}
    </g>
  </>
);
