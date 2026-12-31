import { MARKET, swapOf } from "../../server/src/jagat-pasar";
import { Geser, hargaOf, PasarSheet, Patokan } from "./JagatPasar";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type {
  GameEvent,
  RempahView,
  RoomView,
} from "../../server/src/protocol";
import {
  chance,
  CARDS,
  METALS,
  ORE,
  WARE,
  poorer,
  richer,
  RARITY,
  coinPrice,
  COIN_PRICE,
  PRICE_MAX,
  PURSE,
  sellPrice,
  COST,
  costOf,
  covers,
  PALACE_POINTS,
  GOODS,
  gridOf,
  hapAbout,
  hapName,
  safeOf,
  goodsOf,
  JAGAT_COST,
  sailable,
  SEND_MAX,
  themesOn,
  total,
  type Build,
  type CardId,
  type Goods,
  type RempahMap,
  type SizeId,
  type SeasonId,
  SEASONS,
} from "../../server/src/rempah-map";
import { barang, deret, goodName, kata, pakai, rasa, rupa } from "./rasa";
import { Die } from "./Die";
import { Modal } from "./Modal";
import { act, oops, send } from "./net";
import {
  calm,
  Frame,
  nameIn,
  presence,
  Timer,
  TopBar,
  useQueue,
  useViewport,
  wait,
} from "./parts";
import {
  Badge,
  Crop,
  Curtain,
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
import { Bangun, Punya, type Bangunan } from "./JagatBangun";
import { NewsSheet, RestSheet } from "./JagatBabak";
import { PoinSheet } from "./RempahPoin";
import { Fever, KabarBar, KabarSheet, KabarSplash } from "./RempahKabar";
import { RempahGuide } from "./RempahGuide";
import { DaftarBangun } from "./RempahBangun";
import { Camera, viewOf, type XY } from "./RempahCamera";
import { Keliling, letak, Redup, urutan, type Tempat } from "./RempahKeliling";
import { still, stillness } from "./still";
import { Ground, SeasonPill, SeasonSheet, SeasonSky } from "./RempahMusim";
import { Weather } from "./RempahWeather";
import {
  Clock,
  Dice,
  hourOf,
  Life,
  Sky,
  useAsleep,
  Water,
  type Throw,
} from "./RempahLife";
import { Skins, type Skin } from "./petakskin";
import { RollButton } from "./RollButton";
import { setPace } from "./music";
import { fx } from "./sound";
import { Yard } from "./RempahGrow";
import { sailOf } from "../../server/src/jagat-kapal";
import { seaLine, ShipButtons } from "./JagatKapal";
import { Fish, SeaMarks } from "./RempahLaut";
import { feastGain, FishSheet } from "./RempahIkan";
import { LandPic, Wear } from "./RempahDarat";
import { SHOO } from "../../server/src/rempah-darat";
import {
  seaEdge,
  HARPOON,
  HARPOON_COINS,
  routeCost,
  wet,
} from "../../server/src/rempah-laut";
import "./rempah.css";
import {
  CARD_HOLD,
  JAGAT_CARDS,
  RENT_GOLD,
  RENT_ROUNDS,
  SMITHY,
  affords,
  autoLevy,
  JAGAT_KERATON,
  ORE_PRICE,
  JOBS,
  type Job,
  wildOn,
} from "../../server/src/jagat-data";
import { panen, Panen } from "./RempahPanen";
import { bump, lempar, lemparSemua, seatEl, useTangan } from "./RempahGerak";
import { Baki, Rak } from "./RempahRak";
import {
  AutoButton,
  LanunPieces,
  JagatActions,
  JagatBar,
  JagatPieces,
  JagatTabs,
  bagianOf,
  sails,
  LevyPick,
  Naik,
  naikLine,
  priceOf,
  Why,
  type Bagian,
} from "./Jagat";
import { FleetPill, FleetSheet, MissionSheet } from "./JagatArmada";
import { eased } from "../../server/src/jagat-musim";
import { MusimPill, MusimSheet } from "./JagatMusim";
import { AlamPill, AlamSheet, SkyPill, SkySheet } from "./JagatAlam";
import { CityTile, DagangSheet } from "./JagatDagang";
import {
  Haze,
  hides,
  IceSea,
  LandSheet,
  Rim,
  Rivers,
  spans,
  WildTile,
} from "./JagatLahan";
import { GURUN, KUTUB, TERRAIN_NAMES } from "../../server/src/jagat-lingkungan";
import { scopeOf } from "../../server/src/jagat-peta";
import { JagatSheet } from "./Bengkel";
import { JagatGuide } from "./JagatGuide";
import { Kata, logLine } from "./JagatKata";

type Mode =
  | "jalur"
  | "kampung"
  | "bandar"
  | "keraton"
  | "perompak"
  | "panen"
  | "teropong"
  | "ekspedisi"
  | "ikan"
  | "petak"
  | "sebelah"
  | "tikus"
  | "jagoan"
  | "gali"
  | "dalam"
  | "kuat"
  | "jinak"
  | "sewa"
  | "layar"
  | "lepas"
  | Job
  | null;
const SLIM = "meja.rempah.ringkas";
type Sheet =
  | "pilih"
  | "tim"
  | "tukar"
  | "ikan"
  | "musim"
  | "kartu"
  | "panduan"
  | "kabar"
  | "jagat"
  | "dagang"
  | "lahan"
  | "alam"
  | "langit"
  | "berita"
  | "armada"
  | "misi"
  | "pasar"
  | null;
const zero = (game: RempahView): Goods => game.hand.map(() => 0);
/** Harga bangunan: Jagat Rempah punya daftarnya sendiri */
const priceTag = (game: RempahView, what: Build): Goods =>
  !game.jagat
    ? costOf(what, game.now, game.season?.id)
    : what === "jalur" || what === "kartu"
      ? JAGAT_COST[what]
      : hargaOf(game, what);
/** Jagat Rempah: barang lalu logam, jadi satu daftar */
const stashOf = (game: RempahView) =>
  (game.jagat
    ? [...game.hand, ...game.jagat.metals, ...game.jagat.wares]
    : game.hand) as Goods;
const low = (g: number) => goodName(g).toLowerCase();
const words = (g: Goods) =>
  deret(g.length)
    .flatMap((i) => (g[i] ? [`${g[i]} ${low(i)}`] : []))
    .join(" + ");

/** Koin dan ikan ikut terbang seperti barang, dengan nomor di belakang barang terakhir */
const COIN = GOODS.length + METALS.length,
  FISH = COIN + 1;
/** Bunyi tiap gambar barang waktu dipanen (`rupa`): kayu diketuk, garam berdenting, padi berdesir, cengkih berlonceng, pala bulat, batu beradu, domba mengembik */
const TASTE: ((
  at: number,
  tone: Parameters<Parameters<typeof fx>[0]>[0],
  noise: Parameters<Parameters<typeof fx>[0]>[1],
) => void)[] = [
  (at, tone, noise) => {
    noise(at, 650, 0.07, 0.6, 3);
    tone(at, 210, 0.1, 0.3, "triangle", 140);
  },
  (at, tone) => {
    tone(at, 2090, 0.12, 0.1);
    tone(at + 0.05, 2790, 0.16, 0.08);
  },
  (at, _, noise) => {
    noise(at, 3600, 0.16, 0.3, 0.8);
    noise(at + 0.07, 4600, 0.14, 0.2, 0.8);
  },
  (at, tone) => {
    tone(at, 1175, 0.4, 0.14);
    tone(at, 1760, 0.28, 0.07);
  },
  (at, tone) => {
    tone(at, 440, 0.22, 0.24, "sine", 660);
  },
  (at, tone, noise) => {
    noise(at, 1700, 0.05, 0.6, 2);
    noise(at + 0.08, 1200, 0.06, 0.45, 2);
    tone(at, 150, 0.08, 0.25, "triangle");
  },
  (at, tone) => {
    tone(at, 520, 0.12, 0.1, "sawtooth", 470);
    tone(at + 0.12, 500, 0.14, 0.09, "sawtooth", 430);
  },
  (at, tone, noise) => {
    noise(at, 5200, 0.05, 0.4, 4);
    tone(at, 1480, 0.3, 0.12, "triangle");
  },
  (at, tone, noise) => {
    noise(at, 3000, 0.05, 0.3, 4);
    tone(at, 880, 0.35, 0.16, "triangle");
  },
  (at, tone) => {
    tone(at, 1976, 0.45, 0.11);
    tone(at + 0.06, 2637, 0.4, 0.07);
  },
  (at, tone) => {
    tone(at, 1319, 0.5, 0.14);
    tone(at + 0.07, 1976, 0.5, 0.1);
  },
];
const taste = (goods: number[]) =>
  fx((tone, noise) =>
    [...new Set(goods)].forEach((g, k) =>
      TASTE[rupa(g)](k * 0.17, tone, noise),
    ),
  );
/** Hasil petak terbang ke pemiliknya. Kalau yang panen banyak, tiap petak cukup mengirim satu, dan punyamu didahulukan */
const flyAll = (
  list: { tile: number; p: string; good: number; n: number; mine: boolean }[],
) =>
  lemparSemua(
    [...list]
      .sort((a, b) => +b.mine - +a.mine)
      .slice(0, TERBANG)
      .flatMap((x) =>
        Array.from({ length: list.length > 8 ? 1 : x.n }, (_, i) => ({
          good: x.good,
          from: document.querySelector(`[data-tile="${x.tile}"]`),
          to: seatEl(x.p),
          delay: i * 90,
          shift: i * 14,
          onLand: () => {
            bump(seatEl(x.p));
            if (x.mine)
              bump(document.querySelector(`.rp-hand [data-good="${x.good}"]`));
          },
        })),
      ),
  );
/** Mulai sebanyak ini bangunan di papan, ombaknya diam dan awannya hilang supaya tenaganya untuk dadu dan panen */
const RAMAI = 60;
/** Paling banyak barang yang terbang bersamaan */
const TERBANG = 10;
/** Barter: isi tawarannya bertukar tempat di antara dua pemain */
const flySwap = (t: { by: string; give: Goods; get: Goods }, other: string) =>
  [
    [t.give, t.by, other],
    [t.get, other, t.by],
  ].forEach(([goods, a, b]) =>
    (goods as Goods)
      .flatMap((n, g) => (n && g < COIN ? [g] : []))
      .slice(0, 4)
      .forEach((g, i) =>
        lempar(g, seatEl(a as string), seatEl(b as string), {
          delay: i * 90,
          shift: i * 14,
          onLand: () => bump(seatEl(b as string)),
        }),
      ),
  );

const boxOf = (map: RempahMap) => {
  const v = viewOf(map);
  return `${v.x} ${v.y} ${v.w} ${v.h}`;
};
const landOf = (map: RempahMap) =>
  gridOf(map.size)
    .cells.map((c, i) => ({ c, i }))
    .filter(({ i }) => map.island[i] >= 0);
/** Lapisan bawah yang tidak berubah selama satu ronde: jalur laut, tebing, pantai, dan petaknya */
const Land = memo(
  ({
    map,
    season,
    fog,
    haze,
    streams,
    city,
    peek,
  }: {
    /** Langit cerah: petak darat yang terlihat samar di balik kabut */ peek?: {
      c: number;
      good: number;
      land: number;
    }[];
    /** Jagat Rempah: sungai yang samar terlihat di balik kabut */ streams?: number[];
    /** Jagat Rempah: wilayah yang samar terlihat di balik kabut */ haze?: {
      c: number;
      kind: number;
    }[];
    /** Jagat Rempah: petak tertutup yang belum diketahui darat atau laut */ fog?: number[];
    /** Jagat Rempah: petak kota dagang. Petak lain yang tanpa barang adalah lingkungan, bukan kabut */ city?: number[];
    map: RempahMap;
    season?: SeasonId;
  }) => {
    const land = landOf(map);
    return (
      <svg className="rp-board" viewBox={boxOf(map)} aria-hidden="true">
        {sailable(map) && (
          <g className="rp-lanes">
            {gridOf(map.size).cells.map(
              (c, i) =>
                wet(map, i) && (
                  <g key={i}>
                    <polygon points={hex(c.x, c.y, 1)} />
                    <path
                      d={`M${c.x - 0.38} ${c.y - 0.1}q.13-.14.26 0t.26 0M${c.x - 0.05} ${c.y + 0.18}q.13-.14.26 0t.26 0`}
                    />
                  </g>
                ),
            )}
          </g>
        )}
        {map.terrain && <IceSea map={map} />}
        <g className="rp-shoal">
          {land.map(({ c, i }) => (
            <polygon key={i} points={hex(c.x, c.y, 1.16)} />
          ))}
        </g>
        <g className="rp-cliff deep">
          {land.map(({ c, i }) => (
            <polygon key={i} points={hex(c.x, c.y + 0.26, 1.03)} />
          ))}
        </g>
        <g className="rp-cliff">
          {land.map(({ c, i }) => (
            <polygon key={i} points={hex(c.x, c.y + 0.15, 1.02)} />
          ))}
        </g>
        <g className="rp-sand">
          {land.map(({ c, i }) => (
            <polygon key={i} points={hex(c.x, c.y, 1.02)} />
          ))}
        </g>
        {land.map(({ c, i }) =>
          map.good[i] < 0 ? (
            city ? (
              map.terrain?.[i] && !city.includes(i) ? (
                <WildTile
                  key={i}
                  id={i}
                  x={c.x}
                  y={c.y}
                  kind={map.terrain[i]}
                />
              ) : (
                <CityTile key={i} id={i} x={c.x} y={c.y} />
              )
            ) : (
              <FogTile key={i} id={i} x={c.x} y={c.y} />
            )
          ) : (
            <Tile
              key={i}
              id={i}
              x={c.x}
              y={c.y}
              good={map.good[i]}
              num={map.num[i]}
              bare
              mark={false}
            />
          ),
        )}
        {map.terrain && (
          <>
            {land.map(
              ({ c, i }) =>
                map.good[i] >= 0 &&
                [KUTUB, GURUN].includes(map.terrain![i]) && (
                  <Rim key={i} x={c.x} y={c.y} kind={map.terrain![i]} />
                ),
            )}
            <Rivers map={map} />
          </>
        )}
        {fog && (
          <>
            {peek?.map(({ c: i, good, land: kind }) => {
              const { x, y } = gridOf(map.size).cells[i];
              return good >= 0 ? (
                <Tile
                  key={i}
                  x={x}
                  y={y}
                  good={good}
                  num={0}
                  bare
                  mark={false}
                />
              ) : (
                <WildTile key={i} x={x} y={y} kind={kind} />
              );
            })}
            <g className={`rp-tirai${peek ? " tipis" : ""}`}>
              <Curtain
                cells={fog.map((i) => ({
                  i,
                  x: gridOf(map.size).cells[i].x,
                  y: gridOf(map.size).cells[i].y,
                }))}
              />
              {haze && <Haze map={map} haze={haze} streams={streams ?? []} />}
            </g>
            {peek && (
              <g className="jg-intip">
                {peek.map(({ c: i, good }) => {
                  const { x, y } = gridOf(map.size).cells[i];
                  return good < 0 ? null : (
                    <g key={i} transform={`translate(${x - 0.3} ${y - 0.3})`}>
                      <svg width=".6" height=".6">
                        <GoodIcon g={good} />
                      </svg>
                    </g>
                  );
                })}
              </g>
            )}
          </>
        )}
        {season && <Ground map={map} id={season} />}
        {["pagi", "senja", "malam"].map((x) => (
          <path
            key={x}
            className={`rp-shade ${x}`}
            d={land
              .flatMap(({ c }) => [
                hex(c.x, c.y, 1.23),
                hex(c.x, c.y + 0.15, 1.06),
              ])
              .map((points) => `M${points}z`)
              .join("")}
          />
        ))}
      </svg>
    );
  },
  (a, b) =>
    a.season === b.season &&
    a.fog?.length === b.fog?.length &&
    a.peek?.length === b.peek?.length &&
    JSON.stringify(a.map) === JSON.stringify(b.map),
);
/** Angka dan pelabuhan tetap terang walau hari sudah malam */
function Marks({ map }: { map: RempahMap }) {
  const GRID = gridOf(map.size);
  return (
    <>
      {map.ports.map((p) => {
        const e = GRID.edges[p.edge];
        return (
          <g key={p.edge} className="rp-port">
            {[e.a, e.b].map((v) => (
              <path
                key={v}
                d={`M${p.x} ${p.y}L${GRID.verts[v].x} ${GRID.verts[v].y}`}
              />
            ))}
            <rect
              x={p.x - 0.4}
              y={p.y - 0.23}
              width=".8"
              height=".46"
              rx=".12"
            />
            {p.good < 0 ? (
              <text x={p.x} y={p.y + 0.11}>
                3:1
              </text>
            ) : (
              <>
                <g transform={`translate(${p.x - 0.37} ${p.y - 0.17})`}>
                  <svg width=".34" height=".34">
                    <GoodIcon g={p.good} />
                  </svg>
                </g>
                <text x={p.x + 0.17} y={p.y + 0.1}>
                  2:1
                </text>
              </>
            )}
          </g>
        );
      })}
      {landOf(map)
        .filter(({ i }) => map.num[i] > 0)
        .map(({ c, i }) => (
          <g key={i}>
            {map.good[i] >= 0 && <Badge x={c.x} y={c.y} good={map.good[i]} />}
            <Token x={c.x} y={c.y + 0.32} n={map.num[i]} />
          </g>
        ))}
    </>
  );
}

/** Dijaga keraton, atau di sebelah rimba: perompak tidak bisa masuk */
const guarded = (game: RempahView, c: number) =>
  hides(game.map, c) ||
  game.towns.some(
    (t) => t.top && gridOf(game.map.size).cells[c].verts.includes(t.v),
  );
/** Petak tanpa barang di Jagat Rempah: kota dagang atau lingkungan */
const landName = (game: RempahView, c: number) =>
  game.jagat!.cities.some((x) => x.c === c)
    ? "kota dagang"
    : TERRAIN_NAMES[game.map.terrain?.[c] ?? 0].toLowerCase() ||
      "daratan kosong";
/** Petak darat di sebelahnya yang angkanya beda */
const besides = (game: RempahView, c: number) =>
  gridOf(game.map.size).cells[c].near.filter(
    (d) => game.map.num[d] > 0 && game.map.num[d] !== game.map.num[c],
  );
/** Beberapa petak jadi satu garis gambar, supaya papannya tidak bertambah berat */
const jejak = (size: SizeId, cells: number[], r = 0.93) =>
  cells
    .map((c) => {
      const { x, y } = gridOf(size).cells[c];
      return `M${hex(x, y, r).split(" ").join("L")}Z`;
    })
    .join("");
/** Tempat di papan yang bisa dipilih untuk aksi ini; null kalau tidak sedang memilih */
function tempatOf(
  game: RempahView,
  mode: Mode,
  first: number | null,
): Tempat | null {
  if (!mode) return null;
  const { map } = game,
    GRID = gridOf(map.size);
  if (mode === "jalur") return { kind: "ruas", ids: game.spots.route };
  if (mode === "kuat") return { kind: "ruas", ids: game.jagat?.braces ?? [] };
  if (
    mode === "kampung" ||
    mode === "ekspedisi" ||
    mode === "bandar" ||
    mode === "keraton" ||
    mode === "bengkel" ||
    mode === "benteng"
  )
    return {
      kind: "titik",
      ids:
        mode === "kampung"
          ? game.spots.town
          : mode === "ekspedisi"
            ? game.spots.expedition
            : mode === "bandar"
              ? game.spots.city
              : mode === "keraton"
                ? game.spots.palace
                : mode === "bengkel" || mode === "benteng"
                  ? (game.jagat?.jobs[mode] ?? [])
                  : [],
    };
  const mine = new Set(
    game.towns.filter((t) => t.p === game.turn).map((t) => t.v),
  );
  return {
    kind: "petak",
    ids:
      mode === "perompak"
        ? map.island.flatMap((x, i) =>
            x >= 0 && i !== game.pirate && map.good[i] >= 0 && !guarded(game, i)
              ? [i]
              : [],
          )
        : mode === "petak"
          ? game.spots.tend
          : mode === "tikus"
            ? game.spots.rat
            : mode === "sebelah" && first !== null
              ? besides(game, first)
              : mode === "ikan"
                ? game.spots.feast
                : mode === "jagoan"
                  ? (game.jagat?.moves ?? [])
                  : mode === "gali"
                    ? (game.jagat?.digs ?? [])
                    : mode === "dalam"
                      ? (game.jagat?.deeps.map((d) => d.c) ?? [])
                      : mode === "jinak"
                        ? (game.jagat?.tame ?? [])
                        : mode === "sewa"
                          ? (game.jagat?.rentable ?? [])
                          : mode === "layar"
                            ? (game.jagat?.sail ?? [])
                            : mode === "lepas"
                              ? (game.jagat?.yards ?? [])
                              : mode === "teropong"
                                ? game.fog
                                : mode === "panen"
                                  ? map.island.flatMap((x, i) =>
                                      x >= 0 &&
                                      !game.dry.includes(i) &&
                                      GRID.cells[i].verts.some((v) =>
                                        mine.has(v),
                                      )
                                        ? [i]
                                        : [],
                                    )
                                  : [],
  };
}
/** Ruas yang lebih murah (arus) atau lebih mahal (badai) dari biasanya diberi warna lain */
function tollOf(game: RempahView) {
  const gentle = eased(game.map, game.jagat?.musim?.id),
    base = total(priceTag(game, "jalur"));
  return (e: number) => {
    const n = total(
      routeCost(gentle, game.ocean, game.now, e, game.season?.id),
    );
    return n < base ? " cheap" : n > base ? " dear" : "";
  };
}
/** Nama tempatnya di tombol keliling. Yang tidak ada di sini papannya tidak diredupkan: pilihannya hampir seluruh peta */
const KELILING: Partial<Record<NonNullable<Mode>, string>> = {
  jalur: "Jalur",
  kampung: "Kampung",
  ekspedisi: "Kampung",
  bandar: "Bandar",
  keraton: "Keraton",
  bengkel: "Bengkel",
  benteng: "Benteng",
  gali: "Galian",
  dalam: "Galian",
  jinak: "Sapi",
  kuat: "Jembatan",
  sewa: "Petak",
  layar: "Laut",
  lepas: "Laut",
  petak: "Petak",
  sebelah: "Petak",
  tikus: "Petak",
  ikan: "Petak",
  panen: "Petak",
};

/** Petak penghasil barang ini yang sudah terbuka. Yang tertutup kabut tidak ikut, supaya isinya tidak bocor */
const sumber = (game: RempahView, good: number) =>
  game.map.good.flatMap((g, c) =>
    g === good && !game.fog.includes(c) ? [c] : [],
  );
/** Petak penghasil barang yang ditekan diberi garis, daratan lain diredupkan */
const Sorot = ({ game, good }: { game: RempahView; good: number }) => {
  const on = sumber(game, good),
    rest = game.map.island.flatMap((x, c) =>
      x >= 0 && !on.includes(c) && !game.fog.includes(c) ? [c] : [],
    );
  return (
    <g className="rp-sorot">
      <path className="redup" d={jejak(game.map.size, rest, 1)} />
      <path d={jejak(game.map.size, on, 0.9)} />
    </g>
  );
};
function Board({
  game,
  mode,
  sel,
  onPick,
  seatOf,
  first,
  cari,
  onPond,
  onCity,
  onLand,
  onSail,
}: {
  onSail: () => void;
  /** Petak lingkungan diketuk */ onLand: (tile: number) => void;
  onCity: (city: number) => void;
  /** Kolam ikan diketuk */ onPond: () => void;
  game: RempahView;
  mode: Mode;
  sel: number | null;
  /** Rotasi tanam: petak pertama yang sudah dipilih */ first: number | null;
  /** Barang yang petaknya sedang disorot */ cari: number | null;
  onPick: (n: number) => void;
  seatOf: (id: string) => number;
}) {
  const { map } = game,
    me = seatOf(game.turn),
    GRID = gridOf(map.size);
  const art = useMemo(() => <Marks map={map} />, [JSON.stringify(map)]);
  const sea = (e: number) => spans(map, e),
    river = new Set(map.river?.flat()),
    wood = game.jagat ? new Set(game.jagat.cities.map((x) => x.c)) : null;
  const toll = tollOf(game);
  const ends = (e: number) => ({
    a: GRID.verts[GRID.edges[e].a],
    b: GRID.verts[GRID.edges[e].b],
  });
  const pick = (n: number, label: string) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    "aria-pressed": sel === n,
    onClick: () => onPick(n),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPick(n);
      }
    },
  });
  const around = (v: number) =>
    GRID.verts[v].cells
      .filter((c) => map.island[c] >= 0)
      .map((c) =>
        map.good[c] < 0
          ? game.jagat
            ? landName(game, c)
            : "kabut"
          : `${low(map.good[c])} ${map.num[c]}`,
      )
      .join(", ");
  const mine = new Set(
    game.towns.filter((t) => t.p === game.turn).map((t) => t.v),
  );
  // Yang sudah ada saat layar dibuka tidak ikut dianimasikan
  const known = useRef<Set<string> | null>(null);
  known.current ??= new Set([
    ...game.towns.map(
      (t) => `t${t.v}${t.big}${t.top}${t.job ?? ""}${t.famed ? "*" : ""}`,
    ),
    ...game.routes.map((r) => `r${r.e}`),
  ]);
  const fresh = (key: string) => !known.current!.has(key),
    den = game.pirate >= 0 ? GRID.cells[game.pirate] : null;
  const at = tempatOf(game, mode, first),
    only = (kind: Tempat["kind"]) => (at?.kind === kind ? at.ids : []),
    tiles = only("petak"),
    verts = only("titik"),
    edges = only("ruas");
  // Kabut yang baru hilang: tirainya digambar sekali lagi sambil memudar
  const fog = useRef(game.fog),
    [gone, setGone] = useState<number[]>([]);
  useEffect(() => {
    const open = fog.current.filter((c) => !game.fog.includes(c));
    fog.current = game.fog;
    if (!open.length || calm()) return;
    setGone(open);
    const t = setTimeout(() => setGone([]), 1300);
    return () => clearTimeout(t);
  }, [game.fog.join()]);
  // Angka petak yang baru bergeser diberi tanda naik atau turun sebentar
  const nums = useRef(map.num),
    [moved, setMoved] = useState<{ c: number; up: boolean }[]>([]);
  useEffect(() => {
    const was = nums.current,
      list = map.num.flatMap((n, c) =>
        n && was[c] && n !== was[c]
          ? [{ c, up: chance(n) > chance(was[c]) }]
          : [],
      );
    nums.current = map.num;
    if (!list.length) return;
    setMoved(list);
    const t = setTimeout(() => setMoved([]), 3500);
    return () => clearTimeout(t);
  }, [map.num.join()]);
  const { dry } = game;
  return (
    <svg
      className={`rp-board${mode ? " picking" : ""}`}
      viewBox={boxOf(map)}
      role="group"
      aria-label={`Papan ${map.name}`}
    >
      <defs>
        <radialGradient id="rp-lamp">
          <stop offset="0" stopColor="#ffd95a" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />
        </radialGradient>
      </defs>
      {den && (
        <polygon
          key={game.pirate}
          className="rp-gloom"
          points={hex(den.x, den.y, 0.95)}
        />
      )}
      {game.jagat?.rents.map(({ c }) => (
        <polygon
          key={`s${c}`}
          className="rp-gloom"
          points={hex(GRID.cells[c].x, GRID.cells[c].y, 0.95)}
        />
      ))}
      <g className="rp-lamp">
        {game.towns.map((t) => (
          <circle
            key={t.v}
            cx={GRID.verts[t.v].x}
            cy={GRID.verts[t.v].y}
            r={t.big ? 1 : 0.75}
            fill="url(#rp-lamp)"
          />
        ))}
      </g>
      {dry.map((c) => (
        <polygon
          key={`d${c}`}
          className="rp-dry"
          points={hex(GRID.cells[c].x, GRID.cells[c].y, 0.95)}
        />
      ))}
      {game.season &&
        map.good.map(
          (g, c) =>
            SEASONS[game.season!.id].double.includes(g) &&
            !dry.includes(c) && (
              <polygon
                key={`j${c}`}
                className="rp-jaya"
                points={hex(GRID.cells[c].x, GRID.cells[c].y, 0.9)}
              />
            ),
        )}
      {art}
      {game.land && <Wear game={game} />}
      {cari !== null && <Sorot game={game} good={cari} />}
      {first !== null && (
        <polygon
          className="rp-first"
          points={hex(GRID.cells[first].x, GRID.cells[first].y, 0.93)}
        />
      )}
      {/* Pulau yang baru muncul di babak 3: bingkai emas, diam */}
      {!!game.jagat?.risen.length &&
        map.island.map(
          (isle, c) =>
            game.jagat!.risen.includes(isle) && (
              <polygon
                key={`n${c}`}
                className="jg-baru"
                points={hex(GRID.cells[c].x, GRID.cells[c].y, 0.96)}
              />
            ),
        )}
      {moved.map(({ c, up }) => (
        <g key={`m${c}`} className={`rp-moved${up ? " up" : ""}`}>
          <polygon points={hex(GRID.cells[c].x, GRID.cells[c].y, 0.9)} />
          <path
            d={`M${GRID.cells[c].x} ${GRID.cells[c].y - 0.42}m-.24 ${up ? ".1" : "-.1"}l.24 ${up ? "-.26" : ".26"}l.24 ${up ? ".26" : "-.26"}`}
          />
        </g>
      ))}
      {game.ocean && <SeaMarks map={map} ocean={game.ocean} onPond={onPond} />}
      {gone.map((c) => (
        <Unfog key={`f${c}`} x={GRID.cells[c].x} y={GRID.cells[c].y} />
      ))}
      {tiles.map((t) => (
        <polygon
          key={t}
          className={`${mode === "teropong" ? "rp-intip" : "rp-pick"}${sel === t ? " on" : ""}`}
          points={hex(GRID.cells[t].x, GRID.cells[t].y, 0.93)}
          {...pick(
            t,
            mode === "layar" || mode === "lepas"
              ? `Laut, ${mode === "layar" ? seaLine(game, t) : "lepas kapal di sini"}`
              : mode === "teropong"
                ? "Petak berkabut"
                : `${goodName(map.good[t] < 0 ? 0 : map.good[t])} ${map.num[t]}`,
          )}
        />
      ))}
      {mode === "teropong" && sel !== null && (
        <path
          className="rp-lensa"
          d={jejak(map.size, scopeOf(map, game.fog, sel))}
        />
      )}
      {game.routes.map((r) => (
        <Route
          key={r.e}
          {...ends(r.e)}
          seat={seatOf(r.p)}
          sea={sea(r.e) || river.has(r.e)}
          fresh={fresh(`r${r.e}`)}
          bridge={
            game.jagat && (game.jagat.iron.includes(r.e) ? "besi" : "kayu")
          }
        />
      ))}
      {game.jagat?.risk.map((e) => (
        <circle
          key={`w${e}`}
          className="jg-risk"
          cx={GRID.edges[e].x}
          cy={GRID.edges[e].y}
          r=".3"
        />
      ))}
      {edges.map((e) => (
        <g
          key={e}
          className="rp-spot"
          {...pick(e, `Jalur ${sea(e) ? "laut" : "darat"}`)}
        >
          {sel === e ? (
            <Route {...ends(e)} seat={me} sea={sea(e) || river.has(e)} ghost />
          ) : (
            <path
              className={`lane${toll(e)}`}
              d={`M${GRID.edges[e].x + (ends(e).a.x - GRID.edges[e].x) * 0.55} ${GRID.edges[e].y + (ends(e).a.y - GRID.edges[e].y) * 0.55}L${GRID.edges[e].x + (ends(e).b.x - GRID.edges[e].x) * 0.55} ${GRID.edges[e].y + (ends(e).b.y - GRID.edges[e].y) * 0.55}`}
            />
          )}
          <circle
            className="rp-hit"
            cx={GRID.edges[e].x}
            cy={GRID.edges[e].y}
            r=".42"
          />
        </g>
      ))}
      {game.towns.map((t) => (
        <Yard
          key={`y${t.v}`}
          x={GRID.verts[t.v].x}
          y={GRID.verts[t.v].y}
          big={t.big}
          level={
            GRID.verts[t.v].edges.filter((e) =>
              game.routes.some((r) => r.e === e && r.p === t.p),
            ).length
          }
        />
      ))}
      {game.towns.map((t) => (
        <Town
          key={`${t.v}${t.big}${t.top}${t.job ?? ""}${t.famed ? "*" : ""}`}
          job={t.job}
          famed={t.famed}
          fresh={fresh(
            `t${t.v}${t.big}${t.top}${t.job ?? ""}${t.famed ? "*" : ""}`,
          )}
          x={GRID.verts[t.v].x}
          y={GRID.verts[t.v].y}
          seat={seatOf(t.p)}
          big={t.big}
          top={t.top}
        />
      ))}
      {verts.map((v) => (
        <g
          key={v}
          className="rp-spot"
          {...pick(
            v,
            `${mode === "bandar" ? "Bandar" : mode === "keraton" ? "Keraton" : mode === "bengkel" || mode === "benteng" ? JOBS[mode].name : "Kampung"} di ${around(v)}`,
          )}
        >
          {sel === v ? (
            <Town
              x={GRID.verts[v].x}
              y={GRID.verts[v].y}
              seat={me}
              big={mode === "bandar"}
              top={mode === "keraton"}
              job={mode === "bengkel" || mode === "benteng" ? mode : undefined}
              ghost
            />
          ) : (
            <circle
              className={
                mode === "bandar" || mode === "keraton" ? "ring" : "dot"
              }
              cx={GRID.verts[v].x}
              cy={GRID.verts[v].y}
              r={mode === "bandar" || mode === "keraton" ? 0.44 : 0.17}
            />
          )}
          <circle
            className="rp-hit"
            cx={GRID.verts[v].x}
            cy={GRID.verts[v].y}
            r=".48"
          />
        </g>
      ))}
      {game.jagat && (
        <JagatPieces
          game={game}
          seatOf={seatOf}
          onCity={mode ? undefined : onCity}
          onSail={mode ? undefined : onSail}
        />
      )}
      {!mode &&
        wood &&
        map.terrain?.map(
          (k, c) =>
            k > 0 &&
            map.island[c] >= 0 &&
            map.good[c] < 0 &&
            !wood.has(c) && (
              <polygon
                key={`l${c}`}
                className="jg-wild"
                points={hex(GRID.cells[c].x, GRID.cells[c].y, 0.93)}
                role="button"
                aria-label={`${TERRAIN_NAMES[k]}, lihat gunanya`}
                onClick={() => onLand(c)}
              />
            ),
        )}
      <Pirate
        x={den?.x ?? viewOf(map).x}
        y={den ? den.y - 0.42 : GRID.h / 2}
        away={!den}
      />
      {game.jagat?.rents.map((x) => (
        <Pirate
          key={`s${x.c}`}
          x={GRID.cells[x.c].x + (x.c === game.pirate ? 0.4 : 0)}
          y={GRID.cells[x.c].y - 0.42}
          seat={seatOf(x.p)}
        />
      ))}
      {game.jagat && <LanunPieces game={game} />}
    </svg>
  );
}

