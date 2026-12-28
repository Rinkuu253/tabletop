// Aturan opsional di lobby: ubin bergambar yang ditekan untuk menyalakan. Penjelasannya satu tempat di bawah, jadi daftarnya tetap pendek.
import { useState, type ReactNode } from "react";

export interface Rule {
  id: string;
  name: string;
  about: string;
  on: boolean;
  art: ReactNode;
  /** Warna di belakang gambarnya */ tint: string;
  /** Kelompoknya, untuk daftar yang panjang (RuleGroups) */ group?: string;
  /** Tidak bisa dinyalakan sekarang, dan alasannya */ off?: string;
}

export function RuleTiles({
  legend,
  none = "tidak ada yang menyala",
  rules,
  disabled,
  state,
  hint,
  tight,
  onFlip,
}: {
  /** Ubin lebih kecil, empat sebaris di HP */ tight?: boolean;
  legend: string;
  /** Pengganti hitungan yang menyala di kanan judul */ state?: string;
  /** Tulisan sebelum ada yang ditekan */ hint?: string;
  /** Tulisan kalau semuanya mati */ none?: string;
  rules: Rule[];
  disabled: boolean;
  onFlip: (id: string) => void;
}) {
  const [seen, setSeen] = useState<string | null>(null);
  // Yang bukan host cukup melihat yang menyala, dan boleh menekannya untuk membaca penjelasannya
  const shown = disabled ? rules.filter((r) => r.on) : rules,
    about = shown.find((r) => r.id === seen),
    n = rules.filter((r) => r.on).length;
  return (
    <section className={tight ? "rules tight" : "rules"} aria-label={legend}>
      <h3>
        {legend}
        <small>{state ?? (n ? `${n} menyala` : none)}</small>
      </h3>
      {shown.length > 0 && (
        <div>
          {shown.map((r) => (
            <button
              key={r.id}
              type="button"
              className={r.on ? "on" : ""}
              {...(disabled
                ? { "aria-expanded": seen === r.id }
                : { "aria-pressed": r.on })}
              onClick={() => {
                setSeen(disabled && seen === r.id ? null : r.id);
                if (!disabled) onFlip(r.id);
              }}
            >
              <i style={{ background: r.tint }}>
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  {r.art}
                </svg>
              </i>
              <span>{r.name}</span>
            </button>
          ))}
        </div>
      )}
      {shown.length > 0 && (
        <p aria-live="polite">
          {about ? (
            <>
              <b>
                {about.name}
                {!disabled && (about.on ? " menyala. " : " mati. ")}
                {disabled && ". "}
              </b>
              {about.about}
            </>
          ) : disabled ? (
            "Ketuk untuk membaca aturannya."
          ) : (
            (hint ??
            "Ketuk untuk menyalakan atau mematikan. Penjelasannya muncul di sini.")
          )}
        </p>
      )}
    </section>
  );
}

/** Daftar aturan yang panjang: satu kelompok terlihat bergantian, penjelasannya di atas ubinnya supaya tetap di layar HP */
export function RuleGroups({
  legend,
  none,
  rules,
  disabled,
  onSet,
}: {
  legend: string;
  none: string;
  rules: Rule[];
  disabled: boolean;
  onSet: (ids: string[], on: boolean) => void;
}) {
  const names = [...new Set(rules.map((r) => r.group!))],
    [tab, setTab] = useState(names[0]),
    [seen, setSeen] = useState<string | null>(null);
  const on = rules.filter((r) => r.on),
    here = names.includes(tab) ? tab : names[0],
    list = disabled ? on : rules.filter((r) => r.group === here),
    lit = list.filter((r) => r.on).length,
    about = list.find((r) => r.id === seen);
  if (disabled)
    return (
      <RuleTiles
        legend={legend}
        none={none}
        rules={rules}
        disabled
        onFlip={() => {}}
      />
    );
  return (
    <section className="rules many" aria-label={legend}>
      <h3>
        {legend}
        <small>{on.length ? `${on.length} menyala` : none}</small>
      </h3>
      <nav aria-label="Kelompok aturan">
        {names.map((g) => {
          const n = on.filter((r) => r.group === g).length;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={g === here}
              onClick={() => {
                setTab(g);
                setSeen(null);
              }}
            >
              {g}
              {n > 0 && <b>{n}</b>}
            </button>
          );
        })}
      </nav>
      <p aria-live="polite">
        {about ? (
          <>
            <b>
              {about.name}
              {about.on ? " menyala. " : " mati. "}
            </b>
            {about.off ?? about.about}
          </>
        ) : (
          "Tiap ubin berdiri sendiri. Ketuk untuk menyalakan, penjelasannya muncul di sini."
        )}
      </p>
      <div>
        {list.map((r) => (
          <button
            key={r.id}
            type="button"
            className={r.on ? "on" : r.off ? "blocked" : ""}
            aria-pressed={r.on}
            aria-disabled={!!r.off}
            onClick={() => {
              setSeen(r.id);
              if (!r.off) onSet([r.id], !r.on);
            }}
          >
            <i style={{ background: r.tint }}>
              <svg viewBox="0 0 48 48" aria-hidden="true">
                {r.art}
              </svg>
            </i>
            <span>{r.name}</span>
          </button>
        ))}
      </div>
      <footer>
        <button
          type="button"
          disabled={lit === list.filter((r) => !r.off).length}
          onClick={() =>
            onSet(
              list.map((r) => r.id),
              true,
            )
          }
        >
          Nyalakan semua {here.toLowerCase()}
        </button>
        <button
          type="button"
          disabled={!lit}
          onClick={() =>
            onSet(
              list.map((r) => r.id),
              false,
            )
          }
        >
          Matikan semua
        </button>
      </footer>
    </section>
  );
}

