// Ilustrasi tiap game untuk kotak di halaman depan dan pemilih game. Kanvasnya 200x200, semua digambar sendiri.
// Bagian yang dibungkus <Mv> bergeser ke posisi `to` saat kotaknya disorot (lihat .gbox di style.css).
import type { CSSProperties, FC, ReactNode } from "react";
import type { GameId } from "../../server/src/protocol";
import { Wolf } from "./wolfart";
import { Man } from "./caturart";
import { Batu as BatuSk, Macan, Orang, SurakartaLines } from "./jawaart";
import "./art.css";
import "./jawa.css";
import { Hull } from "./kapalart";
import { BomTile } from "./bomart";
import { KampungTile } from "./kampungart";
import { BalikTile } from "./balikart";
import { LabirinTile } from "./labirinart";
import { PadangTile } from "./padangart";
import { PermataTile } from "./permataart";
import { DuelTile } from "./duelart";

export const INK = "#10141c",
  PAPER = "#fffdf7",
  RED = "#d9381e",
  YELLOW = "#f2b01e",
  GREEN = "#2b8449",
  BLUE = "#2b5c9e",
  SHADE = "rgb(0 0 0 / .24)";
type P = { children?: ReactNode };

/** `o`: titik putar; `d`: jeda dalam milidetik */
export const Mv = ({
  to,
  o = "100px 100px",
  d = 0,
  children,
}: P & { to: string; o?: string; d?: number }) => (
  <g
    className="mv"
    style={{ "--to": to, "--o": o, "--d": `${d}ms` } as CSSProperties}
  >
    {children}
  </g>
);
export const At = ({
  x,
  y,
  r = 0,
  s = 1,
  children,
}: P & { x: number; y: number; r?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</g>
);
export const T = ({
  x = 0,
  y = 0,
  size,
  fill = INK,
  children,
}: P & { x?: number; y?: number; size: number; fill?: string }) => (
  <text
    x={x}
    y={y}
    fontSize={size}
    fill={fill}
    fontWeight="800"
    textAnchor="middle"
    dominantBaseline="central"
    letterSpacing="-.04em"
  >
    {children}
  </text>
);

const SUITS = {
  h: "M0 10C-10 2-11-2-10-5.5-8-10-2-9.5 0-5 2-9.5 8-10 10-5.5 11-2 10 2 0 10z",
  d: "M0-11.5L8.5 0 0 11.5-8.5 0z",
  s: "M0-11C10-2 11 2 9.5 5.5 7.5 9 3 8.5 1.3 5.5L3.5 11H-3.5L-1.3 5.5C-3 8.5-7.5 9-9.5 5.5-11 2-10-2 0-11z",
  c: "M-1.5 4.5A5.2 5.2 0 1 1-4.7-2.6 5.2 5.2 0 1 1 4.7-2.6 5.2 5.2 0 1 1 1.5 4.5L3.5 11H-3.5z",
};
type Suit = keyof typeof SUITS;
export const Pip = ({
  k,
  x = 0,
  y = 0,
  s = 1,
  r = 0,
}: {
  k: Suit;
  x?: number;
  y?: number;
  s?: number;
  r?: number;
}) => (
  <path
    d={SUITS[k]}
    transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
    fill={k === "h" || k === "d" ? RED : INK}
  />
);

/** Kartu berpusat di 0,0 */
export const Slab = ({
  w,
  h,
  fill = PAPER,
  children,
}: P & { w: number; h: number; fill?: string }) => (
  <>
    <rect
      x={-w / 2 + 4}
      y={-h / 2 + 5}
      width={w}
      height={h}
      rx={w * 0.1}
      fill={SHADE}
    />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.1} fill={fill} />
    {children}
  </>
);
export const Play = ({
  rank,
  k,
  w = 64,
  children,
}: P & { rank: string; k: Suit; w?: number }) => {
  const h = w * 1.42,
    c = k === "h" || k === "d" ? RED : INK,
    f = w * 0.27;
  return (
    <Slab w={w} h={h}>
      {[0, 180].map((r) => (
        <g key={r} transform={`rotate(${r})`}>
          <T x={-w / 2 + w * 0.17} y={-h / 2 + w * 0.2} size={f} fill={c}>
            {rank}
          </T>
          <Pip
            k={k}
            x={-w / 2 + w * 0.17}
            y={-h / 2 + w * 0.43}
            s={w * 0.0085}
          />
        </g>
      ))}
      {children ?? <Pip k={k} s={w * 0.026} />}
    </Slab>
  );
};
export const Back = ({
  w = 64,
  fill = BLUE,
}: {
  w?: number;
  fill?: string;
}) => {
  const h = w * 1.42;
  return (
    <Slab w={w} h={h}>
      <rect
        x={-w / 2 + 4}
        y={-h / 2 + 4}
        width={w - 8}
        height={h - 8}
        rx={w * 0.06}
        fill={fill}
      />
      {[-1, 0, 1].map((i) => (
        <g
          key={i}
          transform={`translate(0 ${i * w * 0.4})`}
          fill="none"
          stroke={PAPER}
          strokeWidth="2.5"
        >
          <path
            d={`M0 ${-w * 0.17}L${w * 0.3} 0 0 ${w * 0.17} ${-w * 0.3} 0z`}
          />
        </g>
      ))}
    </Slab>
  );
};

