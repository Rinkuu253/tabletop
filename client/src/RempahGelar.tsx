// Kartu gelar dan pencapaian di Jalur Rempah dan Jagat Rempah: gambar, siapa yang dapat, artinya, dan poinnya.
import type { CSSProperties, ReactNode } from "react";
import { kata } from "./rasa";
import type {
  GameEvent,
  RempahView,
  RoomView,
} from "../../server/src/protocol";
import {
  GUARD_MIN,
  LONG_MIN,
  PALACE_POINTS,
} from "../../server/src/rempah-map";
import {
  JAGAT_KERATON,
  ORDERS_COINS,
  ORDERS_POINTS,
  SMITHY,
  WISH_COINS,
  WISH_POINTS,
} from "../../server/src/jagat-data";
import {
  HERO_POINTS,
  MISSION_POINTS,
  MISSIONS,
} from "../../server/src/jagat-armada";
import { chartOf } from "../../server/src/jagat-peta";
import { nameIn } from "./parts";
import { Town } from "./rempahart";

const INK = {
  stroke: "#1b1512",
  strokeWidth: 2.4,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const PC = { fill: "var(--pc)" };
/** Pemandangan dasar 160 x 130: langit, bukit atau laut */
const Land = () => (
  <>
    <path d="M0 0h160v130H0z" fill="#bfe3f2" />
    <circle cx="128" cy="26" r="13" fill="#ffd34d" />
    <path d="M0 72c30-22 52-16 78-6s54 4 82-14v78H0z" fill="#9cc97a" />
    <path d="M0 92c40-14 90-10 160-4v42H0z" fill="#7fb35c" />
  </>
);
const Sea = () => (
  <>
    <path d="M0 0h160v130H0z" fill="#cdeaf4" />
    <circle cx="30" cy="26" r="13" fill="#ffd34d" />
    <path d="M0 78h160v52H0z" fill="#3f93bd" />
    <path
      d="M8 96q8-6 16 0t16 0M58 114q8-6 16 0t16 0M112 98q8-6 16 0t16 0"
      fill="none"
      stroke="#bfe3f2"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </>
);
const At = ({
  x,
  y,
  s,
  children,
}: {
  x: number;
  y: number;
  s: number;
  children: ReactNode;
}) => <g transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>;
const Seat = { fill: "var(--pc)" };
const ROAD = "M36 112C52 98 82 112 90 94S56 76 76 62s32-2 42-22";
const Star = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <path
    transform={`translate(${x} ${y}) scale(${r})`}
    d="M0-1 .3-.36 1-.3.46.16.62.85 0 .48-.62.85-.46.16-1-.3-.3-.36z"
    fill="#ffd34d"
    stroke="#1b1512"
    strokeWidth={2 / r}
    strokeLinejoin="round"
  />
);