// ---------- gambar ----------

const INK = {
  stroke: "#1b1512",
  strokeWidth: 1.6,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const Card = ({
  x,
  y,
  r = 0,
  fill,
  text = "",
  w = 17,
  ink = "#fff",
}: {
  x: number;
  y: number;
  r?: number;
  fill: string;
  text?: string;
  w?: number;
  ink?: string;
}) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect
      x={-w / 2}
      y={-w * 0.72}
      width={w}
      height={w * 1.44}
      rx="3"
      fill={fill}
      {...INK}
    />
    <text
      y={w * 0.24}
      textAnchor="middle"
      fontSize={w * (text.length > 2 ? 0.5 : 0.64)}
      fontWeight="800"
      fill={ink}
    >
      {text}
    </text>
  </g>
);
const RED = "#d9412f",
  BLUE = "#2f6fd0",
  GREEN = "#2f9a57",
  YELLOW = "#f2b92e",
  BLACK = "#20242e";
export const UNO_ART: Record<string, { art: ReactNode; tint: string }> = {
  stacking: {
    tint: "#ffd9cf",
    art: (
      <>
        <Card x={14} y={29} r={-14} fill={GREEN} text="+2" />
        <Card x={23} y={25} r={-2} fill={BLUE} text="+2" />
        <Card x={33} y={21} r={10} fill={RED} text="+2" />
      </>
    ),
  },
  dare: {
    tint: "#dfe3ee",
    art: (
      <>
        <Card x={18} y={27} r={-8} fill={BLACK} text="+4" w={20} />
        <path d="M27 4h16v14H36l-5 5v-5h-4z" fill="#fff" {...INK} />
        <text
          x="35"
          y="15.500"
          textAnchor="middle"
          fontSize="12"
          fontWeight="800"
          fill={RED}
        >
          ?
        </text>
      </>
    ),
  },
  swap: {
    tint: "#ffeec2",
    art: (
      <>
        <Card x={14} y={26} r={-8} fill={YELLOW} text="7" ink="#1b1512" />
        <Card x={34} y={22} r={8} fill={BLUE} text="0" />
        <path
          d="M15 9c5-6 13-6 17-2M32 2v5.500h-5.500M33 41c-5 5-12 5-17 1M16 47v-5.500h5.500"
          fill="none"
          {...INK}
          strokeWidth="2.400"
        />
      </>
    ),
  },
  jump: {
    tint: "#d5efdc",
    art: (
      <>
        <Card x={15} y={27} r={-10} fill={GREEN} text="5" />
        <Card x={33} y={27} r={10} fill={GREEN} text="5" />
        <path d="M27 3l-9 14h6l-3 12 11-16h-6z" fill={YELLOW} {...INK} />
      </>
    ),
  },
  bounce: {
    tint: "#d7e6fb",
    art: (
      <>
        <Card x={30} y={24} r={8} fill={BLUE} w={22} />
        <path
          d="M27 30V19l-4 4M33 18v11l4-4"
          transform="rotate(8 30 24)"
          fill="none"
          stroke="#fff"
          strokeWidth="2.800"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M3 12l11 11L4 35M4 35l1-7M4 35l7-1"
          fill="none"
          {...INK}
          strokeWidth="2.600"
          stroke={RED}
        />
      </>
    ),
  },
  dig: {
    tint: "#e9dffb",
    art: (
      <>
        {[0, 3, 6, 9].map((k) => (
          <rect
            key={k}
            x="7"
            y={33 - k}
            width="24"
            height="9"
            rx="2.500"
            fill={k % 2 ? "#fff" : BLACK}
            {...INK}
          />
        ))}
        <Card x={35} y={17} r={14} fill={RED} text="1" />
        <path
          d="M14 4v13M9 12l5 5 5-5"
          fill="none"
          {...INK}
          strokeWidth="2.600"
        />
      </>
    ),
  },
  machine: {
    tint: "#cfeeee",
    art: (
      <>
        <rect
          x="6"
          y="6"
          width="36"
          height="22"
          rx="5"
          fill="#3a8f98"
          {...INK}
        />
        <circle cx="15" cy="15" r="4" fill={YELLOW} {...INK} />
        <path d="M24 12h12M24 17h8" {...INK} stroke="#fff" />
        <path d="M12 24h24" {...INK} strokeWidth="3.500" />
        <Card x={18} y={35} r={-8} fill={RED} w={13} />
        <Card x={30} y={35} r={8} fill={BLUE} w={13} />
      </>
    ),
  },
  flip: {
    tint: "#f8d8ee",
    art: (
      <>
        <path
          d="M14 6h20a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z"
          fill="#fff"
          {...INK}
        />
        <path
          d="M38 10v28a4 4 0 0 1-4 4H14a4 4 0 0 1-3-1.400L37 7.500c.6.700 1 1.500 1 2.500z"
          fill={BLACK}
        />
        <circle cx="19" cy="17" r="5" fill={YELLOW} {...INK} />
        <path d="M33 27a6 6 0 1 0 0 9 5 5 0 0 1 0-9z" fill="#b99cf5" />
      </>
    ),
  },
  mercy: {
    tint: "#ffc9c0",
    art: (
      <>
        <path
          d="M24 3c2 7 11 9 12 19 4-2 4-6 3-9 6 6 8 14 5 21-3 8-11 11-20 11S7 42 4 34c-3-7 1-14 6-19 0 4 1 6 3 7 0-9 9-11 11-19z"
          fill="#f28a2e"
          {...INK}
        />
        <Card x={24} y={29} fill={BLACK} text="+10" w={18} />
      </>
    ),
  },
};