const PIPS: [number, number][][] = [
  [],
  [[0, 0]],
  [
    [-1, -1],
    [1, 1],
  ],
  [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
];
const Dots = ({
  n,
  g,
  r,
  y = 0,
  fill = INK,
}: {
  n: number;
  g: number;
  r: number;
  y?: number;
  fill?: string;
}) => (
  <>
    {PIPS[n].map(([a, b], i) => (
      <circle key={i} cx={a * g} cy={y + b * g} r={r} fill={fill} />
    ))}
  </>
);
export const Die = ({ n, w }: { n: number; w: number }) => (
  <>
    <rect
      x={-w / 2 + 3}
      y={-w / 2 + 6}
      width={w}
      height={w}
      rx={w * 0.2}
      fill={SHADE}
    />
    <rect
      x={-w / 2}
      y={-w / 2}
      width={w}
      height={w}
      rx={w * 0.2}
      fill={PAPER}
    />
    <Dots n={n} g={w * 0.27} r={w * 0.095} />
  </>
);

/* ---------- Sikat ---------- */
const Satu = () => {
  const cards: [number, string, ReactNode][] = [
    [
      -35,
      YELLOW,
      <T key="a" size={62} fill={INK}>
        7
      </T>,
    ],
    [
      -12,
      GREEN,
      <g key="b" fill="none" stroke={PAPER} strokeWidth="8">
        <circle r="21" />
        <path d="M-15 15L15-15" />
      </g>,
    ],
    [
      12,
      "#2a65b8",
      <T key="c" size={50} fill={PAPER}>
        +2
      </T>,
    ],
    [
      35,
      INK,
      <g key="d">
        {[RED, YELLOW, GREEN, "#2a65b8"].map((c, i) => (
          <path
            key={c}
            d="M2-2V-28A26 26 0 0 1 28-2z"
            fill={c}
            transform={`rotate(${i * 90})`}
          />
        ))}
      </g>,
    ],
  ];
  return (
    <>
      <path d="M0 0H200L0 130z" fill="#e9573a" />
      {cards.map(([a, c, g], i) => (
        <Mv key={a} to={`rotate(${a * 0.16}deg)`} o="100px 218px" d={i * 30}>
          <g transform={`rotate(${a} 100 218)`}>
            <At x={100} y={98}>
              <Slab w={76} h={112}>
                <rect x="-32" y="-50" width="64" height="100" rx="6" fill={c} />
                {g}
              </Slab>
            </At>
          </g>
        </Mv>
      ))}
      <path
        d="M46 200C44 178 60 168 78 172L122 176C146 176 152 188 152 200z"
        fill="#8f5230"
      />
      <path d="M74 200L88 156C92 145 109 149 106 161L98 200z" fill="#a9673f" />
      <path
        d="M91 158C94 150 104 152 102 160L100 166C96 162 92 163 90 165z"
        fill="#dba27c"
      />
    </>
  );
};

/* ---------- Capsa ---------- */
const Capsa = () => (
  <>
    <path d="M0 200V96L200 20V200z" fill="#1b6448" />
    {(["J", "Q", "K", "A"] as const).map((r, i) => (
      <Mv key={r} to={`translate(${-10 + i * 2}px, ${-6}px)`} d={i * 30}>
        <At x={30 + i * 36} y={74 - i * 7} r={-18 + i * 6}>
          <Play rank={r} k={(["s", "h", "c", "s"] as const)[i]} w={70} />
        </At>
      </Mv>
    ))}
    <Mv to="translate(-8px, -8px) rotate(-7deg) scale(1.06)" o="118px 132px">
      <At x={122} y={142} r={11}>
        <Play rank="3" k="d" w={98}>
          <g>
            {[-1, 0, 1].map((i) => (
              <Pip key={i} k="d" y={i * 39} s={1.5} />
            ))}
          </g>
        </Play>
      </At>
    </Mv>
  </>
);

/* ---------- Samgong: tiga gambar di bawah lampu pos ronda ---------- */
const SamgongTile = () => (
  <>
    <circle cx="100" cy="8" r="86" fill="#ffb84d" opacity=".28" />
    <path d="M0 136Q100 108 200 136V200H0z" fill="#5a3617" />
    {(
      [
        ["J", "s", -22, 46, 108],
        ["Q", "h", 0, 100, 96],
        ["K", "d", 22, 154, 108],
      ] as const
    ).map(([r, k, a, x, y], i) => (
      <Mv key={r} to={`translate(${(i - 1) * 6}px, -8px)`} d={i * 40}>
        <At x={x} y={y} r={a}>
          <Play rank={r} k={k} w={66} />
        </At>
      </Mv>
    ))}
    <At x={100} y={164}>
      <circle r="27" fill={SHADE} cx="3" cy="4" />
      <circle r="27" fill={RED} />
      <T size={30} fill={PAPER} y={2}>
        30
      </T>
    </At>
  </>
);

/* ---------- Capsa Susun: tiga baris kartu ---------- */
const SusunTile = () => (
  <>
    <circle cx="100" cy="4" r="90" fill="#ffb84d" opacity=".22" />
    {(
      [
        [3, 44, 0],
        [5, 100, 1],
        [5, 156, 2],
      ] as const
    ).map(([n, y, row]) => (
      <Mv key={row} to={`translate(${(row - 1) * 10}px, 0px)`} d={row * 50}>
        {Array.from({ length: n }, (_, i) => (
          <At
            key={i}
            x={100 + (i - (n - 1) / 2) * 31}
            y={y}
            r={(i - (n - 1) / 2) * 3}
          >
            <Play
              rank={["A", "K", "Q", "J", "10"][i]}
              k={(["s", "h", "c", "d", "s"] as const)[(i + row) % 4]}
              w={38}
            />
          </At>
        ))}
      </Mv>
    ))}
  </>
);

/* ---------- Blackjack ---------- */
const Jack = () => (
  <g>
    <rect x="-27" y="-50" width="54" height="100" fill="#f6e3b4" />
    <path d="M-27 50V28C-20 14-10 12 0 12S20 14 27 28V50z" fill={RED} />
    <path d="M-11 12L0 40 11 12z" fill={YELLOW} />
    <path d="M-27 34L-10 50H-27zM27 34L10 50H27z" fill={BLUE} />
    <path
      d="M-19 14V-14H19V14C15 20 11 14 10 8H-10C-11 14-15 20-19 14z"
      fill="#5a2a18"
    />
    <path d="M-12-14H12V2C12 12 5 17 0 17S-12 12-12 2z" fill="#e9b48a" />
    <path d="M-22-16C-20-34-8-38 4-36 18-34 22-26 22-16z" fill={BLUE} />
    <rect x="-23" y="-19" width="46" height="8" rx="3" fill={YELLOW} />
    <path d="M10-34C14-50 28-48 25-34 24-26 16-24 12-26z" fill={RED} />
    <path
      d="M-8-5H-3M3-5H8"
      stroke={INK}
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M0-4V4L-3 5M-4 10H4"
      stroke={INK}
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
    />
  </g>
);
const Blackjack = () => (
  <>
    <circle cx="100" cy="104" r="82" fill="#22356a" />
    <circle
      cx="100"
      cy="104"
      r="68"
      fill="none"
      stroke="#3a5196"
      strokeWidth="3"
      strokeDasharray="2 9"
      strokeLinecap="round"
    />
    <Mv to="translate(-4px, 2px) rotate(-4deg)" o="80px 180px">
      <At x={64} y={94} r={-13}>
        <Play rank="J" k="h" w={94}>
          <Jack />
        </Play>
      </At>
    </Mv>
    <Mv to="translate(3px, -8px) rotate(6deg)" o="130px 190px">
      <At x={144} y={118} r={12}>
        <Play rank="A" k="s" w={94}>
          <Pip k="s" s={2.9} />
        </Play>
      </At>
    </Mv>
  </>
);

/* ---------- Tuan Tanah: papan isometrik ---------- */
const iso = (x: number, y: number, z = 0) =>
  `${(100 + (x - y) * 0.866).toFixed(1)} ${(62 + (x + y) * 0.5 - z).toFixed(1)}`;
const Quad = ({
  p,
  fill,
}: {
  p: [number, number, number?][];
  fill: string;
}) => <path d={`M${p.map((q) => iso(...q)).join("L")}z`} fill={fill} />;
const Box = ({
  x,
  y,
  w,
  d,
  h,
  c,
  z = 0,
}: {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z?: number;
  c: [string, string, string];
}) => (
  <>
    <Quad
      p={[
        [x, y, z + h],
        [x + w, y, z + h],
        [x + w, y + d, z + h],
        [x, y + d, z + h],
      ]}
      fill={c[0]}
    />
    <Quad
      p={[
        [x, y + d, z],
        [x + w, y + d, z],
        [x + w, y + d, z + h],
        [x, y + d, z + h],
      ]}
      fill={c[1]}
    />
    <Quad
      p={[
        [x + w, y, z],
        [x + w, y + d, z],
        [x + w, y + d, z + h],
        [x + w, y, z + h],
      ]}
      fill={c[2]}
    />
  </>
);
const Rumah = ({
  x,
  y,
  c,
  roof,
}: {
  x: number;
  y: number;
  c: [string, string, string];
  roof: [string, string];
}) => (
  <>
    <Box x={x} y={y} w={24} d={24} h={18} c={c} />
    <Quad
      p={[
        [x + 24, y, 18],
        [x + 24, y + 24, 18],
        [x + 24, y + 12, 34],
      ]}
      fill={c[2]}
    />
    <Quad
      p={[
        [x - 2, y + 26, 17],
        [x + 26, y + 26, 17],
        [x + 26, y + 12, 35],
        [x - 2, y + 12, 35],
      ]}
      fill={roof[0]}
    />
    <Quad
      p={[
        [x - 2, y - 2, 17],
        [x + 26, y - 2, 17],
        [x + 26, y + 12, 35],
        [x - 2, y + 12, 35],
      ]}
      fill={roof[1]}
    />
    <Quad
      p={[
        [x + 8, y + 24],
        [x + 15, y + 24],
        [x + 15, y + 24, 11],
        [x + 8, y + 24, 11],
      ]}
      fill={INK}
    />
  </>
);
const Juragan = () => {
  const strip = ["#8a5a34", "#2f9fb8", "#c2408f", "#e07b1a", RED];
  return (
    <>
      <Quad
        p={[
          [-30, -30],
          [150, -30],
          [150, 150],
          [-30, 150],
        ]}
        fill="#5aa9bd"
      />
      <Box
        x={-20}
        y={-20}
        w={140}
        d={140}
        h={6}
        z={-6}
        c={["#f6efdc", "#c9b98f", "#b5a477"]}
      />
      <Quad
        p={[
          [-20, -20],
          [88, -20],
          [88, 88],
          [-20, 88],
        ]}
        fill="#cfe6cf"
      />
      {strip.map((c, i) => (
        <g key={c}>
          <Quad
            p={[
              [-20 + i * 21.6, 88],
              [1.6 + i * 21.6, 88],
              [1.6 + i * 21.6, 96],
              [-20 + i * 21.6, 96],
            ]}
            fill={c}
          />
          <Quad
            p={[
              [88, -20 + i * 21.6],
              [96, -20 + i * 21.6],
              [96, 1.6 + i * 21.6],
              [88, 1.6 + i * 21.6],
            ]}
            fill={strip[4 - i]}
          />
          <path
            d={`M${iso(1.6 + i * 21.6, 88)}L${iso(1.6 + i * 21.6, 120)}M${iso(88, 1.6 + i * 21.6)}L${iso(120, 1.6 + i * 21.6)}`}
            stroke={INK}
            strokeWidth="1.4"
          />
        </g>
      ))}
      <path
        d={`M${iso(-20, 88)}L${iso(88, 88)}L${iso(88, -20)}`}
        stroke={INK}
        strokeWidth="1.4"
        fill="none"
      />
      <Mv to="translate(0, -9px)">
        <Box
          x={-12}
          y={-12}
          w={34}
          d={34}
          h={74}
          c={["#f08a6e", RED, "#a82812"]}
        />
        {[14, 32, 50].map((z) => (
          <g key={z}>
            {[0, 1].map((k) => (
              <g key={k}>
                <Quad
                  p={[
                    [-7 + k * 15, 22, z],
                    [2 + k * 15, 22, z],
                    [2 + k * 15, 22, z + 10],
                    [-7 + k * 15, 22, z + 10],
                  ]}
                  fill="#ffe3a0"
                />
                <Quad
                  p={[
                    [22, -7 + k * 15, z],
                    [22, 2 + k * 15, z],
                    [22, 2 + k * 15, z + 10],
                    [22, -7 + k * 15, z + 10],
                  ]}
                  fill="#f2b01e"
                />
              </g>
            ))}
          </g>
        ))}
      </Mv>
      <Mv to="translate(0, -12px)" d={70}>
        <Rumah
          x={50}
          y={-4}
          c={["#fff", "#f6efdc", "#d8caa3"]}
          roof={[GREEN, "#1f6637"]}
        />
      </Mv>
      <Mv to="translate(0, -12px)" d={120}>
        <Rumah
          x={-6}
          y={50}
          c={["#fff", "#f6efdc", "#d8caa3"]}
          roof={[BLUE, "#1f4679"]}
        />
      </Mv>
      <Mv to="translate(0, -15px)" d={170}>
        <Rumah
          x={50}
          y={50}
          c={["#fff", "#f6efdc", "#d8caa3"]}
          roof={[YELLOW, "#c78a08"]}
        />
      </Mv>
    </>
  );
};

/* ---------- Mahjong ---------- */
const Batu = ({ children }: P) => (
  <>
    <rect x="-31" y="-52" width="70" height="106" rx="10" fill={SHADE} />
    <rect x="-34" y="-62" width="68" height="110" rx="10" fill="#0f4f31" />
    <rect x="-34" y="-55" width="68" height="103" rx="10" fill="#d9cfae" />
    <rect x="-34" y="-48" width="68" height="96" rx="9" fill={PAPER} />
    {children}
  </>
);
const Mahjong = () => (
  <>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <g key={i} transform={`translate(${-14 + i * 40} 8)`}>
        <rect width="37" height="56" rx="6" fill="#d9cfae" />
        <rect width="37" height="46" rx="6" fill="#0f4f31" />
        <rect
          x="5"
          y="5"
          width="27"
          height="33"
          rx="3"
          fill="none"
          stroke="#2f8f63"
          strokeWidth="2.5"
        />
      </g>
    ))}
    <Mv to="translate(-5px, 4px) rotate(-3deg)">
      <At x={38} y={142} r={-5}>
        <Batu>
          {[-1, 0, 1].map((i) =>
            [-1, 1].map((j) => (
              <g key={`${i}${j}`} transform={`translate(${i * 18} ${j * 21})`}>
                <rect
                  x="-4.5"
                  y="-17"
                  width="9"
                  height="34"
                  rx="4.5"
                  fill={i ? GREEN : RED}
                />
                <path d="M-4.5 0H4.5" stroke={PAPER} strokeWidth="2.5" />
              </g>
            )),
          )}
        </Batu>
      </At>
    </Mv>
    <Mv to="translate(5px, 4px) rotate(3deg)">
      <At x={164} y={142} r={5}>
        <Batu>
          {(
            [
              [-15, -26, BLUE],
              [15, -26, GREEN],
              [0, 0, RED],
              [-15, 26, GREEN],
              [15, 26, BLUE],
            ] as const
          ).map(([x, y, c]) => (
            <g key={`${x}${y}`}>
              <circle cx={x} cy={y} r="11" fill={c} />
              <circle cx={x} cy={y} r="6.5" fill={PAPER} />
              <circle cx={x} cy={y} r="3" fill={c} />
            </g>
          ))}
        </Batu>
      </At>
    </Mv>
    <Mv to="translate(0, -26px)">
      <At x={101} y={132}>
        <Batu>
          <g fill="none" stroke={RED} strokeWidth="8" strokeLinecap="square">
            <path d="M-19-15H19V11H-19zM0-33V35" />
          </g>
        </Batu>
      </At>
    </Mv>
  </>
);

