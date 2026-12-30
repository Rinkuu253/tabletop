// Bagian panduan Jagat Rempah yang bisa dicoba: giliran pertama, musim, wilayah, dan harga. Juga bab "Untukmu", yang isinya mengikuti keadaan meja
import { HamaPic } from "./hama";
import { useRef, useState, type ReactNode } from "react";
import {
  DIG,
  evenOut,
  FODDER,
  JAGAT_KERATON,
  JOBS,
  WARES,
  type Rise,
  inflationAt,
  nextInflation,
} from "../../server/src/jagat-data";
import {
  KUTUB,
  GURUN,
  GUNUNG,
  OASE,
  RIMBA,
} from "../../server/src/jagat-lingkungan";
import { SHIP } from "../../server/src/jagat-kapal";
import {
  coinsOf,
  fairness,
  marketCost,
  swapOf,
} from "../../server/src/jagat-pasar";
import { bedaHarga } from "./JagatPasar";
import { MUSIM, musimOf, swing } from "../../server/src/jagat-musim";
import { MISSIONS } from "../../server/src/jagat-armada";
import type { RempahView } from "../../server/src/protocol";
import {
  CENGKIH,
  chance,
  gridOf,
  JAGAT_COST as COST,
  ORE,
  PALA,
  safeOf,
  SEASON_IDS,
  type SeasonId,
} from "../../server/src/rempah-map";
import { DERET, barang, goodName, kata, rasa } from "./rasa";
import { gambar, type Bangunan } from "./JagatBangun";
import { Die } from "./Die";
import { Keliling } from "./RempahKeliling";
import { FleetArt } from "./JagatArmada";
import { CityTile } from "./JagatDagang";
import { LANDS, RIVER, WildTile } from "./JagatLahan";
import { Ic, Pick } from "./panduan";
import { GoodIcon, hex, Pile, Route, Tile, Town } from "./rempahart";
import { SeasonPic } from "./RempahMusim";
import { play } from "./sound";
import { calm } from "./parts";
import "./rempah.css";

const H = Math.sqrt(3) / 2;
const low = (g: number) => goodName(g).toLowerCase();

// ---------- giliran pertama ----------

const LAND = [
  { x: 1.3, y: 1.3, good: 0, num: 8 },
  { x: 1.3 + H * 2, y: 1.3, good: 5, num: 6 },
  { x: 1.3 + H * 4, y: 1.3, good: 2, num: 9 },
  { x: 1.3 + H, y: 2.8, good: 6, num: 5 },
  { x: 1.3 + H * 3, y: 2.8, good: 1, num: 4 },
];
const HOME = { x: 1.3 + H, y: 1.8 },
  MID = { x: 1.3 + H * 2, y: 2.3 },
  NEXT = { x: 1.3 + H * 3, y: 1.8 };
