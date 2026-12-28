// Bagian layar yang cuma ada di Jagat Rempah: jagoan dan monster di papan, tombol-tombolnya, dan lembar bengkel.
// Papan, dagang, dan sisanya memakai Rempah.tsx.
import {
  affords,
  BEASTS,
  CASH,
  COW_LOAD,
  COWS_MAX,
  DIG,
  FODDER,
  RENT_GOLD,
  RECRUIT,
  GEAR,
  GEAR_IDS,
  JAGAT_KERATON,
  JOB_IDS,
  JOBS,
  wildOn,
  jobPrice,
  SMITHY,
  SHIELDS,
  VAULT,
  WARE_MAX,
  WARES,
  type Beast,
  type Gear,
  type Job,
} from "../../server/src/jagat-data";
import type {
  JagatView,
  RempahView,
  RoomView,
} from "../../server/src/protocol";
import {
  covers,
  gridOf,
  icy,
  safeOf,
  METALS,
  ORE,
  WARE,
  type Goods,
} from "../../server/src/rempah-map";
import { SHOO } from "../../server/src/rempah-darat";
import { HamaMark, HamaPic } from "./hama";
import { goodName, hama, kata } from "./rasa";
import { useEffect, useState, type ReactNode } from "react";
import { Akun } from "./Akun";
import { refresh, useKoleksi } from "./koleksi";
import { Modal } from "./Modal";
import { act, send } from "./net";
import { nameIn } from "./parts";
import { AlamPieces } from "./JagatAlam";
import { MusimMarks } from "./JagatMusim";
import { dagangLine, DagangPieces } from "./JagatDagang";
import { FleetPieces, missionsLeft } from "./JagatArmada";
import { ShipButtons, Ships } from "./JagatKapal";
import { GoodIcon, Koin, Pile, SapiArt, SapiIcon } from "./rempahart";
import "./rempah.css";
import "./jagat.css";

/** Bahan dan besi jadi satu deret ikon */
const withOre = (cost: Goods, metal: number[]) => [...cost, ...metal];
const NOTHING: Goods = [0, 0, 0, 0, 0, 0, 0];

export const BeastArt = ({ kind }: { kind: Beast }) =>
  kind === "babi" ? (
    <g stroke="#2a1c12" strokeWidth=".035" strokeLinejoin="round">
      <ellipse cx="0" cy=".04" rx=".3" ry=".2" fill="#8a5a3c" />
      <path d="M-.3 0L-.44-.04-.42.12-.26.12z" fill="#b57b58" />
      <path
        d="M-.34.1l-.05-.1M-.3.11l-.01-.09"
        stroke="#fff"
        strokeWidth=".04"
        fill="none"
      />
      <path d="M-.18-.13l.04-.14.1.1z" fill="#6b4029" />
      <circle cx="-.22" cy="-.02" r=".03" fill="#1b1512" stroke="none" />
      <path d="M-.14.22v.1M.02.24v.1M.18.2v.1" strokeWidth=".06" fill="none" />
      <path d="M-.04-.16l.06-.08.04.08.06-.07.03.08" fill="#4a2a18" />
    </g>
  ) : kind === "gendruwo" ? (
    <g stroke="#1b1512" strokeWidth=".035" strokeLinejoin="round">
      <path
        d="M-.28.34C-.34.04-.3-.24 0-.28.3-.24.34.04.28.34z"
        fill="#3c6b46"
      />
      <path
        d="M-.2-.2L-.32-.44-.08-.27zM.2-.2L.32-.44.08-.27z"
        fill="#e8dfc4"
      />
      <circle cx="-.09" cy="-.08" r=".055" fill="#ffdb3d" />
      <circle cx=".09" cy="-.08" r=".055" fill="#ffdb3d" />
      <path
        d="M-.13.07Q0 .17.13.07L.08.07.05.13.01.08-.04.13-.08.07z"
        fill="#fff"
      />
    </g>
  ) : (
    <g stroke="#1b1512" strokeWidth=".035" strokeLinejoin="round">
      <path
        d="M-.14-.02L-.5-.34-.42-.06-.54.02-.3.14zM.14-.02L.5-.34.42-.06.54.02.3.14z"
        fill="#c4432f"
      />
      <path
        d="M-.22.34C-.3.04-.14-.1-.12-.2-.24-.34-.08-.52.06-.44.24-.4.3-.3.2-.22L.06-.18C.04-.08.28.04.22.34z"
        fill="#e2572f"
      />
      <path
        d="M-.06-.46L-.12-.62.02-.5zM.08-.45L.14-.6.17-.42z"
        fill="#ffd34d"
      />
      <circle cx=".06" cy="-.33" r=".035" fill="#ffe14d" />
      <path
        d="M-.04.02h.1M-.06.14h.16"
        stroke="#ffd9a0"
        strokeWidth=".05"
        fill="none"
      />
    </g>
  );