/* ---------- Gaple ---------- */
const Domino = ({ a, b }: { a: number; b: number }) => (
  <>
    <rect x="-22" y="-44" width="50" height="96" rx="9" fill={SHADE} />
    <rect x="-25" y="-49" width="50" height="98" rx="9" fill={PAPER} />
    <path d="M-17 0H17" stroke={INK} strokeWidth="2.5" />
    <Dots n={a} g={12} r={5} y={-24} />
    <Dots n={b} g={12} r={5} y={24} />
  </>
);
const Gaple = () => (
  <>
    <g stroke="#c97f1c" strokeWidth="3" fill="none">
      <path d="M-10 40Q70 20 210 52M-10 92Q90 112 210 84M-10 150Q80 130 210 158M-10 186Q110 200 210 184" />
    </g>
    <g transform="rotate(-14 100 100)">
      <At x={4} y={62} r={90}>
        <Domino a={3} b={6} />
      </At>
      <At x={80} y={62}>
        <Domino a={6} b={6} />
      </At>
      <At x={156} y={62} r={90}>
        <Domino a={2} b={6} />
      </At>
      <At x={182} y={137}>
        <Domino a={2} b={5} />
      </At>
      <Mv to="translate(17px, 0) rotate(16deg)" o="91px 161px">
        <At x={91} y={161} r={74}>
          <Domino a={5} b={1} />
        </At>
      </Mv>
    </g>
  </>
);

/* ---------- QiuQiu dan Ceme: domino di pos ronda ---------- */
const Lampu = () => (
  <>
    <circle cx="100" cy="30" r="120" fill="#f6c65a" opacity=".12" />
    <circle cx="100" cy="18" r="62" fill="#f6c65a" opacity=".18" />
    <path d="M100 0v14" stroke={INK} strokeWidth="3" />
    <circle cx="100" cy="24" r="13" fill="#ffe3a0" />
    <path d="M0 150Q100 118 200 150V200H0z" fill="#7a4a22" />
    <path
      d="M0 168Q100 138 200 168M0 186Q100 160 200 186"
      stroke="#94602f"
      strokeWidth="3"
      fill="none"
    />
  </>
);
const Qiuqiu = () => (
  <>
    <Lampu />
    {(
      [
        [4, 5, 40, -18],
        [3, 6, 82, -6],
        [2, 2, 126, 6],
        [6, 3, 166, 18],
      ] as const
    ).map(([a, b, x, r]) => (
      <At key={x} x={x} y={112 + Math.abs(r)} r={r} s={0.78}>
        <Domino a={a} b={b} />
      </At>
    ))}
  </>
);
const Ceme = () => (
  <>
    <Lampu />
    <At x={70} y={116} r={-12}>
      <Domino a={6} b={6} />
    </At>
    <Mv to="translate(8px, -6px) rotate(8deg)" o="132px 116px">
      <At x={132} y={116} r={10}>
        <Domino a={4} b={4} />
      </At>
    </Mv>
  </>
);

/* ---------- Remi: kartu yang kurang masuk ke serinya ---------- */
const Remi = () => (
  <>
    <path d="M200 0V200H60z" fill="#7d459a" />
    <g transform="rotate(-9 100 100)">
      {[0, 1, 2].map((i) => (
        <At key={i} x={64 + i * 36} y={200}>
          <Play rank="9" k={(["s", "d", "c"] as const)[i]} w={78} />
        </At>
      ))}
      <At x={22} y={102}>
        <Play rank="4" k="h" w={78} />
      </At>
      <At x={64} y={102}>
        <Play rank="5" k="h" w={78} />
      </At>
      <Mv to="translate(-15px, 46px) rotate(-14deg)" o="126px 56px">
        <At x={126} y={56} r={14}>
          <Play rank="6" k="h" w={78} />
        </At>
      </Mv>
      <At x={158} y={102}>
        <Play rank="7" k="h" w={78} />
      </At>
    </g>
  </>
);

/* ---------- Sevens: angka 7 di tengah, urutannya menjalar ke dua arah ---------- */
const SevensTile = () => (
  <>
    <circle cx="100" cy="96" r="70" fill="#2b8a73" />
    <Mv to="translate(-12px, -4px) rotate(-6deg)" d={200}>
      <At x={46} y={112} r={-16}>
        <Play rank="6" k="s" w={58} />
      </At>
    </Mv>
    <Mv to="translate(12px, -4px) rotate(6deg)" d={200}>
      <At x={154} y={112} r={16}>
        <Play rank="8" k="s" w={58} />
      </At>
    </Mv>
    <Mv to="translate(0, -12px)" d={120}>
      <At x={100} y={98}>
        <Play rank="7" k="s" w={84} />
      </At>
    </Mv>
  </>
);

/* ---------- Cangkulan: cangkul sungguhan menggali kartu ---------- */
const Cangkul = () => (
  <>
    <circle cx="44" cy="46" r="24" fill="#ffe3a0" />
    <path d="M0 118Q50 96 104 112T200 100V200H0z" fill="#8a431f" />
    <Mv to="translate(-10px, -20px) rotate(-16deg)" d={160}>
      <At x={42} y={114} r={-24}>
        <Play rank="8" k="c" w={52} />
      </At>
    </Mv>
    <Mv to="translate(8px, -24px) rotate(14deg)" d={200}>
      <At x={96} y={116} r={16}>
        <Play rank="Q" k="d" w={52} />
      </At>
    </Mv>
    <path d="M0 142Q30 124 64 140T128 138 200 128V200H0z" fill="#6b3115" />
    <g fill="#8a431f">
      <circle cx="30" cy="166" r="5" />
      <circle cx="84" cy="178" r="7" />
      <circle cx="156" cy="160" r="5" />
      <circle cx="180" cy="184" r="6" />
    </g>
    <Mv to="rotate(24deg)" o="196px 74px">
      <path
        d="M206 58L92 34"
        stroke="#3f1c0a"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M206 56L92 32"
        stroke="#e8b26a"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path d="M84 20L106 25 100 50 78 46z" fill="#2c3444" />
      <path
        d="M80 40L103 45C98 78 84 104 62 124 46 116 40 108 36 100 60 84 74 64 80 40z"
        fill="#5b677d"
      />
      <path
        d="M36 100C40 108 46 116 62 124L57 128C44 122 36 114 31 104z"
        fill="#dfe5ee"
      />
    </Mv>
    <Mv to="translate(-12px, -16px)" d={180}>
      <g fill="#6b3115">
        <circle cx="24" cy="126" r="6" />
        <circle cx="66" cy="130" r="4" />
      </g>
    </Mv>
  </>
);

/* ---------- Truf: kartu truf kecil menghantam kartu-kartu besar ---------- */
const Truf = () => (
  <>
    <path d="M0 0H200L0 200z" fill="#2f64b8" />
    <Mv to="translate(-9px, 8px) rotate(-9deg)" o="60px 190px" d={150}>
      <At x={54} y={118} r={-20}>
        <Play rank="K" k="h" w={74} />
      </At>
    </Mv>
    <Mv to="translate(9px, 8px) rotate(9deg)" o="140px 190px" d={150}>
      <At x={146} y={118} r={20}>
        <Play rank="Q" k="h" w={74} />
      </At>
    </Mv>
    <Mv to="translate(0, 12px)" d={150}>
      <At x={100} y={134}>
        <Play rank="A" k="h" w={74} />
      </At>
    </Mv>
    <Mv to="translate(0, 16px) scale(1.06)" o="100px 74px">
      <At x={100} y={72} r={-7}>
        <Play rank="2" k="s" w={82} />
      </At>
    </Mv>
    <g stroke={YELLOW} strokeWidth="7" strokeLinecap="round">
      <path className="ln" pathLength="1" d="M42 58L20 44" />
      <path className="ln" pathLength="1" d="M158 58L180 44" />
      <path className="ln" pathLength="1" d="M40 26L30 10" />
      <path className="ln" pathLength="1" d="M160 26L170 10" />
    </g>
  </>
);