/** Mode tim: satu baris untuk tiap tim, timku di atas, dengan poin gabungannya di depan */
/** Poin yang masih kurang, dihitung per tim di mode tim; hanya poin yang kelihatan */
const toGo = (game: RempahView, i: number) =>
  game.goal -
  (game.extra.includes("tim")
    ? game.players.reduce((a, p, k) => a + (k % 2 === i % 2 ? p.points : 0), 0)
    : game.players[i].points);
/** Tinggal sedikit lagi: meja mulai tegang */
const CLOSE = 2;
const near = (game: RempahView, i: number) =>
  !game.winner && game.round > 0 && toGo(game, i) <= CLOSE;

function Players({
  view,
  game,
  goods,
  onTeam,
  onWho,
}: {
  view: RoomView;
  game: RempahView;
  goods: Record<string, number>;
  /** Rincian asal poin pemain itu */ onWho: (id: string) => void;
  onTeam: () => void;
}) {
  const team = game.extra.includes("tim"),
    mine = game.players.findIndex((p) => p.id === view.you) % 2;
  const list = game.players.map((p, i) => ({ p, i })),
    order = team
      ? [
          ...list.filter((x) => x.i % 2 === mine),
          null,
          ...list.filter((x) => x.i % 2 !== mine),
        ]
      : list;
  const sum = (us: boolean) =>
    list.reduce((a, x) => a + ((x.i % 2 === mine) === us ? x.p.points : 0), 0);
  const head = (us: boolean) => {
    const text = (
      <>
        <span>{us ? "Timmu" : "Lawan"}</span>
        <b>
          {sum(us)}
          <small>/{game.goal}</small>
        </b>
      </>
    );
    return (
      <li key={us ? "us" : "them"} className={`side${us ? " us" : ""}`}>
        {us ? (
          <button
            type="button"
            onClick={onTeam}
            aria-label={`Timmu ${sum(true)} dari ${game.goal} poin, lihat isi tangan teman`}
          >
            {text}
          </button>
        ) : (
          <div>{text}</div>
        )}
      </li>
    );
  };
  return (
    <ul
      className={`rp-players${team ? ` team n${game.players.length / 2}` : game.players.length > 4 ? " many" : ""}`}
    >
      {team && head(true)}
      {order.map((x) => {
        if (!x) return head(false);
        const { p, i } = x;
        const s = view.seats.find((x) => x.id === p.id),
          active = game.turn === p.id && !game.winner,
          n = goods[p.id] ?? p.goods;
        return (
          <li
            key={p.id}
            data-seat={p.id}
            className={`${active ? "active" : ""}${near(game, i) ? " near" : ""}`}
            style={{ borderLeftColor: `var(--s${i})` }}
          >
            <button
              type="button"
              className="who"
              title="Lihat asal poinnya"
              aria-label={`${nameIn(view, p.id)}, ${p.points} poin. Lihat asal poinnya`}
              onClick={() => onWho(p.id)}
            >
              {nameIn(view, p.id)}
            </button>
            <b aria-hidden="true">
              {p.points}
              {!team && <small>/{game.goal}</small>}
            </b>
            <small
              className={`info-line${n > safeOf(game.map.size) ? " risk" : ""}`}
            >
              {presence(s) ||
                (p.owes ? (
                  `membuang ${p.owes}`
                ) : (
                  <>
                    {n} barang
                    {p.cards > 0 && (
                      <span aria-label={`, ${p.cards} kartu`}>
                        <i className="rp-mini" aria-hidden="true" />
                        {p.cards}
                      </span>
                    )}
                  </>
                ))}
            </small>
            <span className="badges">
              {near(game, i) && (
                <em className="last">Tinggal {Math.max(1, toGo(game, i))}!</em>
              )}
              {p.longest && <em>Jalur {p.length}</em>}
              {p.admiral && <em>Laksamana</em>}
              {p.quest?.done && <em>Misi</em>}
              {p.safe && <em>Aman</em>}
              {!p.longest && p.length > 2 && <i>jalur {p.length}</i>}
              {!p.admiral && p.guards > 0 && <i>jaga {p.guards}</i>}
            </span>
            {active && <Timer game={game} />}
          </li>
        );
      })}
    </ul>
  );
}