/** Jagoan: orang bertombak dengan warna pemiliknya */
export const HeroArt = ({
  seat,
  out = false,
}: {
  seat: number;
  out?: boolean;
}) => (
  <g
    className={out ? "jg-out" : ""}
    stroke="#1b1512"
    strokeWidth=".035"
    strokeLinejoin="round"
  >
    <path d="M.2.24V-.42" stroke="#6f4a22" strokeWidth=".05" />
    <path d="M.2-.56L.27-.42H.13z" fill="#dfe4ee" />
    <path
      d="M-.2.26C-.2-.02-.1-.1 0-.1S.2-.02.2.26z"
      fill={`var(--s${seat})`}
    />
    <circle cy="-.22" r=".13" fill="#f2c99a" />
    <path d="M-.14-.26Q0-.46.14-.26z" fill={`var(--s${seat})`} />
  </g>
);

const Bar = ({
  hp,
  max,
  color,
}: {
  hp: number;
  max: number;
  color: string;
}) => (
  <g transform="translate(-.3 .36)">
    <rect width=".6" height=".09" rx=".045" fill="#1b1512" />
    <rect
      x=".012"
      y=".012"
      width={0.576 * (hp / max)}
      height=".066"
      rx=".033"
      fill={color}
    />
  </g>
);

/** Lapisan di papan. Tidak menangkap ketukan, supaya petak dan titik di bawahnya tetap bisa dipilih */
export function JagatPieces({
  game,
  seatOf,
  onCity,
  onSail,
}: {
  /** Kapalku diketuk */ onSail?: () => void;
  game: RempahView;
  seatOf: (id: string) => number;
  /** Kota diketuk; kosong waktu sedang memilih tempat */ onCity?: (
    city: number,
  ) => void;
}) {
  const { cells } = gridOf(game.map.size),
    j = game.jagat!;
  const hex = (x: number, y: number, r: number) =>
    Array.from(
      { length: 6 },
      (_, k) =>
        `${x + r * Math.cos((Math.PI / 3) * k - Math.PI / 2)},${y + r * Math.sin((Math.PI / 3) * k - Math.PI / 2)}`,
    ).join(" ");
  return (
    <g className="jg-layer">
      {game.jagat!.musim && <MusimMarks game={game} />}
      <AlamPieces game={game} />
      {j.lairs.map((c) => (
        <g
          key={`l${c}`}
          className="jg-lair"
          transform={`translate(${cells[c].x + 0.5} ${cells[c].y - 0.28})`}
        >
          <circle r=".2" />
          <path d="M-.13.08C-.13-.1-.07-.13 0-.13S.13-.1.13.08z" />
        </g>
      ))}
      {j.areas.map((c) => (
        <polygon
          key={`a${c}`}
          className="jg-area"
          points={hex(cells[c].x, cells[c].y, 0.86)}
        />
      ))}
      {j.mines.map((m) => (
        <g
          key={`m${m.c}`}
          className={`jg-mine${m.closing ? " shut" : m.left === 1 ? " low" : ""}`}
          transform={`translate(${cells[m.c].x} ${cells[m.c].y - 0.62})`}
        >
          <rect x="-.36" y="-.15" width=".72" height=".3" rx=".15" />
          <text y=".075">
            {m.closing
              ? "habis"
              : `${m.left}${m.level > 1 ? ` ▼${m.level}` : ""}`}
          </text>
          {m.digs.map((id, i) => (
            <circle
              key={id}
              cx={(i - (m.digs.length - 1) / 2) * 0.15}
              cy=".23"
              r=".06"
              fill={`var(--s${seatOf(id)})`}
            />
          ))}
        </g>
      ))}
      {j.herds.map((c) => (
        <g
          key={`s${c}`}
          className="jg-herd"
          transform={`translate(${cells[c].x} ${cells[c].y - 0.02})`}
        >
          <ellipse cy=".2" rx=".55" ry=".1" />
          <g transform="translate(-.5 -.28) scale(.021)">
            <SapiArt />
          </g>
          <g transform="translate(.5 -.2) scale(-.019 .019)">
            <SapiArt />
          </g>
        </g>
      ))}
      <DagangPieces game={game} seatOf={seatOf} onCity={onCity} />
      <FleetPieces game={game} />
      <Ships game={game} seatOf={seatOf} onSail={onSail} />
      {j.monsters.map((m) => (
        <g
          key={m.id}
          className={`jg-beast${m.kind === "naga" ? " boss" : ""}`}
          style={{
            transform: `translate(${cells[m.at].x}px, ${cells[m.at].y - 0.14}px)`,
          }}
        >
          <g transform={m.kind === "naga" ? "scale(1.2)" : ""}>
            <BeastArt kind={m.kind} />
          </g>
          <Bar hp={m.hp} max={m.max} color="#ff5a4d" />
        </g>
      ))}
      {j.heroes
        .filter((h) => !h.out)
        .map((h) => {
          const seat = seatOf(h.p),
            same = j.heroes.filter((x) => !x.out && x.at === h.at),
            k = same.findIndex((x) => x.p === h.p),
            beast = j.monsters.some((m) => m.at === h.at);
          // Beberapa jagoan di satu petak berjajar, dan minggir kalau ada monsternya
          const x =
              cells[h.at].x +
              (k - (same.length - 1) / 2) * 0.34 +
              (beast ? 0.45 : 0),
            y = cells[h.at].y + (beast ? 0.2 : -0.18);
          return (
            <g
              key={h.p}
              className="jg-hero"
              style={{ transform: `translate(${x}px, ${y}px)` }}
            >
              <ellipse cy=".27" rx=".24" ry=".07" fill="#10141c" opacity=".3" />
              <HeroArt seat={seat} out={h.out} />
              {h.hp < h.max && <Bar hp={h.hp} max={h.max} color="#46d17a" />}
            </g>
          );
        })}
    </g>
  );
}