/* ---------- Empat Satu: kartu keempat melengkapi 41 ---------- */
const EmpatSatu = () => (
  <>
    <path d="M0 96Q100 60 200 96V200H0z" fill="#e6cfa2" />
    {(
      [
        ["10", -27, 34, 142],
        ["J", -10, 76, 128],
        ["K", 8, 119, 128],
      ] as const
    ).map(([r, a, x, y]) => (
      <At key={r} x={x} y={y} r={a}>
        <Play rank={r} k="h" w={66} />
      </At>
    ))}
    <Mv to="translate(-8px, 26px) rotate(-6deg)" o="164px 110px">
      <At x={168} y={112} r={32}>
        <Play rank="A" k="h" w={66} />
      </At>
    </Mv>
    <Mv to="scale(1.12) rotate(4deg)" o="60px 48px" d={220}>
      <At x={62} y={48} r={-8}>
        <circle r="42" fill={SHADE} cx="3" cy="5" />
        <circle r="42" fill={RED} />
        <circle r="35" fill="none" stroke={PAPER} strokeWidth="2.500" />
        <T size={46} fill={PAPER} y={2}>
          41
        </T>
      </At>
    </Mv>
  </>
);

/* ---------- Poker ---------- */
const Chip = ({ y, c }: { y: number; c: string }) => (
  <g transform={`translate(0 ${y})`}>
    <path d="M-31 0V11A31 13 0 0 0 31 11V0z" fill={c} />
    <path
      d="M-31 3V11A31 13 0 0 0 31 11V3A31 13 0 0 1-31 3z"
      fill="rgb(0 0 0 / .22)"
    />
    <path d="M-20 10V21L-9 23.5V12zM9 12V23.5L20 21V10z" fill={PAPER} />
    <ellipse rx="31" ry="13" fill={c} />
    <ellipse
      rx="20"
      ry="8"
      fill="none"
      stroke={PAPER}
      strokeWidth="2.5"
      strokeDasharray="7 5"
    />
  </g>
);
const Stack = ({
  x,
  y,
  n,
  c,
  hop,
}: {
  x: number;
  y: number;
  n: number;
  c: string[];
  hop: number;
}) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="7" cy="16" rx="36" ry="15" fill={SHADE} />
    {Array.from({ length: n }, (_, i) => {
      const chip = <Chip key={i} y={-i * 11} c={c[i % c.length]} />;
      return i >= n - 2 ? (
        <Mv key={i} to={`translate(0, ${-hop * (i - n + 3)}px)`} d={i * 25}>
          {chip}
        </Mv>
      ) : (
        chip
      );
    })}
  </g>
);
const Poker = () => (
  <>
    <ellipse cx="100" cy="190" rx="160" ry="104" fill="#9a2346" />
    <Mv to="rotate(-7deg)" o="70px 190px">
      <At x={66} y={72} r={-16}>
        <Play rank="A" k="h" w={78} />
      </At>
    </Mv>
    <Mv to="rotate(7deg)" o="90px 190px">
      <At x={116} y={66} r={6}>
        <Play rank="K" k="s" w={78} />
      </At>
    </Mv>
    <Stack x={158} y={132} n={7} c={[INK, "#38425a"]} hop={9} />
    <Stack x={50} y={150} n={3} c={[BLUE, "#4a80c8"]} hop={7} />
    <Stack x={104} y={168} n={5} c={[YELLOW, RED]} hop={10} />
  </>
);

/* ---------- Ludo ---------- */
const Bidak = ({ c, dark }: { c: string; dark: string }) => (
  <>
    <ellipse cx="6" cy="38" rx="32" ry="12" fill={SHADE} />
    <path
      d="M-28 32C-28 18-12 12-9-14H9C12 12 28 18 28 32A28 10 0 0 1-28 32z"
      fill={c}
    />
    <path
      d="M4-14H9C12 12 28 18 28 32A28 10 0 0 1 8 41.5C14 20 6 8 4-14z"
      fill={dark}
    />
    <ellipse cy="-14" rx="15" ry="5" fill={dark} />
    <circle cy="-32" r="19" fill={c} />
    <path d="M6-50A19 19 0 0 1 5-14C14-22 15-40 6-50z" fill={dark} />
    <circle cx="-7" cy="-39" r="4.5" fill="#fff" opacity=".75" />
  </>
);
const Ludo = () => {
  const u = 17,
    homes: [number, number, string][] = [
      [0, 0, RED],
      [9, 0, GREEN],
      [0, 9, BLUE],
      [9, 9, YELLOW],
    ];
  return (
    <>
      <g transform="rotate(-18 100 100) translate(-46 -58)">
        <rect x="5" y="7" width={u * 15} height={u * 15} fill={SHADE} />
        <rect width={u * 15} height={u * 15} fill={PAPER} />
        <g stroke="#a9a28d" strokeWidth="1.3">
          {Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              d={
                i < 6 || i > 9
                  ? `M${i * u} ${6 * u}V${9 * u}M${6 * u} ${i * u}H${9 * u}`
                  : `M${i * u} 0V${15 * u}M0 ${i * u}H${15 * u}`
              }
            />
          ))}
        </g>
        <rect x={u} y={7 * u} width={5 * u} height={u} fill={RED} />
        <rect x={7 * u} y={u} width={u} height={5 * u} fill={GREEN} />
        <rect x={7 * u} y={9 * u} width={u} height={5 * u} fill={BLUE} />
        <rect x={9 * u} y={7 * u} width={5 * u} height={u} fill={YELLOW} />
        {homes.map(([x, y, c]) => (
          <g key={c} transform={`translate(${x * u} ${y * u})`}>
            <rect width={6 * u} height={6 * u} fill={c} />
            <rect
              x={u}
              y={u}
              width={4 * u}
              height={4 * u}
              rx="8"
              fill={PAPER}
            />
            {[2, 4].map((a) =>
              [2, 4].map((b) => (
                <circle
                  key={`${a}${b}`}
                  cx={a * u}
                  cy={b * u}
                  r="10"
                  fill={c}
                />
              )),
            )}
          </g>
        ))}
        <g transform={`translate(${7.5 * u} ${7.5 * u})`}>
          {[RED, GREEN, YELLOW, BLUE].map((c, i) => (
            <path
              key={c}
              d={`M0 0L${-1.5 * u} ${1.5 * u}V${-1.5 * u}z`}
              fill={c}
              transform={`rotate(${i * 90})`}
            />
          ))}
        </g>
      </g>
      <Mv to="translate(-10px, 6px) rotate(-200deg)" o="50px 152px">
        <At x={50} y={152} r={14}>
          <Die n={6} w={50} />
        </At>
      </Mv>
      <Mv to="translate(-12px, -30px)" d={60}>
        <At x={136} y={132} s={1.35}>
          <Bidak c={RED} dark="#a82812" />
        </At>
      </Mv>
    </>
  );
};

