// Gambar untuk Werewolf: warga di sekeliling api, lambang tiap peran, dan kampungnya. Semua digambar sendiri.
import type { ReactNode } from "react";
import type { Role } from "../../server/src/werewolf-data";

const INK = "#1b1a2b",
  SKIN = ["#e9b48a", "#c98d5e", "#f1c7a0", "#a56b43"];
/** Penutup kepala atau rambut, supaya tiap warga gampang dikenali. c = warna kursinya */
const HEADS: ((c: string) => ReactNode)[] = [
  (c) => (
    <>
      <path d="M8 27Q32-6 56 27Q32 34 8 27z" fill="#d9a441" />
      <path
        d="M20 17Q32 6 44 17M14 23Q32 12 50 23"
        stroke="#a87421"
        strokeWidth="2"
        fill="none"
      />
      <path d="M8 27Q32 34 56 27" stroke={c} strokeWidth="3" fill="none" />
    </>
  ),
  (c) => (
    <path
      d="M17 24V14Q32 6 47 14V24Q32 19 17 24z"
      fill={c}
      stroke={INK}
      strokeWidth="1.500"
    />
  ),
  () => (
    <path
      d="M14 32Q10 10 32 9T50 32L47 34Q46 22 38 19 27 24 18 22L17 34z"
      fill={INK}
    />
  ),
  (c) => (
    <path
      fillRule="evenodd"
      d="M32 7C14 7 10 24 12 40Q14 52 32 55 50 52 52 40C54 24 50 7 32 7zM32 18C42 18 46 25 46 33S41 48 32 48 18 41 18 33 22 18 32 18z"
      fill={c}
    />
  ),
  () => (
    <>
      <circle cx="32" cy="8" r="7" fill="#4a2512" />
      <path
        d="M15 32Q12 11 32 11T49 32L46 30Q44 21 32 20 20 21 18 30z"
        fill="#4a2512"
      />
    </>
  ),
  (c) => (
    <>
      <path
        d="M15 25Q14 10 32 10T49 25L52 23 50 29Q32 20 14 29L12 23z"
        fill={c}
      />
      <path
        d="M15 25Q32 16 49 25"
        stroke="#fff"
        strokeOpacity=".55"
        strokeWidth="2"
        fill="none"
        strokeDasharray="3 3"
      />
    </>
  ),
  (c) => (
    <>
      <path d="M16 24Q16 9 32 9T48 24z" fill={c} />
      <path d="M12 24H54Q56 28 52 28H12z" fill={INK} />
    </>
  ),
  () => (
    <path
      d="M13 44Q8 12 32 9T51 44L46 42Q48 26 40 20 30 27 19 25 17 34 18 42z"
      fill="#6b2f17"
    />
  ),
  () => (
    <>
      <path d="M17 26Q16 12 32 11T47 26Q40 19 32 19T17 26z" fill="#8b929d" />
      <path d="M20 44Q32 60 44 44 38 48 32 47 26 48 20 44z" fill="#8b929d" />
    </>
  ),
  (c) => (
    <>
      <path d="M14 31Q12 10 32 10T50 31L46 29Q44 20 32 20T18 29z" fill={INK} />
      <path d="M14 25Q32 14 50 25L50 20Q32 9 14 20z" fill={c} />
    </>
  ),
  () => (
    <>
      {[15, 23, 32, 41, 49].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy={[21, 13, 10, 13, 21][i]}
          r="7.500"
          fill="#2c1a12"
        />
      ))}
    </>
  ),
  () => (
    <>
      <path d="M15 30Q14 10 32 10T49 30Q42 18 24 21z" fill="#3a2114" />
      <path
        d="M13 30Q8 40 13 48M51 30Q56 40 51 48"
        stroke="#3a2114"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
];
/** Satu warga dari dada ke atas; seat 0-11 */
export function Villager({
  seat,
  asleep = false,
}: {
  seat: number;
  asleep?: boolean;
}) {
  const c = `var(--s${seat % 12})`,
    skin = SKIN[(seat * 7 + (seat >> 2)) % 4];
  return (
    <svg viewBox="0 0 64 64" className="villager" aria-hidden="true">
      <path d="M6 66C7 52 18 48 32 48S57 52 58 66z" fill={c} />
      <path d="M26 44H38V51Q32 56 26 51z" fill={skin} />
      <circle cx="32" cy="32" r="16" fill={skin} />
      {asleep ? (
        <path
          d="M22 33Q25 36 28 33M36 33Q39 36 42 33"
          stroke={INK}
          strokeWidth="2.200"
          fill="none"
          strokeLinecap="round"
        />
      ) : (
        <>
          <circle cx="25.500" cy="32.500" r="2.200" fill={INK} />
          <circle cx="38.500" cy="32.500" r="2.200" fill={INK} />
        </>
      )}
      <path
        d={asleep ? "M30 41H34" : "M27 40Q32 44 37 40"}
        stroke={INK}
        strokeWidth="2.200"
        fill="none"
        strokeLinecap="round"
      />
      {HEADS[seat % 12](c)}
    </svg>
  );
}
export const Grave = () => (
  <svg viewBox="0 0 64 64" className="villager" aria-hidden="true">
    <ellipse cx="32" cy="58" rx="27" ry="6" fill="#2c3a2e" />
    <path d="M14 58V28Q14 10 32 10T50 28V58z" fill="#8a93a6" />
    <path d="M43 14Q50 19 50 28V58H43z" fill="#6b7489" />
    <path
      d="M28 24V46M21 31H35"
      stroke="#4d566b"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <path
      d="M9 58Q12 49 15 58M48 59Q52 48 56 58"
      stroke="#4e7a52"
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);