const ART = {
  jalur: (seat: number) => (
    <>
      <Land />
      <path
        d={ROAD}
        fill="none"
        stroke="#1b1512"
        strokeWidth="17"
        strokeLinecap="round"
      />
      <path
        d={ROAD}
        fill="none"
        style={{ stroke: "var(--pc)" }}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d={ROAD}
        fill="none"
        stroke="#fff"
        strokeWidth="2.400"
        strokeDasharray="6 7"
        strokeLinecap="round"
      />
      <At x={34} y={100} s={40}>
        <Town x={0} y={0} seat={seat} />
      </At>
      <At x={116} y={42} s={42}>
        <Town x={0} y={0} seat={seat} big />
      </At>
    </>
  ),
  putus: () => (
    <>
      <Land />
      <path
        d="M10 116C30 96 48 104 62 92M98 74c16-10 26-12 42-36"
        fill="none"
        stroke="#1b1512"
        strokeWidth="17"
        strokeLinecap="round"
      />
      <path
        d="M10 116C30 96 48 104 62 92M98 74c16-10 26-12 42-36"
        fill="none"
        stroke="#b9a37e"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M70 74l6 9M82 66l2 12M90 92l-9-4M72 100l6-7"
        {...INK}
        stroke="#b3261e"
        strokeWidth="4"
      />
    </>
  ),
  laksamana: () => (
    <>
      <Sea />
      <path d="M36 84h92l-15 26H52z" fill="#8a5427" {...INK} />
      <path d="M40 91h84" stroke="#f2b92e" strokeWidth="3.600" />
      <path d="M80 84V20" {...INK} strokeWidth="4" />
      <path d="M76 28C54 34 46 54 46 74h30z" fill="#fff8e6" {...INK} />
      <path d="M84 28c22 6 32 26 32 46H84z" style={PC} {...INK} />
      <path d="M80 20h22l-6 6 6 6H80z" style={PC} {...INK} />
      <Star x={98} y={58} r={9} />
    </>
  ),
  keraton: (seat: number) => (
    <>
      <Land />
      <path d="M58 130l10-22h24l10 22z" fill="#f1dfb0" {...INK} />
      <At x={80} y={86} s={70}>
        <Town x={0} y={0} seat={seat} top />
      </At>
      <Star x={34} y={34} r={8} />
      <Star x={126} y={60} r={6} />
    </>
  ),
  bengkel: (seat: number) => (
    <>
      <Land />
      <At x={58} y={80} s={96}>
        <Town x={0} y={0} seat={seat} job="bengkel" famed />
      </At>
      <path
        d="M104 92h38c0 9-7 12-14 12v8h8v7h-28v-7h8v-8c-6 0-12-4-12-12z"
        fill="#6b7280"
        {...INK}
      />
      <path d="M112 82l20-16M128 58l12 13" {...INK} strokeWidth="6" />
      <path
        d="M96 80l-5-5M100 74l-2-7"
        stroke="#f2b92e"
        strokeWidth="3.400"
        strokeLinecap="round"
      />
    </>
  ),
  pulau: () => (
    <>
      <Sea />
      <path
        d="M22 106c18-34 96-36 118 0-26 12-92 12-118 0z"
        fill="#f1dfb0"
        {...INK}
      />
      <path d="M62 88c0-18 0-32 7-46" fill="none" {...INK} strokeWidth="7" />
      <path
        d="M62 88c0-18 0-32 7-46"
        fill="none"
        stroke="#a4682f"
        strokeWidth="3"
      />
      <path
        d="M69 42c-12-14-30-10-34 2 14-5 24-3 34-2zM69 42c8-16 28-16 34-3-12-1-22 0-34 3zM69 42c-14 3-21 12-19 26 8-8 15-15 19-26zM69 42c12 5 17 14 15 27-8-7-13-15-15-27z"
        fill="#3f9a55"
        {...INK}
      />
      <path d="M108 90V48" {...INK} strokeWidth="4" />
      <path d="M108 49h28l-8 8 8 8h-28z" style={PC} {...INK} />
    </>
  ),
  pesanan: () => (
    <>
      <Sea />
      <path d="M0 100h160v30H0z" fill="#b98d52" {...INK} />
      <path
        d="M0 114h160M40 100v14M100 100v14M70 114v16M130 114v16"
        stroke="#7a4522"
        strokeWidth="2.400"
      />
      <path d="M28 62h42v38H28zM72 74h30v26H72z" fill="#d9a35c" {...INK} />
      <path d="M28 62l42 38M70 62l-42 38M72 87h30" {...INK} />
      <path d="M106 24h40v52c0 5-3 8-8 8h-32z" fill="#fff3d0" {...INK} />
      <path d="M114 38h22M114 48h22" {...INK} />
      <circle cx="126" cy="66" r="10" style={Seat} {...INK} />
      <path
        d="M121 66l4 4 7-8"
        fill="none"
        stroke="#fff"
        strokeWidth="3.400"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  misi: () => (
    <>
      <Land />
      <path
        d="M34 22h84c8 0 8 14 0 14v68c0 12-14 12-14 0H34z"
        fill="#f3dfb0"
        {...INK}
      />
      <path d="M34 22c-10 0-10 14 0 14" fill="#e3c88e" {...INK} />
      <path d="M48 50h44M48 62h44M48 74h28" {...INK} strokeWidth="3" />
      <circle cx="110" cy="88" r="22" style={PC} {...INK} />
      <Star x={110} y={88} r={13} />
    </>
  ),
  pembela: (seat: number) => (
    <>
      <Sea />
      <path d="M0 104h160v26H0z" fill="#f1dfb0" {...INK} />
      <At x={46} y={82} s={74}>
        <Town x={0} y={0} seat={seat} job="benteng" />
      </At>
      <path
        d="M112 30c10 6 20 8 28 8 0 30-8 48-28 58-20-10-28-28-28-58 8 0 18-2 28-8z"
        style={PC}
        {...INK}
        strokeWidth="3.400"
      />
      <Star x={112} y={64} r={15} />
    </>
  ),
  runtuh: (seat: number) => (
    <>
      <Sea />
      <path d="M0 100h160v30H0z" fill="#b9a37e" {...INK} />
      <At x={80} y={78} s={78}>
        <Town x={0} y={0} seat={seat} />
      </At>
      <path
        d="M36 100l10-16 8 10 8-18 6 24zM102 100l8-14 8 8 10-16 8 22z"
        fill="#6b6778"
        {...INK}
      />
      <path
        d="M120 52c10-6 4-16 12-22M34 56c-8-8 0-16-6-24"
        fill="none"
        stroke="#5b5563"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </>
  ),
  peta: () => (
    <>
      <path d="M0 0h160v130H0z" fill="#8a5a2b" />
      <path
        d="M16 26l42-12 44 12 42-12v90l-42 12-44-12-42 12z"
        fill="#f3dfb0"
        {...INK}
      />
      <path d="M58 14v90M102 26v90" stroke="#c9a77a" strokeWidth="2.400" />
      <path
        d="M28 84c14-26 28-10 40-28s26-10 44-26"
        fill="none"
        stroke="#b3261e"
        strokeWidth="4"
        strokeDasharray="8 7"
        strokeLinecap="round"
      />
      <path
        d="M112 24l14 14M126 24l-14 14"
        stroke="#b3261e"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="118" cy="82" r="15" fill="#fffaf0" {...INK} />
      <path
        d="M118 71l5 11-5 11-5-11z"
        fill="#d9412f"
        {...INK}
        strokeWidth="1.600"
      />
    </>
  ),
};
export type Pemandangan = keyof typeof ART;
/** Pemandangannya saja, dalam kotak 160 x 130 */
export const scene = (id: Pemandangan, seat: number) => ART[id](seat);
export interface Gelar {
  art: keyof typeof ART;
  title: string;
  who: string;
  seat: number;
  about: string;
  points: number;
}

/** Pemegang gelar yang bisa direbut */
export interface Holders {
  longest: string | null;
  admiral: string | null;
}
export const holders = (game: RempahView): Holders => ({
  longest: game.players.find((p) => p.longest)?.id ?? null,
  admiral: game.players.find((p) => p.admiral)?.id ?? null,
});

/** Kalimat server yang berarti gelar atau pencapaian. `old` = pemegang gelar sebelum kejadian ini */
export function gelarOf(
  view: RoomView,
  game: RempahView,
  e: GameEvent,
  old: Holders,
): Gelar | null {
  if (e.t !== "log" || !e.p) return null;
  const { p, text } = e,
    mine = p === view.you,
    name = (id: string) => (id === view.you ? "kamu" : nameIn(view, id)),
    who = mine ? "Kamu" : nameIn(view, p);
  const card = (
    art: Gelar["art"],
    title: string,
    points: number,
    about: string,
  ): Gelar => ({
    art,
    title,
    who,
    seat: game.players.findIndex((x) => x.id === p),
    about,
    points,
  });
  const from = (id: string | null) =>
    id && id !== p ? `Direbut dari ${name(id)}, yang kehilangan 2 poin. ` : "";
  const road = /punya jalur terpanjang, (\d+) ruas/.exec(text);
  if (road)
    return card(
      "jalur",
      "Jalur Terpanjang",
      2,
      `${road[1]} ruas tersambung. ${from(old.longest) || (old.longest ? "" : `Gelar pertama, minimal ${LONG_MIN} ruas. `)}Bisa direbut yang jalurnya lebih panjang.`,
    );
  if (/^Jalur terpanjang \{p\} terputus/.test(text))
    return card(
      "putus",
      "Jalur terpanjang lepas",
      -2,
      `Gelarnya kosong. Yang pertama paling panjang sendirian, minimal ${LONG_MIN} ruas, mendapatkannya.`,
    );
  if (/ jadi Laksamana/.test(text))
    return card(
      "laksamana",
      "Laksamana",
      2,
      `Paling banyak memakai Kapal Jaga. ${from(old.admiral) || `Minimal ${GUARD_MIN} kali. `}Bisa direbut yang memakainya lebih banyak.`,
    );
  if (/ mendirikan keraton/.test(text))
    return card(
      "keraton",
      "Keraton berdiri",
      (game.jagat ? JAGAT_KERATON.points : PALACE_POINTS) - 2,
      `Bandar naik jadi keraton. Nilainya sekarang ${game.jagat ? JAGAT_KERATON.points : PALACE_POINTS} poin, dan perompak tidak bisa masuk ke sekelilingnya.`,
    );
  if (/ merintis pulau/.test(text))
    return card("pulau", "Perintis", 1, "Kampung pertamanya di pulau baru.");
  if (new RegExp(`bengkelnya ke level ${SMITHY.length}`).test(text))
    return card(
      "bengkel",
      "Bengkel Ternama",
      1,
      `Bengkelnya sampai level ${SMITHY.length}, sekarang bernilai ${SMITHY.length} poin dan membuat 2 barang tiap giliran.`,
    );
  const order = / memenuhi pesanan (?!raja)(.+?),/.exec(text);
  if (order)
    return card(
      "pesanan",
      "Pesanan terpenuhi",
      ORDERS_POINTS,
      `Karavan mengantar pesanan kota ${order[1]}. Tambah ${ORDERS_COINS} koin juga.`,
    );
  const wish = / memenuhi permintaan pasar (.+?): (.+?),/.exec(text);
  if (wish)
    return card(
      "pesanan",
      "Permintaan pasar terpenuhi",
      WISH_POINTS,
      `Karavannya duluan mengantar ${wish[2]} ke ${wish[1]}. Tambah ${WISH_COINS} koin juga.`,
    );
  const quest = / menyelesaikan misi (.+), (\d) poin/.exec(text);
  if (quest)
    return card(
      "misi",
      quest[1],
      Number(quest[2]),
      `${Number(quest[2]) === MISSION_POINTS[0] ? "Yang pertama" : "Yang kedua"} menyelesaikan misi ini. ${Object.values(MISSIONS).find((m) => m.name === quest[1])?.about ?? ""}`,
    );
  // Kalau seri, kartunya cuma untuk yang dapat, supaya tidak menumpuk
  const guard = / jadi Pembela Pantai, (\d) poin/.exec(text);
  if (guard && (mine || Number(guard[1]) === HERO_POINTS))
    return card(
      "pembela",
      "Pembela Pantai",
      Number(guard[1]),
      Number(guard[1]) === HERO_POINTS
        ? "Setorannya paling banyak melebihi bagiannya waktu armada datang."
        : "Seri dengan yang lain, jadi masing-masing dapat 1 poin.",
    );
  if (/^Satu bandar \{p\} dihancurkan armada/.test(text))
    return card(
      "runtuh",
      "Bandar dihancurkan",
      -1,
      "Pertahanan bersama kurang, dan setorannya paling jauh dari bagiannya. Bandarnya kembali jadi kampung.",
    );
  // Memetakan kabut sering terjadi, jadi cuma diumumkan ke yang dapat
  const map = /sudah memetakan (\d+) petak/.exec(text);
  if (map && mine)
    return card(
      "peta",
      "Penjelajah",
      1,
      `Sudah ${map[1]} petak kabut kamu buka. Tiap ${chartOf(game.map.size)} petak dapat 1 poin.`,
    );
  return null;
}

export const GelarCard = ({ x }: { x: Gelar }) => (
  <div
    className={`rp-gelar${x.points < 0 ? " lepas" : ""}`}
    role="status"
    style={{ "--pc": `var(--s${x.seat})` } as CSSProperties}
  >
    <svg
      viewBox="0 0 160 130"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {ART[x.art](x.seat)}
    </svg>
    <div>
      <small>{x.who}</small>
      <b>{x.title}</b>
      <p>{kata(x.about)}</p>
    </div>
    <strong>
      {x.points > 0 ? `+${x.points}` : `−${-x.points}`}
      <em>poin</em>
    </strong>
  </div>
);