/* ---------- Congklak ---------- */
const Biji = ({ x, y, r = 0 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <ellipse rx="7.5" ry="5.5" fill="#fff4dc" />
    <path
      d="M-4.5 0Q0 2 4.5 0"
      stroke="#b08a55"
      strokeWidth="1.7"
      fill="none"
    />
  </g>
);
const Congklak = () => (
  <>
    <path d="M0 0H200V40Q100 70 0 34z" fill="#148086" />
    <g transform="rotate(-20 100 112)">
      <rect x="-52" y="66" width="330" height="112" rx="54" fill={SHADE} />
      <rect x="-58" y="62" width="330" height="108" rx="54" fill="#6f3a17" />
      <rect x="-58" y="54" width="330" height="106" rx="53" fill="#b86b32" />
      <rect
        x="-50"
        y="61"
        width="314"
        height="92"
        rx="46"
        fill="none"
        stroke="#d9925a"
        strokeWidth="2.5"
      />
      <ellipse cx="-8" cy="107" rx="29" ry="36" fill="#5a2c10" />
      <ellipse cx="-8" cy="111" rx="25" ry="31" fill="#7d4320" />
      {[0, 1, 2, 3].map((i) =>
        [0, 1].map((j) => (
          <g
            key={`${i}${j}`}
            transform={`translate(${48 + i * 45} ${84 + j * 46})`}
          >
            <circle r="19" fill="#5a2c10" />
            <circle cy="3" r="16" fill="#7d4320" />
          </g>
        )),
      )}
      <Biji x={-14} y={98} r={20} />
      <Biji x={0} y={110} r={-30} />
      <Biji x={-14} y={120} r={70} />
      <Biji x={2} y={126} />
      <Biji x={44} y={82} r={30} />
      <Biji x={53} y={92} r={-20} />
      <Biji x={92} y={128} r={10} />
      <Biji x={138} y={84} r={-40} />
      <Biji x={133} y={94} r={12} />
      <Biji x={144} y={134} r={50} />
      <Biji x={134} y={128} />
      <Biji x={186} y={86} r={15} />
    </g>
    {(
      [
        [62, 26, 10, -17, 82],
        [100, 12, -30, -9, 72],
        [134, 30, 40, 1, 40],
        [166, 10, 0, 10, 48],
      ] as const
    ).map(([x, y, r, dx, dy], i) => (
      <Mv
        key={x}
        to={`translate(${dx}px, ${dy}px) rotate(60deg)`}
        o={`${x}px ${y}px`}
        d={i * 60}
      >
        <g transform={`translate(${x} ${y}) scale(1.5) translate(${-x} ${-y})`}>
          <Biji x={x} y={y} r={r} />
        </g>
      </Mv>
    ))}
  </>
);

/* ---------- XOX ---------- */
const Xox = () => {
  const X = ({ x, y }: { x: number; y: number }) => (
    <path
      d={`M${x - 17} ${y - 18}L${x + 18} ${y + 17}M${x + 17} ${y - 17}L${x - 18} ${y + 18}`}
      stroke={RED}
      strokeWidth="13"
      strokeLinecap="round"
    />
  );
  const O = ({ x, y }: { x: number; y: number }) => (
    <circle cx={x} cy={y} r="18" stroke={BLUE} strokeWidth="12" fill="none" />
  );
  return (
    <g transform="rotate(-7 100 100)">
      <path
        d="M71 4Q68 100 73 198M131 2Q134 100 129 200M2 71Q100 68 200 73M0 131Q100 134 198 129"
        stroke={INK}
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />
      <X x={38} y={38} />
      <O x={101} y={36} />
      <X x={101} y={101} />
      <O x={37} y={102} />
      <O x={164} y={37} />
      <X x={165} y={166} />
      <O x={102} y={166} />
      <path
        className="ln"
        pathLength="1"
        d="M8 10L194 194"
        stroke={INK}
        strokeWidth="9"
        strokeLinecap="round"
      />
    </g>
  );
};

/* ---------- Ular Tangga ---------- */
const Ular = () => (
  <>
    <g transform="rotate(12 100 100)">
      {Array.from({ length: 25 }, (_, i) => {
        const x = i % 5,
          y = Math.floor(i / 5);
        return (
          <g key={i} transform={`translate(${-30 + x * 52} ${-30 + y * 52})`}>
            {(x + y) % 2 === 0 && (
              <rect width="52" height="52" fill="#dbe9a4" />
            )}
            <T x={12} y={13} size={14} fill="#5d7424">
              {(4 - y) * 5 + (y % 2 ? 4 - x : x) + 31}
            </T>
          </g>
        );
      })}
      <g stroke="#7a3c12" strokeLinecap="round">
        <path d="M126 210L164 6M156 216L194 12" strokeWidth="9" />
        <path
          d="M160 32L189 37M155 62L184 67M149 92L178 97M143 122L172 127M138 152L167 157M132 182L161 187"
          strokeWidth="7"
        />
      </g>
    </g>
    <path
      d="M212 158C150 196 118 176 122 138 126 100 74 96 66 128 58 164 8 162 14 112 18 82 40 70 58 62"
      stroke={SHADE}
      strokeWidth="32"
      strokeLinecap="round"
      fill="none"
      transform="translate(5 7)"
    />
    <path
      d="M212 158C150 196 118 176 122 138 126 100 74 96 66 128 58 164 8 162 14 112 18 82 40 70 58 62"
      stroke="#6c3483"
      strokeWidth="32"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M212 158C150 196 118 176 122 138 126 100 74 96 66 128 58 164 8 162 14 112 18 82 40 70 50 65"
      stroke={YELLOW}
      strokeWidth="13"
      strokeDasharray="13 15"
      fill="none"
    />
    <Mv to="translate(8px, -5px) rotate(-10deg)" o="50px 66px">
      <Mv to="translate(13px, -5px)" d={90}>
        <path
          d="M74 48L110 32M103 35L114 38M103 35L108 22"
          stroke={RED}
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
      </Mv>
      <path
        d="M38 62C36 40 60 22 82 26 100 30 104 44 94 56 82 70 62 82 48 78z"
        fill="#6c3483"
      />
      <path
        d="M66 74C80 68 92 58 97 50"
        stroke="#3f1b50"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="66" cy="36" r="9.5" fill="#fff" />
      <circle cx="69" cy="36" r="4.5" fill={INK} />
      <circle cx="84" cy="50" r="8" fill="#fff" />
      <circle cx="87" cy="49" r="4" fill={INK} />
    </Mv>
  </>
);

/* ---------- Gundu ---------- */
const Kelereng = ({
  x,
  y,
  r,
  c,
}: {
  x: number;
  y: number;
  r: number;
  c: string;
}) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={r * 0.25} cy={r * 0.4} rx={r} ry={r * 0.95} fill={SHADE} />
    <circle r={r} fill={c} />
    <path
      d={`M${-r * 0.7} ${r * 0.15}Q0 ${-r * 0.55} ${r * 0.7} ${-r * 0.05}Q0 ${r * 0.1} ${-r * 0.7} ${r * 0.15}z`}
      fill="#fff"
      opacity=".75"
    />
    <circle cx={-r * 0.35} cy={-r * 0.45} r={r * 0.2} fill="#fff" />
  </g>
);
const GunduTile = () => (
  <>
    <circle
      cx="112"
      cy="84"
      r="72"
      stroke={PAPER}
      strokeWidth="7"
      strokeDasharray="42 8 18 6"
      strokeLinecap="round"
      fill="none"
    />
    <Mv to="translate(14px, -10px)" d={120}>
      <Kelereng x={106} y={60} r={17} c={YELLOW} />
    </Mv>
    <Mv to="translate(20px, 8px)" d={140}>
      <Kelereng x={140} y={92} r={16} c={GREEN} />
    </Mv>
    <Mv to="translate(-12px, -4px)" d={130}>
      <Kelereng x={86} y={94} r={16} c="#6c3483" />
    </Mv>
    <Kelereng x={122} y={122} r={15} c={BLUE} />
    <Mv to="translate(46px, -46px)">
      <Kelereng x={50} y={160} r={28} c={RED} />
    </Mv>
  </>
);

/* ---------- Mini Golf dan Bowling ---------- */
const GolfTile = () => (
  <>
    <path d="M-10 150C40 120 90 170 210 130V210H-10z" fill="#2c7a3a" />
    <ellipse cx="134" cy="126" rx="24" ry="9" fill="#12240f" />
    <path
      d="M134 126V36"
      stroke={PAPER}
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path d="M137 38L184 54 137 72z" fill={RED} />
    <path
      d="M58 156C78 140 96 132 116 128"
      stroke={PAPER}
      strokeWidth="5"
      strokeDasharray="8 10"
      strokeLinecap="round"
      fill="none"
    />
    <Mv to="translate(70px, -28px) scale(.72)" o="46px 160px">
      <ellipse cx="50" cy="168" rx="22" ry="7" fill={SHADE} />
      <circle cx="46" cy="156" r="22" fill={PAPER} />
      <g fill="#cfc8b6">
        <circle cx="40" cy="148" r="3" />
        <circle cx="52" cy="152" r="3" />
        <circle cx="42" cy="162" r="3" />
      </g>
    </Mv>
  </>
);
const Pin = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="3" cy="42" rx="17" ry="6" fill={SHADE} />
    <path
      d="M-7-34C-7-46 7-46 7-34 7-24 3-22 6-12 12 2 17 12 15 24 13 36 8 42 0 42S-13 36-15 24C-17 12-12 2-6-12-3-22-7-24-7-34z"
      fill={PAPER}
    />
    <path d="M-6-22h12M-6-15h12" stroke={RED} strokeWidth="4" />
  </g>
);
const BolingTile = () => (
  <>
    <path d="M60-10H140L210 210H-10z" fill="#d9a860" />
    <Mv to="translate(-16px, -6px) rotate(-22deg)" o="66px 100px" d={120}>
      <Pin x={66} y={66} />
    </Mv>
    <Mv to="translate(2px, -18px) rotate(8deg)" o="100px 90px" d={150}>
      <Pin x={100} y={54} />
    </Mv>
    <Mv to="translate(18px, -4px) rotate(26deg)" o="134px 100px" d={130}>
      <Pin x={134} y={66} />
    </Mv>
    <Mv to="translate(2px, -30px)">
      <ellipse cx="108" cy="170" rx="38" ry="12" fill={SHADE} />
      <circle cx="100" cy="146" r="40" fill={BLUE} />
      <g fill="#10233f">
        <circle cx="92" cy="130" r="6" />
        <circle cx="111" cy="134" r="6" />
        <circle cx="97" cy="150" r="6" />
      </g>
      <circle cx="78" cy="132" r="7" fill="#fff" opacity=".35" />
    </Mv>
  </>
);

/* ---------- Billiard ---------- */
const Bola8 = ({ c, n, band }: { c: string; n: string; band?: boolean }) => (
  <>
    <ellipse cx="6" cy="9" rx="29" ry="28" fill={SHADE} />
    <circle r="28" fill={band ? PAPER : c} />
    {band && (
      <path d="M-25-13H25A28 28 0 0 1 25 13H-25A28 28 0 0 1-25-13z" fill={c} />
    )}
    <circle r="13" fill={PAPER} />
    <T size={18}>{n}</T>
    <path
      d="M-17-13A22 22 0 0 1-6-21"
      stroke="#fff"
      strokeWidth="4.5"
      strokeLinecap="round"
      fill="none"
      opacity=".8"
    />
  </>
);
const Pool = () => (
  <>
    <path d="M0 0H200V200H164V52A16 16 0 0 0 148 36H0z" fill="#6f3a17" />
    <path d="M0 26H140L150 36H0zM174 60V200H164V50z" fill="#134e78" />
    <g fill="#f3d9a4">
      <path d="M36 8l4 5-4 5-4-5zM92 8l4 5-4 5-4-5zM188 96l4 5-4 5-4-5zM188 152l4 5-4 5-4-5z" />
    </g>
    <circle cx="164" cy="36" r="29" fill="#c9a14a" />
    <circle cx="163" cy="37" r="24" fill={INK} />
    <At x={52} y={78} s={0.86}>
      <Bola8 c={YELLOW} n="1" />
    </At>
    <At x={138} y={164} s={0.86}>
      <Bola8 c={RED} n="11" band />
    </At>
    <Mv to="translate(46px, -46px) rotate(50deg)" o="104px 97px" d={110}>
      <At x={104} y={97} s={1.08}>
        <Bola8 c={INK} n="8" />
      </At>
    </Mv>
    <Mv to="translate(17px, -17px)">
      <path
        d="M-14 214L62 138"
        stroke={SHADE}
        strokeWidth="12"
        transform="translate(6 8)"
      />
      <path d="M-16 212L42 154" stroke="#e8b26a" strokeWidth="13" />
      <path d="M-20 216L14 182" stroke="#3f1c0a" strokeWidth="15" />
      <path d="M42 154L58 138" stroke={PAPER} strokeWidth="11" />
      <path d="M57 139L62 134" stroke="#2a65b8" strokeWidth="11" />
    </Mv>
  </>
);