/** Muka serigala berpusat di 50,50; dipakai juga di gambar halaman depan */
export const Wolf = () => (
  <>
    <path d="M14 8L38 26 26 50 12 40zM86 8L62 26 74 50 88 40z" fill="#3e465c" />
    <path
      d="M20 18L34 28 27 40 19 35zM80 18L66 28 73 40 81 35z"
      fill="#d98a94"
    />
    <path
      d="M50 20C72 20 84 36 84 52L94 64 80 66 82 76 68 74C62 88 56 94 50 94S38 88 32 74L18 76 20 66 6 64 16 52C16 36 28 20 50 20z"
      fill="#5b6682"
    />
    <path
      d="M50 46C58 46 62 54 72 58 70 74 60 90 50 90S30 74 28 58C38 54 42 46 50 46z"
      fill="#dfe4ee"
    />
    <path
      d="M26 46L43 52Q38 60 30 56zM74 46L57 52Q62 60 70 56z"
      fill="#ffd23f"
    />
    <path
      d="M35 50V57M65 50V57"
      stroke={INK}
      strokeWidth="4"
      strokeLinecap="round"
    />
    <path d="M42 66H58Q58 74 50 76 42 74 42 66z" fill={INK} />
    <path
      d="M50 75V80M36 78Q44 84 50 80 56 84 64 78"
      stroke={INK}
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
    />
    <path d="M41 82L44 89 46 82.500zM59 82L56 89 54 82.500z" fill="#fff" />
  </>
);
const ART: Record<Role, { bg: string; draw: ReactNode }> = {
  serigala: { bg: "#8d1f16", draw: <Wolf /> },
  warga: {
    bg: "#2b7a4b",
    draw: (
      <g transform="translate(11 13) scale(1.220)">
        <path d="M6 68C7 52 18 48 32 48S57 52 58 68z" fill="#f2b01e" />
        <path d="M26 44H38V51Q32 56 26 51z" fill="#c98d5e" />
        <circle cx="32" cy="32" r="16" fill="#c98d5e" />
        <circle cx="25.500" cy="32.500" r="2.200" fill={INK} />
        <circle cx="38.500" cy="32.500" r="2.200" fill={INK} />
        <path
          d="M27 40Q32 44 37 40"
          stroke={INK}
          strokeWidth="2.200"
          fill="none"
          strokeLinecap="round"
        />
        {HEADS[0]("#d9381e")}
      </g>
    ),
  },
  penerawang: {
    bg: "#54308a",
    draw: (
      <>
        <path d="M26 78H74L82 92H18z" fill="#f2b01e" />
        <path d="M26 78H74L77 83H23z" fill="#a36f04" />
        <circle cx="50" cy="48" r="34" fill="#9fd8ee" />
        <path d="M50 14A34 34 0 0 1 50 82 40 40 0 0 0 50 14z" fill="#6cb6d6" />
        <path d="M22 50Q50 24 78 50 50 74 22 50z" fill="#fff" />
        <circle cx="50" cy="49" r="11" fill="#54308a" />
        <circle cx="50" cy="49" r="5" fill={INK} />
        <path
          d="M27 34A28 28 0 0 1 40 22"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
  },
  penjaga: {
    bg: "#1f5aa0",
    draw: (
      <>
        <path
          d="M50 10L86 22V48C86 72 70 86 50 94 30 86 14 72 14 48V22z"
          fill="#f2b01e"
        />
        <path d="M50 19L78 28V48C78 67 66 78 50 85z" fill="#c42f17" />
        <path d="M50 19L22 28V48C22 67 34 78 50 85z" fill="#e5533a" />
        <path
          d="M50 32L55 44 68 45 58 53 61 66 50 59 39 66 42 53 32 45 45 44z"
          fill="#fff"
        />
      </>
    ),
  },
  pemburu: {
    bg: "#7a4a1c",
    draw: (
      <>
        <path
          d="M30 10C76 18 86 66 74 92"
          stroke="#f0c27a"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M30 10L74 92" stroke="#fff" strokeWidth="2.500" />
        <path
          d="M16 78L78 34"
          stroke="#2c1a12"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M90 25L70 30 80 44z" fill="#dfe4ee" />
        <path d="M8 74L18 66 26 71 18 77 20 86 12 88z" fill="#e5533a" />
      </>
    ),
  },
  dukun: {
    bg: "#1d5f5a",
    draw: (
      <>
        <path
          d="M50 52C34 44 62 34 48 22 42 16 48 8 54 6 50 14 66 18 62 30 60 40 52 42 50 52z"
          fill="#dff3e4"
        />
        <path
          d="M36 50C28 44 42 38 34 30M66 50C74 42 62 38 70 28"
          stroke="#dff3e4"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          opacity=".7"
        />
        <ellipse cx="50" cy="58" rx="32" ry="9" fill="#ffb02e" />
        <path
          d="M18 58H82C82 76 70 84 62 85V90H38V85C30 84 18 76 18 58z"
          fill="#6f3a17"
        />
        <path
          d="M20 64Q50 74 80 64"
          stroke="#f0c27a"
          strokeWidth="4"
          fill="none"
          strokeDasharray="6 5"
        />
      </>
    ),
  },
};
export const RoleArt = ({ role }: { role: Role }) => (
  <svg
    viewBox="0 0 100 100"
    className="role-art"
    style={{ background: ART[role].bg }}
    aria-hidden="true"
  >
    {ART[role].draw}
  </svg>
);

const House = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-34 0V-30H34V0M-28 0V14M28 0V14M0 0V14" className="ww-wall" />
    <path
      d="M-46-28Q-30-40-26-66 0-52 26-66 30-40 46-28z"
      className="ww-roof"
    />
    <path d="M-20-22H-6V-8H-20zM8-22H20V0H8z" className="ww-window" />
  </g>
);
/** Kampung di kejauhan. Warnanya diatur kelas langit di werewolf.css */
export const Village = () => (
  <svg
    className="ww-scene"
    viewBox="0 0 1000 700"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <g className="ww-stars">
      {Array.from({ length: 46 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 397) % 1000}
          cy={(i * 149) % 330}
          r={1 + (i % 3) * 0.7}
        />
      ))}
    </g>
    <g className="ww-orb">
      <circle cx="0" cy="0" r="58" />
      <g className="ww-craters">
        <circle cx="-20" cy="-14" r="11" />
        <circle cx="17" cy="14" r="15" />
        <circle cx="20" cy="-24" r="6" />
      </g>
    </g>
    <path
      className="ww-far"
      d="M0 330Q120 210 250 290T470 270 700 300 860 220 1000 300V700H0z"
    />
    <path
      className="ww-mid"
      d="M0 370Q180 310 360 350T720 340 1000 360V700H0z"
    />
    <House x={150} y={352} s={1.1} />
    <House x={318} y={346} s={0.8} />
    <House x={690} y={342} s={0.85} />
    <House x={852} y={350} s={1.15} />
    <g className="ww-trees">
      <path d="M40 380Q36 320 48 280M48 282Q20 262 4 284M48 282Q76 258 96 280M48 282Q40 250 18 246M48 282Q58 250 82 246" />
      <path d="M960 380Q966 320 950 270M950 272Q980 250 998 272M950 272Q922 250 902 272M950 272Q958 238 982 236M950 272Q940 238 916 236" />
    </g>
    <path className="ww-ground" d="M0 400Q250 350 500 372T1000 392V700H0z" />
  </svg>
);
export const Fire = () => (
  <svg className="ww-fire" viewBox="0 0 100 90" aria-hidden="true">
    <ellipse cx="50" cy="78" rx="44" ry="10" fill="rgb(0 0 0 / .3)" />
    <path
      d="M16 80L78 62M84 80L22 62"
      stroke="#5a2c10"
      strokeWidth="10"
      strokeLinecap="round"
    />
    <path
      className="fl"
      d="M50 6C60 24 76 32 72 52 70 68 60 74 50 74S28 68 28 52C28 40 36 36 38 24 44 28 48 20 50 6z"
      fill="#f2811d"
    />
    <path
      className="fl b"
      d="M50 32C56 42 64 46 62 58 60 68 56 72 50 72S38 68 38 58C38 48 46 46 50 32z"
      fill="#ffd23f"
    />
  </svg>
);