const THROWS: [number, number][] = [
  [5, 3],
  [2, 4],
  [4, 1],
];
/** Satu giliran kecil yang dimainkan sendiri: lempar sampai cukup, buat jalur, dirikan kampung, lalu selesai */
export function Giliran() {
  const [step, setStep] = useState(0),
    [rolling, setRolling] = useState(false),
    [goods, setGoods] = useState([1, 0, 1, 0, 0, 0, 0]),
    timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dice = THROWS[Math.min(step, 3) - 1] ?? null,
    got =
      step > 0 && step <= 3 && !rolling
        ? LAND.find((t) => t.num === dice![0] + dice![1])
        : undefined,
    roads = step > 3 ? (step > 4 ? 2 : 1) : 0;
  const roll = () => {
    const d = THROWS[step],
      good = LAND.find((t) => t.num === d[0] + d[1])!.good;
    setStep(step + 1);
    setRolling(true);
    play("dice");
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        setRolling(false);
        setGoods((g) => g.map((n, i) => n + Number(i === good)));
        play("coin");
      },
      calm() ? 0 : 600,
    );
  };
  const pay = (cost: number[]) => {
    setGoods((g) => g.map((n, i) => n - cost[i]));
    setStep(step + 1);
    play("step");
  };
  const again = () => {
    setStep(0);
    setGoods([1, 0, 1, 0, 0, 0, 0]);
    play("flip");
  };
  const acts: [string, () => void][] = [
    ["Lempar dadu", roll],
    ["Putaran berikutnya: lempar lagi", roll],
    ["Sekali lagi", roll],
    ["Bangun jalur", () => pay(COST.jalur)],
    [
      "Ruas berikutnya",
      () => {
        setGoods([2, 0, 1, 0, 0, 0, 1]);
        setStep(5);
        play("step");
      },
    ],
    ["Bangun kampung", () => pay(COST.kampung)],
    ["Ulangi", again],
  ];
  const says: ReactNode[] = [
    <>
      Ini kampungmu. Dia menyentuh tiga petak: <b>kayu 8, batu 6, domba 5</b>.
      Lempar dadunya.
    </>,
    <>
      <b>8!</b> Petak kayu panen, kamu dapat 1 kayu. Petak panen kalau angkanya
      sama dengan jumlah dadu, siapa pun yang melempar.
    </>,
    <>
      <b>6!</b> Kamu dapat 1 batu. Titik kecil di bawah angka menunjukkan
      seberapa sering keluar. Yang merah paling sering.
    </>,
    <>
      <b>5!</b> Sekarang ada domba. Jalur butuh 1 kayu dan 1 batu, dan kamu
      punya keduanya.
    </>,
    <>
      Jalurmu mengikuti sisi petak. Kampung baru harus berjarak <b>dua ruas</b>{" "}
      dari kampung lain.
    </>,
    <>
      Beberapa putaran kemudian jalurmu sampai di titik kosong. Kampung butuh 2
      kayu, 1 padi, dan 1 domba.
    </>,
    <>
      <b>Kampung kedua, 1 poin!</b> Sekarang padi dan garam juga bisa kamu
      panen. Ulangi pola ini, lalu naikkan jadi bandar dan mulai berdagang.
    </>,
  ];
  return (
    <div className="rg-play jg-coba">
      <svg
        className="rg-board"
        viewBox="0 0 6.1 4.1"
        role="img"
        aria-label={kata(
          "Lima petak dengan kampungmu di antara kayu 8, batu 6, dan domba 5",
        )}
      >
        <g className="rp-shoal">
          {LAND.map((t) => (
            <polygon key={t.num} points={hex(t.x, t.y, 1.16)} />
          ))}
        </g>
        <g className="rp-sand">
          {LAND.map((t) => (
            <polygon key={t.num} points={hex(t.x, t.y, 1.02)} />
          ))}
        </g>
        {LAND.map((t) => (
          <Tile key={t.num} {...t} />
        ))}
        {got && (
          <g key={step} className="rg-hit">
            <polygon points={hex(got.x, got.y, 0.93)} />
          </g>
        )}
        {roads > 0 && <Route a={HOME} b={MID} seat={0} sea={false} fresh />}
        {roads > 1 && <Route a={MID} b={NEXT} seat={0} sea={false} fresh />}
        <Town x={HOME.x} y={HOME.y} seat={0} />
        {step === 5 && (
          <circle className="jg-sini" cx={NEXT.x} cy={NEXT.y} r=".2" />
        )}
        {step > 5 && <Town x={NEXT.x} y={NEXT.y} seat={0} fresh />}
      </svg>
      <p className="rg-say" aria-live="polite">
        {rolling ? "Dadunya berputar..." : rasa(says[step])}
      </p>
      <div className="rg-row">
        <span className="dice">
          {(dice ?? [6, 2]).map((d, i) => (
            <Die key={i} n={d} rolling={rolling} />
          ))}
        </span>
        <button
          type="button"
          className="btn primary"
          disabled={rolling}
          onClick={acts[step][1]}
        >
          {acts[step][0]}
        </button>
      </div>
      <ul className="rg-hand">
        {DERET.map((g) => (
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

// ---------- musim, wilayah, harga ----------

/** Pilih musim dan bangunannya, lihat panen tiap barang */
export function MusimCoba({ start = "semi" }: { start?: SeasonId }) {
  const [id, setId] = useState(start),
    [big, setBig] = useState(false),
    x = MUSIM[id],
    n = (g: number) =>
      x.up.includes(g) ? 2 : x.down.includes(g) ? 1 : big ? 2 : 1;
  return (
    <div className="rg-play jg-coba">
      <div className="rg-seg" role="group" aria-label="Musim">
        {SEASON_IDS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === id}
            onClick={() => {
              setId(s);
              play("flip");
            }}
          >
            {MUSIM[s].name}
          </button>
        ))}
      </div>
      <div className="rg-seg" role="group" aria-label="Bangunan">
        {["Kampung", "Bandar"].map((s, i) => (
          <button
            key={s}
            type="button"
            aria-pressed={big === (i === 1)}
            onClick={() => {
              setBig(i === 1);
              play("card");
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="jg-panen" key={`${id}${big}`}>
        <svg viewBox="-.6 -.8 1.2 1.3" aria-hidden="true">
          <Town x={0} y={0} seat={0} big={big} />
        </svg>
        <SeasonPic id={id} />
      </div>
      <ul className="rg-hand">
        {DERET.map((g) => (
          <li
            key={g}
            className={
              x.up.includes(g) ? "on naik" : x.down.includes(g) ? "turun" : "on"
            }
          >
            <GoodIcon g={g} />
            <b>{n(g)}</b>
            <small>{goodName(g)}</small>
          </li>
        ))}
      </ul>
      <p className="rg-say" aria-live="polite">
        {big ? (
          <>
            Bandar biasanya panen 2. Musim ini{" "}
            <b>{x.down.map(low).join(" dan ")}</b> cuma 1.
          </>
        ) : (
          <>
            Kampung biasanya panen 1. Musim ini{" "}
            <b>{x.up.map(low).join(" dan ")}</b> jadi 2, sebanyak bandar.
          </>
        )}{" "}
        {x.note && kata(x.note)} <b>{x.land}:</b> {kata(x.perk)}
      </p>
    </div>
  );
}

const easyIn = (land: string) => {
  const s = SEASON_IDS.find((k) => MUSIM[k].land === land);
  return (
    s && (
      <>
        <br />
        <b>Musim {MUSIM[s].name.toLowerCase()}:</b> {kata(MUSIM[s].perk)}
      </>
    )
  );
};
/** Pilih wilayah, lihat untung dan ruginya */
export const WilayahCoba = ({
  facts,
  still = false,
}: {
  /** Wilayah yang ada di peta ini */ facts: Partial<Record<number, string>>;
  still?: boolean;
}) => (
  <Pick
    label="Wilayah"
    items={[
      ...[GUNUNG, RIMBA, GURUN, OASE, KUTUB]
        .filter((k) => facts[k])
        .map((k) => {
          const l = LANDS.find((x) => x.kind === k)!;
          return {
            name: l.name,
            art: (
              <svg viewBox="-1 -1 2 2" aria-hidden="true">
                <WildTile x={0} y={0} kind={k} />
              </svg>
            ),
            say: (
              <>
                {facts[k]}
                <br />
                <b>Untung:</b> {kata(l.good)}
                <br />
                <b>Rugi:</b> {kata(l.bad)}
                {!still && easyIn(l.name)}
              </>
            ),
          };
        }),
      ...(!facts[-1]
        ? []
        : [
            {
              name: RIVER.name,
              art: (
                <svg viewBox="-1.2 -1.2 2.4 2.4" aria-hidden="true">
                  <Tile x={0} y={0} good={2} num={9} bare />
                  <g className="jg-river">
                    <path className="bank" d="M-.87-.5L0-1 .87-.5V.5" />
                    <path d="M-.87-.5L0-1 .87-.5V.5" />
                    <path className="foam" d="M-.87-.5L0-1 .87-.5V.5" />
                  </g>
                </svg>
              ),
              say: (
                <>
                  {facts[-1]}
                  <br />
                  <b>Untung:</b> {kata(RIVER.good)}
                  <br />
                  <b>Rugi:</b> {kata(RIVER.bad)}
                  {!still && easyIn("Sungai")}
                </>
              ),
            },
          ]),
    ]}
  />
);

/** Geser putaran dan banyaknya bangunan, lihat harga kampungnya */
export function HargaCoba({
  round = 1,
  rises,
  max,
}: {
  round?: number;
  /** Jadwal harga naik untuk target poin ini */ rises: Rise[];
  /** Tambahan atau potongan paling banyak di peta ini */ max?: number;
}) {
  const last = rises.at(-1)!.from + 4,
    [n, setN] = useState(Math.min(last, Math.max(1, round))),
    [homes, setHomes] = useState(6),
    base = COST.kampung.reduce((a, x) => a + x, 0);
  const rise = inflationAt(n, rises),
    tilt = evenOut([homes, 6, 6, 6], 0, max),
    add = Math.max(0, rise + tilt),
    next = nextInflation(n, rises);
  return (
    <div className="rg-play jg-coba">
      <label className="rg-range">
        <span>Putaran {n}</span>
        <input
          type="range"
          min={1}
          max={last}
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
        />
      </label>
      <label className="rg-range">
        <span>Bangunanmu {homes}, lawan masing-masing 6</span>
        <input
          type="range"
          min={1}
          max={14}
          value={homes}
          onChange={(e) => setHomes(Number(e.target.value))}
        />
      </label>
      <div className="jg-harga">
        <Pile goods={COST.kampung} />
        {add > 0 && <b>+{add} barang apa saja</b>}
      </div>
      <p className="rg-say" aria-live="polite">
        Kampung sekarang <b>{base + add} barang</b>.{" "}
        {tilt > 0
          ? "Bangunanmu jauh di atas rata-rata, jadi lebih mahal."
          : tilt < 0 && rise
            ? "Bangunanmu di bawah rata-rata, jadi tambahannya lebih kecil."
            : rise
              ? "Tambahannya dari kenaikan harga."
              : "Masih harga biasa."}{" "}
        {next && `Naik lagi di putaran ${next.from}.`}
      </p>
    </div>
  );
}

const PASOK = [
  { name: "Langka", q: 0.35 },
  { name: "Wajar", q: 1 },
  { name: "Melimpah", q: 1.9 },
];
/** Atur langka atau melimpahnya bahan bandar dan panenmu sendiri, lalu lihat harga dan tukarannya berubah */
export function PasarCoba() {
  const bahan = DERET.filter((g) => COST.bandar[g]),
    [pick, setPick] = useState<Record<number, number>>(() =>
      Object.fromEntries(
        bahan.map((g, i) => [g, i === 0 ? 2 : i === 1 ? 1 : 0]),
      ),
    ),
    [panen, setPanen] = useState(0);
  const supply = COST.bandar.map((_, g) => PASOK[pick[g] ?? 1].q),
    tilt = fairness(panen),
    now = marketCost(COST.bandar, supply, tilt),
    koin = coinsOf(supply),
    beda = bedaHarga(now, COST.bandar),
    mahal = bahan.reduce((a, g) => (koin[g] > koin[a] ? g : a)),
    murah = bahan.reduce((a, g) => (koin[g] < koin[a] ? g : a));
  return (
    <div className="rg-play jg-coba">
      {bahan.map((g) => (
        <div key={g} className="jp-pilih" role="group" aria-label={goodName(g)}>
          <GoodIcon g={g} />
          <b>{goodName(g)}</b>
          {PASOK.map((x, i) => (
            <button
              key={x.name}
              type="button"
              aria-pressed={pick[g] === i}
              onClick={() => setPick({ ...pick, [g]: i })}
            >
              {x.name}
            </button>
          ))}
        </div>
      ))}
      <label className="rg-range">
        <span>
          Panenmu{" "}
          {panen
            ? `${Math.abs(panen)}% di ${panen > 0 ? "atas" : "bawah"} rata-rata`
            : "sama dengan rata-rata"}
        </span>
        <input
          type="range"
          min={-60}
          max={60}
          step={10}
          value={panen}
          onChange={(e) => setPanen(Number(e.target.value))}
        />
      </label>
      <div className="jg-harga">
        <Pile goods={now} />
      </div>
      <p className="rg-say" aria-live="polite">
        Bandar untukmu <b>{beda || "harga biasa"}</b>.{" "}
        {tilt > 0
          ? "Panenmu banyak, jadi bayar lebih."
          : tilt < 0
            ? "Panenmu sedikit, jadi dapat potongan dan bantuan barang selama poinmu tidak unggul."
            : ""}{" "}
        {mahal !== murah &&
          `Beli ${low(mahal)} ${koin[mahal]} koin, ${low(murah)} ${koin[murah]} koin. Di pasar, ${swapOf(4, koin, murah, mahal)} ${low(murah)} jadi 1 ${low(mahal)}.`}
      </p>
    </div>
  );
}

// ---------- memilih tempat di papan ----------

/** Papan mini: mainkan tombol panahnya, dan lihat tempat mana yang sedang dipilih */
export function SorotCoba() {
  const cells = Array.from({ length: 15 }, (_, i) => ({
      x: 1 + (i % 5) * 1.732 + (Math.floor(i / 5) % 2 ? 0.866 : 0),
      y: 1.05 + Math.floor(i / 5) * 1.5,
    })),
    open = [1, 4, 7, 11],
    [on, setOn] = useState(false),
    [n, setN] = useState(-1);
  return (
    <div className="rg-play jg-coba">
      <div className="jg-sorot">
        <svg viewBox="0 -.05 9.8 5.2" role="img" aria-label="Papan contoh">
          {cells.map((c, i) => (
            <polygon
              key={i}
              points={hex(c.x, c.y, 0.95)}
              className={open.includes(i) ? "tambang" : ""}
              onClick={() => on && open.includes(i) && setN(open.indexOf(i))}
            />
          ))}
          {on && (
            <g className="rp-redup">
              {cells.map(
                (c, i) =>
                  !open.includes(i) && (
                    <polygon
                      key={i}
                      className="tirai"
                      points={hex(c.x, c.y, 1)}
                    />
                  ),
              )}
              {open.map((i, k) => (
                <g key={i} className={k === n ? "on" : ""}>
                  <polygon
                    className="tepi"
                    points={hex(cells[i].x, cells[i].y, 0.9)}
                  />
                  <polygon
                    className="garis"
                    points={hex(cells[i].x, cells[i].y, 0.9)}
                  />
                </g>
              ))}
            </g>
          )}
        </svg>
        {on && <Keliling nama="Galian" n={n} dari={open.length} onGo={setN} />}
      </div>
      <button
        type="button"
        className="btn"
        aria-pressed={on}
        onClick={() => {
          setOn(!on);
          setN(-1);
        }}
      >
        {on ? "Batal" : "Buka galian"}
      </button>
      <p className="rg-say" aria-live="polite">
        {!on
          ? "Ada 4 tambang di papan ini, tapi susah dicari. Tekan Buka galian."
          : n < 0
            ? "Yang menyala bisa dipilih. Tekan panahnya, atau langsung ketuk petaknya."
            : "Yang bertepi putih sedang dipilih. Di papan asli, papannya ikut mendekat ke situ, dan tombol biru di panel untuk memastikan."}
      </p>
    </div>
  );
}

// ---------- kegunaan tiap barang ----------

/** Semua yang memakan barang itu, dibaca dari daftar harganya supaya tidak pernah ketinggalan */
const guna = (g: number, laut: boolean) => {
  const di = (list: [string, number[]][]) =>
      list.flatMap(([name, cost]) => (cost[g] ? [`${name} (${cost[g]})`] : [])),
    wares = WARES.filter((w) => w.cost[g] > 0);
  return {
    bangun: di([
      ["Jalur", COST.jalur],
      ["Kampung", COST.kampung],
      ["Bandar", COST.bandar],
      ["Keraton", JAGAT_KERATON.cost],
      ["Bengkel", JOBS.bengkel.cost],
      ["Benteng", JOBS.benteng.cost],
      ["Buka galian", DIG],
      ...(laut ? ([["Kapal", SHIP]] as [string, number[]][]) : []),
    ]),
    lain: di([
      ["Kartu kabar", COST.kartu],
      ["Menjinakkan sapi", FODDER],
    ]),
    wares,
  };
};
/** Pilih barang, lihat dipakai untuk apa saja */
export function GunaCoba({ laut }: { laut: boolean }) {
  return (
    <Pick
      label="Barang"
      items={DERET.map((g) => {
        const x = guna(g, laut);
        return {
          name: goodName(g),
          art: (
            <span className="jg-guna">
              <GoodIcon g={g} />
            </span>
          ),
          say: (
            <>
              {x.bangun.length > 0 ? (
                <>
                  <b>Membangun:</b> {x.bangun.join(", ")}.{" "}
                </>
              ) : (
                <>
                  <b>Tidak dipakai membangun</b>, gunanya untuk dagang.{" "}
                </>
              )}
              {x.lain.length > 0 && (
                <>
                  <b>Lainnya:</b> {x.lain.join(", ")}.{" "}
                </>
              )}
              {x.wares.length > 0 && (
                <>
                  <b>Bahan barang jadi:</b>{" "}
                  {x.wares
                    .map(
                      (w) =>
                        `${kata(w.name)}, laku sekitar ${w.price} koin${w.jewel ? " dan dobel waktu bazaar" : ""}`,
                    )
                    .join("; ")}
                  .{" "}
                </>
              )}
              {(g === CENGKIH || g === PALA) &&
                "Dijual mentah lewat karavan pun lebih mahal 1 koin dari barang lain."}
            </>
          ),
        };
      })}
    />
  );
}

// ---------- panel barang dan bangunan ----------

const PUNYA = [3, 1, 2, 2, 1, 0, 3, 1, 0, 0, 0],
  CONTOH: { id: Bangunan; name: string; cost: number[]; worth: string }[] = [
    {
      id: "jalur",
      name: "Jalur",
      cost: COST.jalur,
      worth: "membuka tempat baru",
    },
    { id: "kampung", name: "Kampung", cost: COST.kampung, worth: "+1 poin" },
    { id: "bandar", name: "Bandar", cost: COST.bandar, worth: "jadi 2 poin" },
    {
      id: "keraton",
      name: "Keraton",
      cost: [...JAGAT_KERATON.cost, ...JAGAT_KERATON.metal],
      worth: `jadi ${JAGAT_KERATON.points} poin`,
    },
    {
      id: "galian",
      name: "Galian",
      cost: DIG,
      worth: "tambangnya mulai panen",
    },
  ];
/** Panel kanan dalam bentuk kecil: tekan bangunan, bahannya menyala di deretan barang */
export function PanelCoba() {
  const [id, setId] = useState<Bangunan | null>(null),
    on = CONTOH.find((x) => x.id === id),
    lack = (cost: number[]) =>
      cost.reduce((a, n, g) => a + Math.max(0, n - PUNYA[g]), 0);
  return (
    <div className="rg-play jg-coba">
      <div className="jg-gudang jg-panelcoba">
        <div className="rp-hand two-rows">
          {[...DERET, ...[0, 1, 2, 3].map((m) => ORE + m)].map((g) => {
            const need = on?.cost[g] ?? 0;
            return (
              <span key={g}>
                <GoodIcon g={g} />
                <b
                  className={
                    !on
                      ? ""
                      : !need
                        ? "lain"
                        : PUNYA[g] < need
                          ? "kurang"
                          : "cukup"
                  }
                >
                  {PUNYA[g]}
                  {need > 0 && <small>/{need}</small>}
                </b>
              </span>
            );
          })}
        </div>
        <section className="jg-bangun" aria-label="Contoh bangunan">
          <div>
            {CONTOH.map((x) => {
              const n = lack(x.cost);
              return (
                <button
                  key={x.id}
                  type="button"
                  className={`${n ? "belum" : "ok"}${x.id === id ? " sorot" : ""}`}
                  aria-pressed={x.id === id}
                  onClick={() => {
                    setId(x.id === id ? null : x.id);
                    play("step");
                  }}
                >
                  <i aria-hidden="true">{gambar(x.id, 0)}</i>
                  <span>{x.name}</span>
                  {n > 0 && <em aria-hidden="true">-{n}</em>}
                </button>
              );
            })}
          </div>
        </section>
      </div>
      <p className="rg-say" aria-live="polite">
        {!on ? (
          "Tekan salah satu bangunan."
        ) : lack(on.cost) ? (
          <>
            <b>{on.name}</b> masih kurang {lack(on.cost)} barang, yaitu yang
            menyala <b>merah</b>. Yang hijau sudah cukup.
          </>
        ) : (
          <>
            Bahan <b>{on.name}</b> cukup, semuanya hijau ({on.worth}). Di meja,
            tekan ikonnya sekali lalu pilih tempatnya di papan.
          </>
        )}
      </p>
    </div>
  );
}

// ---------- untukmu sekarang ----------

interface Tip {
  art: ReactNode;
  title: string;
  text: string;
  go: string;
  more: string;
  hot?: boolean;
}
/** Saran menurut keadaan meja, yang paling mendesak di atas */
function tipsFor(game: RempahView, you: string): Tip[] {
  const j = game.jagat!,
    me = game.players.findIndex((p) => p.id === you),
    mine = game.turn === you,
    { verts } = gridOf(game.map.size),
    out: Tip[] = [];
  if (me < 0) return out;
  const town = (big = false) => (
      <svg viewBox="-.6 -.8 1.2 1.3" aria-hidden="true">
        <Town x={0} y={0} seat={0} big={big} />
      </svg>
    ),
    own = game.towns.filter((t) => t.p === you),
    cells = [...new Set(own.flatMap((t) => verts[t.v].cells))].filter(
      (c) => game.map.good[c] >= 0,
    );
  if (game.phase === "town" || game.phase === "route") {
    out.push({
      art: town(),
      title: mine
        ? game.phase === "town"
          ? "Taruh kampungmu sekarang"
          : "Taruh jalur di sebelahnya"
        : "Semua sedang memilih tempat awal",
      text: "Cari titik yang menyentuh tiga barang berbeda dengan angka merah atau yang titiknya banyak. Usahakan ada kayu, batu, padi, dan domba.",
      go: "mulai",
      more: "Coba giliran pertama",
      hot: mine,
    });
    return out;
  }
  if (game.phase === "rest")
    out.push({
      art: <Ic n="clock" />,
      title: "Sedang istirahat antar babak",
      text: "Tidak ada batas waktu. Baca dulu, lalu tekan Aku siap.",
      go: "dasar",
      more: "Tentang babak",
    });
  else if (game.phase === "discard" && game.players[me].owes)
    out.push({
      art: <Ic n="trash" />,
      title: `Buang ${game.players[me].owes} barang`,
      text: "Angka 7 keluar. Lepas dulu barang yang paling banyak kamu punya.",
      go: "rampok",
      more: "Tentang angka 7",
      hot: true,
    });
  else if (mine && game.phase === "roll")
    out.push({
      art: <Ic n="dice" />,
      title: "Giliranmu: lempar dadu",
      text: "Petak yang angkanya keluar langsung panen untuk semua yang tinggal di sana.",
      go: "mulai",
      more: "Coba dulu di sini",
      hot: true,
    });
  else if (mine && game.phase === "pirate")
    out.push({
      art: <Ic n="attack" />,
      title: "Pindahkan perompak",
      text: "Pilih petak yang ramai dihuni lawan. Petak itu tidak panen selama dia di sana.",
      go: "rampok",
      more: "Tentang perompak",
      hot: true,
    });
  else if (mine && game.phase === "main") {
    const can = [
      ...(j.why.keraton ? [] : ["keraton"]),
      ...(j.why.bandar ? [] : ["bandar"]),
      ...(j.why.kampung ? [] : ["kampung"]),
      ...(j.why.bengkel ? [] : ["bengkel"]),
      ...(j.why.galian ? [] : ["galian"]),
      ...(game.can.jalur ? ["jalur"] : []),
    ];
    out.push(
      can.length
        ? {
            art: town(can[0] === "bandar"),
            title: `Kamu bisa membangun ${can[0]}`,
            text:
              can.length > 1
                ? `Bisa juga: ${can.slice(1).join(", ")}. Yang memberi poin: kampung, bandar, keraton, dan bengkel.`
                : "Tekan ikonnya di bagian Bangun, lalu pilih tempatnya di papan.",
            go: "bangun",
            more: "Tentang bangunan",
            hot: true,
          }
        : {
            art: <Ic n="swap" />,
            title: "Belum bisa membangun",
            text: `Untuk kampung: ${j.why.kampung?.short.toLowerCase() ?? "siap"}. Untuk bandar: ${j.why.bandar?.short.toLowerCase() ?? "siap"}. Coba tukar atau barter.`,
            go: "dagang",
            more: "Tentang dagang",
            hot: true,
          },
    );
  } else
    out.push({
      art: <Ic n="eye" />,
      title: "Bukan giliranmu",
      text: "Kamu tetap panen dari dadu lawan, dan bisa menjawab tawaran barter.",
      go: "mulai",
      more: "Coba satu giliran",
    });

  if (j.fleet) {
    const need = j.fleet.share[me] - j.fleet.guard[me];
    if (need > 0)
      out.push({
        art: (
          <svg viewBox="-1.05 -1.1 2.1 2" aria-hidden="true">
            <FleetArt />
          </svg>
        ),
        title: `Setoran pertahananmu kurang ${need}`,
        text: `Armada tiba ${j.fleet.left} putaran lagi. Kalau pertahanan bersama gagal, yang paling kurang setorannya kehilangan satu bandar.`,
        go: "armada",
        more: "Tentang armada",
        hot: j.fleet.left <= 2,
      });
  }
  const hand = game.hand.reduce((a, x) => a + x, 0),
    safe = safeOf(game.map.size);
  if (hand > safe)
    out.push({
      art: <Ic n="warn" />,
      title: `Kamu memegang ${hand} barang`,
      text: `Kalau angka 7 keluar, yang memegang lebih dari ${safe} harus membuang sebagian. Belanjakan atau kirim lewat karavan.`,
      go: "rampok",
      more: "Tentang angka 7",
    });
  if (j.musim) {
    const { id, next, left } = j.musim,
      of = (n: number) =>
        [
          ...new Set(
            cells
              .filter((c) => swing(game.map, id, c) === n)
              .map((c) => low(game.map.good[c])),
          ),
        ].join(", "),
      up = of(1),
      down = of(-1);
    out.push({
      art: <SeasonPic id={id} />,
      title: left
        ? `Musim ${MUSIM[id].name.toLowerCase()}, sisa ${left} putaran`
        : `${musimOf(game.map.size, id).name} sepanjang ronde`,
      text: `${up ? `Petakmu yang naik: ${up}. ` : "Belum ada petakmu yang naik. "}${down ? `Yang turun: ${down}. ` : ""}${!left ? musimOf(game.map.size, id).perk : `Setelah ini ${MUSIM[next].name.toLowerCase()}: ${MUSIM[next].up.map(low).join(" dan ")} naik.`}`,
      go: "musim",
      more: "Tentang musim",
    });
  }
  if (j.trips.length && !j.caravans.some((c) => c.p === you))
    out.push({
      art: (
        <svg viewBox="-1 -1 2 2" aria-hidden="true">
          <CityTile x={0} y={0} />
        </svg>
      ),
      title: `Karavanmu bisa ke ${j.cities[j.trips[0].city].name}`,
      text: "Jalurmu sudah sampai ke kota dan karavanmu sedang menganggur. Kirim barang yang berlebih.",
      go: "dagang",
      more: "Tentang karavan",
    });
  const { wish } = j;
  if (wish) {
    const have = game.hand[wish.good],
      trip = j.trips.find((t) => t.city === wish.city);
    out.push({
      art: (
        <svg viewBox="-1 -1 2 2" aria-hidden="true">
          <CityTile x={0} y={0} />
        </svg>
      ),
      title: `${j.cities[wish.city].name} minta ${wish.n} ${low(wish.good)}`,
      text: `Kamu punya ${have}. ${trip ? `Karavanmu butuh ${trip.rounds} putaran ke sana` : "Jalurmu belum sampai ke sana"}, permintaannya ditutup ${wish.left} putaran lagi.`,
      go: "dagang",
      more: "Tentang permintaan pasar",
    });
  }
  if (game.land && game.land.rat >= 0 && cells.includes(game.land.rat))
    out.push({
      hot: true,
      art: <HamaPic />,
      title: "Ada hama di petakmu",
      text: "Petaknya tidak panen. Usir ke petak sebelah dengan 1 padi, tombolnya ada di bagian Bangun.",
      go: "alam",
      more: "Tentang hama",
    });
  const soon = j.inflasi.next;
  if (soon && soon.from - game.round <= 3)
    out.push({
      art: <Ic n="coin" />,
      title: `Harga naik ${soon.from - game.round} putaran lagi`,
      text: `Tiap bangunan jadi +${soon.add} barang. Kalau bisa, bangun sebelum putaran ${soon.from}.`,
      go: "bangun",
      more: "Coba hitung harganya",
    });
  if (j.pasar?.bantuan)
    out.push({
      art: <Ic n="coin" />,
      title: "Kamu sedang dibantu",
      text: `Panenmu ${-j.pasar.panen}% di bawah rata-rata meja. Bangunanmu lebih murah, dan kamu mendapat barang yang paling jarang kamu punya.${j.pasar.bagian < 100 ? ` Bantuannya tinggal ${j.pasar.bagian}% karena poinmu sudah setara yang lain.` : ""}${j.pasar.lumbung ? ` Festival ${j.pasar.lumbung.festival} putaran lagi.` : ""}`,
      go: "bangun",
      more: "Tentang harga pasar",
    });
  else if (j.pasar && j.pasar.tilt > 0)
    out.push({
      art: <Ic n="coin" />,
      title: "Bangunanmu lebih mahal",
      text: `Panenmu ${j.pasar.panen}% di atas rata-rata meja, jadi tiap bangunan minta ${j.pasar.tilt} bahan lebih banyak.${j.pasar.lumbung?.sedekah ? ` Sedekah Bumi ${j.pasar.next} putaran lagi, sekitar ${j.pasar.lumbung.sedekah} barang.` : ""}`,
      go: "bangun",
      more: "Tentang harga pasar",
    });
  const near = j.quests
    .filter((q) => q.by.length < 2 && !q.by.includes(you))
    .map((q) => ({ q, part: q.at[me] / MISSIONS[q.id].goal }))
    .filter((x) => x.part > 0)
    .sort((a, b) => b.part - a.part)[0]?.q;
  if (near)
    out.push({
      art: <Ic n="flag" />,
      title: `Misi terdekat: ${MISSIONS[near.id].name}`,
      text: `${MISSIONS[near.id].about} Kamu sudah ${near.at[me]} dari ${MISSIONS[near.id].goal}.`,
      go: "armada",
      more: "Tentang misi",
    });
  const best = cells
    .filter((c) => game.map.good[c] < ORE)
    .sort((a, b) => chance(game.map.num[b]) - chance(game.map.num[a]))[0];
  if (out.length < 3 && best !== undefined)
    out.push({
      art: (
        <svg viewBox="-1 -1 2 2" aria-hidden="true">
          <Tile
            x={0}
            y={0}
            good={game.map.good[best]}
            num={game.map.num[best]}
          />
        </svg>
      ),
      title: `Petak terbaikmu: ${low(game.map.good[best])} ${game.map.num[best]}`,
      text: `Peluangnya keluar ${chance(game.map.num[best])} dari 36 tiap lemparan. Menaikkan kampung di situ jadi bandar menggandakan panennya.`,
      go: "bangun",
      more: "Tentang bandar",
    });
  return out.sort((a, b) => Number(!!b.hot) - Number(!!a.hot)).slice(0, 6);
}
export function Untukmu({
  game,
  you,
  go,
}: {
  game: RempahView;
  you: string;
  go: (id: string) => void;
}) {
  const list = tipsFor(game, you);
  return (
    <>
      <p>
        Isi halaman ini mengikuti keadaanmu di meja sekarang. Ketuk tombolnya
        untuk belajar lebih lanjut.
      </p>
      <ul className="jg-untukmu">
        {list.map((x) => (
          <li key={x.title} className={x.hot ? "hot" : ""}>
            <i>{x.art}</i>
            <div>
              <b>{kata(x.title)}</b>
              <p>{kata(x.text)}</p>
              <button
                type="button"
                className="btn small"
                onClick={() => go(x.go)}
              >
                {x.more}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
