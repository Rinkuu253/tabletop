// Gambar Nasi Padang: hidangan dilihat dari atas, piringnya, dan kotak di halaman depan. Semua digambar sendiri.
import { plateOf } from "./kosmetikgame";
import type { CSSProperties, ReactNode } from "react";
import { DISHES, type Dish } from "../../server/src/padang-cards";

const INK = "#1c1410",
  PAPER = "#fffdf7";
const line = {
  stroke: INK,
  strokeWidth: 3.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const Chili = ({
  x,
  y,
  r = 0,
  s = 1,
  c = "#d9271c",
}: {
  x: number;
  y: number;
  r?: number;
  s?: number;
  c?: string;
}) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path
      d="M-13-5Q-3-9 6-4 14 1 17 9 5 9-4 4-11 1-13-5z"
      fill={c}
      stroke={INK}
      strokeWidth="2.400"
      strokeLinejoin="round"
    />
    <path
      d="M-13-5L-19-9"
      stroke="#2f7d33"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </g>
);
/** Makanannya saja, tanpa piring; kanvasnya 100x100 */
const FOOD: Record<Dish, ReactNode> = {
  nasi: (
    <>
      <path
        d="M20 60Q14 38 32 27 50 14 69 27 87 39 80 60 72 80 50 80T20 60z"
        fill={PAPER}
        {...line}
      />
      {[
        [34, 44, 20],
        [46, 33, -30],
        [60, 38, 60],
        [70, 52, 10],
        [40, 60, -50],
        [55, 54, 30],
        [62, 68, -10],
        [46, 71, 40],
        [29, 57, 80],
      ].map(([x, y, r]) => (
        <ellipse
          key={`${x}${y}`}
          cx={x}
          cy={y}
          rx="5"
          ry="2.200"
          fill="#ddd0b0"
          transform={`rotate(${r} ${x} ${y})`}
        />
      ))}
    </>
  ),
  dendeng: (
    <>
      <path
        d="M18 44Q28 26 48 32T80 30Q88 44 76 54T46 58 18 44z"
        fill="#6d2a17"
        {...line}
      />
      <path
        d="M24 66Q36 52 54 58T82 60Q84 76 68 78T38 80 24 66z"
        fill="#8a3a1e"
        {...line}
      />
      <path
        d="M30 42Q42 38 52 42T72 40M36 68Q50 64 60 68T74 66"
        fill="none"
        stroke="#c26a3c"
        strokeWidth="3.500"
        strokeLinecap="round"
      />
      {[
        [36, 50],
        [58, 48],
        [66, 36],
        [46, 74],
        [66, 72],
        [44, 36],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={`M${x - 6} ${y}q6-7 12-1 1 7-6 7-7-1-6-6z`}
          fill="#e2301f"
          stroke={INK}
          strokeWidth="1.800"
        />
      ))}
    </>
  ),
  rendang: (
    <>
      <path d="M12 56Q16 30 44 26T88 50Q88 76 56 80T12 56z" fill="#5a2c12" />
      {[
        ["M22 52Q20 34 38 34 52 34 52 48 50 62 36 62 24 62 22 52z", "#7d4018"],
        ["M50 40Q58 26 72 34 84 44 76 56 62 62 54 54 46 48 50 40z", "#8c4a1d"],
        ["M40 66Q44 54 58 58 74 60 70 72 60 82 48 78 38 74 40 66z", "#6f3614"],
      ].map(([d, c]) => (
        <path key={d} d={d} fill={c} {...line} />
      ))}
      <path
        d="M29 46Q34 40 42 42M58 42Q64 36 71 42M48 68Q54 63 62 67"
        fill="none"
        stroke="#c98546"
        strokeWidth="3.500"
        strokeLinecap="round"
      />
      <path
        d="M18 66q8-6 14 2-8 7-14-2zM74 66q9-3 11 6-9 2-11-6z"
        fill="#3f8a3a"
        stroke={INK}
        strokeWidth="2"
      />
    </>
  ),
  ayam: (
    <>
      <path
        d="M26 34Q44 16 64 28 82 40 72 60 62 74 46 70 38 78 28 82L18 74Q24 66 26 56 18 46 26 34z"
        fill="#f6dda0"
        {...line}
      />
      <path
        d="M18 74Q8 72 10 82 12 86 17 85 17 92 24 90 30 88 28 82z"
        fill={PAPER}
        {...line}
      />
      <path
        d="M34 40Q46 28 60 36M66 46Q66 56 58 62"
        fill="none"
        stroke="#fff5d2"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M38 56Q46 62 54 60"
        fill="none"
        stroke="#c99a45"
        strokeWidth="3.500"
        strokeLinecap="round"
      />
    </>
  ),
  kakap: (
    <>
      <path d="M10 56Q14 74 50 80T90 58Q88 34 50 28T10 56z" fill="#f59a1c" />
      <path
        d="M12 54Q22 28 52 28 68 28 74 40L88 28 86 52 90 74 74 64Q64 78 46 76 24 74 12 54z"
        fill="#e8674a"
        {...line}
      />
      <path d="M56 32Q66 50 56 74" fill="none" {...line} />
      <circle
        cx="35"
        cy="46"
        r="8.500"
        fill={PAPER}
        {...line}
        strokeWidth="3"
      />
      <circle cx="35" cy="46" r="3.500" fill={INK} />
      <path d="M14 56Q24 60 32 57" fill="none" {...line} strokeWidth="3" />
      <path
        d="M66 48l8 2M66 58l8-1"
        stroke="#ffd0b8"
        strokeWidth="3.500"
        strokeLinecap="round"
      />
      <path
        d="M42 82q8-8 16 0-8 7-16 0z"
        fill="#3f8a3a"
        stroke={INK}
        strokeWidth="2"
      />
    </>
  ),
  sambal: (
    <>
      <path
        d="M16 50Q18 24 50 22T84 50Q82 78 50 80T16 50z"
        fill="#6aa52b"
        {...line}
      />
      <path d="M28 48Q36 34 52 36T72 50Q66 66 50 66T28 48z" fill="#8cc63f" />
      <Chili x={42} y={42} r={-20} s={0.9} c="#3f8f2c" />
      <Chili x={60} y={58} r={24} s={0.9} c="#3f8f2c" />
      <circle
        cx="38"
        cy="60"
        r="5"
        fill="#e5533a"
        stroke={INK}
        strokeWidth="2"
      />
      <circle
        cx="64"
        cy="38"
        r="4"
        fill="#f3eccb"
        stroke={INK}
        strokeWidth="2"
      />
    </>
  ),
  esteh: (
    <>
      <circle cx="50" cy="52" r="35" fill="#dff3f7" {...line} />
      <circle
        cx="50"
        cy="52"
        r="28"
        fill="#c4691c"
        stroke="#7f3d0a"
        strokeWidth="2.500"
      />
      {[
        ["M34 40l14-5 5 13-14 5z"],
        ["M54 54l13-4 4 12-13 5z"],
        ["M38 60l10-2 2 9-10 3z"],
      ].map(([d]) => (
        <path
          key={d}
          d={d}
          fill="#fff"
          fillOpacity=".82"
          stroke="#fff"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ))}
      <path
        d="M58 44L80 10"
        stroke={INK}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M58 44L80 10"
        stroke="#e5352b"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  singkong: (
    <>
      <path d="M14 56Q18 32 48 28T86 52Q82 76 52 78T14 56z" fill="#9ccf7a" />
      {[
        [34, 46, -30],
        [60, 42, 30],
        [50, 62, 0],
      ].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path
            d="M0 16Q-20 12-20-6-10-8-4 0-6-16 0-22 6-16 4 0 10-8 20-6 20 12 0 16z"
            fill="#2c7a35"
            {...line}
            strokeWidth="3"
          />
          <path
            d="M0 14V-14M0 10L-13-2M0 10L13-2"
            stroke="#7cc06a"
            strokeWidth="2.500"
            strokeLinecap="round"
          />
        </g>
      ))}
    </>
  ),
  nangka: (
    <>
      <path
        d="M12 54Q16 26 50 25T88 54Q84 80 50 80T12 54z"
        fill="#f2b632"
        {...line}
      />
      {[
        ["M24 50Q26 36 40 38L48 54 32 62z"],
        ["M52 34Q68 30 74 44L62 56 50 48z"],
        ["M48 60L66 58 72 68Q60 78 48 74z"],
      ].map(([d]) => (
        <path key={d} d={d} fill="#fbe6a6" {...line} strokeWidth="3" />
      ))}
      <path
        d="M31 46l8 9M60 38l3 11M55 65l9 2"
        stroke="#c98a1f"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M26 68q7-6 13 1-7 6-13-1z" fill="#d9271c" />
    </>
  ),
  timun: (
    <>
      {[
        [36, 40],
        [64, 42],
        [50, 64],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r="19" fill="#3f9142" {...line} />
          <circle r="14.500" fill="#dff2b6" />
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <ellipse
              key={r}
              cx="7.500"
              rx="3.600"
              ry="1.800"
              fill="#a9cf73"
              transform={`rotate(${r})`}
            />
          ))}
        </g>
      ))}
    </>
  ),
  perkedel: (
    <>
      {[
        [38, 44, "#d08a35"],
        [62, 58, "#dd9a43"],
      ].map(([x, y, c]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path
            d="M-22 2Q-22-18 0-19T23 0Q22 20 0 20T-22 2z"
            fill={c as string}
            {...line}
          />
          <path
            d="M-13-5Q-6-12 4-11"
            fill="none"
            stroke="#ffd58f"
            strokeWidth="4.500"
            strokeLinecap="round"
          />
          {[
            [6, 2],
            [-6, 8],
            [12, 9],
            [-11, 3],
          ].map(([a, b]) => (
            <circle key={a} cx={a} cy={b} r="2.200" fill="#8f5316" />
          ))}
          <path
            d="M1-4l5-2"
            stroke="#3f8a3a"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ))}
    </>
  ),
  kerupuk: (
    <>
      <path
        d="M46 14Q60 8 66 20 82 18 82 34 94 44 84 56 88 72 72 74 64 88 50 80 36 90 28 76 12 74 17 58 6 46 18 36 16 20 33 23 38 12 46 14z"
        fill="#f7a9b4"
        {...line}
      />
      <path
        d="M46 14Q60 8 66 20 82 18 82 34 94 44 84 56 88 72 72 74 64 88 50 80 36 90 28 76 12 74 17 58 6 46 18 36 16 20 33 23 38 12 46 14z"
        fill="#fff3ea"
        transform="translate(50 48) scale(.76) translate(-50 -48)"
      />
      {[
        [38, 38, 7],
        [58, 36, 5],
        [64, 54, 7],
        [46, 58, 6],
        [34, 54, 4],
      ].map(([x, y, r]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r={r}
          fill="none"
          stroke="#eaa9a0"
          strokeWidth="3"
        />
      ))}
    </>
  ),
};
/** Tanpa piring, untuk lauk yang ditaruh di atas nasi */
export const Food = ({ kind }: { kind: Dish }) => (
  <svg className="pd-food" viewBox="0 0 100 100" aria-hidden="true">
    {FOOD[kind]}
  </svg>
);
const Plate = ({ children, r = 47 }: { children?: ReactNode; r?: number }) => (
  <>
    <circle cx="50" cy="52.500" r={r} fill="rgb(40 20 10 / .28)" />
    <circle
      cx="50"
      cy="50"
      r={r}
      fill={PAPER}
      stroke={INK}
      strokeWidth="2.500"
    />
    <circle
      cx="50"
      cy="50"
      r={r - 5}
      fill="none"
      stroke="#c9382a"
      strokeWidth="2"
    />
    <circle cx="50" cy="50" r={r - 11} fill="#efe9da" />
    {children}
  </>
);
/** Satu hidangan di piring kecilnya. Es teh dan nasi punya wadah sendiri */
export const DishPlate = ({ kind, skin }: { kind: Dish; skin?: string }) => {
  const own = plateOf(skin),
    food = (
      <g transform="translate(50 50) scale(.78) translate(-50 -51)">
        {FOOD[kind]}
      </g>
    );
  return (
    <svg className="pd-plate" viewBox="0 0 100 100" aria-hidden="true">
      {kind === "esteh" ? (
        <g transform="translate(-10 -12) scale(1.200)">{FOOD.esteh}</g>
      ) : own ? (
        <>
          <g dangerouslySetInnerHTML={{ __html: own }} />
          {food}
        </>
      ) : (
        <Plate>{food}</Plate>
      )}
    </svg>
  );
};
/** Piring nasi besar dengan tempat untuk dua lauk */
export const RicePlate = ({ skin }: { skin?: string }) =>
  plateOf(skin) ? (
    <svg className="pd-rice" viewBox="0 0 150 100" aria-hidden="true">
      <g
        transform="translate(75 49) scale(1.540 .970) translate(-50 -50)"
        dangerouslySetInnerHTML={{ __html: plateOf(skin)! }}
      />
    </svg>
  ) : (
    <svg className="pd-rice" viewBox="0 0 150 100" aria-hidden="true">
      <ellipse cx="75" cy="54" rx="73" ry="45" fill="rgb(40 20 10 / .28)" />
      <ellipse
        cx="75"
        cy="49"
        rx="73"
        ry="46"
        fill={PAPER}
        stroke={INK}
        strokeWidth="2.500"
      />
      <ellipse
        cx="75"
        cy="49"
        rx="66"
        ry="39.500"
        fill="none"
        stroke="#c9382a"
        strokeWidth="2"
      />
      <path
        d="M22 52Q22 30 44 26 60 16 78 22 100 16 114 30 132 36 128 54 126 72 104 74 86 84 68 78 44 82 34 72 22 66 22 52z"
        fill="#fffef9"
        stroke="#d8c9a4"
        strokeWidth="2.500"
      />
      {[
        [38, 40, 30],
        [60, 32, -20],
        [90, 30, 50],
        [112, 46, 10],
        [100, 64, -40],
        [76, 70, 20],
        [48, 66, 60],
        [75, 50, 0],
        [34, 56, -70],
      ].map(([x, y, r]) => (
        <ellipse
          key={`${x}${y}`}
          cx={x}
          cy={y}
          rx="5"
          ry="2.200"
          fill="#e2d6b8"
          transform={`rotate(${r} ${x} ${y})`}
        />
      ))}
    </svg>
  );