/** Anak panah di antara dua baki; `dua` = bolak-balik */
const Panah = ({ dua = false }: { dua?: boolean }) => (
  <svg className="panah" viewBox="0 0 40 28" aria-hidden="true">
    {dua ? (
      <path d="M4 9h28M25 2l8 7-8 7M36 20H8M15 13l-8 7 8 7" />
    ) : (
      <path d="M4 14h30M24 4l11 10-11 10" />
    )}
  </svg>
);
const swap = (xs: Goods, g: number, n: number) =>
  xs.map((x, i) => (i === g ? n : x));
const Pick = ({
  name,
  legend,
  value,
  off,
  note,
  onPick,
  count,
}: {
  /** Banyaknya pilihan; di Jagat Rempah logam ada di belakang barang */ count: number;
  name: string;
  legend: string;
  value: number | null;
  off?: (g: number) => boolean;
  note?: (g: number) => string;
  onPick: (g: number) => void;
}) => (
  <fieldset className="rp-pickgood">
    <legend>{legend}</legend>
    <div className={count > 5 ? "seven" : ""}>
      {deret(count).map((g) => (
        <label
          key={g}
          className={`${value === g ? "on" : ""}${off?.(g) ? " off" : ""}`}
        >
          <input
            type="radio"
            name={name}
            checked={value === g}
            disabled={off?.(g)}
            onChange={() => onPick(g)}
          />
          <GoodIcon g={g} />
          <span>{goodName(g)}</span>
          {note && <small>{note(g)}</small>}
        </label>
      ))}
    </div>
  </fieldset>
);

function TradeSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"pasar" | "pemain" | "teman">("pasar");
  const [to2, setTo2] = useState(game.mates[0]?.id),
    [gift, setGift] = useState(() => zero(game)),
    pal = game.mates.find((m) => m.id === to2);
  const [from, setFrom] = useState<number | "koin" | null>(null),
    [to, setTo] = useState<number | null>(null),
    [times, setTimes] = useState(1);
  const kinds = stashOf(game).map((_, g) => g),
    blank = () => kinds.map(() => 0) as Goods;
  const [give, setGive] = useState(blank),
    [get, setGet] = useState(blank);
  const coins = game.players.find((p) => p.id === view.you)!.coins,
    double = to !== null && to >= ORE ? ORE_PRICE : 1,
    pasar = game.jagat?.pasar,
    price =
      (pasar
        ? to !== null && to < ORE
          ? pasar.koin[to]
          : MARKET.coin
        : coinPrice(game.now, game.prices, to !== null && to < ORE ? to : 0)) *
      double;
  const stash = stashOf(game),
    need = (g: number) =>
      pasar && to !== null && to !== g && g < ORE && to < ORE
        ? swapOf(game.rates[g], pasar.koin, g, to)
        : game.rates[g] * double;
  const enough =
    from === "koin"
      ? coins >= price
      : from !== null && stash[from] >= need(from);
  const ready = total(give) > 0 && total(get) > 0;
  // Paling banyak berapa kali dagang ini bisa diulang dengan yang dipunya sekarang
  const most = Math.max(
      1,
      Math.min(
        99,
        from === "koin"
          ? Math.floor(coins / price)
          : from === null
            ? 1
            : Math.floor(stash[from] / need(from)),
      ),
    ),
    n = Math.min(times, most);
  return (
    <Modal
      label="Tukar barang"
      onClose={onClose}
      className="info rp-sheet lebar"
    >
      <h2>Tukar barang</h2>
      <div className="chips" role="group" aria-label="Tukar dengan">
        {(
          [
            ["pasar", "Pasar"],
            // Di mode latihan tidak ada yang bisa diajak barter
            ...(game.players.length > 1 ? [["pemain", "Barter"] as const] : []),
            ...(game.extra.includes("tim")
              ? [["teman", "Kirim ke teman"] as const]
              : []),
          ] as const
        ).map(([id, name]) => (
          <label key={id} className={tab === id ? "on" : ""}>
            <input
              type="radio"
              name="rp-tab"
              checked={tab === id}
              onChange={() => setTab(id)}
            />
            {name}
          </label>
        ))}
      </div>
      {tab === "pasar" ? (
        <>
          {game.prices && (
            <section className="rp-market" aria-label="Pasar hidup">
              <h3>
                Pasar hidup
                <span>
                  <Koin />
                  {coins}
                  <small>dari {PURSE}</small>
                </span>
              </h3>
              <ul>
                {deret(game.hand.length).map((g) => {
                  const buy = coinPrice(game.now, game.prices, g),
                    sell = sellPrice(game.prices!, g);
                  return (
                    <li key={g}>
                      <GoodIcon g={g} />
                      <span>
                        <b>{goodName(g)}</b>
                        <small>punya {game.hand[g]}</small>
                      </span>
                      <i
                        role="img"
                        aria-label={`Harga ${game.prices![g]} dari ${PRICE_MAX}`}
                      >
                        {Array.from({ length: PRICE_MAX }, (_, k) => (
                          <u
                            key={k}
                            className={k < game.prices![g] ? "on" : ""}
                          />
                        ))}
                      </i>
                      <button
                        type="button"
                        className="btn"
                        disabled={
                          !game.hand[g] ||
                          !sell ||
                          coins >= PURSE ||
                          game.dealt[g] > 0
                        }
                        onClick={() => act({ t: "sell", give: g })}
                      >
                        Jual{sell > 0 && <b>+{sell}</b>}
                      </button>
                      <button
                        type="button"
                        className="btn primary"
                        disabled={coins < buy || game.dealt[g] < 0}
                        onClick={() => act({ t: "coin", get: g })}
                      >
                        Beli<b>{buy}</b>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="muted">
                Beli menaikkan harganya 1, jual menurunkannya 1. Tiap putaran
                harganya bergeser 1 ke arah {COIN_PRICE}. Barang yang baru
                dibeli tidak bisa dijual di giliran yang sama, begitu juga
                sebaliknya.
              </p>
            </section>
          )}
          <div className="rp-dua">
            <div>
              <Pick
                name="rp-from"
                legend={
                  game.prices
                    ? "Atau tukar langsung, kamu serahkan"
                    : "Kamu serahkan"
                }
                count={stash.length - (game.jagat?.wares.length ?? 0)}
                value={from === "koin" ? null : from}
                off={(g) => stash[g] < need(g)}
                note={(g) => `${need(g)} dari ${stash[g]}`}
                onPick={(g) => {
                  setFrom(g);
                  setTimes(1);
                  if (to === g) setTo(null);
                }}
              />
              {!game.prices && (!!game.jagat || coins > 0) && (
                <label
                  className={`rp-coinrow${from === "koin" ? " on" : ""}${coins < price ? " off" : ""}`}
                >
                  <input
                    type="radio"
                    name="rp-from"
                    checked={from === "koin"}
                    disabled={coins < price}
                    onChange={() => {
                      setFrom("koin");
                      setTimes(1);
                    }}
                  />
                  <Koin />
                  {price} koin<small>kamu punya {coins}</small>
                </label>
              )}
            </div>
            <div>
              <Pick
                name="rp-to"
                legend="Kamu dapat"
                count={game.jagat ? ORE + 2 : game.hand.length}
                value={to}
                off={(g) => g === from}
                note={
                  pasar
                    ? (g) =>
                        g < ORE
                          ? `${pasar.koin[g]} koin`
                          : `${MARKET.coin * ORE_PRICE} koin`
                    : undefined
                }
                onPick={(g) => {
                  setTo(g);
                  setTimes(1);
                }}
              />
              {pasar && (
                <p className="muted">
                  Barang langka lebih mahal, yang melimpah lebih murah. Pilih
                  dulu yang kamu cari, lalu lihat tukarannya.
                </p>
              )}
              {game.jagat && (
                <p className="muted">
                  Besi dan perunggu 2 jadi 1 barang, perak dan emas 1. Membeli
                  besi atau perunggu harganya dua kali.
                </p>
              )}
            </div>
          </div>
          {game.fair && <Fever view={view} game={game} />}
          {game.wind ? (
            <p className="muted">
              Angin Muson: semua barang 2 banding 1 sampai giliranmu selesai.
            </p>
          ) : (
            game.now &&
            ["pasar", "badai", "saudagar"].includes(game.now.id) && (
              <p className="muted">
                {hapName(game.now)}: {hapAbout(game.now)}
              </p>
            )
          )}
          <div className="rp-kaki">
            {enough && to !== null && most > 1 && (
              <div className="rp-kali" role="group" aria-label="Berapa banyak">
                <span>Berapa?</span>
                <button
                  type="button"
                  className="btn"
                  aria-label="Kurangi"
                  disabled={n <= 1}
                  onClick={() => setTimes(n - 1)}
                >
                  −
                </button>
                <b aria-live="polite">{n}</b>
                <button
                  type="button"
                  className="btn"
                  aria-label="Tambah"
                  disabled={n >= most}
                  onClick={() => setTimes(n + 1)}
                >
                  +
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={n >= most}
                  onClick={() => setTimes(most)}
                >
                  Maks {most}
                </button>
              </div>
            )}
            <span className="tukaran">
              {from !== null && (
                <i key={`a${from}`}>
                  {from === "koin" ? <Koin /> : <GoodIcon g={from} />}
                  <b>{(from === "koin" ? price : need(from)) * n}</b>
                </i>
              )}
              {(from !== null || to !== null) && <Panah />}
              {to !== null && (
                <i key={`b${to}`}>
                  <GoodIcon g={to} />
                  <b>{n}</b>
                </i>
              )}
            </span>
            <button className="btn" onClick={onClose}>
              Tutup
            </button>
            <button
              className="btn primary"
              disabled={!enough || to === null}
              onClick={() => {
                act({
                  ...(from === "koin"
                    ? { t: "coin", get: to }
                    : { t: "bank", give: from, get: to }),
                  ...(n > 1 && { n }),
                });
                setTimes(1);
                setFrom(null);
                setTo(null);
              }}
            >
              {!enough || to === null ? "Pilih barangnya" : "Tukar"}
            </button>
          </div>
        </>
      ) : tab === "teman" ? (
        <>
          {game.mates.length > 1 && (
            <div className="chips" role="group" aria-label="Kirim ke siapa">
              {game.mates.map((m) => (
                <label key={m.id} className={to2 === m.id ? "on" : ""}>
                  <input
                    type="radio"
                    name="rp-pal"
                    checked={to2 === m.id}
                    onChange={() => setTo2(m.id)}
                  />
                  {nameIn(view, m.id)}
                </label>
              ))}
            </div>
          )}
          {pal && (
            <div className="rp-pal">
              <b>Punya {nameIn(view, pal.id)}</b>
              {total(pal.goods) ? (
                <Pile goods={pal.goods} />
              ) : (
                <small>Belum ada barang</small>
              )}
            </div>
          )}
          <Baki
            title="Dikirim"
            side={
              <small>
                {total(gift)}/{SEND_MAX}
              </small>
            }
            empty="Ketuk barang di bawah"
            goods={gift}
            onTake={(g) => setGift(swap(gift, g, gift[g] - 1))}
          />
          <Rak
            label="Kirim"
            items={game.hand.map((n, g) => ({
              g,
              n: gift[g],
              max: Math.min(n, gift[g] + SEND_MAX - total(gift)),
              note: `punya ${n}`,
            }))}
            onPut={(g) => setGift(swap(gift, g, gift[g] + 1))}
          />
          <p className="muted">
            {game.can.send
              ? `Gratis, sekali tiap giliran, paling banyak ${SEND_MAX} barang.`
              : "Kamu sudah mengirim barang di giliran ini."}
          </p>
          <div className="choices">
            <button className="btn" onClick={onClose}>
              Tutup
            </button>
            <button
              className="btn primary"
              disabled={!game.can.send || !total(gift)}
              onClick={() => {
                act({ t: "send", to: to2, goods: gift });
                onClose();
              }}
            >
              {total(gift) ? "Kirim" : "Pilih barangnya"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="rp-dua barter">
            <div>
              <Baki
                title="Kamu beri"
                empty="Ketuk barangmu di bawah"
                goods={give}
                onTake={(g) => setGive(swap(give, g, give[g] - 1))}
              />
              <Rak
                label="Beri"
                items={kinds.map((g) => ({
                  g,
                  n: give[g],
                  max: get[g] ? 0 : stash[g],
                  note: `punya ${stash[g]}`,
                }))}
                onPut={(g) => setGive(swap(give, g, give[g] + 1))}
              />
            </div>
            <Panah dua />
            <div>
              <Baki
                title="Kamu minta"
                empty="Ketuk yang kamu cari"
                goods={get}
                onTake={(g) => setGet(swap(get, g, get[g] - 1))}
              />
              <Rak
                label="Minta"
                items={kinds.map((g) => ({
                  g,
                  n: get[g],
                  max: give[g] ? 0 : 9,
                  note: `punya ${stash[g]}`,
                }))}
                onPut={(g) => setGet(swap(get, g, get[g] + 1))}
              />
            </div>
          </div>
          {!game.can.offer && (
            <p className="muted">Jatah 3 tawaran di giliran ini sudah habis.</p>
          )}
          <div className="rp-kaki">
            <Patokan game={game} dapat={get} lepas={give} />
            {(total(give) > 0 || total(get) > 0) && (
              <button
                className="link"
                onClick={() => {
                  setGive(blank());
                  setGet(blank());
                }}
              >
                Kosongkan
              </button>
            )}
            <button className="btn" onClick={onClose}>
              Tutup
            </button>
            <button
              className="btn primary"
              disabled={!ready || !game.can.offer}
              onClick={() => {
                act({ t: "offer", give, get });
                onClose();
              }}
            >
              {ready ? "Tawarkan ke semua" : "Isi dua-duanya"}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

/** Musyawarah pulau */
function PickSheet({
  game,
  onClose,
}: {
  game: RempahView;
  onClose: () => void;
}) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <Modal
      label={hapName(game.now!)}
      onClose={onClose}
      className="info rp-sheet"
    >
      <h2>{hapName(game.now!)}</h2>
      <p>{kata(hapAbout(game.now!))}</p>
      <Pick
        count={game.hand.length}
        name="rp-suara"
        legend="Barang pilihanmu"
        value={pick}
        note={(g) => `${game.poll?.[g] ?? 0} suara`}
        onPick={setPick}
      />
      <div className="choices">
        <button className="btn" onClick={onClose}>
          Nanti dulu
        </button>
        <button
          className="btn primary"
          disabled={pick === null}
          onClick={() => {
            act({ t: "vote", good: pick! });
            onClose();
          }}
        >
          {pick === null ? "Pilih dulu" : `Pilih ${low(pick)}`}
        </button>
      </div>
    </Modal>
  );
}

function TeamSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  return (
    <Modal label="Tim" onClose={onClose} className="info rp-sheet">
      <h2>Tim kamu</h2>
      <p>
        Poin kalian digabung, targetnya {game.goal}. Isi tangan ini cuma
        terlihat oleh satu tim.
      </p>
      {game.mates.map((m) => (
        <section key={m.id} className="rp-pal">
          <b>{nameIn(view, m.id)}</b>
          {total(m.goods) ? (
            <Pile goods={m.goods} />
          ) : (
            <small>Belum ada barang</small>
          )}
          {m.cards.length > 0 && (
            <small>Kartu: {m.cards.map((c) => CARDS[c].name).join(", ")}</small>
          )}
        </section>
      ))}
      {game.secret > 0 && (
        <p>Pusaka rahasia tim kalian menambah {game.secret} poin.</p>
      )}
      <p className="muted">
        Di giliranmu, buka Tukar lalu Kirim ke teman untuk membagi barang.
      </p>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

function OfferAnswer({ view, game }: { view: RoomView; game: RempahView }) {
  const t = game.trade!,
    stash = stashOf(game),
    can = t.get.every((n, i) => n <= stash[i]);
  return (
    <Modal
      label="Tawaran barter"
      onClose={() => {}}
      className="info rp-sheet sedang"
    >
      <h2>{nameIn(view, t.by)} mau barter</h2>
      <span className="turn-bar wide">
        <Timer game={game} />
      </span>
      <div className="rp-dua barter jawab">
        <Baki
          title="Kamu dapat"
          side={<small>{words(t.give)}</small>}
          empty=""
          goods={t.give}
        />
        <Panah dua />
        <Baki
          title="Kamu lepas"
          side={<small>{words(t.get)}</small>}
          empty=""
          goods={t.get}
        />
      </div>
      <Patokan game={game} dapat={t.give} lepas={t.get} />
      <p className="muted">
        {can
          ? `Barangmu: ${words(stash)}`
          : "Barangmu tidak cukup untuk tawaran ini."}
      </p>
      <div className="choices">
        <button className="btn" onClick={() => act({ t: "decline" })}>
          Tolak
        </button>
        <button
          className="btn primary"
          disabled={!can}
          onClick={() => act({ t: "accept" })}
        >
          Mau
        </button>
      </div>
    </Modal>
  );
}

function DiscardSheet({
  view,
  game,
  owes,
}: {
  view: RoomView;
  game: RempahView;
  owes: number;
}) {
  const [out, setOut] = useState(() => zero(game)),
    left = owes - total(out),
    shield = game.jagat?.kits.find((k) => k.p === view.you);
  return (
    <Modal
      label="Buang barang"
      onClose={() => {}}
      className="info rp-sheet sedang"
    >
      <h2>Buang {owes} barang</h2>
      <span className="turn-bar wide">
        <Timer game={game} />
      </span>
      <p>
        Angka 7 keluar dan kamu memegang lebih dari {safeOf(game.map.size)}{" "}
        barang. Pilih yang dilepas; kalau waktunya habis, dipilihkan otomatis.
      </p>
      {shield && shield.share < 100 && (
        <p className="muted">
          Berkat {shield.by}, yang hilang cuma {shield.share}% dari separuh
          barangmu.
        </p>
      )}
      <Baki
        title="Dibuang"
        side={
          <small>
            {total(out)}/{owes}
          </small>
        }
        empty="Ketuk barang yang mau dilepas"
        goods={out}
        onTake={(g) => setOut(swap(out, g, out[g] - 1))}
      />
      <Rak
        label="Buang"
        items={game.hand.flatMap((n, g) =>
          n
            ? [
                {
                  g,
                  n: out[g],
                  max: Math.min(n, out[g] + left),
                  note: `punya ${n}`,
                },
              ]
            : [],
        )}
        onPut={(g) => setOut(swap(out, g, out[g] + 1))}
      />
      <button
        className="btn primary"
        disabled={left !== 0}
        onClick={() => act({ t: "discard", goods: out })}
      >
        {left ? `Pilih ${left} lagi` : "Buang"}
      </button>
    </Modal>
  );
}

function CardSheet({
  game,
  onClose,
  onFarm,
  onSail,
  onScope,
}: {
  game: RempahView;
  onClose: () => void;
  onFarm: () => void;
  onSail: () => void;
  /** Teropong: petak berkabutnya dipilih di papan */ onScope: () => void;
}) {
  const [good, setGood] = useState<number | null>(null),
    [good2, setGood2] = useState<number | null>(null);
  const kinds = (Object.keys(CARDS) as CardId[])
    .map((id) => ({ id, all: game.cards.filter((c) => c.id === id) }))
    .filter((k) => k.all.length);
  const offer = game.jagat?.offer ?? [],
    stop = game.jagat?.why.kartu,
    more = game.jagat?.cardAdd ?? 0,
    count = game.hand.length;
  const about = (id: CardId) =>
    (game.jagat && (id !== "upeti" || game.jagat.pasar) && JAGAT_CARDS[id]) ||
    CARDS[id].about;
  const use = (id: CardId) => {
    if (id === "panen") onFarm();
    else if (id === "ekspedisi") onSail();
    else if (id === "teropong" && game.fog.length) onScope();
    else act({ t: "card", card: id, good, good2 });
    onClose();
  };
  const short = (id: CardId) =>
    (id === "upeti" && good === null) ||
    (id === "harta" && (good === null || good2 === null)) ||
    (id === "guling" &&
      (good === null || good2 === null || good === good2 || !game.hand[good]));
  return (
    <Modal label="Kartu kabar" onClose={onClose} className="info rp-sheet">
      <h2>Kartu kabar</h2>
      {!kinds.length && (
        <p>Kamu belum punya kartu. Isinya rahasia sampai dipakai.</p>
      )}
      <ul className="rp-cards">
        {kinds.map(({ id, all }) => {
          const ready = all.some((c) => c.ready);
          return (
            <li key={id}>
              <b>
                {CARDS[id].name}
                {all.length > 1 && ` x${all.length}`}{" "}
                <small className={`rp-rare ${CARDS[id].rarity}`}>
                  {RARITY[CARDS[id].rarity].name}
                </small>
              </b>
              <p>{kata(about(id))}</p>
              {id === "upeti" && ready && (
                <Pick
                  count={count}
                  name="rp-upeti"
                  legend="Barang yang diminta"
                  value={good}
                  onPick={setGood}
                />
              )}
              {id === "harta" && ready && (
                <>
                  <Pick
                    count={count}
                    name="rp-harta1"
                    legend="Barang pertama"
                    value={good}
                    onPick={setGood}
                  />
                  <Pick
                    count={count}
                    name="rp-harta2"
                    legend="Barang kedua"
                    value={good2}
                    onPick={setGood2}
                  />
                </>
              )}
              {id === "guling" && ready && (
                <>
                  <Pick
                    count={count}
                    name="rp-guling1"
                    legend="Barang yang diubah"
                    value={good}
                    off={(g) => !game.hand[g]}
                    note={(g) => `punya ${game.hand[g]}`}
                    onPick={setGood}
                  />
                  <Pick
                    count={count}
                    name="rp-guling2"
                    legend="Jadi barang ini"
                    value={good2}
                    off={(g) => g === good}
                    onPick={setGood2}
                  />
                </>
              )}
              {id !== "pusaka" && (
                <button
                  className="btn primary"
                  disabled={!ready || short(id)}
                  onClick={() => use(id)}
                >
                  {ready ? "Pakai" : "Belum bisa dipakai"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="muted">
        Satu kartu tiap giliran. Kartu yang baru dibeli bisa dipakai mulai
        giliranmu berikutnya.
        {game.jagat &&
          ` Beli paling banyak 1 tiap giliran, dan pegang paling banyak ${CARD_HOLD} (Pusaka tidak dihitung).`}
      </p>
      <div className="rp-buy">
        <span>
          <b>Beli kartu</b>
          <Pile goods={priceTag(game, "kartu")} have={game.hand} />
          {more > 0 && (
            <small>
              +{more} barang bebas, diambil dari yang paling banyak kamu punya
            </small>
          )}
        </span>
        {!offer.length && (
          <button
            className="btn"
            disabled={!game.can.kartu}
            onClick={() => act({ t: "buy" })}
          >
            {game.deck ? `Beli, sisa ${game.deck}` : "Habis"}
          </button>
        )}
      </div>
      {offer.length > 0 && (
        <>
          {stop && <p className="jg-note">{kata(stop.note)}.</p>}
          <p className="muted">
            {offer.length > 1
              ? "Pilih satu. Yang tidak dipilih pindah ke dasar tumpukan."
              : ""}{" "}
            Sisa {game.deck}.
          </p>
          <ul className="rp-cards jg-offer">
            {offer.map((id, i) => (
              <li key={i}>
                <b>{CARDS[id].name}</b>
                <p>{kata(about(id))}</p>
                <button
                  className="btn primary"
                  disabled={!game.can.kartu}
                  onClick={() => act({ t: "buy", pick: i })}
                >
                  Beli yang ini
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

/** Titik kampung yang bagus: angkanya sering keluar dan barangnya belum punya. Kamera mulai dari sini waktu petanya luas */
function choice(game: RempahView, you: string) {
  const { cells, verts } = gridOf(game.map.size),
    { good, num } = game.map,
    has = new Set(
      game.towns
        .filter((t) => t.p === you)
        .flatMap((t) => verts[t.v].cells.map((c) => good[c])),
    );
  const worth = (v: number) => {
    const own = verts[v].cells.filter((c) => good[c] >= 0 && good[c] < ORE);
    return (
      own.reduce((a, c) => a + chance(num[c]), 0) +
      new Set(own.map((c) => good[c]).filter((g) => !has.has(g))).size * 2
    );
  };
  // Yang di sekitarnya banyak pilihan lain didahulukan, supaya layarnya tidak penuh kabut
  const lively = (v: number) =>
    worth(v) +
    game.spots.town.filter(
      (w) => Math.hypot(verts[w].x - verts[v].x, verts[w].y - verts[v].y) < 6,
    ).length *
      0.4;
  const best = game.spots.town
    .map((v) => [v, lively(v)])
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  return best === undefined ? null : verts[best];
}

export function Rempah({ view, game }: { view: RoomView; game: RempahView }) {
  pakai(game.map.size);
  const { w, h } = useViewport(),
    portrait = h > w;
  // Di HP panelnya bisa diringkas supaya papannya lega: semua info penting tetap ada, cuma lebih tipis. Diingat di perangkat ini
  const phone = portrait || h < 480;
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(SLIM) === "1";
    } catch {
      return false;
    }
  });
  const slim = phone && hidden;
  /** Jagat di HP: tombolnya dibagi beberapa bagian, dan cuma yang terbuka yang tampil */
  const [part, setPart] = useState<Bagian | null>("bangun"),
    parts = !!game.jagat && phone;
  /** Di HP keraton baru muncul kalau bahannya cukup */
  const palaceWorth = game.jagat ? JAGAT_KERATON.points : PALACE_POINTS;
  const toggle = () => {
    setHidden(!hidden);
    try {
      localStorage.setItem(SLIM, hidden ? "0" : "1");
    } catch {
      /* mode privat */
    }
  };
  const real = () => ({
    hand: game.hand,
    metals: game.jagat?.metals ?? [],
    dice: game.dice,
    goods: Object.fromEntries(game.players.map((p) => [p.id, p.goods])),
  });
  /** Yang tampil: barang baru bertambah setelah dadunya berhenti */
  const [shown, setShown] = useState(real);
  const [rolling, setRolling] = useState(false);
  const [chosen, setChosen] = useState<Mode>(null),
    [sel, setSel] = useState<number | null>(null),
    [sheet, setSheet] = useState<Sheet>(null);
  /** Pemain yang rincian poinnya sedang dibuka */
  const [intip, setIntip] = useState<string | null>(null);
  /** Barang yang petaknya disorot di papan */
  const [cari, setCari] = useState<number | null>(null);
  const [roll, setRoll] = useState<Throw | null>(null),
    [storm, setStorm] = useState(0),
    throws = useRef(0);
  const [hit, setHit] = useState<{ n: number; d: number } | null>(null);
  const asleep = useAsleep(),
    GRID = gridOf(game.map.size);
  const seatOf = (id: string) =>
    Math.max(
      0,
      game.players.findIndex((p) => p.id === id),
    );
  // Kampung, kapal, dan karavan digambar sesuai koleksi pemiliknya
  const skins = game.players.map((p): Skin => {
    const worn = view.seats.find((s) => s.id === p.id)?.worn,
      of = (slot: keyof Skin) => worn?.[slot]?.slice(slot.length + 1);
    return {
      kampung: of("kampung"),
      kapal: of("kapal"),
      karavan: of("karavan"),
    };
  });
  const lastTrade = useRef(game.trade);
  if (game.trade) lastTrade.current = game.trade;
  /** Dadu yang sudah kutekan: langsung bergulir selagi menunggu jawaban server */
  const tossed = useRef(0);
  /** Hasil dadunya sudah kelihatan: tombolnya hidup lagi, animasi panennya jalan sambil main */
  const [free, setFree] = useState(false);
  const toss = () => {
    act({ t: "roll" });
    const n = ++throws.current,
      at = (tossed.current = performance.now());
    setFree(false);
    setRolling(true);
    setRoll({ n, dice: game.dice ?? [1, 1], seat: 0, still: false });
    // Tidak ada jawaban, misalnya koneksinya putus: tombolnya kembali
    setTimeout(() => {
      if (tossed.current !== at) return;
      tossed.current = 0;
      setRolling(false);
      setRoll((x) => (x?.n === n ? null : x));
    }, 4000);
  };
  const busy = useQueue(
    view,
    async (e: GameEvent) => {
      if (e.t === "roll") {
        const since = tossed.current ? performance.now() - tossed.current : -1;
        tossed.current = 0;
        setFree(false);
        const t: Throw = {
          n: since < 0 ? ++throws.current : throws.current,
          dice: e.dice,
          seat:
            Math.round(
              (((seatOf(e.p) - seatOf(view.you) + game.players.length) %
                game.players.length) *
                4) /
                game.players.length,
            ) % 4,
          still: false,
        };
        setRolling(true);
        setRoll(t);
        await wait(since < 0 ? 650 : Math.max(200, 650 - since));
        setShown(real());
        setFree(true);
        setRolling(false);
        setRoll({ ...t, still: true });
        if (e.dice[0] + e.dice[1] === 7) setStorm(t.n);
        setTimeout(() => setRoll((r) => (r?.n === t.n ? null : r)), 850);
        // Panen baru jalan setelah dadunya minggir, supaya angka +n tidak tertutup
        await wait(850);
      } else if (e.t === "yield") {
        panen(e.got);
        flyAll(e.got.map((g) => ({ ...g, mine: g.p === view.you })));
        taste(e.got.map((g) => g.good));
        if (e.got.length) await wait(850);
        panen();
      } else if (e.t === "ikan") {
        panen(e.got.map((g) => ({ ...g, good: FISH })));
        flyAll(
          e.got.flatMap((g) => {
            const x = { ...g, good: FISH, mine: g.p === view.you };
            return g.coins ? [x, { ...x, good: COIN, n: g.coins }] : [x];
          }),
        );
        fx((tone, noise) => {
          noise(0, 900, 0.22, 0.3, 0.8);
          tone(0.16, 1320, 0.14, 0.12);
          tone(0.26, 1760, 0.2, 0.1);
        });
        await wait(850);
        panen();
      } else if (
        e.t === "log" &&
        lastTrade.current &&
        / sepakat barter/.test(e.text) &&
        e.q
      ) {
        flySwap(lastTrade.current, e.p === lastTrade.current.by ? e.q : e.p);
        lastTrade.current = null;
      } else if (
        e.t === "log" &&
        game.jagat &&
        /^Karavan \{p\} sampai di /.test(e.text)
      ) {
        const name = /sampai di (.+?), dapat (\d+) koin/.exec(e.text),
          city = game.jagat.cities.find((x) => x.name === name?.[1]);
        if (city && Number(name![2]))
          flyAll([
            {
              tile: city.c,
              p: e.p,
              good: COIN,
              n: Math.min(4, Number(name![2])),
              mine: e.p === view.you,
            },
          ]);
      } else if (e.t === "gurita") {
        setHit((h) => ({ n: (h?.n ?? 0) + 1, d: e.hit }));
        fx((tone, noise) => {
          noise(0, 420, 0.12, 0.6, 1.2);
          tone(0.05, 170, 0.35, 0.4, "sawtooth", 60);
          if (!e.hp) tone(0.4, 90, 0.8, 0.4, "triangle", 40);
        });
        await wait(700);
      }
    },
    () => {
      panen();
      if (!tossed.current) {
        setRolling(false);
        setRoll((r) => (r?.still ? r : null));
      }
      setFree(false);
      setShown(real());
    },
  );
  useEffect(() => {
    if (!busy || free) setShown(real());
  }, [view]);

  const me = game.players.find((p) => p.id === view.you)!,
    mine = game.turn === view.you && !game.winner,
    locked = rolling || (busy && !free),
    settled = mine && !locked;
  const forced: Mode = !settled
    ? null
    : game.phase === "town"
      ? "kampung"
      : game.phase === "route"
        ? "jalur"
        : game.phase === "pirate"
          ? "perompak"
          : null;
  const mode =
    forced ??
    (settled &&
    (game.phase === "main" ||
      (game.phase === "roll" && (chosen === "panen" || chosen === "teropong")))
      ? chosen
      : null);
  // Pilihan lama tidak boleh ikut ke langkah berikutnya
  const [first, setFirst] = useState<number | null>(null);
  useEffect(() => {
    if (chosen !== "sebelah") setFirst(null);
  }, [chosen]);
  const [land, setLand] = useState(-1),
    [town, setTown] = useState<number | null>(null),
    openCity = (c: number | null) => {
      setTown(c);
      setSheet("dagang");
    };
  const step = `${game.turn}${game.phase}${game.towns.length}-${game.routes.length}-${game.towns.filter((t) => t.big).length}-${game.towns.filter((t) => t.top).length}-${game.pirate}`;
  useEffect(() => {
    setChosen(null);
    setSel(null);
  }, [step]);
  useEffect(() => {
    if (!mine || (game.phase !== "main" && game.phase !== "roll"))
      setSheet((s) =>
        s === "panduan" ||
        s === "kabar" ||
        s === "tim" ||
        s === "jagat" ||
        s === "dagang" ||
        s === "lahan" ||
        s === "armada" ||
        s === "misi" ||
        s === "alam" ||
        s === "langit" ||
        s === "berita"
          ? s
          : null,
      );
  }, [mine, game.phase]);

  const toll = (e: number) =>
    routeCost(
      eased(game.map, game.jagat?.musim?.id),
      game.ocean,
      game.now,
      e,
      game.season?.id,
    );
  /** Ruas yang dipilih tidak terbeli, misalnya karena ada badai di atasnya */
  const dear =
    mode === "jalur" &&
    sel !== null &&
    game.phase === "main" &&
    !game.free &&
    !covers(game.hand, toll(sel));
  /** Inflasi di Jagat: sisa barang setelah harga pokok bangunan yang dipilih, dan yang dipakai membayar tambahannya */
  const add = mode === "bengkel" ? 0 : (game.jagat?.inflasi.add ?? 0),
    price =
      !add || game.phase !== "main"
        ? null
        : mode === "kampung" || mode === "ekspedisi"
          ? priceTag(game, "kampung")
          : mode === "bandar"
            ? priceTag(game, "bandar")
            : mode === "keraton"
              ? priceTag(game, "keraton")
              : mode === "bengkel" || mode === "benteng"
                ? priceOf(game, mode)
                : null;
  const left =
    price &&
    [...game.hand, ...game.jagat!.metals].map((n, i) => n - (price[i] ?? 0));
  const [picked, setPicked] = useState<number[] | null>(null);
  useEffect(() => setPicked(null), [mode, step]);
  const levy = left && (picked ?? autoLevy(left, add)),
    short = !!levy && levy.reduce((a, n) => a + n, 0) !== add;
  const put = () => {
    if (
      sel === null ||
      dear ||
      short ||
      (mode === "petak" && game.now?.id === "lelang")
    )
      return;
    if (mode === "petak" && game.now?.id === "rotasi") {
      setFirst(sel);
      setChosen("sebelah");
      setSel(null);
      return;
    }
    const send = (m: Parameters<typeof act>[0]) =>
      act(levy ? { ...m, levy } : m);
    send(
      mode === "kuat"
        ? { t: "brace", e: sel }
        : mode === "jagoan"
          ? { t: "walk", tile: sel }
          : mode === "gali"
            ? { t: "dig", tile: sel }
            : mode === "dalam"
              ? { t: "deepen", tile: sel }
              : mode === "layar"
                ? { t: "layar", tile: sel }
                : mode === "lepas"
                  ? { t: "kapal", tile: sel }
                  : mode === "jinak"
                    ? { t: "jinak", tile: sel }
                    : mode === "bengkel" || mode === "benteng"
                      ? { t: "job", job: mode, v: sel }
                      : mode === "jalur"
                        ? { t: "route", e: sel }
                        : mode === "kampung"
                          ? { t: "town", v: sel }
                          : mode === "bandar"
                            ? { t: "city", v: sel }
                            : mode === "keraton"
                              ? { t: "palace", v: sel }
                              : mode === "sebelah"
                                ? { t: "rotate", a: first, b: sel }
                                : mode === "tikus"
                                  ? { t: "shoo", tile: sel }
                                  : mode === "petak"
                                    ? { t: "tend", tile: sel }
                                    : mode === "ikan"
                                      ? { t: "feast", tile: sel }
                                      : mode === "panen"
                                        ? {
                                            t: "card",
                                            card: "panen",
                                            tile: sel,
                                          }
                                        : mode === "teropong"
                                          ? {
                                              t: "card",
                                              card: "teropong",
                                              tile: sel,
                                            }
                                          : mode === "ekspedisi"
                                            ? {
                                                t: "card",
                                                card: "ekspedisi",
                                                v: sel,
                                              }
                                            : { t: "pirate", tile: sel },
    );
    setSel(null);
    setChosen(null);
  };
  const sail = () => {
    setChosen(chosen === "layar" ? null : "layar");
    setSel(null);
  };
  const launch = () => {
    const no = game.jagat!.why.kapal;
    if (no) return oops(no.note);
    setChosen("lepas");
    setSel(game.jagat!.yards.length === 1 ? game.jagat!.yards[0] : null);
  };
  const short0 = (cost: Goods) =>
    cost.map((n, g) =>
      Math.max(
        0,
        n - (g >= ORE ? (game.jagat?.metals[g - ORE] ?? 0) : game.hand[g]),
      ),
    );
  /** Kurangnya untuk jalur. Harganya bisa beda tiap ruas laut: yang dihitung ruas yang paling terjangkau */
  const lackRoute = () =>
    game.spots.route
      .map((e) => short0(toll(e)))
      .sort((a, b) => total(a) - total(b))[0] ??
    short0(priceTag(game, "jalur"));
  const noRoute =
    game.phase !== "main"
      ? null
      : !game.spots.route.length
        ? "Tidak ada tempat lagi"
        : !game.free && total(lackRoute())
          ? `Kurang ${words(lackRoute())}`
          : null;
  const start = (what: Build) => {
    const spots = {
      jalur: game.spots.route,
      kampung: game.spots.town,
      bandar: game.spots.city,
      keraton: game.spots.palace,
      kartu: [0],
    }[what];
    const lack =
      what === "jalur"
        ? spots.length
          ? lackRoute()
          : zero(game)
        : short0(priceTag(game, what));
    if (chosen === what) {
      setChosen(null);
      setSel(null);
      return;
    }
    const no =
      game.phase === "main" && what !== "jalur" && what !== "kartu"
        ? game.jagat?.why[what]
        : null;
    if (no) return oops(no.note);
    if (total(lack) && !(what === "jalur" && game.free))
      return oops(`Kurang ${words(lack)}`);
    if (!spots.length)
      return oops(
        what === "kampung"
          ? "Belum ada titik kosong di ujung jalurmu. Panjangkan jalurnya dulu"
          : what === "bandar"
            ? "Belum ada kampung yang bisa dinaikkan"
            : "Tidak ada tempat lagi untuk jalur",
      );
    setChosen(what as Mode);
    setSel(null);
  };

  /** Ikon di bagian Bangun Jagat Rempah */
  const pilih = (id: Bangunan) => {
    if (id !== "galian" && id !== "bengkel" && id !== "benteng")
      return start(id);
    const no = game.jagat!.why[id];
    if (no) return oops(no.note);
    const what = id === "galian" ? "gali" : id;
    setChosen(chosen === what ? null : what);
    setSel(
      id === "bengkel" && game.jagat!.smithy
        ? (game.jagat!.jobs.bengkel[0] ?? null)
        : null,
    );
  };

  const { map } = game;
  const victims =
    mode === "perompak" && sel !== null && !game.jagat
      ? game.players.filter(
          (p) =>
            p.id !== view.you &&
            !p.safe &&
            !game.mates.some((m) => m.id === p.id) &&
            p.goods > 0 &&
            game.towns.some(
              (t) => t.p === p.id && GRID.cells[sel].verts.includes(t.v),
            ),
        )
      : [];
  /** Yang dipanen dari sebuah titik, terpisah dari petak yang tidak menghasilkan apa-apa */
  const yields = (v: number) => {
    const around = GRID.verts[v].cells.filter((c) => map.island[c] >= 0),
      idle = around
        .filter((c) => map.good[c] < 0)
        .map((c) => (game.jagat ? landName(game, c) : "petak berkabut"))
        .join(", ");
    const got = around
      .filter((c) => map.good[c] >= 0)
      .map((c) => `${low(map.good[c])} (${map.num[c]})`)
      .join(", ");
    return !got
      ? `Tidak panen apa-apa, cuma ${idle}`
      : `Panen: ${got}${idle && `. Tidak panen: ${idle}`}`;
  };
  const harvest = (v: number) =>
    GRID.verts[v].cells
      .filter((c) => map.island[c] >= 0)
      .map((c) =>
        map.good[c] < 0
          ? game.jagat
            ? landName(game, c)
            : "petak berkabut"
          : `${low(map.good[c])} (${map.num[c]})`,
      )
      .join(", ");
  /** Jagat Rempah: karavan lawan tanpa pengawal yang kecurian kalau perompak ditaruh di petak ini */
  const preys = (c: number) =>
    game.jagat?.caravans.filter(
      (x) =>
        x.p !== view.you &&
        !x.guard &&
        !x.robbed &&
        !x.safe &&
        GRID.cells[c].verts.includes(x.path[0]),
    ) ?? [];
  const shut = (c: number) => {
    const list = preys(c);
    return `${goodName(map.good[c])} ${map.num[c]} berhenti panen${list.length ? `, dan karavan ${list.map((x) => nameIn(view, x.p)).join(" dan ")} kecurian 1 muatan` : ""}`;
  };
  const last: ReactNode[] = view.events
    .map((x) => logLine(x.e, view, seatOf))
    .filter(Boolean);
  const deal = (t: { give: Goods; get: Goods }) =>
    game.jagat ? (
      <>
        <Pile goods={t.give} /> untuk <Pile goods={t.get} />
      </>
    ) : (
      `${words(t.give)} untuk ${words(t.get)}`
    );
  const who = nameIn(view, game.turn),
    opening = game.towns.length < game.players.length;
  const [title, hint] = rasa(
    ((): [ReactNode, ReactNode] => {
      if (game.winner) return ["Permainan selesai", ""];
      if (locked) return [rolling ? "Dadu bergulir…" : (last.at(-1) ?? ""), ""];
      if (game.phase === "rest")
        return ["Istirahat", "Lanjut setelah semua siap"];
      if (game.phase === "discard")
        return me.owes
          ? ["Buang barang", ""]
          : [
              "Perompak datang",
              "Menunggu yang kelebihan barang membuang separuh",
            ];
      if (game.phase === "trade") {
        const t = game.trade!;
        if (mine)
          return t.wait.length
            ? ["Menunggu jawaban", deal(t)]
            : ["Pilih teman barter", deal(t)];
        return [`${who} menawar barter`, deal(t)];
      }
      if (!mine) return [`Giliran ${who}`, last.at(-1) ?? ""];
      if (
        sel !== null &&
        (mode === "kampung" ||
          mode === "bandar" ||
          mode === "keraton" ||
          mode === "ekspedisi")
      )
        return [
          mode === "keraton"
            ? "Keraton di sini?"
            : mode === "bandar"
              ? "Bandar di sini?"
              : "Kampung di sini?",
          mode === "keraton"
            ? `${palaceWorth} poin. Perompak tidak bisa masuk ke ${harvest(sel)}`
            : yields(sel),
        ];
      if (mode === "kampung")
        return [
          opening
            ? "Taruh kampung pertamamu"
            : game.phase === "town"
              ? "Taruh kampung keduamu"
              : "Pilih titik kampung",
          game.phase === "town"
            ? game.jagat
              ? "Angka merah paling sering panen. Geser peta untuk pilihan lain"
              : "Pilih sudut petak. Angka merah paling sering panen"
            : "Titik yang menyala bisa dibangun",
        ];
      if (
        mode === "jalur" &&
        sel !== null &&
        game.ocean &&
        game.phase === "main" &&
        !game.free
      ) {
        const now = total(toll(sel)),
          base = total(priceTag(game, "jalur"));
        return [
          "Jalur lewat sini?",
          `Harganya ${words(toll(sel))}${now < base ? `, murah karena ${game.season?.id === "panas" ? "musim panas" : "arus"}` : now > base ? (game.season?.id === "salju" && now === total(costOf("jalur", game.now)) ? ", hemat musim salju cuma di darat" : game.jagat && !seaEdge(map, sel) ? (map.river?.some((r) => r.includes(sel)) ? ", karena butuh jembatan sungai" : ", karena lewat tepi rimba") : ", mahal karena badai") : ""}`,
        ];
      }
      if (mode === "jalur")
        return [
          "Pilih arah jalur",
          game.phase === "route"
            ? "Menempel ke kampung yang baru kamu taruh"
            : sailable(map)
              ? "Boleh lewat darat atau laut"
              : "Ikuti sisi petak",
        ];
      if (mode === "ekspedisi")
        return [
          "Pilih pulau tujuan",
          "Kampung baru di pulau yang belum kamu tinggali",
        ];
      if (mode === "keraton")
        return ["Pilih bandar", "Yang dilingkari bisa naik jadi keraton"];
      if (mode === "bandar")
        return ["Pilih kampung", "Kampung yang dilingkari naik jadi bandar"];
      if (mode === "tikus")
        return [
          "Usir ke petak mana?",
          kata("Tikus pindah ke petak itu dan makan panennya"),
        ];
      if (mode === "sebelah" && first !== null)
        return [
          "Tukar dengan petak mana?",
          sel === null
            ? `${goodName(map.good[first])} ${map.num[first]} bertukar angka dengan petak sebelahnya`
            : `${goodName(map.good[first])} jadi ${map.num[sel]}, ${low(map.good[sel])} jadi ${map.num[first]}`,
        ];
      if (mode === "petak" && game.now?.id === "rotasi")
        return [
          "Pilih petakmu dulu",
          "Lalu pilih petak sebelah yang mau ditukar angkanya",
        ];
      if (mode === "petak" && game.now?.id === "lelang")
        return [
          sel === null
            ? "Petak mana yang mau dinaikkan?"
            : `${goodName(map.good[sel])} ${map.num[sel]} jadi ${richer(richer(map.num[sel]))}`,
          game.bid
            ? `Tawaran tertinggi ${game.bid.n} koin dari ${nameIn(view, game.bid.p)}`
            : "Belum ada yang menawar",
        ];
      if (mode === "petak") {
        const up = game.now?.id === "pupuk",
          n = sel === null ? 0 : map.num[sel];
        return [
          up ? "Pupuk petak mana?" : "Gugat petak mana?",
          sel === null
            ? `Angkanya ${up ? "naik" : "turun"} satu tingkat dan menetap`
            : `${goodName(map.good[sel])} ${n} jadi ${up ? richer(n) : poorer(n)}`,
        ];
      }
      if (mode === "ikan")
        return [
          "Panen petak mana?",
          sel === null
            ? "Bayar 1 ikan, tanpa menunggu dadu"
            : `Bayar 1 ikan, langsung dapat ${feastGain(game, view.you, sel)} ${goodName(map.good[sel]).toLowerCase()}`,
        ];
      if (mode === "teropong")
        return [
          "Arahkan teropong",
          sel === null
            ? "Pilih petak berkabut. 4 petak yang berdempetan di sana terbuka"
            : `${scopeOf(map, game.fog, sel).length} petak yang ditandai akan terbuka`,
        ];
      if (mode === "panen")
        return [
          "Pilih petak panen raya",
          "Semua yang menempel di petak itu ikut panen",
        ];
      if (mode === "perompak")
        return [
          "Pindahkan perompak",
          victims.length > 1
            ? "Rampas 1 barang dari siapa?"
            : sel === null
              ? game.jagat
                ? "Petaknya berhenti panen, dan karavan lawan di tepinya kecurian 1 muatan"
                : "Petak yang dipilih berhenti panen"
              : game.jagat
                ? shut(sel)
                : victims.length
                  ? victims[0].fish
                    ? `${nameIn(view, victims[0].id)} punya ikan, jadi rampasannya gagal`
                    : `Rampas 1 barang dari ${nameIn(view, victims[0].id)}`
                  : "Tidak ada yang bisa dirampas di sini",
        ];
      if (mode === "kuat")
        return [
          "Perkuat jembatan yang mana?",
          "Bayar 1 besi. Peluang hanyut waktu kena badai jadi jauh lebih kecil",
        ];
      if (mode === "gali")
        return [
          "Buka galian di tambang mana?",
          "Bayar 1 kayu dan 1 domba sekali. Sejak itu kampungmu ikut panen logamnya",
        ];
      if (mode === "jinak")
        return [
          "Jinakkan sapi yang mana?",
          "Bayar 1 padi. Muatan karavanmu tambah 2 untuk seterusnya",
        ];
      if (mode === "layar")
        return [
          "Berlayar ke mana?",
          sel === null
            ? `Sampai ${sailOf(game.map.size)} petak laut. Petak berkabut yang dituju langsung terbuka`
            : seaLine(game, sel),
        ];
      if (mode === "lepas")
        return [
          "Lepas kapal di mana?",
          "Di laut sebelah bangunanmu. Kapalmu cuma satu, dan tidak bisa hilang",
        ];
      if (mode === "sewa")
        return [
          "Sewa perompak untuk petak mana?",
          sel === null
            ? "Cuma petak yang semua penghuninya poinnya di atas kamu"
            : shut(sel),
        ];
      if (mode === "dalam") {
        const d = game.jagat!.deeps.find((x) => x.c === sel);
        return [
          "Gali lebih dalam di mana?",
          d
            ? `Tingkat ${d.level}: ${d.coins} koin dan ${words(d.cost as Goods)}`
            : "Bayar upah pekerja supaya tambangnya berisi lagi",
        ];
      }
      if (mode === "jagoan")
        return [
          "Jagoanmu ke mana?",
          "Pilih petak yang menyala. Berhenti di dekat monster untuk menyerangnya, atau di dekat karavanmu untuk menjaganya",
        ];
      if (mode === "bengkel" && game.jagat!.smithy)
        return [
          `Naikkan ke level ${game.jagat!.smithy + 1}?`,
          SMITHY[game.jagat!.smithy].gain,
        ];
      if (mode === "bengkel" || mode === "benteng")
        return [
          sel === null
            ? `${JOBS[mode].name} di kampung mana?`
            : `Jadikan ${JOBS[mode].name.toLowerCase()} di sini?`,
          "Permanen: kampung ini tidak bisa lagi jadi bandar atau keraton",
        ];
      if (game.phase === "roll")
        return ["Giliran kamu", "Lempar dadu untuk panen"];
      return [
        "Dagang atau bangun",
        game.free
          ? `Mandor Jalan: ${game.free} jalur gratis`
          : game.wind
            ? "Angin Muson: pasar 2 banding 1"
            : (last.at(-1) ?? ""),
      ];
    })(),
  );

  // Naik setelah semua orang dapat giliran; 0 = masih menaruh kampung awal. Di komputer tempatnya di panel kanan, di HP di pojok papan
  const panel = !portrait && h >= 480;
  const putaran = game.round > 0 && (
    <span className="rp-putaran">
      <small>Putaran</small>
      <b>{game.round}</b>
    </span>
  );
  const status = (
    <div className="rp-status" role="status">
      {shown.dice && (
        <span className="dice">
          {shown.dice.map((d, i) => (
            <Die key={i} n={d} rolling={rolling} />
          ))}
        </span>
      )}
      <div>
        <strong>{title}</strong>
        {!slim && hint && <span>{hint}</span>}
      </div>
      {panel && putaran}
      {phone && (
        <button
          type="button"
          className="rp-slim"
          aria-pressed={slim}
          onClick={toggle}
        >
          {slim ? "Lengkap" : "Ringkas"}
        </button>
      )}
    </div>
  );
  useTangan([
    ...shown.hand,
    ...(game.hand.length < GOODS.length
      ? Array<number>(GOODS.length - game.hand.length).fill(0)
      : []),
    ...METALS.map((_, m) => shown.metals[m] ?? 0),
    me.coins,
    me.fish,
  ]);
  /** Yang dihitung waktu angka 7 keluar; logam dan koin tidak ikut */
  const stok = total(shown.hand as Goods);
  const sorot = (g: number) => {
    if (cari === g) return setCari(null);
    if (!sumber(game, g).length) {
      setCari(null);
      return oops(`Belum ada petak ${low(g)} yang terbuka`);
    }
    setCari(g);
  };
  /** Koin cuma ada di Jagat Rempah dan ronde lama */
  const koin = !!game.jagat || !!game.prices || me.coins > 0;
  const hand = (
    <div
      className={`rp-hand${game.jagat ? " two-rows" : game.extra.includes("ikan") ? " seven" : koin ? "" : " lima"}`}
      role="group"
      aria-label="Barangmu"
    >
      {deret(game.hand.length).map((g) => (
        <button
          key={g}
          type="button"
          data-good={g}
          className={shown.hand[g] ? "" : "none"}
          title={`${goodName(g)}: tunjukkan petaknya`}
          aria-label={`${goodName(g)}: ${shown.hand[g]}. Tunjukkan petaknya`}
          aria-pressed={cari === g}
          onClick={() => sorot(g)}
        >
          <GoodIcon g={g} />
          <Geser game={game} g={g} />
          {game.jagat ? (
            <Punya g={g} n={shown.hand[g]} />
          ) : (
            <b>{shown.hand[g]}</b>
          )}
          <small>{goodName(g)}</small>
        </button>
      ))}
      {game.jagat &&
        METALS.map((n, m) => (
          <button
            key={n}
            type="button"
            data-good={ORE + m}
            className={shown.metals[m] ? "" : "none"}
            title={`${n}: tunjukkan petaknya`}
            aria-label={`${n}: ${shown.metals[m] ?? 0}. Tunjukkan petaknya`}
            aria-pressed={cari === ORE + m}
            onClick={() => sorot(ORE + m)}
          >
            <GoodIcon g={ORE + m} />
            <Punya g={ORE + m} n={shown.metals[m] ?? 0} />
            <small>{n}</small>
          </button>
        ))}
      {game.jagat && (
        <button
          type="button"
          className={total(game.jagat.wares as Goods) ? "" : "none"}
          aria-label={`Barang jadi: ${total(game.jagat.wares as Goods)}. Buka bengkel`}
          onClick={() => setSheet("jagat")}
        >
          <GoodIcon
            g={WARE + Math.max(0, game.jagat.wares.findIndex(Boolean))}
          />
          <b>{total(game.jagat.wares as Goods)}</b>
          <small>Barang jadi</small>
        </button>
      )}
      {koin && (
        <span data-good={COIN} className={me.coins ? "" : "none"} title="Koin">
          <Koin />
          <b>{me.coins}</b>
          <small>Koin</small>
        </span>
      )}
      {/* Paling belakang: tidak semua peta punya ikan, jadi yang lain tidak ikut bergeser */}
      {game.extra.includes("ikan") && (
        <button
          type="button"
          data-good={FISH}
          className={me.fish ? "" : "none"}
          aria-label={`Ikan: ${me.fish}. Lihat gunanya`}
          onClick={() => setSheet("ikan")}
        >
          <Fish />
          <b>{me.fish}</b>
          <small>Ikan</small>
          <em aria-hidden="true">?</em>
        </button>
      )}
    </div>
  );
  /** Perompak ada di petakku: Kapal Jaga lebih baik dipakai sebelum melempar */
  const blocked = [
    game.pirate,
    ...(game.jagat?.rents.map((x) => x.c) ?? []),
    ...(game.jagat?.lanun.map((x) => x.c) ?? []),
  ].some(
    (c) =>
      c >= 0 &&
      game.towns.some(
        (t) => t.p === view.you && GRID.cells[c].verts.includes(t.v),
      ),
  );
  const cancel = (
    <button
      className="btn"
      onClick={() => {
        setChosen(null);
        setSel(null);
      }}
    >
      Batal
    </button>
  );
  const cardsButton = (
    <button className="btn" onClick={() => setSheet("kartu")}>
      Kartu{game.cards.length > 0 && ` (${game.cards.length})`}
    </button>
  );
  const yes = game.trade?.yes ?? [];
  /** Daftar bangunan Jalur Rempah, sama di komputer dan HP */
  const builds = (live: boolean) => (
    <DaftarBangun
      game={game}
      you={view.you}
      seat={seatOf(view.you)}
      hand={shown.hand as Goods}
      live={live}
      chosen={mode}
      noRoute={noRoute}
      onPick={(id) => (id === "kartu" ? setSheet("kartu") : start(id))}
    />
  );
  const palaceButton = (
    <button
      key="keraton"
      className={`btn rp-order palace${covers(game.hand, COST.keraton) ? "" : " lack"}`}
      onClick={() => start("keraton")}
    >
      <span>Keraton</span>
      <Pile goods={COST.keraton} have={shown.hand} />
      <b>{palaceWorth} poin</b>
    </button>
  );
  const bangun = game.jagat && (
    <Bangun
      game={game}
      seat={seatOf(view.you)}
      live={settled && game.phase === "main"}
      chosen={mode === "gali" ? "galian" : mode}
      noRoute={noRoute}
      onPick={pilih}
    />
  );
  const huntButton = (
    <button
      key="gurita"
      className="btn rp-order hunt"
      onClick={() => act({ t: "harpoon" })}
    >
      <span>Tombak gurita</span>
      <Pile goods={HARPOON} />
      <b>+{HARPOON_COINS} koin</b>
    </button>
  );
  const feastButton = (
    <button
      key="ikan"
      className="btn rp-order feast"
      onClick={() => {
        setChosen("ikan");
        setSel(null);
      }}
    >
      <span>Pakai 1 ikan</span>
      <Fish />
      <b>{game.jagat ? "1 petak panen" : "1 petak langsung panen"}</b>
    </button>
  );
  const preview = portrait && !slim && !game.winner && game.round > 0;
  const auto =
    !!view.seats.find((s) => s.id === view.you)?.auto && !game.winner;
  const buttons = auto ? (
    <>
      <p className="rp-auto">Auto menyala. Bot memainkan giliranmu.</p>
      <div className="rp-row">
        <button className="btn primary" onClick={() => send("auto", false)}>
          Main sendiri lagi
        </button>
      </div>
    </>
  ) : !settled ? (
    preview && (
      <>
        {bangun || builds(false)}
        <div className="rp-row">
          <button className="btn idle" disabled>
            {mine ? "Sebentar…" : `Menunggu ${who}`}
          </button>
        </div>
      </>
    )
  ) : game.phase === "trade" ? (
    <div className="rp-row">
      <button className="btn" onClick={() => act({ t: "cancel" })}>
        Batal
      </button>
      {!game.trade!.wait.length &&
        yes.map((id) => (
          <button
            key={id}
            className="btn primary"
            onClick={() => act({ t: "deal", p: id })}
          >
            {nameIn(view, id)}
          </button>
        ))}
    </div>
  ) : mode === "perompak" && victims.length > 1 ? (
    <div className="rp-row">
      {victims.map((p) => (
        <button
          key={p.id}
          className="btn primary"
          onClick={() => {
            act({ t: "pirate", tile: sel, from: p.id });
            setSel(null);
          }}
        >
          {nameIn(view, p.id)} ({p.goods}
          {p.fish > 0 && ", ada ikan"})
        </button>
      ))}
    </div>
  ) : mode === "petak" && game.now?.id === "lelang" && sel !== null ? (
    <div className="rp-row">
      {cancel}
      {[...new Set([(game.bid?.n ?? 0) + 1, (game.bid?.n ?? 0) + 2, me.coins])]
        .filter((n) => n <= me.coins && n > (game.bid?.n ?? 0))
        .map((n) => (
          <button
            key={n}
            className="btn primary"
            onClick={() => {
              act({ t: "bid", tile: sel, n });
              setChosen(null);
              setSel(null);
            }}
          >
            {n} koin
          </button>
        ))}
    </div>
  ) : mode === "sewa" ? (
    <div className="rp-row">
      {cancel}
      {Array.from({ length: RENT_ROUNDS }, (_, k) => k + 1).map((n) => (
        <button
          key={n}
          className="btn primary jg-rent"
          disabled={sel === null || game.jagat!.metals[3] < n * RENT_GOLD}
          onClick={() => {
            act({ t: "sewa", tile: sel, rounds: n });
            setChosen(null);
            setSel(null);
          }}
        >
          <span>
            {n} putaran, {n * RENT_GOLD}
          </span>
          <GoodIcon g={ORE + 3} label />
        </button>
      ))}
    </div>
  ) : mode ? (
    <>
      {levy && sel !== null && (
        <LevyPick left={left!} pick={levy} add={add} onPick={setPicked} />
      )}
      <div className="rp-row">
        {!forced && cancel}
        <button
          className="btn primary"
          disabled={sel === null || dear || short}
          onClick={put}
        >
          {sel === null
            ? "Pilih di papan"
            : mode === "petak"
              ? ({ pupuk: "Pupuk ini", sengketa: "Gugat ini" }[
                  game.now?.id as string
                ] ?? "Pilih ini")
              : mode === "sebelah"
                ? "Tukar angkanya"
                : mode === "tikus"
                  ? "Usir ke sini"
                  : dear
                    ? "Barangmu kurang"
                    : mode === "perompak"
                      ? "Kirim ke sini"
                      : mode === "gali"
                        ? "Gali di sini"
                        : mode === "layar"
                          ? "Berlayar"
                          : mode === "lepas"
                            ? "Lepas kapal"
                            : mode === "jinak"
                              ? "Jinakkan"
                              : mode === "dalam"
                                ? "Gali lebih dalam"
                                : mode === "jagoan"
                                  ? "Jalan ke sini"
                                  : mode === "teropong"
                                    ? "Buka kabutnya"
                                    : mode === "panen" || mode === "ikan"
                                      ? "Panen di sini"
                                      : mode === "bengkel" && game.jagat?.smithy
                                        ? "Naikkan level"
                                        : "Bangun di sini"}
        </button>
      </div>
    </>
  ) : game.phase === "roll" ? (
    <>
      {preview && (bangun || builds(false))}
      <div className="rp-row">
        {game.cards.some((c) => c.ready) && cardsButton}
        <RollButton
          ready
          onRoll={toss}
          turn={view.events.at(-1)?.n ?? 0}
          hold={blocked && game.cards.some((c) => c.id === "jaga" && c.ready)}
        >
          Lempar dadu
        </RollButton>
      </div>
    </>
  ) : game.phase === "main" && game.jagat ? (
    <>
      {parts && <JagatTabs game={game} open={part} onOpen={setPart} />}
      {(parts
        ? part
          ? [part]
          : []
        : bagianOf(game)
            .map((b) => b.id)
            .filter((b) => b !== "kapal")
      ).map((b) => (
        <section
          key={b}
          className="jg-part"
          aria-label={bagianOf(game).find((x) => x.id === b)!.name}
        >
          {parts && b === "bangun" && bangun}
          <JagatActions
            game={game}
            part={b}
            first={
              b === "bangun"
                ? null
                : b === "jagoan"
                  ? game.ocean?.hit && huntButton
                  : game.spots.feast.length > 0 && feastButton
            }
            onSwap={() => setSheet("tukar")}
            onWalk={() => {
              setChosen(chosen === "jagoan" ? null : "jagoan");
              setSel(null);
            }}
            onDeep={() => {
              setChosen("dalam");
              setSel(null);
            }}
            onShoo={() => {
              setChosen("tikus");
              setSel(null);
            }}
            onTame={() => {
              setChosen("jinak");
              setSel(
                game.jagat!.tame.length === 1 ? game.jagat!.tame[0] : null,
              );
            }}
            onRent={() => {
              setChosen("sewa");
              setSel(null);
            }}
            onSail={sail}
            onBuy={launch}
            onBrace={() => {
              setChosen("kuat");
              setSel(null);
            }}
            onOpen={() => setSheet("jagat")}
            onTrade={() => openCity(null)}
            last={!parts && b === "dagang" && cardsButton}
          />
        </section>
      ))}
      <div className="rp-row">
        {parts && cardsButton}
        <button className="btn primary" onClick={() => act({ t: "end" })}>
          Selesai
        </button>
      </div>
    </>
  ) : game.phase === "main" ? (
    <>
      {(game.order?.can ||
        game.ocean?.hit ||
        game.spots.feast.length > 0 ||
        game.spots.tend.length > 0 ||
        game.can.pick ||
        game.spots.rat.length > 0 ||
        game.spots.palace.length > 0) && (
        <div className="rp-extra">
          {game.spots.palace.length > 0 && palaceButton}
          {game.order?.can && (
            <button
              className="btn rp-order"
              onClick={() => act({ t: "order" })}
            >
              <span>Setor pesanan</span>
              <Pile goods={game.order.want} />
              <b>+1 poin</b>
            </button>
          )}
          {game.ocean?.hit && huntButton}
          {game.spots.tend.length > 0 && (
            <button
              className="btn rp-order tend"
              onClick={() => {
                setChosen("petak");
                setSel(null);
              }}
            >
              <span>{hapName(game.now!)}</span>
              <b>
                {game.now?.id === "lelang"
                  ? `tawar, minimal ${(game.bid?.n ?? 0) + 1} koin`
                  : "pilih 1 petak"}
              </b>
            </button>
          )}
          {game.can.pick && (
            <button
              className="btn rp-order tend"
              onClick={() => setSheet("pilih")}
            >
              <span>{hapName(game.now!)}</span>
              <b>pilih 1 barang</b>
            </button>
          )}
          {game.spots.rat.length > 0 && (
            <button
              className="btn rp-order rat"
              onClick={() => {
                setChosen("tikus");
                setSel(null);
              }}
            >
              <span>Usir tikus</span>
              <Pile goods={SHOO} />
            </button>
          )}
          {game.spots.feast.length > 0 && feastButton}
        </div>
      )}
      {phone && builds(true)}
      <div className="rp-row">
        <button className="btn" onClick={() => setSheet("tukar")}>
          Tukar
        </button>
        {cardsButton}
        <button className="btn primary" onClick={() => act({ t: "end" })}>
          Selesai
        </button>
      </div>
    </>
  ) : null;
  const top = (
    <TopBar view={view}>
      {game.jagat && view.code && !game.winner && (
        <button className="link" onClick={() => send("pause", true)}>
          Jeda
        </button>
      )}
      <button className="link" onClick={() => setSheet("panduan")}>
        Panduan
      </button>
    </TopBar>
  );
  const tempat = tempatOf(game, mode, first),
    spots = tempat && letak(map.size, tempat);
  // Menaruh kampung pertama butuh seluruh petanya, jadi papannya tidak diredupkan
  const nama =
      game.jagat && mode && game.phase === "main" ? KELILING[mode] : undefined,
    tour = nama && tempat ? urutan(map.size, tempat) : [],
    stop = sel === null ? -1 : tour.indexOf(sel);
  const [aim, setAim] = useState<XY | null>(null);
  const quiet = useSyncExternalStore(stillness.watch, still);
  const board = (
    <Camera
      view={viewOf(map)}
      spots={spots}
      aim={aim}
      rim={nama ? 62 : 0}
      stay={!!game.jagat || (mine && game.map.size === "besar")}
      focus={
        game.jagat && game.phase === "town" && spots
          ? choice(game, view.you)
          : null
      }
      start={
        game.jagat && game.phase !== "town" && game.phase !== "route"
          ? GRID.verts[game.towns.find((t) => t.p === view.you)?.v ?? -1]
          : null
      }
      head={game.season ? 50 : 0}
      over={
        <>
          <div className="rp-pojok">
            <Clock hour={hourOf(game)} />
            {!panel && putaran}
            {game.jagat && view.code && !game.winner && (
              <AutoButton on={auto} />
            )}
            {game.jagat?.musim && !game.winner && (
              <MusimPill game={game} onOpen={() => setSheet("musim")} />
            )}
            {game.jagat?.alam && !game.winner && (
              <AlamPill game={game} onOpen={() => setSheet("alam")} />
            )}
            {game.jagat?.langit && !game.winner && (
              <SkyPill game={game} onOpen={() => setSheet("langit")} />
            )}
            {game.jagat?.fleet && !game.winner && (
              <FleetPill game={game} onOpen={() => setSheet("armada")} />
            )}
            {game.season && (
              <SeasonPill
                season={game.season}
                onOpen={() => setSheet("musim")}
              />
            )}
          </div>
          {/* Di layar lebar tombol kapal ada di atas laut, dekat kapalnya */}
          {game.jagat &&
            !parts &&
            !auto &&
            settled &&
            game.phase === "main" &&
            !mode &&
            !game.winner &&
            sails(game) && (
              <div className="jg-dermaga" role="group" aria-label="Kapal">
                <ShipButtons game={game} onBuy={launch} onSail={sail} />
              </div>
            )}
          {nama && tour.length > 1 && (
            <Keliling
              nama={nama}
              n={stop}
              dari={tour.length}
              onGo={(n) => {
                setSel(tour[n]);
                setAim({
                  ...letak(map.size, { ...tempat!, ids: [tour[n]] })[0],
                });
              }}
            />
          )}
          {roll && <Dice roll={roll} />}
          <KabarSplash
            view={view}
            game={game}
            busy={busy}
            close={game.players.flatMap((p, i) =>
              near(game, i) && (!game.extra.includes("tim") || i < 2)
                ? [{ p: p.id, left: Math.max(1, toGo(game, i)), seat: i }]
                : [],
            )}
          />
        </>
      }
    >
      {(u) => (
        <>
          <Land
            map={map}
            season={game.season?.id ?? game.jagat?.musim?.id}
            streams={game.jagat?.streams}
            city={game.jagat?.cities.map((x) => x.c)}
            haze={game.jagat?.haze}
            fog={game.jagat && game.fog}
            peek={
              game.jagat?.langit?.kind === "cerah" && game.jagat.langit.on
                ? game.jagat.langit.peek
                : undefined
            }
          />
          <Board
            onCity={openCity}
            onLand={(c) => {
              setLand(c);
              setSheet("lahan");
            }}
            onPond={() => setSheet("ikan")}
            onSail={sail}
            game={game}
            mode={mode}
            sel={sel}
            seatOf={seatOf}
            first={mode === "sebelah" ? first : null}
            cari={mode ? null : cari}
            onPick={(n) =>
              sel === n &&
              !(mode === "perompak" && victims.length > 1) &&
              mode !== "sewa"
                ? put()
                : setSel(n)
            }
          />
          <Panen game={game} u={u} seatOf={seatOf} />
          <Life
            key={quiet ? "diam" : "gerak"}
            game={game}
            u={u}
            hit={hit}
            asleep={asleep}
            seatOf={seatOf}
            nameOf={(id) => nameIn(view, id)}
          />
          {nama && tour.length > 0 && (
            <Redup
              u={u}
              view={viewOf(map)}
              size={map.size}
              tempat={tempat!}
              sel={sel}
              besar={!["jalur", "kampung", "ekspedisi"].includes(mode!)}
              jalur={
                mode === "jalur" || mode === "kampung"
                  ? game.routes.filter((r) => r.p === view.you).map((r) => r.e)
                  : []
              }
              warna={`var(--s${seatOf(view.you)})`}
              nada={mode === "jalur" ? tollOf(game) : undefined}
            />
          )}
        </>
      )}
    </Camera>
  );
  const tense = game.players.some((_, i) => near(game, i));
  useEffect(() => {
    setPace(tense ? 1.09 : 1);
    return () => setPace(1);
  }, [tense]);
  const ramai = game.towns.length >= RAMAI,
    jam = hourOf(game);
  // Di peta yang ramai, suasananya berganti setelah dadu dan panennya selesai: selama memudar, seluruh papan terbagi jadi beberapa lapis
  const [tunda, setTunda] = useState(jam);
  useEffect(() => {
    if (tunda === jam) return;
    const t = setTimeout(() => setTunda(jam), busy || rolling ? 6000 : 300);
    return () => clearTimeout(t);
  }, [jam, tunda, busy, rolling]);
  const hour = ramai ? tunda : jam,
    theme = themesOn(game.map.size, game.extra)[0],
    root = `rempah${game.jagat ? " jagat" : ""}${parts && part && mine && game.phase === "main" && !mode ? " aksi" : ""} h${hour}${theme ? ` t-${theme}` : ""}${asleep ? " asleep" : ""}${ramai ? " ramai" : ""}${storm ? " storm" : ""}${tense ? " tense" : ""}`;
  const scene = (
    <>
      <Water />
      {tense && <div className="rp-tense" aria-hidden="true" />}
      {!quiet && <Sky />}
      {game.now && <Weather key={game.now.id} hap={game.now.id} />}
      {game.jagat?.langit?.on && !game.winner && (
        <div
          className={`jg-langit ${game.jagat.langit.kind}`}
          aria-hidden="true"
        />
      )}
      {game.season && !game.now && (
        <SeasonSky key={game.season.id} id={game.season.id} />
      )}
      {storm > 0 && (
        <div
          key={storm}
          className="rp-storm"
          aria-hidden="true"
          onAnimationEnd={() => setStorm(0)}
        />
      )}
    </>
  );
  const players = (
    <Players
      view={view}
      game={game}
      goods={shown.goods}
      onTeam={() => setSheet("tim")}
      onWho={setIntip}
    />
  );
  const kabar = (
    <>
      <KabarBar game={game} onOpen={() => setSheet("kabar")} />
      {game.jagat && (
        <JagatBar
          view={view}
          game={game}
          onOpen={() => setSheet("jagat")}
          onTrade={() => openCity(null)}
          onNews={() => setSheet("berita")}
          onMissions={() => setSheet("misi")}
          onPasar={() => setSheet("pasar")}
        />
      )}
    </>
  );
  const asked = game.phase === "trade" && !!game.trade?.wait.includes(view.you),
    owes = game.phase === "discard" && !locked ? me.owes : 0;
  const alert = asked
    ? "Ada tawaran barter."
    : owes
      ? "Kamu harus membuang barang."
      : settled
        ? "Giliranmu."
        : "";
  return (
    <Skins.Provider value={skins}>
      <Frame portrait={portrait} short={h < 480} cardW={80} room="rp-room">
        {portrait ? (
          <div className={`${root}${slim ? " slim" : ""}`}>
            {scene}
            {top}
            {players}
            {kabar}
            {board}
            <div className="rp-dock">
              {status}
              {hand}
              <div className="rp-actions">{buttons}</div>
            </div>
          </div>
        ) : (
          <div className={`${root}${slim ? " slim" : ""}`}>
            {scene}
            {board}
            <aside className="rp-panel">
              {top}
              {players}
              {kabar}
              {!slim && (
                <ul className="log" aria-hidden="true">
                  {last.slice(game.jagat ? -16 : -5).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              )}
              {status}
              {!phone ? (
                <div className={game.jagat ? "jg-gudang" : "rp-gudang"}>
                  <h3>
                    Barangmu
                    <small
                      className={
                        stok > safeOf(game.map.size) ? "penuh" : undefined
                      }
                    >
                      {stok} barang, batas aman {safeOf(game.map.size)}
                    </small>
                  </h3>
                  {hand}
                  {!parts && game.round > 0 && !game.winner && !auto && bangun}
                  {!game.jagat &&
                    !game.winner &&
                    builds(mine && settled && game.phase === "main" && !auto)}
                </div>
              ) : (
                hand
              )}
              <div className="rp-actions">{buttons}</div>
            </aside>
          </div>
        )}
        {sheet === "tukar" && settled && game.phase === "main" && (
          <TradeSheet view={view} game={game} onClose={() => setSheet(null)} />
        )}
        {sheet === "kartu" && settled && (
          <CardSheet
            game={game}
            onClose={() => setSheet(null)}
            onFarm={() => {
              setChosen("panen");
              setSel(null);
            }}
            onScope={() => {
              setChosen("teropong");
              setSel(null);
            }}
            onSail={() => {
              setChosen("ekspedisi");
              setSel(null);
            }}
          />
        )}
        {sheet === "pilih" && settled && game.can.pick && (
          <PickSheet game={game} onClose={() => setSheet(null)} />
        )}
        {sheet === "ikan" && !asked && !owes && (
          <FishSheet
            view={view}
            game={game}
            onUse={() => {
              setChosen("ikan");
              setSel(null);
            }}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "musim" && game.season && !asked && !owes && (
          <SeasonSheet game={game} onClose={() => setSheet(null)} />
        )}
        {intip && !asked && !owes && (
          <PoinSheet
            view={view}
            game={game}
            id={intip}
            onClose={() => setIntip(null)}
          />
        )}
        {sheet === "tim" && !asked && !owes && (
          <TeamSheet view={view} game={game} onClose={() => setSheet(null)} />
        )}
        {sheet === "kabar" && !asked && !owes && (
          <KabarSheet view={view} game={game} onClose={() => setSheet(null)} />
        )}
        {sheet !== "panduan" && asked && (
          <OfferAnswer view={view} game={game} />
        )}
        {sheet !== "panduan" && owes > 0 && (
          <DiscardSheet view={view} game={game} owes={owes} />
        )}
        {sheet === "jagat" && !asked && !owes && (
          <JagatSheet
            view={view}
            game={game}
            onBuild={() => {
              setChosen("bengkel");
              setSel(null);
            }}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "berita" &&
          game.jagat &&
          !asked &&
          !owes &&
          game.phase !== "rest" && (
            <NewsSheet view={view} game={game} onClose={() => setSheet(null)} />
          )}
        {game.phase === "rest" &&
          !busy &&
          !game.winner &&
          sheet !== "panduan" && (
            <RestSheet key={game.jagat!.act} view={view} game={game} />
          )}
        {sheet === "musim" && game.jagat?.musim && !asked && !owes && (
          <MusimSheet game={game} onClose={() => setSheet(null)} />
        )}
        {sheet === "langit" && game.jagat?.langit && !asked && !owes && (
          <SkySheet view={view} game={game} onClose={() => setSheet(null)} />
        )}
        {sheet === "armada" && game.jagat?.fleet && !asked && !owes && (
          <FleetSheet view={view} game={game} onClose={() => setSheet(null)} />
        )}
        {sheet === "pasar" && game.jagat?.pasar && !asked && !owes && (
          <PasarSheet view={view} game={game} onClose={() => setSheet(null)} />
        )}
        {sheet === "misi" && game.jagat && !asked && !owes && (
          <MissionSheet
            view={view}
            game={game}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "alam" && game.jagat?.alam && !asked && !owes && (
          <AlamSheet view={view} game={game} onClose={() => setSheet(null)} />
        )}
        {sheet === "lahan" && !asked && !owes && (
          <LandSheet game={game} tile={land} onClose={() => setSheet(null)} />
        )}
        {sheet === "dagang" && game.jagat && !asked && !owes && (
          <DagangSheet
            view={view}
            game={game}
            first={town}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "panduan" &&
          (game.jagat ? (
            <JagatGuide
              size={game.map.size}
              goal={game.goal}
              alert={alert}
              live={{ game, you: view.you }}
              onClose={() => setSheet(null)}
            />
          ) : (
            <RempahGuide
              size={game.map.size}
              goal={game.goal}
              alert={alert}
              onClose={() => setSheet(null)}
            />
          ))}
      </Frame>
    </Skins.Provider>
  );
}