/* ---------- Mini Soccer ---------- */
const Pion = ({ c, d, n }: { c: string; d: string; n: string }) => (
  <>
    <ellipse cx="4" cy="12" rx="25" ry="24" fill={SHADE} />
    <circle cy="6" r="24" fill={d} />
    <circle r="24" fill={c} />
    <circle r="18" fill="none" stroke="#fff" strokeWidth="2.5" />
    <T size={22} fill="#fff">
      {n}
    </T>
  </>
);
const Bola = () => (
  <>
    {[0, 2, 4].map((i) => (
      <path
        key={i}
        d={`M${-60 + i * 50} 200L${-10 + i * 50} 0H${40 + i * 50}L${-10 + i * 50} 200z`}
        fill="#5cae4c"
      />
    ))}
    <path
      d="M10 210V108Q10 96 22 96H178Q190 96 190 108V210"
      fill="none"
      stroke="#fff"
      strokeWidth="4.5"
    />
    <path d="M0 60H200" stroke="#fff" strokeWidth="4.5" />
    <path d="M36 60L46 6H154L164 60z" fill="rgb(16 20 28 / .28)" />
    <path
      d="M46 60L54 8M62 60L67 8M78 60L81 8M94 60L95 8M110 60L108 8M126 60L122 8M142 60L135 8M156 60L148 8M42 24H158M39 42H161"
      stroke="#fff"
      strokeWidth="1.7"
      opacity=".85"
    />
    <path
      d="M34 62V8H166V62"
      fill="none"
      stroke="#fff"
      strokeWidth="7"
      strokeLinejoin="round"
    />
    <Mv to="translate(-22px, 2px)">
      <At x={84} y={80}>
        <Pion c={YELLOW} d="#a36f04" n="1" />
      </At>
    </Mv>
    <At x={162} y={144}>
      <Pion c={YELLOW} d="#a36f04" n="5" />
    </At>
    <Mv to="translate(12px, -14px)">
      <At x={46} y={166} s={1.15}>
        <Pion c={RED} d="#8d200c" n="9" />
      </At>
    </Mv>
    <Mv to="translate(34px, -92px) rotate(190deg)" o="98px 128px" d={70}>
      <At x={98} y={128}>
        <ellipse cx="4" cy="6" rx="18" ry="17" fill={SHADE} />
        <circle r="17" fill="#fff" />
        <path d="M0-8L7.6-2.5 4.7 6.5H-4.7L-7.6-2.5z" fill={INK} />
        <path
          d="M0-8V-17M7.6-2.5L16-5M4.7 6.5L10 14M-4.7 6.5L-10 14M-7.6-2.5L-16-5"
          stroke={INK}
          strokeWidth="2.2"
        />
      </At>
    </Mv>
  </>
);

/* ---------- Jalur Rempah ---------- */
const HEX = "M0-34L29.4-17V17L0 34-29.4 17V-17z";
const Pulau = ({
  x,
  y,
  c,
  d,
  children,
}: P & { x: number; y: number; c: string; d: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={HEX} fill={d} transform="translate(0 9)" />
    <path d={HEX} fill={c} stroke="#f7e3b1" strokeWidth="4" />
    {children}
  </g>
);
const Rempah = () => (
  <>
    <circle cx="150" cy="52" r="34" fill="#ffe3a0" />
    <path d="M0 84H200V200H0z" fill="#14607f" />
    <g stroke="#3d93b3" strokeWidth="3.5" strokeLinecap="round" fill="none">
      <path d="M126 98H178M150 110H200M8 98H30M170 128H190" />
    </g>
    <Mv to="translate(-20px, 4px) rotate(-3deg)" o="124px 120px">
      <path d="M116 22V108M146 34V108" stroke="#3f1c0a" strokeWidth="4.5" />
      <path d="M112 26C86 48 78 74 74 98H112z" fill={PAPER} />
      <path d="M120 24C142 42 140 72 138 98H120z" fill={RED} />
      <path d="M150 38C168 54 172 78 172 98H150z" fill={PAPER} />
      <path
        d="M56 100L74 106H178L190 94C188 118 176 130 162 132H92C76 130 64 118 56 100z"
        fill="#6f3a17"
      />
      <path d="M70 110H184L181 116H74z" fill={YELLOW} />
    </Mv>
    <path
      d="M44 132Q60 124 76 132T108 132 140 132 172 132 204 132V200H44z"
      fill="#14607f"
    />
    <path
      d="M60 133Q68 128 76 132T108 132 140 132 172 132 204 132"
      stroke="#3d93b3"
      strokeWidth="3.5"
      fill="none"
    />
    <Pulau x={30} y={132} c={GREEN} d="#174f2b">
      <path
        d="M0 18V-4M0-4C-16-14-20-4-20 0M0-4C16-14 20-4 20 0M0-4C-8-22-2-24 2-22"
        stroke="#f7e3b1"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
    </Pulau>
    <Pulau x={62} y={186} c="#e0852a" d="#8f4c0e">
      <circle cy="-6" r="15" fill="#7d2d12" />
      <path
        d="M-10-14Q0-2 10-14M-13-3Q0 9 12-3"
        stroke={RED}
        strokeWidth="4"
        fill="none"
      />
    </Pulau>
    <Pulau x={124} y={186} c="#8fb84a" d="#4f6d1e">
      <path d="M-14 6L-4-18 4-4 10-14 18 6z" fill="#4a5a66" />
    </Pulau>
    <Pulau x={186} y={186} c={YELLOW} d="#9a6a04">
      <path
        d="M-10 4V-16M0 4V-20M10 4V-16"
        stroke="#7a4a08"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </Pulau>
  </>
);

/* ---------- Jagat Rempah: gunung tambang, bengkel, dan karavan yang berangkat ke kota dagang ---------- */
const Batang = ({
  x,
  y,
  c,
  d,
}: {
  x: number;
  y: number;
  c: string;
  d: string;
}) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-13 7L-9-6H9L13 7z" fill={c} />
    <path d="M-9-6H9L6-11H-6z" fill={d} />
  </g>
);
const Jagat = () => (
  <>
    <circle cx="148" cy="42" r="26" fill="#ffd98a" />
    <path d="M0 126H200V200H0z" fill="#2b2350" />
    <path d="M-6 134L44 34 66 70 80 52 126 134z" fill="#6d6880" />
    <path d="M44 34L66 70 52 78 42 66 32 74 26 74z" fill="#f4efe4" />
    <path d="M80 52L126 134H92L72 64z" fill="#565069" />
    <path d="M36 134V108Q54 86 72 108V134z" fill="#1f1b24" />
    <path
      d="M34 134V106Q54 82 74 106V134"
      stroke="#a8683c"
      strokeWidth="6"
      fill="none"
    />
    <path
      d="M44 134L50 112M64 134L58 112M46 126H62M49 117H59"
      stroke="#c9a77a"
      strokeWidth="2.5"
    />
    <Pulau x={150} y={128} c={GREEN} d="#174f2b">
      <path d="M-20 6V-16H20V6z" fill="#f7e3b1" />
      <path d="M-28-14L0-36 28-14z" fill={RED} />
      <path d="M12-26V-46H21V-20z" fill="#8f4c0e" />
      <path d="M-6 6V-7Q0-13 6-7V6z" fill="#7a2f2a" />
    </Pulau>
    <path
      d="M168 78Q160 66 170 58T170 40"
      stroke="#fff"
      strokeWidth="6"
      strokeLinecap="round"
      fill="none"
      opacity=".55"
    />
    <Mv to="translate(12px, -3px)" o="70px 170px">
      <path d="M28 160H116L104 184H42z" fill="#a8683c" />
      <path d="M28 160H116L113 167H32z" fill="#7a4522" />
      <path d="M58 158V104" stroke="#f7e3b1" strokeWidth="4" />
      <path d="M62 106Q98 124 62 150z" fill={YELLOW} />
      <path d="M54 112Q32 128 54 148z" fill="#fff4d6" />
      <Batang x={82} y={154} c="#ffd34d" d="#fff0a8" />
      <Batang x={104} y={154} c="#dfe4ee" d="#fff" />
    </Mv>
    <path
      d="M0 184Q18 176 36 184T72 184 108 184 144 184 180 184 216 184V200H0z"
      fill="#3d3372"
    />
  </>
);

