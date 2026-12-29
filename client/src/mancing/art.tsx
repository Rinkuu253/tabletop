// Gambar ikan, sampah, joran, dan pemandangan kolam. Semuanya SVG, warnanya dari data.
import type { Fish } from "../../../server/src/mancing-data";

const EYE = (x: number, y: number) => (
  <>
    <circle cx={x} cy={y} r="4.6" fill="#fff" />
    <circle cx={x - 1} cy={y} r="2.5" fill="#14213a" />
  </>
);

function body(f: Fish) {
  const { c1, c2 } = f;
  switch (f.shape) {
    case "pipih":
      return (
        <>
          <path d="M68 34 92 14v42z" fill={c1} />
          <path d="M30 14q18-16 34 4z" fill={c1} />
          <ellipse cx="44" cy="35" rx="32" ry="24" fill={c1} />
          <path d="M14 40q30 26 60 0-28 8-60 0z" fill={c2} />
          {EYE(27, 29)}
        </>
      );
    case "panjang":
      return (
        <>
          <path
            d="M10 34q14-20 30 0t30 0q10-10 22-6-12 4-18 14-18 18-34 0T12 42z"
            fill={c1}
          />
          <path
            d="M14 39q14-10 28 1t30 0"
            stroke={c2}
            strokeWidth="3"
            fill="none"
          />
          {EYE(19, 32)}
        </>
      );
    case "lele":
      return (
        <>
          <path d="M66 36 92 20q-8 16 0 30z" fill={c1} />
          <path
            d="M8 38q4-18 30-16 24 2 34 14-10 14-36 14Q12 50 8 38z"
            fill={c1}
          />
          <path d="M12 43q22 10 50-2-20 16-50 2z" fill={c2} />
          <path
            d="M14 36Q4 26 2 18M16 40Q6 46 4 56M18 38Q8 36 2 40"
            stroke={c2}
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          {EYE(22, 33)}
        </>
      );
    case "buntal":
      return (
        <>
          <path d="M70 35 92 22v28z" fill={c1} />
          <path
            d="M44 6v8M20 12l6 7M68 12l-6 7M12 35h8M20 58l6-7M68 58l-6-7M44 64v-8"
            stroke={c1}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="44" cy="35" r="26" fill={c1} />
          <path d="M20 44q24 20 48 0-24 6-48 0z" fill={c2} />
          {EYE(32, 27)}
          <circle cx="20" cy="38" r="3" fill="#a35b4a" />
        </>
      );
    case "pari":
      return (
        <>
          <path d="M60 36q20 2 34 18" stroke={c1} strokeWidth="4" fill="none" />
          <path d="M8 36 40 6q10 20 28 30-18 10-28 30z" fill={c1} />
          <g fill={c2}>
            <circle cx="36" cy="24" r="3" />
            <circle cx="46" cy="44" r="3.4" />
            <circle cx="34" cy="50" r="2.4" />
            <circle cx="52" cy="33" r="2.4" />
          </g>
          {EYE(22, 32)}
        </>
      );
    case "todak":
      return (
        <>
          <path d="M2 34 28 30v6z" fill={c2} />
          <path d="M68 35 94 14q-10 21 0 42z" fill={c1} />
          <path d="M34 24q16-24 36 6z" fill={c2} />
          <path d="M20 34q18-18 52 1-30 22-52-1z" fill={c1} />
          <path d="M24 38q20 10 40 0" stroke={c2} strokeWidth="3" fill="none" />
          {EYE(33, 31)}
        </>
      );
    case "hiu":
      return (
        <>
          <path d="M70 36 94 12 86 40l6 14z" fill={c1} />
          <path d="M36 22 52 2l8 24z" fill={c1} />
          <path
            d="M6 36q14-20 44-16 18 4 28 16-20 20-48 16Q10 49 6 36z"
            fill={c1}
          />
          <path d="M8 40q22 18 58 3-28 20-58-3z" fill={c2} />
          <g fill={c2}>
            <circle cx="42" cy="28" r="2" />
            <circle cx="52" cy="32" r="2" />
            <circle cx="62" cy="34" r="2" />
          </g>
          {EYE(22, 32)}
        </>
      );
    case "cumi":
      return (
        <>
          <path
            d="M36 26q-14-6-32-2M38 34q-18 0-34 8M38 42Q22 48 10 60M44 46q-8 10-12 20"
            stroke={c1}
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M32 34q10-24 58-22L76 36l14 22q-48 4-58-24z" fill={c1} />
          <path d="M50 46q14 6 30 4" stroke={c2} strokeWidth="4" fill="none" />
          {EYE(44, 30)}
        </>
      );
    case "sampah":
      if (f.id === "sandal")
        return (
          <>
            <path
              d="M14 40q0-18 24-16t40-4q14 2 12 20T66 52 34 56 14 40z"
              fill={c1}
            />
            <path
              d="M46 40 22 30M46 40l-6-18"
              stroke={c2}
              strokeWidth="5"
              strokeLinecap="round"
            />
          </>
        );
      if (f.id === "kaleng")
        return (
          <g transform="rotate(14 48 35)">
            <rect x="30" y="12" width="36" height="48" rx="5" fill={c1} />
            <rect x="30" y="26" width="36" height="20" fill={c2} />
            <ellipse cx="48" cy="13" rx="18" ry="5" fill="#e8edf2" />
          </g>
        );
      if (f.id === "sepatu")
        return (
          <>
            <path d="M22 10h26l4 22q34 4 36 22H20z" fill={c1} />
            <path d="M20 54h68v8H20z" fill="#3b2a20" />
            <path d="M36 20h14M38 28h14" stroke={c2} strokeWidth="3" />
          </>
        );
      return (
        <>
          <circle
            cx="48"
            cy="35"
            r="24"
            fill="none"
            stroke={c1}
            strokeWidth="14"
          />
          <circle
            cx="48"
            cy="35"
            r="24"
            fill="none"
            stroke={c2}
            strokeWidth="2"
            strokeDasharray="4 6"
          />
        </>
      );
    default:
      return (
        <>
          <path d="M64 35 92 14q-8 21 0 42z" fill={c1} />
          <path d="M34 20q14-14 28 6z" fill={c2} />
          <path d="M8 35q30-34 66 0-36 34-66 0z" fill={c1} />
          <path d="M14 41q26 16 52-2-22 30-52 2z" fill={c2} />
          <path
            d="M38 24q8 11 0 22"
            stroke="#0004"
            strokeWidth="2.5"
            fill="none"
          />
          {EYE(24, 31)}
        </>
      );
  }
}

