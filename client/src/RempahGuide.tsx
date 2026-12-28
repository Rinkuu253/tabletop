// Panduan Jalur Rempah. Angkanya diambil dari server/src/rempah-map.ts supaya tidak pernah beda dengan aturannya.
// Isinya sengaja sedikit teks: tiap bab punya peraga yang bisa ditekan, dan rinciannya dilipat di "Aturan lengkapnya".
import { deret, goodName, pakai } from "./rasa";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  cardCount,
  CARDS,
  chance,
  COST,
  cardChance,
  RARITY,
  goodsOf,
  GUARD_MIN,
  gridOf,
  makeMap,
  LONG_MIN,
  PLAIN,
  SAFE,
  LOBBY_SIZES,
  SIZES,
  type Build,
  type CardId,
  type SizeId,
} from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { Box, More, Steps } from "./panduan";
import { Die } from "./Die";
import { calm } from "./parts";
import { CardPic, ruleArt, Pic } from "./RempahKabar";
import {
  FogTile,
  GoodIcon,
  hex,
  Pile,
  Pirate,
  Route,
  Tile,
  Town,
  Unfog,
} from "./rempahart";
import { play } from "./sound";
import "./rempah.css";

const H = Math.sqrt(3) / 2;
export const BUILDS: { id: Build; name: string; gain: string }[] = [
  {
    id: "jalur",
    name: "Jalur",
    gain: "Membuka jalan ke titik baru untuk kampung",
  },
  {
    id: "kampung",
    name: "Kampung",
    gain: "1 poin, dan 1 barang tiap kali petaknya panen",
  },
  {
    id: "bandar",
    name: "Bandar",
    gain: "Menggantikan kampung. Jadi 2 poin, dan panennya 2 barang",
  },
  {
    id: "kartu",
    name: "Kartu kabar",
    gain: "Satu kartu rahasia dari tumpukan",
  },
];
type Pt = { x: number; y: number };
const GOODS = goodsOf("sedang");
/** Dibaca waktu digambar: `RempahGuide` baru memilih nama barangnya waktu dibuka */
const low = (g: number) => goodName(g).toLowerCase();
const Draw = ({
  children,
  box,
  label,
  className = "",
}: {
  children: ReactNode;
  box: string;
  label: string;
  className?: string;
}) => (
  <svg
    className={`rg-board ${className}`}
    viewBox={box}
    role="img"
    aria-label={label}
  >
    {children}
  </svg>
);
const Isle = ({ at }: { at: Pt[] }) => (
  <>
    <g className="rp-shoal">
      {at.map((c) => (
        <polygon key={`${c.x},${c.y}`} points={hex(c.x, c.y, 1.16)} />
      ))}
    </g>
    <g className="rp-sand">
      {at.map((c) => (
        <polygon key={`${c.x},${c.y}`} points={hex(c.x, c.y, 1.02)} />
      ))}
    </g>
  </>
);
const Pin = ({
  children,
  box = "0 0 48 48",
}: {
  children: ReactNode;
  box?: string;
}) => (
  <svg viewBox={box} aria-hidden="true">
    {children}
  </svg>
);
const Home = ({ big = false }: { big?: boolean }) => (
  <Pin box={big ? "-.6 -.85 1.2 1.2" : "-.45 -.45 .9 .9"}>
    <Town x={0} y={0} seat={0} big={big} />
  </Pin>
);
const Rare = ({ of, pct }: { of: keyof typeof RARITY; pct: number }) => (
  <small className={`rp-rare ${of}`}>
    {RARITY[of].name}, {Math.round(pct * 100)}%
  </small>
);

// ---------- peraga ----------