/** Cabai kecil untuk hitungan pedas */
export const Hot = ({ cold = false }: { cold?: boolean }) => (
  <svg className="pd-hot" viewBox="0 0 24 24" aria-hidden="true">
    {cold ? (
      <path
        d="M12 2V22M3.500 7L20.500 17M20.500 7L3.500 17"
        stroke="#1477a8"
        strokeWidth="3"
        strokeLinecap="round"
      />
    ) : (
      <>
        <path
          d="M5 7Q9 20 21 21 20 9 11 5z"
          fill="#d9271c"
          stroke={INK}
          strokeWidth="1.500"
          strokeLinejoin="round"
        />
        <path
          d="M7.500 6.500Q6 4 3 3"
          fill="none"
          stroke="#2f7d33"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    )}
  </svg>
);
export const DishFace = ({
  kind,
  children,
}: {
  kind: Dish;
  children?: ReactNode;
}) => {
  const d = DISHES[kind];
  return (
    <span className="pd-face" style={{ "--c": d.c } as CSSProperties}>
      <DishPlate kind={kind} />
      {d.hot !== 0 && (
        <em aria-hidden="true">
          {Array.from({ length: Math.abs(d.hot) }, (_, i) => (
            <Hot key={i} cold={d.hot < 0} />
          ))}
        </em>
      )}
      <b>{d.short}</b>
      {children}
    </span>
  );
};
/** Atap bagonjong di batas dinding dan meja */
export const Gonjong = () => (
  <svg
    className="pd-roof"
    viewBox="0 0 400 34"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M0 34V6Q28 26 62 24 92 22 108 0 122 24 158 24 186 22 200 0 214 22 242 24 278 24 292 0 308 22 338 24 372 26 400 6V34z"
      fill="currentColor"
    />
  </svg>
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
const Small = ({
  x,
  y,
  s,
  kind,
}: {
  x: number;
  y: number;
  s: number;
  kind: Dish;
}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) translate(-50 -50)`}>
    <Plate>
      <g transform="translate(50 50) scale(.78) translate(-50 -51)">
        {FOOD[kind]}
      </g>
    </Plate>
  </g>
);
/** Kotak di halaman depan: lengan pelayan membawa tumpukan piring */
export const PadangTile = () => (
  <>
    <path d="M0 0H200V200H0z" fill="#f4b82e" />
    <path
      d="M0 0H200V34Q176 60 150 58 122 56 100 22 78 56 50 58 24 60 0 34z"
      fill="#b5261a"
    />
    <path
      d="M0 34Q24 60 50 58 78 56 100 22 122 56 150 58 176 60 200 34"
      fill="none"
      stroke={INK}
      strokeWidth="5"
    />
    <Mv to="translate(-7px, -4px) rotate(-5deg)" o="40px 110px">
      <Small x={42} y={101} s={0.72} kind="kakap" />
    </Mv>
    <Mv to="translate(7px, -4px) rotate(5deg)" o="160px 110px" d={50}>
      <Small x={158} y={101} s={0.72} kind="singkong" />
    </Mv>
    <Mv to="translate(0, -9px)" d={90}>
      <Small x={100} y={80} s={0.74} kind="dendeng" />
    </Mv>
    <Small x={100} y={140} s={0.98} kind="rendang" />
    <Mv to="translate(-5px, 4px)" d={40}>
      <Small x={34} y={162} s={0.6} kind="perkedel" />
    </Mv>
    <Mv to="translate(5px, 4px)" d={70}>
      <Small x={167} y={162} s={0.6} kind="timun" />
    </Mv>
  </>
);