/** `hidden`: belum pernah didapat, cuma bayangannya */
export const FishArt = ({ fish, hidden }: { fish: Fish; hidden?: boolean }) => (
  <svg
    viewBox="0 0 96 70"
    className={hidden ? "fish-art shadow" : "fish-art"}
    aria-hidden="true"
  >
    {body(fish)}
  </svg>
);

export const RodArt = ({ color }: { color: string }) => (
  <svg viewBox="0 0 64 64" className="rod-art" aria-hidden="true">
    <path
      d="M10 56 50 8"
      stroke={color}
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M10 56l9-11"
      stroke="#2a2118"
      strokeWidth="8"
      strokeLinecap="round"
    />
    <circle cx="24" cy="46" r="6" fill="#cfd8e6" />
    <path d="M50 8q8 20 2 36" stroke="#cfd8e6" strokeWidth="1.5" fill="none" />
    <path d="M52 44v6q0 5-5 3" stroke="#e8f1ff" strokeWidth="2.5" fill="none" />
  </svg>
);

const SKY: Record<string, [string, string, string]> = {
  empang: ["#24486b", "#2f7a6a", "#1d5247"],
  sungai: ["#1f4d70", "#2685a0", "#175b76"],
  teluk: ["#3a3f74", "#1f6fa3", "#124a7a"],
  palung: ["#0e1330", "#182a5c", "#0a1233"],
};