/** Tiga petak yang bertemu di satu titik */
const TRIO: (Pt & { good: number; num: number })[] = [
  { x: 1.7, y: 1.4, good: 0, num: 8 },
  { x: 1.7 + H * 2, y: 1.4, good: 3, num: 5 },
  { x: 1.7 + H, y: 2.9, good: 2, num: 6 },
];
/** Lemparan pertama sudah diatur supaya tiap kejadian terlihat: panen, panen bareng, koin, perompak */
const THROWS: [number, number][] = [
  [5, 3],
  [1, 4],
  [2, 2],
  [4, 2],
  [3, 4],
];
function Harvest() {
  const [n, setN] = useState(0),
    [dice, setDice] = useState<[number, number] | null>(null),
    [rolling, setRolling] = useState(false),
    [goods, setGoods] = useState([0, 0, 0, 0, 0]);
  const sum = dice && !rolling ? dice[0] + dice[1] : 0,
    hit = TRIO.find((t) => t.num === sum);
  const roll = () => {
    const d = THROWS[n] ?? [
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ],
      s = d[0] + d[1],
      got = TRIO.find((t) => t.num === s);
    setN(n + 1);
    setDice(d);
    setRolling(true);
    play("dice");
    setTimeout(
      () => {
        setRolling(false);
        if (got) setGoods((g) => g.map((x, i) => x + Number(i === got.good)));
        play(got ? "coin" : s === 7 ? "bad" : "step");
      },
      calm() ? 0 : 650,
    );
  };
  return (
    <div className="rg-play">
      <Draw
        box="0 0 5.2 4.2"
        label="Tiga petak: kayu 8, domba 5, dan padi 6. Kampungmu menyentuh ketiganya, kampung lawan cuma menyentuh domba"
      >
        <Isle at={TRIO} />
        {TRIO.map((t) => (
          <Tile key={t.num} {...t} />
        ))}
        {hit && (
          <g key={n} className="rg-hit">
            <polygon points={hex(hit.x, hit.y, 0.93)} />
          </g>
        )}
        <Town x={1.7 + H} y={1.9} seat={0} />
        <Town x={1.7 + H * 3} y={1.9} seat={1} />
        <text className="cap" x={1.7 + H} y={2.42}>
          Kamu
        </text>
        <text className="cap" x={1.7 + H * 3} y={2.42}>
          Lawan
        </text>
      </Draw>
      <p className="rg-say" aria-live="polite">
        {rolling ? (
          "Dadunya berputar..."
        ) : !dice ? (
          "Coba lempar dadunya dan lihat petak mana yang panen."
        ) : hit ? (
          hit.num === 5 ? (
            <>
              <b>5!</b> Kamu dan lawan sama-sama dapat 1 domba.
            </>
          ) : (
            <>
              <b>{sum}!</b> Kamu dapat 1 {low(hit.good)}.
            </>
          )
        ) : sum === 7 ? (
          <>
            <b>7!</b> Tidak ada panen. Perompak datang.
          </>
        ) : (
          <>
            <b>{sum}.</b> Petakmu tidak panen kali ini.
          </>
        )}
      </p>
      <div className="rg-row">
        <span className="dice">
          {(dice ?? [6, 2]).map((d, i) => (
            <Die key={i} n={d} rolling={rolling} />
          ))}
        </span>
        <button className="btn primary" disabled={rolling} onClick={roll}>
          Lempar dadu
        </button>
      </div>
      <ul className="rg-hand">
        {deret(GOODS.length).map((g) => (
          <li key={g} className={goods[g] ? "on" : ""}>
            <GoodIcon g={g} />
            <b>{goods[g]}</b>
            <small>{goodName(g)}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Shuffle({ start }: { start: SizeId }) {
  const [size, setSize] = useState(start),
    [n, setN] = useState(0),
    z = SIZES[size];
  const { land, box } = useMemo(() => {
    const map = makeMap(Math.random, size),
      cells = gridOf(size).cells,
      land = cells.flatMap((c, i) =>
        map.island[i] < 0
          ? []
          : [{ x: c.x, y: c.y, good: map.good[i], num: map.num[i] }],
      );
    const xs = land.map((c) => c.x),
      ys = land.map((c) => c.y),
      x = Math.min(...xs) - 1.5,
      y = Math.min(...ys) - 1.6;
    return {
      land,
      box: `${x} ${y} ${Math.max(...xs) + 1.5 - x} ${Math.max(...ys) + 1.6 - y}`,
    };
  }, [size, n]);
  return (
    <div className="rg-play">
      <div className="rg-seg" role="group" aria-label="Ukuran peta">
        {LOBBY_SIZES.map((id) => (
          <button
            key={id}
            aria-pressed={id === size}
            onClick={() => setSize(id)}
          >
            {SIZES[id].name}
          </button>
        ))}
      </div>
      <Draw className="map" box={box} label={`Contoh peta ${z.name}`}>
        <Isle at={land} />
        {land.map((t) => (
          <Tile key={`${t.x},${t.y}`} {...t} />
        ))}
      </Draw>
      <div className="rg-facts">
        <span>
          <b>{z.per * GOODS.length}</b>petak
        </span>
        <span>
          <b>{z.per}</b>tiap barang
        </span>
        <span>
          <b>{z.own * GOODS.length + z.any}</b>pelabuhan
        </span>
        <span>
          <b>2-{z.seats}</b>pemain
        </span>
        <span>
          <b>{z.goals[0]}</b>poin
        </span>
      </div>
      <button
        className="btn"
        onClick={() => {
          setN(n + 1);
          play("flip");
        }}
      >
        Acak lagi
      </button>
    </div>
  );
}

/** Lima titik untuk ditebak: boleh dibangun atau tidak */
const SPOTS: (Pt & { ok: boolean; why: string })[] = [
  {
    x: 1.7,
    y: 0.4,
    ok: false,
    why: "Terlalu dekat. Cuma satu sisi dari kampungmu sendiri.",
  },
  {
    x: 1.7 + H,
    y: 0.9,
    ok: true,
    why: "Boleh, tapi cuma dapat dua petak. Ada yang lebih bagus.",
  },
  {
    x: 1.7 + H,
    y: 1.9,
    ok: true,
    why: "Mantap! Kena jalurmu, jaraknya cukup, dan dapat tiga petak sekaligus.",
  },
  {
    x: 1.7 + H * 2,
    y: 2.4,
    ok: false,
    why: "Terlalu dekat dengan kampung lawan, dan jalurmu belum sampai.",
  },
  { x: 1.7 + H, y: 3.9, ok: false, why: "Jalurmu belum sampai ke sini." },
];
function Place() {
  const [seen, setSeen] = useState<number[]>([]),
    last = seen.at(-1);
  const pick = (i: number) => {
    setSeen((x) => [...x.filter((k) => k !== i), i]);
    play(SPOTS[i].ok ? "build" : "hit");
  };
  return (
    <div className="rg-play">
      <svg
        className="rg-board"
        viewBox="0 0 5.2 4.5"
        role="group"
        aria-label="Papan latihan"
      >
        <Isle at={TRIO} />
        {TRIO.map((t) => (
          <Tile key={t.num} {...t} />
        ))}
        <Route
          a={{ x: 1.7 - H, y: 0.9 }}
          b={{ x: 1.7, y: 0.4 }}
          seat={0}
          sea={false}
        />
        <Route
          a={{ x: 1.7, y: 0.4 }}
          b={{ x: 1.7 + H, y: 0.9 }}
          seat={0}
          sea={false}
        />
        <Route
          a={{ x: 1.7 + H, y: 0.9 }}
          b={{ x: 1.7 + H, y: 1.9 }}
          seat={0}
          sea={false}
        />
        <Town x={1.7 - H} y={0.9} seat={0} />
        <Town x={1.7 + H * 3} y={1.9} seat={1} />
        {SPOTS.map((s, i) => {
          const on = seen.includes(i);
          return (
            <g
              key={i}
              className={`rg-spot ${on ? (s.ok ? "yes" : "no") : ""}${last === i ? " last" : ""}`}
              transform={`translate(${s.x} ${s.y})`}
              role="button"
              tabIndex={0}
              aria-label={`Titik ${i + 1}`}
              onClick={() => pick(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  pick(i);
                }
              }}
            >
              <circle r=".46" className="hit" />
              <circle r=".25" />
              {on ? (
                <path
                  d={
                    s.ok
                      ? "M-.11.01l.08.08.15-.17"
                      : "M-.09-.09l.18.18M.09-.09l-.18.18"
                  }
                />
              ) : (
                <text y=".1">?</text>
              )}
            </g>
          );
        })}
      </svg>
      <p className="rg-say" aria-live="polite">
        {last === undefined ? (
          "Kamu merah. Ketuk tanda tanya: menurutmu boleh bikin kampung di situ?"
        ) : (
          <>
            <b>{SPOTS[last].ok ? "Boleh." : "Tidak bisa."}</b>{" "}
            {SPOTS[last].why.replace(/^Boleh, t/, "T")}
          </>
        )}
      </p>
    </div>
  );
}

const SHOPS = [
  { name: "Pasar", n: 4, about: "Selalu bisa, tanpa menunggu siapa pun." },
  {
    name: "Pelabuhan 3:1",
    n: 3,
    about: "Punya kampung di ujung dermaganya? Berlaku untuk semua barang.",
  },
  {
    name: "Pelabuhan 2:1",
    n: 2,
    about:
      "Paling murah, tapi cuma untuk barang yang gambarnya ada di papan pelabuhan.",
  },
];
function Shop() {
  const [k, setK] = useState(0),
    shop = SHOPS[k];
  return (
    <div className="rg-play">
      <div className="rg-seg" role="group" aria-label="Tempat menukar">
        {SHOPS.map((s, i) => (
          <button
            key={s.name}
            aria-pressed={i === k}
            onClick={() => {
              setK(i);
              play("card");
            }}
          >
            {s.name}
          </button>
        ))}
      </div>
      <div
        className="rg-swap"
        key={k}
        role="img"
        aria-label={`${shop.n} kayu jadi 1 tanah liat`}
      >
        <span>
          {Array.from({ length: shop.n }, (_, i) => (
            <i key={i} style={{ "--i": i } as CSSProperties}>
              <GoodIcon g={0} />
            </i>
          ))}
        </span>
        <b>jadi</b>
        <span>
          <i style={{ "--i": 4 } as CSSProperties}>
            <GoodIcon g={4} />
          </i>
        </span>
      </div>
      <p className="rg-say">{shop.about}</p>
    </div>
  );
}

function Loot() {
  const [n, setN] = useState(10),
    lost = n > SAFE ? Math.floor(n / 2) : 0;
  return (
    <div className="rg-play">
      <label className="rg-range">
        <span>
          Barang di tanganmu: <b>{n}</b>
        </span>
        <input
          type="range"
          min="4"
          max="16"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
        />
      </label>
      <div className="rg-loot" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <i key={i} className={i >= n - lost ? "gone" : ""}>
            <GoodIcon g={(i * 2) % 5} />
          </i>
        ))}
      </div>
      <p className="rg-say" aria-live="polite">
        {lost ? (
          <>
            <b>Buang {lost}.</b> Lebih dari {SAFE} berarti separuhnya hilang.
          </>
        ) : (
          <>
            <b>Aman.</b> Sampai {SAFE} barang tidak ada yang dibuang.
          </>
        )}
      </p>
    </div>
  );
}

function Fog() {
  const [open, setOpen] = useState(false);
  return (
    <div className="rg-play">
      <Draw
        box="0.1 0.1 4.8 3.0"
        label={
          open
            ? "Petak berkabut sudah terbuka: tanah liat 9"
            : "Jalurmu berhenti satu ruas sebelum petak berkabut"
        }
      >
        <Isle
          at={[
            { x: 1.7, y: 1.4 },
            { x: 1.7 + H * 2, y: 1.4 },
          ]}
        />
        <Tile x={1.7} y={1.4} good={1} num={6} />
        {open ? (
          <>
            <Tile x={1.7 + H * 2} y={1.4} good={4} num={9} />
            <Unfog x={1.7 + H * 2} y={1.4} />
          </>
        ) : (
          <FogTile x={1.7 + H * 2} y={1.4} />
        )}
        <Route
          a={{ x: 1.7 - H, y: 1.9 }}
          b={{ x: 1.7, y: 2.4 }}
          seat={0}
          sea={false}
        />
        {open && (
          <Route
            a={{ x: 1.7, y: 2.4 }}
            b={{ x: 1.7 + H, y: 1.9 }}
            seat={0}
            sea={false}
            fresh
          />
        )}
        <Town x={1.7 - H} y={1.9} seat={0} />
      </Draw>
      <p className="rg-say" aria-live="polite">
        {open ? (
          <>
            <b>Ketemu tanah liat!</b> Kamu langsung dapat 1 tanah liat.
          </>
        ) : (
          "Jalurmu tinggal satu ruas lagi dari petak berkabut."
        )}
      </p>
      <button
        className="btn"
        onClick={() => {
          setOpen(!open);
          play("flip");
        }}
      >
        {open ? "Ulangi" : "Bangun jalurnya"}
      </button>
    </div>
  );
}

// ---------- bab ----------

const Cards = ({ size }: { size: SizeId }) => (
  <ul className="rg-cards">
    {(Object.keys(CARDS) as CardId[])
      .filter((c) => cardCount(c, size, PLAIN) > 0)
      .sort((a, b) => cardChance(b, size, PLAIN) - cardChance(a, size, PLAIN))
      .map((c) => (
        <li key={c} className={CARDS[c].rarity}>
          <CardPic id={c} />
          <b>{CARDS[c].name}</b>
          <p>{CARDS[c].about}</p>
          <Rare of={CARDS[c].rarity} pct={cardChance(c, size, PLAIN)} />
        </li>
      ))}
  </ul>
);
const Points = ({ size }: { size: SizeId }) => {
  const list: [ReactNode, number, string, string][] = [
    [<Home />, 1, "Kampung", ""],
    [<Home big />, 2, "Bandar", ""],
    [
      <Pic quest="jalur" />,
      2,
      "Jalur terpanjang",
      `Minimal ${LONG_MIN} ruas sambung. Bisa direbut`,
    ],
    [
      <Pic hap="patroli" />,
      2,
      "Laksamana",
      `Paling banyak pakai Kapal Jaga, minimal ${GUARD_MIN}. Bisa direbut`,
    ],
    [
      <CardPic id="pusaka" />,
      1,
      "Kartu Pusaka",
      "Rahasia, cuma kamu yang tahu",
    ],
    ...(SIZES[size].shapes[0].isles.length > 1
      ? [
          [
            <Pic quest="pulau" />,
            1,
            "Perintis",
            "Kampung pertamamu di pulau baru, setelah penempatan awal",
          ] as [ReactNode, number, string, string],
        ]
      : []),
  ];
  return (
    <ul className="rg-points">
      {list.map(([art, n, name, about]) => (
        <li key={name}>
          <i>{art}</i>
          <em>+{n}</em>
          <b>{name}</b>
          {about && <small>{about}</small>}
        </li>
      ))}
    </ul>
  );
};

const Bulb = (
  <>
    <path
      d="M24 4c9 0 15 6 15 14 0 6-3 9-6 13v4H15v-4c-3-4-6-7-6-13C9 10 15 4 24 4z"
      fill="#ffd34d"
      stroke="#1b1512"
      strokeWidth="1.800"
    />
    <path
      d="M16 40h16M19 45h10M20 20l4 4 4-4M24 24v11"
      fill="none"
      stroke="#1b1512"
      strokeWidth="2.200"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </>
);
const DICE = (
  <>
    <g transform="rotate(-10 16 28)">
      <rect
        x="4"
        y="16"
        width="24"
        height="24"
        rx="6"
        fill="#fff"
        stroke="#1b1512"
        strokeWidth="1.800"
      />
      <circle cx="10.500" cy="22.500" r="2.400" />
      <circle cx="16" cy="28" r="2.400" />
      <circle cx="21.500" cy="33.500" r="2.400" />
    </g>
    <g transform="rotate(12 34 15)">
      <rect
        x="24"
        y="5"
        width="20"
        height="20"
        rx="5"
        fill="#e5533a"
        stroke="#1b1512"
        strokeWidth="1.800"
      />
      <circle cx="29.500" cy="10.500" r="2.100" fill="#fff" />
      <circle cx="38.500" cy="19.500" r="2.100" fill="#fff" />
    </g>
  </>
);

const TABS: {
  id: string;
  name: string;
  line: string;
  art: ReactNode;
  body: (goal: number, size: SizeId) => ReactNode;
}[] = [
  {
    id: "dasar",
    name: "Dasar",
    line: "Panen, dagang, bangun",
    art: <Pin>{DICE}</Pin>,
    body: (goal) => (
      <>
        <div className="rg-goal">
          <Home big />
          <div>
            <span>Yang duluan sampai</span>
            <strong>{goal} poin</strong>
            <span>di gilirannya sendiri, menang</span>
          </div>
        </div>
        <Box title="Dari mana barangnya?" tint="sea">
          <p>
            Dadu keluar angka petak, petaknya panen. <b>Semua</b> yang punya
            kampung di sudutnya dapat barang, bukan cuma yang melempar.
          </p>
          <Harvest />
        </Box>
        <Box title="Satu giliran">
          <Steps
            items={[
              [
                <Pin>{DICE}</Pin>,
                "Lempar dadu",
                "Hasil panen langsung masuk ke tangan.",
              ],
              [
                <Home />,
                "Dagang dan bangun",
                "Sebanyak yang kamu sanggup, urutannya bebas.",
              ],
              [
                <Pin>
                  <path
                    d="M9 25l10 10 20-22"
                    fill="none"
                    stroke="var(--good)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Pin>,
                "Tekan Selesai",
                "Pemain berikutnya jalan.",
              ],
            ]}
          />
        </Box>
        <Box title="Pembukaan" tint="leaf">
          <p>
            Semua menaruh <b>2 kampung dan 2 jalur gratis</b>. Urutannya maju,
            lalu balik:
          </p>
          <div
            className="rg-snake"
            role="img"
            aria-label="Urutan pemain 1, 2, 3, 4, lalu 4, 3, 2, 1"
          >
            {[0, 1, 2, 3, 3, 2, 1, 0].map((s, i) => (
              <i key={i} style={{ background: `var(--s${s})` }}>
                {s + 1}
              </i>
            ))}
          </div>
          <p>
            Kampung kedua langsung memberi 1 barang dari tiap petak di
            sekitarnya.
          </p>
        </Box>
      </>
    ),
  },
  {
    id: "peta",
    name: "Peta",
    line: "Selalu baru, tetap adil",
    art: (
      <Pin box="-1 -1 2 2">
        <Tile x={0} y={0} good={2} num={8} />
      </Pin>
    ),
    body: (_, size) => (
      <>
        <Box tint="sea">
          <p>
            Letak petaknya diacak tiap ronde, tapi{" "}
            <b>jumlah tiap barang selalu sama</b>.
          </p>
          <Shuffle start={size} />
        </Box>
        <Box title="Laut atau darat?" tint="sun">
          <p>
            <b>Kecil dan Sedang:</b> satu daratan, jalur mengikuti sisi petak.
          </p>
          <p>
            <b>Besar:</b> kepulauan. Jalur bisa menyeberang laut, dan kampung
            pertamamu di pulau baru dapat bonus 1 poin.
          </p>
        </Box>
        <Box title={`Jatah bangunan di ${SIZES[size].name}`}>
          <div className="rg-facts wide">
            <span>
              <b>{SIZES[size].stock.jalur}</b>jalur
            </span>
            <span>
              <b>{SIZES[size].stock.kampung}</b>kampung
            </span>
            <span>
              <b>{SIZES[size].stock.bandar}</b>bandar
            </span>
          </div>
          <p>Kampung yang naik jadi bandar mengembalikan jatah kampungnya.</p>
        </Box>
        <Box title="Menggeser papan">
          <p>
            Cubit atau pakai tombol + dan − untuk memperbesar, geser untuk
            berpindah. Papan mendekat sendiri saat kamu memilih tempat
            membangun.
          </p>
        </Box>
        <More>
          <li>
            Di awal, angka 6 dan 8 tidak pernah bersebelahan, begitu juga dua
            angka yang sama.
          </li>
          <li>Barang yang sama paling banyak dua petak yang menyambung.</li>
          <li>Peluang panen kelima barang dibuat hampir seimbang.</li>
        </More>
      </>
    ),
  },
  {
    id: "bangun",
    name: "Bangun",
    line: "Kumpulkan poinmu",
    art: <Home big />,
    body: (_, size) => (
      <>
        <Box title="Harganya">
          <ul className="rg-costs">
            {BUILDS.map((b, i) => (
              <li key={b.id}>
                <i>
                  {
                    [
                      <Pin key={0} box="-.6 -.45 1.2 .9">
                        <Route
                          a={{ x: -0.75, y: 0.3 }}
                          b={{ x: 0.75, y: -0.3 }}
                          seat={0}
                          sea={false}
                        />
                      </Pin>,
                      <Home key={1} />,
                      <Home key={2} big />,
                      <CardPic key={3} id="jaga" />,
                    ][i]
                  }
                </i>
                <div>
                  <b>{b.name}</b>
                  <small>{b.gain}</small>
                </div>
                <Pile goods={COST[b.id]} />
              </li>
            ))}
          </ul>
        </Box>
        <Box title="Boleh bangun di sini?" tint="sea">
          <Place />
        </Box>
        <More>
          <li>
            Jalur harus menyambung ke jalur, kampung, atau bandarmu, dan tidak
            bisa menembus kampung lawan.
          </li>
          <li>
            Kampung baru harus di ujung jalurmu, di darat, dan berjarak minimal
            dua sisi dari kampung mana pun.
          </li>
          <li>Bandar selalu dibangun di atas kampungmu sendiri.</li>
        </More>
        <Box title="Semua sumber poin" tint="sun">
          <Points size={size} />
        </Box>
      </>
    ),
  },
  {
    id: "dagang",
    name: "Dagang",
    line: "Tukar-menukar barang",
    art: <Pic quest="pasar" />,
    body: () => (
      <>
        <p>
          Setelah lempar dadu, tekan <b>Tukar</b>. Ada dua cara.
        </p>
        <Box title="Ke pasar" tint="sun">
          <Shop />
        </Box>
        <Box title="Ke pemain lain" tint="leaf">
          <div className="rg-chat">
            <p style={{ "--c": "var(--s0)" } as CSSProperties}>
              <small>Kamu</small>
              <span>
                Punya <GoodIcon g={0} label /> nih, tukar{" "}
                <GoodIcon g={2} label /> dong
              </span>
            </p>
            <p className="them" style={{ "--c": "var(--s1)" } as CSSProperties}>
              <small>Gilang</small>
              <span>Mau!</span>
            </p>
            <p className="them" style={{ "--c": "var(--s2)" } as CSSProperties}>
              <small>Butet</small>
              <span>Nggak dulu</span>
            </p>
          </div>
          <p>
            Isi yang kamu beri dan yang kamu minta, lalu kirim. Kalau lebih dari
            satu yang mau, kamu yang memilih.
          </p>
          <More>
            <li>Paling banyak 3 tawaran tiap giliran.</li>
            <li>Cuma pemain yang sedang jalan yang boleh menawar.</li>
          </More>
        </Box>
      </>
    ),
  },
  {
    id: "bahaya",
    name: "Kartu",
    line: "Dadu 7 dan kartu kabar",
    art: (
      <Pin box="-.5 -.5 1 1">
        <Pirate x={0} y={0} />
      </Pin>
    ),
    body: (_, size) => (
      <>
        <Box title="Kalau dadunya 7" tint="clove">
          <Steps
            items={[
              [
                <Pin>{ruleArt("badai").art}</Pin>,
                "Buang barang",
                `Yang memegang lebih dari ${SAFE} membuang separuhnya.`,
              ],
              [
                <Pin box="-.5 -.5 1 1">
                  <Pirate x={0} y={0} />
                </Pin>,
                "Pindahkan perompak",
                "Petak yang didatangi berhenti panen selama dia di sana.",
              ],
              [
                <Pic quest="rampas" />,
                "Rampas 1 barang",
                "Acak, dari satu pemain di petak itu.",
              ],
            ]}
          />
        </Box>
        <Box title="Aman nggak?">
          <Loot />
        </Box>
        <Box title="Kartu kabar" tint="sun">
          <p>
            Mainkan <b>satu kartu tiap giliran</b>, sebelum atau sesudah lempar
            dadu. Kartu baru beli menunggu giliran berikutnya.
          </p>
        </Box>
        <Cards size={size} />
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Biar nggak gampang kalah",
    art: <Pin>{Bulb}</Pin>,
    body: () => (
      <>
        <Box title="Angka mana yang sering keluar?" tint="sea">
          <div
            className="rg-odds"
            role="img"
            aria-label="6 dan 8 paling sering, 5 kali dari 36. 2 dan 12 paling jarang, 1 kali dari 36"
          >
            {[2, 3, 4, 5, 6, 8, 9, 10, 11, 12].map((n) => (
              <span
                key={n}
                className={chance(n) === 5 ? "most" : ""}
                style={{ "--h": chance(n) } as CSSProperties}
              >
                <small>{chance(n)}</small>
                <i />
                <b>{n}</b>
              </span>
            ))}
          </div>
          <p>
            Tingginya berarti berapa kali dari 36 lemparan. <b>6 dan 8</b>{" "}
            paling sering, dan batang di bawah angka petak menunjukkan hal yang
            sama.
          </p>
        </Box>
        <ul className="rg-tips">
          {(
            [
              [
                <Home />,
                "Awal yang bagus",
                "Cari titik dengan tiga barang berbeda dan angka ramai.",
              ],
              [
                <GoodIcon g={0} />,
                "Kayu, batu, padi dulu",
                "Domba dan tanah liat baru terasa saat membangun bandar.",
              ],
              [
                <Pic quest="pelabuhan" />,
                "Barang melimpah?",
                "Kejar pelabuhan 2:1 untuk barang itu.",
              ],
              [
                <Pic quest="pulau" />,
                "Pulau kosong",
                "Di peta kepulauan, kampung pertama di sana bernilai 2 poin.",
              ],
              [
                <Pic quest="gudang" />,
                "Jangan menimbun",
                `Lebih dari ${SAFE} barang saat angka 7 berarti hilang separuh.`,
              ],
              [
                <Pic quest="pasar" />,
                "Lihat poin lawan",
                "Barang yang kamu barter bisa jadi bandar terakhirnya.",
              ],
              [
                <Pin>
                  <path
                    d="M4 10h40v28H4z"
                    fill="none"
                    stroke="#ff8a1f"
                    strokeWidth="6"
                    strokeLinejoin="round"
                  />
                </Pin>,
                "Tepi papan jingga",
                "Ada pemain yang tinggal 2 poin lagi.",
              ],
              [
                <Pin>
                  <path
                    d="M32 6a18 18 0 1 0 10 28A16 16 0 0 1 32 6z"
                    fill="#ffd34d"
                    stroke="#1b1512"
                    strokeWidth="1.800"
                  />
                </Pin>,
                "Pagi sampai malam",
                "Berganti tiap 4 giliran. Cuma suasana, aturannya sama.",
              ],
            ] as [ReactNode, string, string][]
          ).map(([art, name, about]) => (
            <li key={name}>
              <i>{art}</i>
              <div>
                <b>{name}</b>
                <span>{about}</span>
              </div>
            </li>
          ))}
        </ul>
      </>
    ),
  },
];

/** `alert`: meja sedang menunggu pemain, padahal panduan menutupi papannya */
export function RempahGuide({
  goal,
  size,
  onClose,
  alert = "",
}: {
  goal: number;
  size: SizeId;
  onClose: () => void;
  alert?: string;
}) {
  pakai(size);
  const [at, setAt] = useState(0),
    tab = TABS[at],
    next = TABS[at + 1];
  return (
    <Modal label="Panduan Jalur Rempah" onClose={onClose} className="guide rg">
      <header>
        <h2>{tab.line}</h2>
        <nav aria-label="Bab panduan">
          {TABS.map((t, i) => (
            <button key={t.id} aria-pressed={i === at} onClick={() => setAt(i)}>
              {t.art}
              <span>{t.name}</span>
            </button>
          ))}
        </nav>
      </header>
      <div className="g-body" key={tab.id} tabIndex={0}>
        {tab.body(goal, size)}
      </div>
      <footer>
        {alert ? (
          <button className="btn primary" onClick={onClose}>
            {alert} Kembali ke meja
          </button>
        ) : (
          <>
            <button className="btn" onClick={onClose}>
              Tutup
            </button>
            {next && (
              <button className="btn primary" onClick={() => setAt(at + 1)}>
                Lanjut: {next.name}
              </button>
            )}
          </>
        )}
      </footer>
    </Modal>
  );
}