/** Bot memainkan giliranku. Khusus yang punya akun: tamu diajak masuk atau daftar dulu */
export function AutoButton({ on }: { on: boolean }) {
  const k = useKoleksi(),
    [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!k)
      refresh().catch(() => {
        /* tanpa internet, atau akunnya belum dinyalakan */
      });
  }, []);
  const locked = !on && !k?.akun;
  return (
    <>
      <button
        type="button"
        className="rp-autobtn"
        aria-pressed={on}
        aria-label={locked ? "Auto, khusus yang punya akun" : undefined}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => (locked && k ? setAsking(true) : send("auto", !on))}
      >
        {locked && (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M7 11V8a5 5 0 0 1 10 0v3"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.600"
            />
            <rect
              x="4"
              y="11"
              width="16"
              height="10"
              rx="2.500"
              fill="currentColor"
            />
          </svg>
        )}
        Auto
      </button>
      {asking && !k?.akun && (
        <Modal
          label="Auto khusus akun"
          onClose={() => setAsking(false)}
          className="info"
        >
          <h2>Auto khusus yang punya akun</h2>
          <p>
            Kamu main sebagai tamu. Masuk atau buat akun dulu, mejamu tetap
            jalan.
          </p>
          <AkunChoice />
          <button className="btn" onClick={() => setAsking(false)}>
            Nanti saja
          </button>
        </Modal>
      )}
    </>
  );
}
function AkunChoice() {
  const [open, setOpen] = useState<"masuk" | "daftar" | null>(null);
  return (
    <>
      <div className="choices">
        <button type="button" className="btn" onClick={() => setOpen("masuk")}>
          Masuk
        </button>
        <button
          type="button"
          className="btn primary"
          onClick={() => setOpen("daftar")}
        >
          Buat akun
        </button>
      </div>
      {open && <Akun start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Satu baris tentang jagoanku; ditekan untuk melihat semuanya */
export function JagatBar({
  view,
  game,
  onOpen,
  onTrade,
  onNews,
  onMissions,
}: {
  onMissions: () => void;
  onNews: () => void;
  view: RoomView;
  game: RempahView;
  onOpen: () => void;
  onTrade: () => void;
}) {
  const j = game.jagat!,
    h = j.heroes.find((x) => x.p === view.you);
  return (
    <div className="jg-bars">
      <button
        type="button"
        className="jg-bar"
        onClick={onOpen}
        aria-label={
          wildOn(game.map.size) ? "Jagoan dan bengkel" : "Bengkel dan logam"
        }
      >
        {h ? (
          <span>
            <b>Lv {h.level}</b>
            <i className="hp">
              {"♥".repeat(h.hp)}
              <u>{"♥".repeat(Math.max(0, h.max - h.hp))}</u>
            </i>
          </span>
        ) : (
          <span>Bengkel</span>
        )}
        <span className="more">{h?.out ? "Gugur" : ""} ›</span>
      </button>
      <button
        type="button"
        className="jg-bar"
        onClick={onTrade}
        aria-label={`Kota dagang. ${dagangLine(view, game)}`}
      >
        <span>{dagangLine(view, game)}</span>
        <span className="more">›</span>
      </button>
      {j.quests.length > 0 && (
        <button
          type="button"
          className="jg-bar"
          onClick={onMissions}
          aria-label={`Misi penjelajah, ${missionsLeft(game)} masih terbuka`}
        >
          <span>Misi {missionsLeft(game)}</span>
          <span className="more">›</span>
        </button>
      )}
      <button type="button" className="jg-bar" onClick={onNews}>
        <span>Kabar</span>
        <span className="more">›</span>
      </button>
    </div>
  );
}

/** Tambahan harga karena inflasi, di sebelah harga pokoknya */
export const Naik = ({ game }: { game: RempahView }) => {
  const n = game.jagat?.inflasi.add ?? 0;
  return n ? (
    <em className="jg-naik" aria-label={`tambah ${n} barang apa saja`}>
      +{n}
    </em>
  ) : null;
};
/** Bengkel yang sudah ada naik level lewat tombol yang sama */
export const jobName = (game: RempahView, id: Job) => {
  const n = game.jagat!.smithy;
  return id === "bengkel" && n
    ? `Bengkel lv ${Math.min(n + 1, SMITHY.length)}`
    : JOBS[id].name;
};
export const priceOf = (game: RempahView, id: Job) => {
  const { cost, metal } = jobPrice(id, game.jagat!.smithy);
  return withOre(cost, metal);
};
/** Alasan singkat di tombol yang belum bisa dipakai */
export const Why = ({
  game,
  what,
}: {
  game: RempahView;
  what: keyof JagatView["why"];
}) => {
  const w = game.jagat?.why[what];
  return w ? <small className="jg-why">{kata(w.short)}</small> : null;
};
/** Kabar inflasi: tambahan sekarang dan kapan naik lagi */
export function naikLine(game: RempahView) {
  const { add, tilt, next } = game.jagat!.inflasi,
    soon =
      next &&
      `${add ? "naik" : "harga naik"} jadi +${Math.max(0, next.add + tilt)} di putaran ${next.from}`;
  return [
    add
      ? `+${add} barang tiap bangunan${tilt > 0 ? ` (+${tilt} karena bangunanmu banyak)` : tilt < 0 ? ` (−${-tilt} karena bangunanmu sedikit)` : ""}`
      : "",
    soon ?? "",
  ]
    .filter(Boolean)
    .join(", ");
}
/** Memilih barang untuk membayar tambahannya; `left` = sisa setelah harga pokok */
export function LevyPick({
  left,
  pick,
  add,
  onPick,
}: {
  left: number[];
  pick: number[];
  add: number;
  onPick: (xs: number[]) => void;
}) {
  const n = pick.reduce((a, x) => a + x, 0),
    put = (i: number, d: number) =>
      onPick(pick.map((x, k) => (k === i ? x + d : x)));
  return (
    <div
      className="jg-levy"
      role="group"
      aria-label={`Bayar ${add} barang tambahan`}
    >
      <p>
        <b>Harga naik: bayar {add} barang tambahan</b>
        <span>
          {n}/{add}
        </span>
      </p>
      <div>
        {left.map(
          (x, i) =>
            x > 0 && (
              <span key={i} className={pick[i] ? "on" : ""}>
                <button
                  type="button"
                  aria-label={`Kurangi ${goodName(i)}`}
                  disabled={!pick[i]}
                  onClick={() => put(i, -1)}
                >
                  −
                </button>
                <i>
                  <GoodIcon g={i} />
                  <b>{pick[i]}</b>
                  <small>/{x}</small>
                </i>
                <button
                  type="button"
                  aria-label={`Tambah ${goodName(i)}`}
                  disabled={pick[i] >= x || n >= add}
                  onClick={() => put(i, 1)}
                >
                  +
                </button>
              </span>
            ),
        )}
      </div>
    </div>
  );
}

/** Di HP tombolnya dibagi, supaya petanya tetap kelihatan. Bagian Jagoan cuma ada kalau monster dan jagoannya menyala */
export type Bagian = "bangun" | "jagoan" | "dagang" | "kapal";
/** Kapal cuma ada di peta yang lautnya bisa dilayari */
export const sails = (game: RempahView) => !!game.ocean && !icy(game.map.size);
/** Zaman Perompak: lanun yang sedang menutup petak, dan petak yang akan didatangi berikutnya */
export const LanunPieces = ({ game }: { game: RempahView }) => {
  const { cells } = gridOf(game.map.size);
  return (
    <>
      {game.jagat!.hama >= 0 && (
        <g
          className="jg-incar"
          transform={`translate(${cells[game.jagat!.hama].x} ${cells[game.jagat!.hama].y})`}
          role="img"
          aria-label={kata("Hama akan datang ke petak ini")}
        >
          <circle r=".78" />
          <g className="hama" transform="translate(.18 -.74) scale(.0115)">
            <circle cx="24" cy="24" r="31" />
            <HamaMark />
          </g>
        </g>
      )}
      {game.jagat!.lanun.map((x, i) => (
        <g key={i}>
          {x.next >= 0 && (
            <g
              className="jg-incar"
              transform={`translate(${cells[x.next].x} ${cells[x.next].y})`}
              role="img"
              aria-label="Lanun akan datang ke petak ini"
            >
              <circle r=".78" />
              <path
                d="M-.13 0H.13L.09.09H-.09zM-.01 0V-.17L.1-.03z"
                transform="translate(.52 -.42) scale(1.25)"
              />
            </g>
          )}
          {x.c >= 0 && (
            <Lanun
              x={cells[x.c].x + (x.c === game.pirate ? 0.4 : 0)}
              y={cells[x.c].y - 0.42}
            />
          )}
        </g>
      ))}
    </>
  );
};
/** Kapal lanun: layar merah, supaya beda dari perompak biasa yang hitam */
export const Lanun = ({ x, y }: { x: number; y: number }) => (
  <g
    className="rp-pirate jg-lanun"
    style={{ transform: `translate(${x}px, ${y}px)` }}
  >
    <circle r=".43" />
    <path className="hull" d="M-.3.1H.3L.19.27H-.19z" />
    <path
      className="sail"
      d="M-.02.06V-.32C.16-.27.24-.12.22.06zM-.06.06V-.2C-.18-.14-.24-.04-.24.06z"
    />
  </g>
);
export const bagianOf = (game: RempahView): { id: Bagian; name: string }[] => [
  { id: "bangun", name: "Bangun" },
  ...(wildOn(game.map.size) ? [{ id: "jagoan" as const, name: "Jagoan" }] : []),
  { id: "dagang", name: "Dagang" },
  ...(sails(game) ? [{ id: "kapal" as const, name: "Kapal" }] : []),
];
const canCraft = (game: RempahView) => {
  const j = game.jagat!;
  return j.makes.some(
    (w) =>
      j.wares[w] < WARE_MAX &&
      covers(
        withOre(game.hand, j.metals),
        withOre(WARES[w].cost, WARES[w].metal),
      ),
  );
};
const canShip = (game: RempahView) => {
  const j = game.jagat!;
  return j.trips.length > 0 && !j.caravans.some((x) => x.p === game.turn);
};

/** Pilihan bagian; yang ditekan lagi ditutup. Titik = ada yang bisa dilakukan di sana sekarang */
export function JagatTabs({
  game,
  open,
  onOpen,
}: {
  game: RempahView;
  open: Bagian | null;
  onOpen: (b: Bagian | null) => void;
}) {
  const j = game.jagat!,
    have = withOre(game.hand, j.metals),
    jobs = JOB_IDS.some((id) => j.jobs[id].length && !j.why[id]);
  const built = (["jalur", "kampung", "bandar"] as const).some(
    (b) =>
      game.can[b] &&
      {
        jalur: game.spots.route,
        kampung: game.spots.town,
        bandar: game.spots.city,
      }[b].length > 0,
  );
  const ready: Record<Bagian, boolean> = {
    bangun:
      built ||
      jobs ||
      (j.digs.length > 0 && covers(game.hand, DIG)) ||
      j.deeps.length > 0 ||
      (game.spots.palace.length > 0 &&
        affords(
          have,
          withOre(JAGAT_KERATON.cost, JAGAT_KERATON.metal),
          j.inflasi.add,
        )) ||
      (j.vault && covers(have, withOre(NOTHING, VAULT))),
    jagoan:
      j.targets.length > 0 ||
      !!game.ocean?.hit ||
      (j.recruit && covers(game.hand, RECRUIT)),
    dagang: canShip(game) || canCraft(game) || j.tame.length > 0,
    kapal: j.sail.length > 0 || j.net || !j.why.kapal,
  };
  return (
    <div className="jg-tabs" role="group" aria-label="Aksi">
      {bagianOf(game).map((b) => (
        <button
          key={b.id}
          type="button"
          aria-expanded={open === b.id}
          onClick={() => onOpen(open === b.id ? null : b.id)}
        >
          {b.name}
          {ready[b.id] && (
            <i role="img" aria-label=", ada yang bisa dilakukan" />
          )}
        </button>
      ))}
    </div>
  );
}

/** Tombol satu bagian; first = tombol tambahan di depannya */
export function JagatActions({
  game,
  part,
  first,
  onSwap,
  onWalk,
  onDig,
  onDeep,
  onJob,
  onBrace,
  onOpen,
  onTrade,
  onTame,
  onRent,
  onBuy,
  onSail,
  onShoo,
}: {
  onBuy: () => void;
  onSail: () => void;
  onShoo: () => void;
  onTame: () => void;
  onRent: () => void;
  game: RempahView;
  part: Bagian;
  first?: ReactNode;
  onSwap: () => void;
  onTrade: () => void;
  onWalk: () => void;
  onDig: () => void;
  onDeep: () => void;
  onJob: (j: Job) => void;
  onBrace: () => void;
  onOpen: () => void;
}) {
  const j = game.jagat!,
    have = withOre(game.hand, j.metals),
    on = (b: Bagian) => part === b;
  const hunts = on("jagoan") ? j.targets : [];
  const list = [
    first,
    on("bangun") && (
      <button
        key="dig"
        className={`btn rp-order${j.why.galian ? " lack" : ""}`}
        onClick={onDig}
      >
        <span>Buka galian</span>
        <Pile goods={DIG} have={game.hand} />
        <Why game={game} what="galian" />
      </button>
    ),
    on("bangun") && j.deeps.length > 0 && (
      <button key="deep" className="btn rp-order" onClick={onDeep}>
        <span>Gali tingkat {j.deeps[0].level}</span>
        <b>
          <Koin />x{j.deeps[0].coins}
        </b>
        <Pile goods={j.deeps[0].cost as Goods} have={game.hand} />
      </button>
    ),
    on("jagoan") && j.recruit && (
      <button
        key="recruit"
        className={`btn rp-order${covers(game.hand, RECRUIT) ? "" : " lack"}`}
        disabled={!covers(game.hand, RECRUIT)}
        onClick={() => act({ t: "recruit" })}
      >
        <span>Rekrut jagoan baru</span>
        <Pile goods={RECRUIT} have={game.hand} />
      </button>
    ),
    on("jagoan") && j.moves.length > 0 && (
      <button key="walk" className="btn rp-order tend" onClick={onWalk}>
        Jalankan jagoan
      </button>
    ),
    on("bangun") && j.braces.length > 0 && (
      <button key="brace" className="btn rp-order rat" onClick={onBrace}>
        <span>Perkuat jembatan</span>
        <GoodIcon g={ORE} />
      </button>
    ),
    ...(on("bangun") ? JOB_IDS : []).map((id) => (
      <button
        key={id}
        className={`btn rp-order${j.why[id] ? " lack" : ""}`}
        onClick={() => onJob(id)}
      >
        <span>
          {jobName(game, id)}
          {id !== "bengkel" && <Naik game={game} />}
        </span>
        {!(id === "bengkel" && j.smithy >= SMITHY.length) && (
          <Pile goods={priceOf(game, id)} have={have} />
        )}
        <Why game={game} what={id} />
      </button>
    )),
    on("bangun") && game.spots.rat.length > 0 && (
      <button key="hama" className="btn rp-order rat" onClick={onShoo}>
        <i className="jg-hama">
          <HamaPic />
        </i>
        <span>Usir {hama()?.toLowerCase() ?? "hama"}</span>
        <Pile goods={SHOO} have={game.hand} />
      </button>
    ),
    on("bangun") && j.vault && covers(have, withOre(NOTHING, VAULT)) && (
      <button
        key="vault"
        className="btn rp-order"
        onClick={() => act({ t: "brankas" })}
      >
        <span>Pasang brankas</span>
        <Pile goods={withOre(NOTHING, VAULT)} />
      </button>
    ),
    on("dagang") && j.tame.length > 0 && (
      <button key="tame" className="btn rp-order tend" onClick={onTame}>
        <span>Jinakkan sapi</span>
        <SapiIcon />
        <Pile goods={FODDER} have={game.hand} />
      </button>
    ),
    on("dagang") && j.rentable.length > 0 && (
      <button
        key="rent"
        className={`btn rp-order rat${j.metals[3] < RENT_GOLD ? " lack" : ""}`}
        disabled={j.metals[3] < RENT_GOLD}
        onClick={onRent}
      >
        <span>Sewa perompak</span>
        <Pile goods={withOre(NOTHING, [0, 0, 0, RENT_GOLD])} have={have} />
        <small>tiap putaran</small>
      </button>
    ),
    on("kapal") && (
      <ShipButtons key="kapal" game={game} onBuy={onBuy} onSail={onSail} />
    ),
    on("dagang") && (
      <button key="swap" className="btn" onClick={onSwap}>
        Tukar
      </button>
    ),
    on("dagang") && (
      <button
        key="trade"
        className={`btn${canShip(game) ? " rp-order tend" : ""}`}
        onClick={onTrade}
      >
        Karavan
      </button>
    ),
    (on("jagoan") || on("dagang")) && (
      <button
        key="open"
        className={`btn${on("dagang") && canCraft(game) ? " rp-order tend" : ""}`}
        onClick={onOpen}
      >
        {part === "jagoan" ? "Perlengkapan" : "Bengkel"}
      </button>
    ),
  ].filter(Boolean);
  return (
    <>
      {hunts.length > 0 && (
        <div className="rp-extra">
          {hunts.map((id) => {
            const m = j.monsters.find((x) => x.id === id)!;
            return (
              <button
                key={id}
                className="btn rp-order hunt"
                onClick={() => act({ t: "strike", id })}
              >
                <span>Serang {BEASTS[m.kind].name}</span>
                <b>
                  {m.hp}/{m.max}
                </b>
              </button>
            );
          })}
        </div>
      )}
      {list.length > 0 && <div className="rp-extra">{list}</div>}
    </>
  );
}

export function JagatSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const j = game.jagat!,
    wild = wildOn(game.map.size),
    me = j.heroes.find((x) => x.p === view.you),
    have = withOre(game.hand, j.metals),
    turn = game.turn === view.you && game.phase === "main" && !game.winner;
  const mine = j.kits.find((k) => k.p === view.you);
  const stat = (g: Gear) =>
    me
      ? g === "tombak"
        ? me.weapon
        : g === "zirah"
          ? me.armor
          : me.potion
      : 0;
  return (
    <Modal
      label={wild ? "Jagoan dan bengkel" : "Bengkel"}
      onClose={onClose}
      className="info rp-sheet jg-sheet"
    >
      <h2>{wild ? "Jagoan dan bengkel" : "Bengkel"}</h2>
      {me && (
        <p className="jg-me">
          Level <b>{me.level}</b>
          {me.next > 0 && ` (pengalaman ${me.xp}/${me.next})`}, nyawa{" "}
          <b>
            {me.hp}/{me.max}
          </b>
          {me.out && " (gugur)"}, serang <b>{me.atk}</b>, jalan <b>{me.move}</b>
          .
          {me.potion > 0 && (
            <button
              className="btn"
              disabled={!turn || me.out || me.hp >= me.max}
              onClick={() => act({ t: "drink" })}
            >
              Minum ramuan ({me.potion})
            </button>
          )}
        </p>
      )}

      <div className="jg-cols">
        <section>
          <h3>
            Jual logam{" "}
            <small>
              kamu punya{" "}
              {game.players.find((p) => p.id === view.you)?.coins ?? 0} koin
            </small>
          </h3>
          <ul className="jg-list">
            {METALS.map((_, m) => (
              <li key={m}>
                <span>
                  <GoodIcon g={ORE + m} />
                  <b>{METALS[m]}</b> x{j.metals[m]}
                </span>
                <button
                  className="btn"
                  disabled={!turn || !j.metals[m]}
                  onClick={() => act({ t: "cash", metal: m })}
                >
                  Jadi <Koin />
                  {CASH[m]}
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>
            Barang jadi{" "}
            <small>
              {j.smithy
                ? turn
                  ? `bengkel bisa bekerja ${j.forge} kali lagi`
                  : "dibuat di giliranmu"
                : "butuh bengkel untuk membuat"}
            </small>
          </h3>
          <ol className="jg-levels">
            {SMITHY.map((x, i) => (
              <li key={i} className={j.smithy > i ? "on" : ""}>
                <b>Level {i + 1}</b>
                <span>
                  {kata(x.gain)}.
                  {i < 2 &&
                    j.skills
                      .filter((w) => !!WARES[w].jewel === (i === 1))
                      .map((w) => (
                        <em key={w}> Pilihanmu: {goodName(WARE + w)}.</em>
                      ))}
                </span>
                {j.smithy <= i && (
                  <Pile goods={withOre(x.cost, x.metal)} have={have} />
                )}
              </li>
            ))}
          </ol>
          <p className="muted">
            Naik level lewat tombol Bengkel di bagian Bangun. Biayanya tetap,
            tidak ikut naik tiap babak.
          </p>
          <ul className="jg-list">
            {WARES.map((w, i) => (
              <li key={w.name}>
                <span>
                  <GoodIcon g={WARE + i} />
                  <b>{goodName(WARE + i)}</b> x{j.wares[i]}
                  <Pile goods={withOre(w.cost, w.metal)} have={have} />
                  <small>
                    Di kota sekitar {w.price} koin
                    {w.jewel && ", perhiasan dobel waktu bazaar"}
                  </small>
                </span>
                <button
                  className="btn"
                  disabled={
                    !turn ||
                    !j.makes.includes(i) ||
                    j.wares[i] >= WARE_MAX ||
                    !covers(have, withOre(w.cost, w.metal))
                  }
                  onClick={() => act({ t: "craft", ware: i })}
                >
                  Buat
                </button>
              </li>
            ))}
          </ul>
          <p className="muted">
            Barang jadi dijual lewat karavan ke kota dagang, atau dibarter
            dengan pemain lain.
          </p>
        </section>
        <section>
          <h3>
            Kalau angka 7 keluar{" "}
            <small>
              kamu membuang {mine?.share ?? 100}%
              {mine?.by && `, berkat ${mine.by}`}
            </small>
          </h3>
          <p className="muted">
            Yang memegang lebih dari {safeOf(game.map.size)} barang membuang
            separuhnya, dan bangunanmu mengurangi yang hilang. Perompaknya cuma
            menutup petak, tidak mengambil barang di tanganmu. Cuma perlindungan
            terbaik yang dipakai:{" "}
            {SHIELDS.slice(1)
              .map((s) => `${s.name} ${s.share}%`)
              .join(", ")}
            .
          </p>
          <ul className="jg-list">
            <li>
              <span>
                <b>Brankas</b>
                <Pile goods={withOre(NOTHING, VAULT)} have={have} />
                <small>
                  {mine?.by === "brankas"
                    ? "Sudah terpasang"
                    : "Dibeli sekali, ditaruh di bentengmu"}
                </small>
              </span>
              <button
                className="btn"
                disabled={
                  !turn || !j.vault || !covers(have, withOre(NOTHING, VAULT))
                }
                onClick={() => act({ t: "brankas" })}
              >
                Pasang
              </button>
            </li>
          </ul>
        </section>
        {wild && (
          <section>
            <h3>Perlengkapan jagoan</h3>
            <ul className="jg-list">
              {GEAR_IDS.map((id) => {
                const g = GEAR[id],
                  cost = withOre(g.cost, g.metal);
                return (
                  <li key={id}>
                    <span>
                      <b>{g.name}</b> {stat(id)}/{g.max}
                      <Pile goods={cost} have={have} />
                      <small>{g.gain}</small>
                    </span>
                    <button
                      className="btn"
                      disabled={
                        !turn ||
                        !j.forge ||
                        stat(id) >= g.max ||
                        !covers(have, cost)
                      }
                      onClick={() => act({ t: "forge", gear: id })}
                    >
                      Tempa
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section>
          <h3>
            Sapi{" "}
            <small>
              {mine?.cows ?? 0} dari {COWS_MAX}
            </small>
          </h3>
          <p className="muted">
            {kata(
              "Kawanan sapi berkeliaran di sekitar petak padi dan domba. Kalau ada yang di sebelah bangunanmu, jinakkan dengan 1 padi.",
            )}{" "}
            Tiap sapi menambah muatan karavan {COW_LOAD}, sekarang muatanmu{" "}
            {j.load}.
          </p>
        </section>
        <section>
          <h3>
            Jurusan kampung{" "}
            <small>permanen, tidak bisa lagi jadi bandar atau keraton</small>
          </h3>
          <ul className="jg-list">
            {JOB_IDS.map((id) => (
              <li key={id}>
                <span>
                  <b>{JOBS[id].name}</b>
                  <Pile
                    goods={withOre(JOBS[id].cost, JOBS[id].metal)}
                    have={have}
                  />
                  <small>
                    {wild ? JOBS[id].wild : JOBS[id].gain}. Paling banyak{" "}
                    {JOBS[id].max}
                    {id === "bengkel" && ", bisa naik sampai level 3"}.
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>{wild ? "Para jagoan" : "Para pemain"}</h3>
          <ul className="jg-list">
            {j.kits.map((k) => {
              const h = j.heroes.find((x) => x.p === k.p);
              return (
                <li key={k.p}>
                  <span>
                    <b>{nameIn(view, k.p)}</b>
                    <small>
                      {h &&
                        `Level ${h.level}, nyawa ${h.hp}/${h.max}, ${k.hunted} monster, `}
                      {k.level > 0 && `bengkel level ${k.level}, `}
                      {k.orders} pesanan{k.cows > 0 && `, ${k.cows} sapi`}
                      {k.skills.length > 0 &&
                        `, ahli ${k.skills.map((s) => goodName(WARE + s).toLowerCase()).join(" dan ")}`}
                    </small>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
