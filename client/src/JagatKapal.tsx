// Kapal di Jagat Rempah: gambarnya di papan, tombolnya, dan penjelasan jenis ikan. Aturannya di server/src/jagat-kapal.ts.
import { paint, shipOf } from "./kosmetikgame";
import { useSkin } from "./petakskin";
import { kata } from "./rasa";
import {
  alive,
  fishAt,
  FISH_KINDS,
  sailOf,
  SHIP,
} from "../../server/src/jagat-kapal";
import type { RempahView } from "../../server/src/protocol";
import { lootAt, lootKind } from "../../server/src/rempah-laut";
import { gridOf } from "../../server/src/rempah-map";
import { act } from "./net";
import { Koin, Pile } from "./rempahart";
import { Fish, FISH_ART } from "./RempahLaut";
import "./rempah.css";

const pen = {
  stroke: "#1b1512",
  strokeWidth: ".045",
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
export function ShipArt({ seat }: { seat: number }) {
  const skin = shipOf(useSkin(seat)?.kapal);
  if (skin)
    return (
      <g
        {...pen}
        dangerouslySetInnerHTML={{ __html: paint(skin, `var(--s${seat})`) }}
      />
    );
  return (
    <g {...pen}>
      <path d="M0 .16V-.6" stroke="#6f4a22" strokeWidth=".07" />
      <path d="M.05-.56Q.5-.28.42.06H.05z" fill={`var(--s${seat})`} />
      <path d="M-.05-.46Q-.4-.2-.36.06H-.05z" fill="#fff6e0" />
      <path d="M0-.6L.2-.68 0-.76z" fill={`var(--s${seat})`} />
      <path d="M-.52.12H.56Q.46.42.24.42H-.26Q-.46.4-.52.12z" fill="#a4632f" />
      <path d="M-.46.24H.5" stroke="#f2c069" strokeWidth=".05" fill="none" />
    </g>
  );
}

/** Semua kapal di papan. Kapalku bisa diketuk waktu boleh berlayar */
export function Ships({
  game,
  seatOf,
  onSail,
}: {
  game: RempahView;
  seatOf: (id: string) => number;
  onSail?: () => void;
}) {
  const { cells } = gridOf(game.map.size),
    { ships, sail } = game.jagat!;
  return (
    <>
      {ships.map((s) => {
        const same = ships.filter((x) => x.c === s.c),
          k = same.findIndex((x) => x.p === s.p),
          pond = game.ocean?.fish.some((f) => f.c === s.c),
          tap = s.p === game.turn && sail.length > 0 ? onSail : undefined;
        // Di atas kolam kapalnya minggir, supaya ikan dan angkanya tetap terbaca
        const x =
            cells[s.c].x +
            (same.length > 1 ? (k - (same.length - 1) / 2) * 0.5 : 0) +
            (pond ? 0.5 : 0),
          y = cells[s.c].y - (pond ? 0.2 : 0);
        return (
          <g
            key={s.p}
            className={`jg-hero jg-ship${s.rest ? " rest" : ""}${tap ? " tap" : ""}`}
            style={{ transform: `translate(${x}px, ${y}px)` }}
            {...(tap
              ? {
                  role: "button",
                  tabIndex: 0,
                  "aria-label": "Kapalmu, pilih tujuan",
                  onClick: tap,
                  onKeyDown: (e: React.KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      tap();
                    }
                  },
                }
              : {})}
          >
            {tap && <circle className="ready" r=".62" />}
            <path className="wake" d="M-.62.46q.15-.1.3 0t.3 0 .3 0 .3 0" />
            <g className="body">
              <ShipArt seat={seatOf(s.p)} />
            </g>
            {s.rest > 0 && (
              <g transform="translate(.42 -.5)">
                <circle r=".17" fill="#24324a" />
                <path
                  d="M-.07-.07H.07L-.07.07H.07"
                  fill="none"
                  stroke="#fff"
                  strokeWidth=".045"
                />
              </g>
            )}
          </g>
        );
      })}
    </>
  );
}

/** Apa yang menunggu di petak tujuan ini */
export function seaLine(game: RempahView, c: number) {
  const sea = game.ocean!,
    pond = sea.fish.find((f) => f.c === c),
    loot = sea.loot.includes(c) && lootKind(lootAt(c));
  if (game.fog.includes(c))
    return "Kabutnya terbuka dan masuk petamu. Kalau ternyata darat, kapalmu berhenti di depannya";
  if (loot)
    return `Harta langsung kamu ambil: ${loot === "mutiara" ? "mutiara, 1 poin" : loot === "kartu" ? "1 kartu kabar" : "3 barang"}`;
  if (pond)
    return alive(pond)
      ? `${fishAt(pond).name}. Setelah sampai, kapalmu bisa langsung menjala`
      : "Kolamnya habis, putaran depan pindah";
  return "Laut kosong. Dari sini kapalmu lebih dekat ke tujuan berikutnya";
}

export function ShipButtons({
  game,
  onBuy,
  onSail,
}: {
  game: RempahView;
  onBuy: () => void;
  onSail: () => void;
}) {
  const j = game.jagat!,
    mine = j.ships.find((s) => s.p === game.turn),
    pond = mine && game.ocean?.fish.find((f) => f.c === mine.c);
  if (!mine)
    return (
      <button
        className={`btn rp-order${j.why.kapal ? " lack" : ""}`}
        onClick={onBuy}
      >
        <span>Beli kapal</span>
        <Pile goods={SHIP} have={game.hand} />
        {j.why.kapal && (
          <small className="jg-why">{kata(j.why.kapal.short)}</small>
        )}
      </button>
    );
  if (mine.rest)
    return (
      <button className="btn rp-order" disabled>
        <span>Kapal istirahat</span>
        <small>
          {mine.rest > 1 ? "sampai giliran depan" : "bisa lagi giliran depan"}
        </small>
      </button>
    );
  return (
    <>
      <button
        className={`btn rp-order${j.sail.length ? " tend" : ""}`}
        disabled={!j.sail.length}
        onClick={onSail}
      >
        <span>Berlayar</span>
        <small>
          {j.sail.length
            ? `sampai ${sailOf(game.map.size)} petak`
            : "sudah giliran ini"}
        </small>
      </button>
      {pond && alive(pond) && (
        <button
          className="btn rp-order tend"
          disabled={!j.net}
          onClick={() => act({ t: "jala" })}
        >
          <span>Jala {fishAt(pond).name}</span>
          <Catch n={fishAt(pond).fish} coins={fishAt(pond).coins} />
        </button>
      )}
    </>
  );
}
const Catch = ({ n, coins }: { n: number; coins: number }) => (
  <span className="rp-pile">
    <i>
      <Fish />
      <b>x{n}</b>
    </i>
    {coins > 0 && (
      <i>
        <Koin />
        <b>x{coins}</b>
      </i>
    )}
  </span>
);

/** Jenis ikan, dipakai di lembar ikan dan panduan */
export const FishList = () => (
  <ul className="jg-fish">
    {FISH_KINDS.map((f, i) => (
      <li key={f.name}>
        <svg viewBox="0 0 48 48" aria-hidden="true">
          {FISH_ART[i]}
        </svg>
        <div>
          <b>{f.name}</b>
          <Catch n={f.fish} coins={f.coins} />
          <p>
            {f.about} Isinya {f.stock} kali panen.
          </p>
        </div>
      </li>
    ))}
  </ul>
);