/* ---------- Werewolf: topeng warga terlepas dari muka serigala ---------- */
const Werewolf = () => (
  <>
    <circle cx="126" cy="78" r="70" fill="#ffe9a8" />
    <g fill="#f0d27e">
      <circle cx="164" cy="50" r="12" />
      <circle cx="176" cy="88" r="8" />
      <circle cx="140" cy="26" r="7" />
    </g>
    <path d="M0 150Q30 128 62 142T134 134 200 146V200H0z" fill="#141a3d" />
    <path d="M14 206C18 168 56 158 92 158S166 168 170 206z" fill="#7a2f2a" />
    <path d="M66 160L92 188 118 160z" fill="#dfe4ee" />
    <g transform="translate(22 32) scale(1.400)">
      <Wolf />
    </g>
    <Mv to="translate(46px, 34px) rotate(24deg)" o="150px 170px">
      <g transform="rotate(9 130 110)">
        <path
          d="M96 60H164V108Q160 154 130 160 100 154 96 108z"
          fill={SHADE}
          transform="translate(5 6)"
        />
        <path
          d="M94 58H166V106Q162 154 130 160 98 154 94 106z"
          fill="#e2a878"
        />
        <path d="M130 58H166V106Q162 154 130 160z" fill="#d1925f" />
        <path d="M74 66Q130-10 186 66 130 84 74 66z" fill={YELLOW} />
        <path
          d="M101 42Q130 14 159 42M86 58Q130 28 174 58"
          stroke="#b57d10"
          strokeWidth="3.5"
          fill="none"
        />
        <path
          d="M74 66Q130 84 186 66"
          stroke={RED}
          strokeWidth="6"
          fill="none"
        />
        <ellipse cx="114" cy="98" rx="8" ry="6" fill="#2a1420" />
        <ellipse cx="147" cy="98" rx="8" ry="6" fill="#2a1420" />
        <path
          d="M104 86Q114 80 122 86M139 86Q147 80 157 86"
          stroke="#5a2a18"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M130 100V116L124 119"
          stroke="#a8683c"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M112 130Q130 146 149 130z" fill="#7a2018" />
      </g>
    </Mv>
  </>
);

/* ---------- Tebak Gambar: kucing yang disangka kuda ---------- */
const Gambar = () => (
  <>
    <circle cx="24" cy="180" r="46" fill="#2f7fd0" />
    <g transform="rotate(-7 90 116)">
      <rect x="17" y="51" width="140" height="138" rx="5" fill={SHADE} />
      <rect x="12" y="44" width="140" height="138" rx="5" fill={PAPER} />
      <g
        stroke={INK}
        strokeWidth="5.500"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path
          d="M46 104L44 74 66 90Q82 84 98 90L121 72 119 106Q128 146 84 150 38 148 46 104z"
          fill={YELLOW}
        />
        <path d="M66 112v4M100 111v4M83 124v4M83 129Q74 138 69 131M83 129Q92 138 98 130" />
        <path
          d="M40 120L22 116M40 130L24 134M126 118L143 112M126 128L143 130"
          strokeWidth="4"
        />
      </g>
      <path
        className="ln"
        pathLength="1"
        d="M30 168Q52 158 70 168T110 166 140 164"
        stroke={GREEN}
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
    </g>
    <Mv to="translate(3px, -5px) rotate(5deg)" o="120px 60px" d={120}>
      <path
        d="M96 14H186Q194 14 194 22V56Q194 64 186 64H142L120 82 124 64H96Q88 64 88 56V22Q88 14 96 14z"
        fill={INK}
      />
      <T x={141} y={40} size={31} fill="#fff">
        Kuda?
      </T>
    </Mv>
    <Mv to="translate(-26px, 4px) rotate(-6deg)" o="146px 170px">
      <g transform="translate(146 172) rotate(40)">
        <path
          d="M-12-26H12V-150H-12z"
          fill={SHADE}
          transform="translate(7 3)"
        />
        <path d="M0 0L-12-26H12z" fill="#f3c9a0" />
        <path d="M0 0L-5-11H5z" fill={INK} />
        <path d="M-12-26H-4V-150H-12z" fill="#e5533a" />
        <path d="M-4-26H4V-150H-4z" fill={RED} />
        <path d="M4-26H12V-150H4z" fill="#a82812" />
      </g>
    </Mv>
  </>
);

/* ---------- Catur: kuda putih menjatuhkan raja hitam ---------- */
const Catur = () => {
  const row = (y: number) => 96 + 130 * (y / 5) ** 1.45,
    x = (c: number, y: number) => 100 + (c - 4) * (24 + y * 9.5);
  return (
    <>
      <circle cx="128" cy="66" r="58" fill="#4b566b" />
      <path d="M0 96H200V200H0z" fill="#efe3cb" />
      {Array.from({ length: 50 }, (_, i) => {
        const c = (i % 10) - 1,
          y = Math.floor(i / 10);
        return (
          (c + y) % 2 === 0 && (
            <path
              key={i}
              d={`M${x(c, y)} ${row(y)}L${x(c + 1, y)} ${row(y)} ${x(c + 1, y + 1)} ${row(y + 1)} ${x(c, y + 1)} ${row(y + 1)}z`}
              fill="#7d93ad"
            />
          )
        );
      })}
      <Mv to="translate(10px, 6px) rotate(24deg)" o="170px 136px" d={90}>
        <ellipse cx="152" cy="138" rx="34" ry="9" fill={SHADE} />
        <g transform="translate(106 44) scale(.98)">
          <Man k={6} side={1} />
        </g>
      </Mv>
      <ellipse cx="66" cy="184" rx="58" ry="13" fill={SHADE} />
      <Mv to="translate(12px, -8px) rotate(7deg)" o="60px 180px">
        <g transform="translate(142 16) scale(-1.75 1.75)">
          <Man k={2} side={0} />
        </g>
      </Mv>
    </>
  );
};

/* ---------- Perang Kapal ---------- */
const Kapal = () => (
  <>
    <circle cx="150" cy="50" r="30" fill="#ffe3a0" />
    <path d="M0 92H200V200H0z" fill="#1b5f86" />
    <Mv to="translate(-8px, 2px) rotate(-2deg)" o="100px 120px">
      <path
        d="M60 44H66V84H60zM54 52H74"
        stroke="#17212c"
        strokeWidth="3"
        fill="#8492a2"
      />
      <path
        d="M44 84V66H82V56H104V84z"
        fill="#8492a2"
        stroke="#17212c"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M86 65H100M50 75H76"
        stroke="#ffe3a0"
        strokeWidth="5"
        strokeDasharray="5 4"
      />
      <path
        d="M108 84V72Q108 66 114 66H130L134 84z"
        fill="#5f6d7d"
        stroke="#17212c"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M132 72L166 60"
        stroke="#17212c"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M8 84H184L162 122H26z"
        fill="#c3ccd6"
        stroke="#17212c"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M19 104H172L162 122H26z" fill={RED} />
      <g fill="#17212c">
        <circle cx="48" cy="95" r="3.5" />
        <circle cx="68" cy="95" r="3.5" />
        <circle cx="88" cy="95" r="3.5" />
      </g>
    </Mv>
    <Mv to="translate(12px, -8px) scale(1.5)" o="170px 58px" d={120}>
      <path
        d="M170 40L176 52 188 47 183 59 194 66 181 69 180 82 171 73 160 80 162 67 152 60 164 56z"
        fill={YELLOW}
      />
      <circle cx="173" cy="61" r="7" fill="#fff" />
    </Mv>
    <path
      d="M0 116Q12 108 25 116T50 116 75 116 100 116 125 116 150 116 175 116 200 116V200H0z"
      fill="#2c7fb0"
    />
    <g transform="translate(-6 128)">
      <path
        d="M0 0H212M0 26H212M0 52H212M26 -8V72M52 -8V72M78 -8V72M104 -8V72M130 -8V72M156 -8V72M182 -8V72"
        stroke="#fff"
        strokeOpacity=".4"
        strokeWidth="2"
      />
    </g>
    <g transform="translate(46 154) scale(26)">
      <g opacity=".9">
        <Hull k={2} />
      </g>
    </g>
    <g transform="translate(59 167)">
      <path
        d="M0-13L4-5 12-9 8-1 14 4 6 5 5 13 0 7-5 13-6 5-14 4-8-1-12-9-4-5z"
        fill={RED}
        stroke="#fff"
        strokeWidth="2"
      />
    </g>
    <circle
      cx="137"
      cy="141"
      r="7"
      fill="none"
      stroke="#fff"
      strokeWidth="3.5"
    />
    <circle
      cx="163"
      cy="167"
      r="7"
      fill="none"
      stroke="#fff"
      strokeWidth="3.5"
    />
    <Mv to="translate(-78px, 26px)" d={60}>
      <g fill="none" stroke={YELLOW} strokeWidth="5" strokeLinecap="round">
        <circle cx="163" cy="141" r="15" />
        <path d="M163 118V131M163 151V164M140 141H153M173 141H186" />
      </g>
    </Mv>
  </>
);

