// Panduan Jalur Rempah. Angkanya diambil dari server/src/rempah-map.ts supaya tidak pernah beda dengan aturannya.
// Isinya sengaja sedikit teks: tiap bab punya peraga yang bisa ditekan, dan rinciannya dilipat di "Aturan lengkapnya".
import { deret } from "./rasa";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  groupOf,
  isHap,
  PRICE_MAX,
  PRICE_MIN,
  PURSE,
  rulesOf,
  ruleText,
  type RuleId,
  cardCount,
  CARDS,
  chance,
  COIN_MAX,
  COIN_PRICE,
  COST,
  GIFTS,
  GIFT_TEXT,
  hasSea,
  HOLD,
  ORDER_LAST,
  ORDER_SIZE,
  cardChance,
  hapChance,
  HAPS,
  RARITY,
  goodsOf,
  GUARD_MIN,
  HAP_EVERY,
  HAP_POOL,
  PALACE_ISLES,
  PALACE_MAX,
  PALACE_POINTS,
  seasonLen,
  isPlain,
  fogOf,
  gridOf,
  makeMap,
  LONG_MIN,
  PLAIN,
  SEND_MAX,
  teamGoal,
  QUEST_POINTS,
  questGoal,
  QUESTS,
  questsOf,
  SAFE,
  themeRules,
  THEMES,
  themesOf,
  themesOn,
  SIZE_IDS,
  SIZES,
  type Build,
  type CardId,
  type Extra,
  type SizeId,
} from "../../server/src/rempah-map";
import { AkbarText, Year } from "./RempahMusim";
import { Modal } from "./Modal";
import { Box, More, Steps } from "./panduan";
import { Die } from "./Die";
import { calm } from "./parts";
import { CardPic, ruleArt, themeArt, Pic, Royal } from "./RempahKabar";
import {
  FogTile,
  GoodIcon,
  hex,
  Koin,
  Pile,
  Pirate,
  Route,
  Tile,
  Token,
  Town,
  Unfog,
} from "./rempahart";
import { LandPic } from "./RempahDarat";
import {
  FEVER_EVERY,
  FEVER_MIN,
  HOARD,
  idleOf,
  SMOKE_EVERY,
  wearOf,
} from "../../server/src/rempah-darat";
import { Fish, SeaPic } from "./RempahLaut";
import {
  FISH,
  FISH_MAX,
  HARPOON,
  HARPOON_COINS,
  HARPOON_MAX,
  KRAKEN_HP,
  KRAKEN_POINTS,
  KRAKEN_ROUND,
  LOOT_GOODS,
  LOOT_ODDS,
} from "../../server/src/rempah-laut";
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
const GOOD = GOODS.map((g) => g.toLowerCase());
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
    [goods, setGoods] = useState([0, 0, 0, 0, 0]),
    [coins, setCoins] = useState(0);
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
        else if (s !== 7) setCoins((c) => Math.min(COIN_MAX, c + 1));
        play(got ? "coin" : s === 7 ? "bad" : "step");
      },
      calm() ? 0 : 650,
    );
  };
  return (
    <div className="rg-play">
      <Draw
        box="0 0 5.2 4.2"
        label="Tiga petak: kayu 8, cengkih 5, dan padi 6. Kampungmu menyentuh ketiganya, kampung lawan cuma menyentuh cengkih"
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
              <b>5!</b> Kamu dan lawan sama-sama dapat 1 cengkih.
            </>
          ) : (
            <>
              <b>{sum}!</b> Kamu dapat 1 {GOOD[hit.good]}.
            </>
          )
        ) : sum === 7 ? (
          <>
            <b>7!</b> Tidak ada panen. Perompak datang.
          </>
        ) : (
          <>
            <b>{sum}.</b> Petakmu tidak panen, jadi kamu dapat 1 koin.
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
            <small>{GOODS[g]}</small>
          </li>
        ))}
        <li className={coins ? "on" : ""}>
          <Koin />
          <b>{coins}</b>
          <small>Koin</small>
        </li>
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
        {SIZE_IDS.map((id) => (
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
        aria-label={`${shop.n} kayu jadi 1 pala`}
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
            ? "Petak berkabut sudah terbuka: pala 9"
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
            <b>Ketemu pala!</b> Kamu langsung dapat 1 pala.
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

const Lit = ({ id, extra }: { id: RuleId; extra: Extra }) =>
  extra.includes(id) ? <em className="rg-lit">Menyala</em> : null;
const Cards = ({
  size,
  more,
  only,
}: {
  size: SizeId;
  more: Extra;
  /** Kartu tambahannya saja */ only?: boolean;
}) => (
  <ul className="rg-cards">
    {(Object.keys(CARDS) as CardId[])
      .filter((c) => cardCount(c, size, more) > 0 && (!only || CARDS[c].more))
      .sort((a, b) => cardChance(b, size, more) - cardChance(a, size, more))
      .map((c) => (
        <li key={c} className={CARDS[c].rarity}>
          <CardPic id={c} />
          <b>{CARDS[c].name}</b>
          <p>{CARDS[c].about}</p>
          <Rare of={CARDS[c].rarity} pct={cardChance(c, size, more)} />
        </li>
      ))}
  </ul>
);
const Free = ({ size }: { size: SizeId }) => (
  <p>
    Di peta {SIZES[size].name}, kartu gratis didapat dari:{" "}
    <b>{GIFTS[size].map((g) => GIFT_TEXT[g].toLowerCase()).join("; ")}</b>.
  </p>
);
const Extras = ({ size, extra }: { size: SizeId; extra: Extra }) => {
  const z = SIZES[size],
    hidden = useMemo(() => fogOf(makeMap(Math.random, size), 4).length, [size]);
  const haps = extra.filter(isHap),
    all = rulesOf(size).filter((id) => groupOf(id) === "kartu");
  const list: {
    id: RuleId;
    /** Semua aturan yang dijelaskan di sini */ rules: RuleId[];
    name: string;
    brief: string;
    body: ReactNode;
  }[] = [
    ...(hasSea(size)
      ? [
          {
            id: "hanyut" as const,
            rules: ["ikan", "hanyut"] as RuleId[],
            name: "Laut",
            brief: "Kolam ikan dan harta hanyut",
            body: (
              <>
                <ul className="rp-kabar-list">
                  <li>
                    <SeaPic id="ikan" />
                    <div>
                      <b>
                        Kolam ikan
                        <Lit id="ikan" extra={extra} />
                      </b>
                      <p>
                        Petak laut yang punya angka dadu. Kalau angkanya keluar,
                        semua yang punya kampung atau jalur di tepinya dapat{" "}
                        {FISH} ikan.
                      </p>
                    </div>
                  </li>
                  <li>
                    <i className="rg-fish">
                      <Fish />
                    </i>
                    <div>
                      <b>Gunanya ikan</b>
                      <p>
                        <b>Dipakai:</b> di giliranmu, 1 ikan bikin satu petakmu
                        langsung panen tanpa menunggu angkanya keluar. Hasilnya
                        cuma buat kamu, sekali tiap giliran.
                      </p>
                      <p>
                        <b>Disimpan:</b> kalau perompak mau merampas barangmu, 1
                        ikan otomatis jadi gantinya. Muat {FISH_MAX} ikan. Ketuk
                        ikan di tanganmu untuk melihat contohnya.
                      </p>
                    </div>
                  </li>
                  <li>
                    <SeaPic id="harta" />
                    <div>
                      <b>
                        Harta hanyut
                        <Lit id="hanyut" extra={extra} />
                      </b>
                      <p>
                        Buat yang duluan membangun jalur laut di tepi petaknya.
                        Isinya kejutan: {LOOT_GOODS} barang acak (
                        {LOOT_ODDS.barang}%), kartu kabar (
                        {100 - LOOT_ODDS.barang - LOOT_ODDS.mutiara}%), atau
                        mutiara senilai 1 poin ({LOOT_ODDS.mutiara}%).
                      </p>
                    </div>
                  </li>
                </ul>
              </>
            ),
          },
        ]
      : []),
    {
      id: "gratis",
      rules: all,
      name: "Kartu tambahan",
      brief: "Kartu baru dan kartu gratis",
      body: (
        <>
          <Free size={size} />
          <p>
            Tiap kartu dinyalakan sendiri di lobby. Yang ada di peta {z.name},
            dengan peluangnya kalau semuanya menyala:
          </p>
          <Cards size={size} more={all} only />
        </>
      ),
    },
    {
      id: "iklim",
      rules: ["iklim"],
      name: "Empat musim",
      brief: "Panen dobel, panen mati, dan Panen Akbar",
      body: (
        <>
          <p>
            Urutannya tetap, tapi musim pertamanya diacak. Tiap musim{" "}
            {seasonLen(size)} putaran, jadi timbun dulu yang sebentar lagi mati.
          </p>
          <Year size={size} />
          <AkbarText size={size} />
          <ul>
            <li>
              <b>Tidak bertabrakan dengan peristiwa.</b> Yang mengatur panen
              (Musim panen, Gagal panen, Hujan berkah, Festival bandar, Serangan
              wereng, Panas terik) digantikan musim. Peristiwa lain datang
              sekali tiap musim, satu putaran sebelum Panen Akbar.
            </li>
            <li>
              Perompak, tikus, dan abu gunung tetap menghentikan petaknya, juga
              waktu Panen Akbar.
            </li>
            <li>
              Petak yang mati tidak bisa dipanen pakai ikan. Petak yang dobel
              hasilnya dobel juga.
            </li>
          </ul>
        </>
      ),
    },
    ...(size === "kerajaan"
      ? [
          {
            id: "keraton" as const,
            rules: ["keraton"] as RuleId[],
            name: "Keraton",
            brief: `Bangunan ketiga, ${PALACE_POINTS} poin`,
            body: (
              <>
                <div className="rg-order">
                  <Pile goods={COST.keraton} />
                  <b>{PALACE_POINTS} poin</b>
                </div>
                <ul>
                  <li>
                    Bandarmu bisa naik jadi keraton kalau kamu sudah tinggal di{" "}
                    {PALACE_ISLES} pulau. Paling banyak {PALACE_MAX} tiap
                    pemain.
                  </li>
                  <li>
                    Perompak tidak bisa masuk ke petak di sekelilingnya. Kalau
                    sedang di sana, dia kabur.
                  </li>
                  <li>Panennya tetap 2, sama seperti bandar.</li>
                </ul>
              </>
            ),
          },
        ]
      : []),
    {
      id: "kabut",
      rules: ["kabut"],
      name: "Kabut",
      brief: "Petak luar baru kelihatan kalau didatangi",
      body: (
        <>
          <Fog />
          <ul>
            <li>
              Di peta {z.name} berempat, {hidden} petak tertutup di awal.
            </li>
            <li>Kampung awal cuma di daerah yang sudah terbuka.</li>
            <li>Perompak tidak bisa masuk kabut.</li>
          </ul>
        </>
      ),
    },
    {
      id: "pesanan",
      rules: ["pesanan"],
      name: "Pesanan raja",
      brief: "Rebutan setor barang untuk 1 poin",
      body: (
        <>
          <div className="rg-order">
            <Royal />
            <Pile
              goods={
                size === "kecil" || size === "sedang"
                  ? [3, 0, 2, 0, 0]
                  : [3, 0, 3, 0, 0]
              }
            />
            <b>+1 poin</b>
          </div>
          <ul>
            <li>
              Satu pesanan untuk semua orang: {ORDER_SIZE[size]} barang dari dua
              jenis.
            </li>
            <li>
              Yang duluan menyetor di gilirannya dapat 1 poin, dan poin itu
              tidak bisa hilang.
            </li>
            <li>
              Pesanan baru datang di awal putaran. Kalau {ORDER_LAST} putaran
              tidak ada yang sanggup, pesanannya diganti.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "gunung",
      rules: ["capek", "gunung", "tikus"],
      name: "Tanah",
      brief: "Petak capek, gunung, dan tikus",
      body: (
        <ul className="rp-kabar-list">
          <li>
            <LandPic id="capek" />
            <div>
              <b>
                Capek dan pulih
                <Lit id="capek" extra={extra} />
              </b>
              <p>
                Petak yang sudah {wearOf(4)} kali panen turun satu tingkat
                {z.seats > 4 &&
                  ` (${wearOf(6)} kali kalau pemainnya lebih dari 4)`}
                . Titik jingga di samping angka menghitungnya. Angka yang{" "}
                {idleOf(4, size)} putaran tidak keluar naik satu tingkat
                {z.seats > 4 &&
                  ` (${idleOf(6, size)} putaran kalau lebih dari 4 pemain)`}
                , paling tinggi satu tingkat di atas angka awalnya.
              </p>
              <p>
                Petak yang baru naik tidak langsung capek: hitungannya baru
                jalan lagi setelah {HOLD} putaran.
              </p>
            </div>
          </li>
          <li>
            <LandPic id="gunung" />
            <div>
              <b>
                Gunung meletus
                <Lit id="gunung" extra={extra} />
              </b>
              <p>
                Tiap {SMOKE_EVERY} putaran ada gunung yang berasap, lalu meletus
                putaran berikutnya. Petaknya dan semua yang di sebelahnya gagal
                panen satu putaran, setelah itu naik satu tingkat.
              </p>
            </div>
          </li>
          <li>
            <LandPic id="tikus" />
            <div>
              <b>
                Hama tikus
                <Lit id="tikus" extra={extra} />
              </b>
              <p>
                Petak yang didatangi tidak panen, dan tikusnya pindah tiap
                putaran.
              </p>
              <p>
                Kalau kampungmu menempel di situ dan kamu memegang lebih dari{" "}
                {HOARD} barang, tiap awal putaran 1 barangmu hilang. Bayar 1
                padi untuk mengusirnya ke petak sebelah. Sekali tiap giliran.
              </p>
            </div>
          </li>
        </ul>
      ),
    },
    {
      id: "harga",
      rules: ["harga", "demam"],
      name: "Pasar",
      brief: "Harga naik turun dan demam rempah",
      body: (
        <ul className="rp-kabar-list">
          <li>
            <LandPic id="harga" />
            <div>
              <b>
                Pasar hidup
                <Lit id="harga" extra={extra} />
              </b>
              <p>
                Tiap barang punya harga {PRICE_MIN} sampai {PRICE_MAX} koin,
                mulai dari {COIN_PRICE}. Beli 1 menaikkan harganya, jual 1
                menurunkannya, dan harganya sama buat semua pemain.
              </p>
              <p>
                Menjual dibayar separuh harga, dibulatkan ke bawah. Di harga{" "}
                {PRICE_MIN} barangnya tidak laku. Barang yang baru dibeli tidak
                bisa dijual di giliran yang sama, begitu juga sebaliknya. Dompet
                muat {PURSE} koin, dan tiap putaran harganya bergeser 1 ke arah{" "}
                {COIN_PRICE}.
              </p>
            </div>
          </li>
          <li>
            <LandPic id="demam" />
            <div>
              <b>
                Demam rempah
                <Lit id="demam" extra={extra} />
              </b>
              <p>
                Tiap {FEVER_EVERY} putaran satu barang jadi rebutan. Yang paling
                banyak menjualnya ke pasar dapat 1 poin, minimal {FEVER_MIN}{" "}
                barang. Kalau seri, tidak ada yang dapat.
              </p>
            </div>
          </li>
        </ul>
      ),
    },
    {
      id: "putar",
      rules: HAP_POOL[size],
      name: "Peristiwa",
      brief: `Kejadian baru tiap ${HAP_EVERY} putaran`,
      body: (
        <>
          <p>
            Berlaku untuk semua orang selama satu putaran penuh, dan diumumkan
            satu putaran sebelumnya. <b>Angka petak juga bisa bergeser</b>: yang
            merah bisa jadi hitam, dan sebaliknya. Cuma yang dinyalakan host
            yang muncul.
          </p>
          <p>
            <b>Perubahannya tidak saling menghapus.</b> Petak yang baru naik
            tidak bisa diturunkan peristiwa lain selama {HOLD} putaran, begitu
            juga sebaliknya. Yang dipilih pemain sendiri, seperti pupuk, rotasi,
            musyawarah, dan lelang, tetap selalu jadi. Peristiwa yang sama baru
            bisa muncul lagi setelah separuh yang menyala lewat.
          </p>
          <ul className="rp-kabar-list">
            {HAP_POOL[size].map((id) => {
              return (
                <li key={id}>
                  <Pic hap={id} />
                  <div>
                    <b>
                      {ruleText(id).name}{" "}
                      <Rare
                        of={HAPS[id].rarity}
                        pct={hapChance(
                          id,
                          haps.includes(id) ? haps : HAP_POOL[size],
                        )}
                      />
                      <Lit id={id} extra={extra} />
                    </b>
                    <p>{ruleText(id).about}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ),
    },
    {
      id: "misi",
      rules: ["misi"],
      name: "Misi rahasia",
      brief: `Tugas pribadi senilai ${QUEST_POINTS} poin`,
      body: (
        <>
          <p>
            Tiap pemain dapat satu misi yang berbeda di awal. Lawan baru tahu
            misimu setelah tuntas, dan poinnya tidak bisa hilang.
          </p>
          <ul className="rp-kabar-list">
            {questsOf(size).map((id) => (
              <li key={id}>
                <Pic quest={id} />
                <div>
                  <b>{QUESTS[id].name}</b>
                  <p>{QUESTS[id].about(questGoal(id, size))}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: "tim",
      rules: ["tim"],
      name: "Main tim",
      brief: "2 lawan 2 atau 3 lawan 3, poin digabung",
      body: (
        <ul>
          <li>
            Target satu tim di peta {z.name}: {teamGoal(z.goals[0], 2)} poin
            untuk 2 lawan 2
            {z.seats > 4 && `, ${teamGoal(z.goals[0], 3)} poin untuk 3 lawan 3`}
            . Menangnya di giliran salah satu anggota.
          </li>
          <li>Teman setim duduk selang-seling dengan lawan.</li>
          <li>
            Sekali tiap giliran boleh mengirim sampai {SEND_MAX} barang ke
            teman, gratis. Tekan <b>Tukar</b>, lalu <b>Kirim ke teman</b>.
          </li>
          <li>
            Kalian saling melihat isi tangan, kartu, dan misi lewat <b>Timmu</b>{" "}
            di atas papan.
          </li>
          <li>
            Perompak dan Upeti tidak merampas teman, dan kampung teman tidak
            memutus jalurmu.
          </li>
        </ul>
      ),
    },
  ];
  const themes = themesOn(size, extra);
  return (
    <div className="rg-extras">
      <details>
        <summary>
          <i style={{ background: themeArt("gunung").tint }}>
            <Pin>{themeArt("gunung").art}</Pin>
          </i>
          <span>
            <b>Tema</b>
            <small>Gabungan aturan siap pakai</small>
          </span>
          {themes.length > 0 && (
            <em>
              {themes.length > 1 ? `${themes.length} menyala` : "Menyala"}
            </em>
          )}
        </summary>
        <div>
          <p>
            Host memilihnya di lobby. Beberapa tema boleh digabung, dan isinya
            tetap bisa diubah satu-satu. Laut di mejanya ikut berganti warna.
          </p>
          <ul className="rp-kabar-list">
            {themesOf(size).map((id) => (
              <li key={id}>
                <svg className="rp-pic" viewBox="0 -3 48 54" aria-hidden="true">
                  {themeArt(id).art}
                </svg>
                <div>
                  <b>
                    {THEMES[id].name}
                    {themes.includes(id) && <em className="rg-lit">Menyala</em>}
                  </b>
                  <p>{THEMES[id].about}</p>
                  <p>
                    <b>Isinya:</b>{" "}
                    {themeRules(id, size)
                      .map((r) => ruleText(r).name)
                      .join(", ")}
                    .
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </details>
      {[...list]
        .map((x) => ({
          ...x,
          n: x.rules.filter((id) => extra.includes(id)).length,
          look: ruleArt(x.id),
        }))
        .sort((a, b) => Number(b.n > 0) - Number(a.n > 0))
        .map((x) => (
          <details key={x.id}>
            <summary>
              <i style={{ background: x.look.tint }}>
                <Pin>{x.look.art}</Pin>
              </i>
              <span>
                <b>{x.name}</b>
                <small>{x.brief}</small>
              </span>
              {x.n > 0 && (
                <em>{x.rules.length > 1 ? `${x.n} menyala` : "Menyala"}</em>
              )}
            </summary>
            <div>{x.body}</div>
          </details>
        ))}
    </div>
  );
};

const Points = ({ size, extra }: { size: SizeId; extra: Extra }) => {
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
    ...(extra.includes("keraton")
      ? [
          [
            <Pin>{ruleArt("keraton").art}</Pin>,
            PALACE_POINTS,
            "Keraton",
            "Menggantikan bandar, setelah tinggal di 2 pulau",
          ] as [ReactNode, number, string, string],
        ]
      : []),
    ...(extra.includes("pesanan")
      ? [
          [<Royal />, 1, "Pesanan raja", "Tiap pesanan yang kamu setor"] as [
            ReactNode,
            number,
            string,
            string,
          ],
        ]
      : []),
    ...(extra.includes("demam")
      ? [
          [
            <LandPic id="demam" />,
            1,
            "Demam rempah",
            "Paling banyak menjual barang yang demam",
          ] as [ReactNode, number, string, string],
        ]
      : []),
    ...(extra.includes("hanyut")
      ? [
          [
            <SeaPic id="harta" />,
            1,
            "Mutiara",
            "Kalau beruntung dari harta hanyut",
          ] as [ReactNode, number, string, string],
        ]
      : []),
    ...(extra.includes("gurita")
      ? [
          [
            <SeaPic id="gurita" />,
            KRAKEN_POINTS,
            "Gurita raksasa",
            "Untuk tombakan terakhirnya",
          ] as [ReactNode, number, string, string],
        ]
      : []),
    ...(extra.includes("misi")
      ? [
          [
            <Pin>{ruleArt("misi").art}</Pin>,
            QUEST_POINTS,
            "Misi rahasia",
            "Kalau tuntas",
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
  body: (goal: number, size: SizeId, extra: Extra) => ReactNode;
}[] = [
  {
    id: "dasar",
    name: "Dasar",
    line: "Panen, dagang, bangun",
    art: <Pin>{DICE}</Pin>,
    body: (goal, _, extra) => (
      <>
        <div className="rg-goal">
          <Home big />
          <div>
            <span>Yang duluan sampai</span>
            <strong>{goal} poin</strong>
            <span>
              {extra.includes("tim")
                ? "satu tim digabung, menang"
                : "di gilirannya sendiri, menang"}
            </span>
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
        <Box title="Koin, buat yang lagi apes" tint="sun">
          <div className="rg-swap">
            <span>
              {Array.from({ length: COIN_PRICE }, (_, i) => (
                <i key={i} style={{ "--i": i } as CSSProperties}>
                  <Koin />
                </i>
              ))}
            </span>
            <b>jadi</b>
            <span>
              <i className="any">?</i>
            </span>
          </div>
          <p>
            Tidak panen? Dapat 1 koin. {COIN_PRICE} koin bisa dibelikan 1 barang
            apa saja.
          </p>
          <More>
            <li>Angka 7 tidak memberi koin.</li>
            <li>Paling banyak menyimpan {COIN_MAX} koin.</li>
          </More>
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
            <b>Besar dan Kerajaan:</b> kepulauan. Jalur bisa menyeberang laut,
            dan kampung pertamamu di pulau baru dapat bonus 1 poin.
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
          <p>
            Kampung yang naik jadi bandar mengembalikan jatah kampungnya. Target
            poin yang lebih tinggi menambah jatahnya.
          </p>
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
    body: (_, size, extra) => (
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
          <Points size={size} extra={extra} />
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
    body: (_, size, extra) => (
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
          {extra.includes("gratis") && <Free size={size} />}
        </Box>
        <Cards size={size} more={extra} />
      </>
    ),
  },
  {
    id: "tambahan",
    name: "Ekstra",
    line: "Bumbu opsional",
    art: <Pin>{ruleArt("misi").art}</Pin>,
    body: (_, size, extra) => (
      <>
        <p>
          {isPlain(extra) ? (
            <>
              Meja ini pakai <b>mode normal</b>, jadi semuanya mati. Host bisa
              menyalakannya di lobby.
            </>
          ) : (
            "Yang menyala di meja ini ada di atas. Ketuk untuk membukanya."
          )}
        </p>
        <Extras size={size} extra={extra} />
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
                "Kayu, garam, padi dulu",
                "Cengkih dan pala baru terasa saat membangun bandar.",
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
  extra = PLAIN,
  onClose,
  alert = "",
}: {
  goal: number;
  size: SizeId;
  extra?: Extra;
  onClose: () => void;
  alert?: string;
}) {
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
        {tab.body(goal, size, extra)}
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