/** `mood` menentukan pelampung dan joran: diam, ditunggu, disambar, atau ditarik */
export function Scene({
  spot,
  rod,
  mood,
}: {
  spot: string;
  rod: string;
  mood: "idle" | "wait" | "bite" | "reel" | "afk";
}) {
  const [sky, water, deep] = SKY[spot] ?? SKY.empang;
  const out = mood !== "idle";
  return (
    <svg
      className={`mc-scene mc-${mood}`}
      viewBox="0 0 360 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="360" height="300" fill={sky} />
      <circle cx="292" cy="54" r="24" fill="#ffe9a8" />
      <g fill="#fff" opacity=".8">
        <circle cx="40" cy="30" r="1.5" />
        <circle cx="110" cy="56" r="1" />
        <circle cx="178" cy="24" r="1.5" />
        <circle cx="232" cy="80" r="1" />
      </g>
      {spot === "empang" && (
        <g fill="#16352f">
          <path d="M0 150q30-52 62-6 22-34 54-4 30-28 58 6v24H0z" />
          <rect x="296" y="96" width="7" height="60" />
          <path d="M300 98q-26-18-40 2 24-6 40 2-14-28 6-36-8 18 0 34 14-26 34-20-20 6-30 22 22-10 36 6-28-6-44 4z" />
        </g>
      )}
      {spot === "sungai" && (
        <path
          d="M0 150 70 84l48 44 62-72 80 90 46-40 54 50v14H0z"
          fill="#1b3b52"
        />
      )}
      {spot === "teluk" && (
        <path
          d="M0 150q40-14 62-44 10 34 56 44zM250 150q24-40 48-22t62 4v18z"
          fill="#232a52"
        />
      )}
      {spot === "palung" && (
        <g stroke="#cfe0ff" strokeWidth="1.5" opacity=".25">
          <path d="M40 0 10 90M150 0l-26 80M260 0l-22 66M340 20l-24 70" />
        </g>
      )}
      <rect y="150" width="360" height="150" fill={water} />
      <rect y="222" width="360" height="78" fill={deep} />
      <g
        className="mc-waves"
        stroke="#fff"
        strokeWidth="2"
        opacity=".22"
        fill="none"
      >
        <path d="M20 178q14-7 28 0t28 0M230 196q14-7 28 0t28 0M140 250q14-7 28 0t28 0M36 270q14-7 28 0" />
      </g>
      {(mood === "bite" || mood === "reel") && (
        <path
          className="mc-shade"
          d="M205 236q34-24 70 0-36 24-70 0zm70 0 24-16v32z"
          fill="#000"
          opacity=".28"
        />
      )}
      {/* Dermaga dan pemancing */}
      <g>
        <path d="M0 168h112v12H0z" fill="#8a5a34" />
        <path d="M18 180v54M86 180v54" stroke="#6b4426" strokeWidth="9" />
        <path
          d="M34 168v-20q4-22 22-20t18 24l20 12-4 6-24-10v8z"
          fill="#e2704f"
        />
        <path d="M56 156h30l8 12H60z" fill="#33415c" />
        <circle cx="55" cy="114" r="14" fill="#f2c39b" />
        <path d="M32 111q22-24 46 0z" fill="#d9a53b" />
        <circle cx="61" cy="115" r="2" fill="#14213a" />
      </g>
      <g className="mc-rod">
        <path
          d={
            mood === "reel" || mood === "bite"
              ? "M72 146Q150 84 190 96"
              : "M72 146 196 62"
          }
          stroke={rod}
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      {out ? (
        <>
          <path
            d={
              mood === "reel" || mood === "bite"
                ? "M190 96 242 188"
                : "M196 62Q236 110 242 184"
            }
            stroke="#e8f1ff"
            strokeWidth="1.4"
            fill="none"
          />
          <g className="mc-bob">
            <circle cx="242" cy="188" r="9" fill="#fff" />
            <path d="M233 188a9 9 0 0 1 18 0z" fill="#e2483d" />
          </g>
          <ellipse
            className="mc-ring"
            cx="242"
            cy="194"
            rx="18"
            ry="5"
            fill="none"
            stroke="#fff"
            strokeWidth="1.5"
          />
        </>
      ) : (
        <path d="M196 62v52" stroke="#e8f1ff" strokeWidth="1.4" />
      )}
      {mood === "bite" && (
        <g className="mc-alert">
          <circle cx="242" cy="142" r="20" fill="#ffc24b" />
          <path
            d="M242 130v15M242 151v3"
            stroke="#3a2500"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      )}
      {mood === "afk" && (
        <text
          className="mc-zzz"
          x="78"
          y="96"
          fill="#fff"
          fontSize="18"
          fontWeight="800"
        >
          Zzz
        </text>
      )}
    </svg>
  );
}