/* ---------- Halma ---------- */
const Gundu = ({
  x,
  y,
  c,
  r = 14,
}: {
  x: number;
  y: number;
  c: [string, string];
  r?: number;
}) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="3" cy="5" rx={r} ry={r * 0.95} fill={SHADE} />
    <circle r={r} fill={c[1]} />
    <circle cx={-r * 0.1} cy={-r * 0.12} r={r * 0.84} fill={c[0]} />
    <ellipse
      cx={-r * 0.36}
      cy={-r * 0.42}
      rx={r * 0.28}
      ry={r * 0.18}
      fill="#fff"
      opacity=".85"
      transform={`rotate(-30 ${-r * 0.36} ${-r * 0.42})`}
    />
  </g>
);
const Halma = () => {
  const g = 31,
    at = (c: number, r: number): [number, number] => [
      100 + (c - r / 2) * g,
      26 + r * g * 0.866,
    ],
    red: [string, string] = [RED, "#8a1b08"],
    blue: [string, string] = ["#2a6fd0", "#123f82"],
    yellow: [string, string] = [YELLOW, "#a06a00"];
  const tri = (cy: number, flip: number) =>
    `M100 ${cy - flip * 128}L${100 + 111} ${cy + flip * 64}H${100 - 111}z`;
  return (
    <g transform="rotate(-9 100 100)">
      {[
        ["#5d2f12", 20],
        ["#e2ab6a", 8],
      ].map(([c, w]) => (
        <g
          key={c}
          fill={c as string}
          stroke={c as string}
          strokeWidth={w}
          strokeLinejoin="round"
        >
          <path d={tri(107, 1)} />
          <path d={tri(107, -1)} />
        </g>
      ))}
      <path d="M100-21L137 43H63z" fill={RED} opacity=".35" />
      <path d="M100 235L137 171H63z" fill="#2a6fd0" opacity=".35" />
      {Array.from({ length: 7 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) => {
          const [x, y] = at(c - 4 + Math.ceil(r / 2), r);
          const up = Math.abs(x - 100) < (y + 24) * 0.58,
            low = Math.abs(x - 100) < (238 - y) * 0.58;
          return (
            ((up && y < 176) || (low && y > 38)) && (
              <circle key={`${r}${c}`} cx={x} cy={y} r="7.5" fill="#8d5524" />
            )
          );
        }),
      )}
      <Gundu x={at(0, 0)[0]} y={at(0, 0)[1]} c={red} />
      <Gundu x={at(1, 1)[0]} y={at(1, 1)[1]} c={red} />
      <Gundu x={at(1, 3)[0]} y={at(1, 3)[1]} c={blue} />
      <Gundu x={at(3, 4)[0]} y={at(3, 4)[1]} c={yellow} />
      <Gundu x={at(4, 3)[0]} y={at(4, 3)[1]} c={blue} />
      <Gundu x={at(5, 5)[0]} y={at(5, 5)[1]} c={yellow} />
      <path
        d={`M${at(0, 2).join(" ")}Q${at(1, 3)[0] - 6} ${at(1, 3)[1] - 56} ${at(2, 4).join(" ")}Q${at(3, 4)[0]} ${at(3, 4)[1] - 62} ${at(4, 4).join(" ")}`}
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="1 11"
      />
      <Mv to={`translate(${2 * g}px, 0)`} d={80}>
        <Gundu x={at(2, 4)[0]} y={at(2, 4)[1]} c={red} r={18} />
      </Mv>
    </g>
  );
};

/* ---------- Macanan, Surakarta ---------- */
const McArt = () => (
  <g transform="rotate(-8 100 100)">
    <rect
      x="18"
      y="14"
      width="164"
      height="172"
      rx="16"
      fill="#dca868"
      stroke="#5d2f12"
      strokeWidth="6"
    />
    <path
      d="M40 60H160M40 100H160M40 140H160M40 60V140M100 26V178M160 60V140M40 60L160 140M160 60L40 140M58 26H142M58 26L100 60L142 26"
      fill="none"
      stroke="#7a4a1c"
      strokeWidth="3.500"
      strokeLinecap="round"
    />
    {[
      [40, 100],
      [100, 140],
      [160, 100],
      [40, 140],
      [160, 140],
      [100, 178],
    ].map(([x, y]) => (
      <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(50)`}>
        <Orang r={0.3} />
      </g>
    ))}
    <Mv to="translate(0px, 8px)" d={80}>
      <g transform="translate(100 88) scale(70)">
        <Macan r={0.62} />
      </g>
    </Mv>
  </g>
);
const SkArt = () => (
  <g transform="rotate(-9 100 100)">
    <rect
      x="12"
      y="12"
      width="176"
      height="176"
      rx="18"
      fill="#dca868"
      stroke="#5d2f12"
      strokeWidth="6"
    />
    <g transform="translate(63 63) scale(14.800)">
      <SurakartaLines />
      {[
        [0, 4],
        [2, 5],
        [4, 4],
        [1, 4],
      ].map(([x, y]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(1.400)`}>
          <BatuSk side={1} />
        </g>
      ))}
      {[
        [1, 1],
        [3, 0],
        [4, 1],
      ].map(([x, y]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(1.400)`}>
          <BatuSk side={2} />
        </g>
      ))}
    </g>
  </g>
);

/** g: warna latar gambar, b: warna pita nama, t: warna tulisannya, room: warna ruangan lobby kalau bukan g */
export const ART: Record<
  GameId,
  { g: string; room?: string; b: string; t: string; Draw: FC }
> = {
  satu: { g: "#d9381e", b: "#8d1d0a", t: "#fff", Draw: Satu },
  capsa: { g: "#14503a", b: "#0c3425", t: "#fff", Draw: Capsa },
  samgong: { g: "#1a2244", b: "#8a4b12", t: "#fff", Draw: SamgongTile },
  susun: { g: "#24346b", b: "#121a3d", t: "#fff", Draw: SusunTile },
  blackjack: { g: "#16213f", b: "#f2b01e", t: INK, Draw: Blackjack },
  juragan: { g: "#8ecfe0", b: "#154a5a", t: "#fff", Draw: Juragan },
  jagat: {
    g: "#8d6fd6",
    room: "#2a2255",
    b: "#1d1840",
    t: "#fff",
    Draw: Jagat,
  },
  rempah: {
    g: "#f2a65e",
    room: "#14607f",
    b: "#0d3f55",
    t: "#fff",
    Draw: Rempah,
  },
  mahjong: { g: "#2f8f63", b: "#fffdf7", t: INK, Draw: Mahjong },
  gaple: {
    g: "#e09a2b",
    room: "#a4541c",
    b: "#6b3115",
    t: "#fff",
    Draw: Gaple,
  },
  qiuqiu: { g: "#1f2347", b: "#5a3a1e", t: "#fff", Draw: Qiuqiu },
  ceme: { g: "#35264d", b: "#1d1630", t: "#fff", Draw: Ceme },
  remi: { g: "#6c3483", b: "#3f1b50", t: "#fff", Draw: Remi },
  sevens: {
    g: "#1f6f5c",
    b: "#0f3d33",
    t: "#fff",
    Draw: SevensTile,
  },
  cangkul: {
    g: "#f0a05a",
    room: "#a4541c",
    b: "#43200d",
    t: "#fff",
    Draw: Cangkul,
  },
  bom: {
    g: "#33446a",
    room: "#33446a",
    b: "#c8321e",
    t: "#fff",
    Draw: BomTile,
  },
  truf: { g: "#2456a6", b: "#12305f", t: "#fff", Draw: Truf },
  empatsatu: {
    g: "#f4e6c6",
    room: "#a5301f",
    b: "#7d1d11",
    t: "#fff",
    Draw: EmpatSatu,
  },
  padang: {
    g: "#f4b82e",
    room: "#a92318",
    b: "#6b120a",
    t: "#fff",
    Draw: PadangTile,
  },
  duel: {
    g: "#f6b23c",
    room: "#5a2a1d",
    b: "#7d1f12",
    t: "#fff",
    Draw: DuelTile,
  },
  permata: {
    g: "#5a3222",
    room: "#5e1024",
    b: "#f2c14e",
    t: INK,
    Draw: PermataTile,
  },
  poker: { g: "#7d1733", b: "#4b0a1c", t: "#fff", Draw: Poker },
  werewolf: {
    g: "#2a2f6b",
    room: "#2a2f6b",
    b: "#141a3d",
    t: "#fff",
    Draw: Werewolf,
  },
  gambar: {
    g: "#6ec1e4",
    room: "#1f5fa8",
    b: "#174a85",
    t: "#fff",
    Draw: Gambar,
  },
  ludo: { g: "#f3e3b8", room: "#2b8449", b: "#2b8449", t: "#fff", Draw: Ludo },
  congklak: { g: "#0d6b70", b: "#6f3a17", t: "#fff", Draw: Congklak },
  xox: { g: "#f2b01e", room: "#2b5c9e", b: "#1f4679", t: "#fff", Draw: Xox },
  ular: { g: "#c5da82", room: "#6c3483", b: "#6c3483", t: "#fff", Draw: Ular },
  pool: { g: "#1d6fa8", b: "#0f3f63", t: "#fff", Draw: Pool },
  gundu: { g: "#c58f55", b: "#6b3f1d", t: "#fff", Draw: GunduTile },
  golf: { g: "#4caf5a", b: "#1f5c2b", t: "#fff", Draw: GolfTile },
  boling: { g: "#3a2740", b: "#c42f17", t: "#fff", Draw: BolingTile },
  bola: { g: "#4b9b3e", b: "#fffdf7", t: INK, Draw: Bola },
  catur: { g: "#353d4d", b: "#efe3cb", t: INK, Draw: Catur },
  kapal: {
    g: "#f0896a",
    room: "#1b5f86",
    b: "#0f2f47",
    t: "#fff",
    Draw: Kapal,
  },
  kampung: {
    g: "#bcd97a",
    room: "#4c7a33",
    b: "#6b3115",
    t: "#fff",
    Draw: KampungTile,
  },
  macanan: { g: "#8a5a22", b: "#4a2c0a", t: "#fff", Draw: McArt },
  surakarta: { g: "#2e6a6e", b: "#123b3f", t: "#fff", Draw: SkArt },
  halma: { g: "#c8456b", b: "#66162f", t: "#fff", Draw: Halma },
  labirin: { g: "#5f9a3f", b: "#2f5a1d", t: "#fff", Draw: LabirinTile },
  balik: { g: "#2f7f76", b: "#f6b51e", t: INK, Draw: BalikTile },
};

export function Art({ id }: { id: GameId }) {
  const { g, Draw } = ART[id];
  return (
    <svg
      className="gart"
      viewBox="0 0 200 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ background: g }}
    >
      <Draw />
    </svg>
  );
}
