// Bagian Bangun di Jagat Rempah: satu ikon tiap bangunan. Bangunan yang disorot menyalakan bahannya langsung di deretan barang, jadi harganya tidak ditulis di tiap tombol.
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  DIG,
  JAGAT_KERATON,
  JOBS,
  SMITHY,
  type Job,
} from "../../server/src/jagat-data";
import type { RempahView } from "../../server/src/protocol";
import { JAGAT_COST, type Goods } from "../../server/src/rempah-map";
import { jobName, naikLine, NOTHING, priceOf, withOre } from "./Jagat";
import { bedaHarga, hargaOf, pokok, type Berpasar } from "./JagatPasar";
import { kata } from "./rasa";
import { Town } from "./rempahart";

export type Bangunan =
  "jalur" | "kampung" | "bandar" | "keraton" | "galian" | Job;
const URUT: Bangunan[] = [
  "jalur",
  "kampung",
  "bandar",
  "keraton",
  "galian",
  "bengkel",
  "benteng",
];

// ---------- bangunan yang sedang disorot ----------
// Di luar React, supaya menyorot ikon tidak ikut menggambar ulang seluruh papan
interface Sorotan {
  id: Bangunan;
  cost: Goods;
}
let kursor: Sorotan | null = null,
  tahan: Sorotan | null = null;
const subs = new Set<() => void>();
const kabari = () => subs.forEach((f) => f());
const watch = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const useSorotan = () => useSyncExternalStore(watch, () => kursor ?? tahan);
/** Ditunjuk kursor atau keyboard: cuma selama ditunjuk */
const tunjuk = (x: Sorotan | null) => {
  kursor = x;
  kabari();
};
/** Ditekan, atau sedang dipilih tempatnya di papan: menyala sampai dilepas */
const pegang = (x: Sorotan | null) => {
  tahan = x;
  kabari();
};

/** Jumlah satu barang di deretan barangmu. Waktu ada bangunan yang disorot, ditambah berapa yang diminta */
export function Punya({ g, n }: { g: number; n: number }) {
  const s = useSorotan(),
    need = s?.cost[g] ?? 0;
  return (
    <b className={s ? (!need ? "lain" : n < need ? "kurang" : "cukup") : ""}>
      {n}
      {need > 0 && <small>/{need}</small>}
    </b>
  );
}

const Jalan = ({ seat }: { seat: number }) => (
  <svg viewBox="0 0 48 48">
    <path
      d="M8 38L40 12"
      stroke="#1b1512"
      strokeWidth="12"
      strokeLinecap="round"
    />
    <path
      d="M8 38L40 12"
      stroke={`var(--s${seat})`}
      strokeWidth="8"
      strokeLinecap="round"
    />
    <g fill="#fff6e0" stroke="#1b1512" strokeWidth="2">
      <circle cx="8" cy="38" r="5" />
      <circle cx="40" cy="12" r="5" />
    </g>
  </svg>
);
const Beliung = () => (
  <svg viewBox="-2 0 52 48">
    <g
      stroke="#1b1512"
      strokeWidth="2.400"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M12 42L32 14" stroke="#7a4522" strokeWidth="5" />
      <path d="M14 10C26 4 38 8 44 22 34 14 26 12 14 10z" fill="#9aa3b5" />
      <path d="M6 40l6-8 8 8z" fill="#ffd34d" />
    </g>
  </svg>
);
const rumah = (
  box: string,
  seat: number,
  rest: Partial<Parameters<typeof Town>[0]>,
) => (
  <svg viewBox={box}>
    <Town x={0} y={0} seat={seat} {...rest} />
  </svg>
);
export const gambar = (id: Bangunan, seat: number): ReactNode =>
  id === "jalur" ? (
    <Jalan seat={seat} />
  ) : id === "galian" ? (
    <Beliung />
  ) : id === "kampung" ? (
    rumah("-.42 -.42 .84 .74", seat, {})
  ) : id === "bandar" ? (
    rumah("-.52 -.8 1.04 1.1", seat, { big: true })
  ) : id === "keraton" ? (
    rumah("-.66 -1 1.32 1.32", seat, { big: true, top: true })
  ) : id === "bengkel" ? (
    rumah("-.5 -.64 1 .94", seat, { job: "bengkel" })
  ) : (
    rumah("-.46 -.64 .92 .96", seat, { job: "benteng" })
  );

export function Bangun({
  game,
  seat,
  live,
  chosen,
  noRoute,
  onPick,
}: {
  game: RempahView;
  seat: number;
  /** Giliranku dan boleh membangun. Kalau belum, ikonnya tetap bisa disorot untuk melihat harganya */ live: boolean;
  /** Yang sedang dipilih tempatnya di papan */ chosen: string | null;
  noRoute: string | null;
  onPick: (id: Bangunan) => void;
}) {
  const j = game.jagat!,
    s = useSorotan(),
    have = withOre(game.hand, j.metals),
    add = j.inflasi.add,
    top = j.smithy >= SMITHY.length;
  const costOf = (id: Bangunan): Goods =>
    id === "jalur" && game.free
      ? NOTHING
      : id === "galian"
        ? DIG
        : id === "bengkel" || id === "benteng"
          ? id === "bengkel" && top
            ? NOTHING
            : priceOf(game, id)
          : id === "jalur"
            ? JAGAT_COST.jalur
            : hargaOf(game, id);
  /** Bedanya dengan harga pokok, karena pasar */
  const beda = (id: Bangunan, cost: Goods) =>
    !j.pasar || ["jalur", "galian", "bengkel"].includes(id)
      ? ""
      : bedaHarga(
          cost,
          id === "benteng"
            ? withOre(JOBS.benteng.cost, JOBS.benteng.metal)
            : pokok(id as Berpasar),
        );
  const list = URUT.map((id) => {
    const cost = costOf(id),
      lack = cost.reduce((a, n, g) => a + Math.max(0, n - (have[g] ?? 0)), 0),
      no = !live
        ? null
        : id === "jalur"
          ? noRoute
          : (j.why[id]?.short ??
            (id === "kampung" && !game.spots.town.length
              ? "Belum ada titik"
              : id === "bandar" && !game.spots.city.length
                ? "Belum ada kampung"
                : null));
    return {
      id,
      cost,
      lack,
      no: no && kata(no),
      name:
        id === "galian"
          ? "Galian"
          : id === "bengkel"
            ? "Bengkel"
            : id[0].toUpperCase() + id.slice(1),
      full:
        id === "bengkel" || id === "benteng"
          ? jobName(game, id)
          : id === "galian"
            ? "Buka galian"
            : id[0].toUpperCase() + id.slice(1),
      worth:
        id === "kampung"
          ? "+1 poin"
          : id === "bandar"
            ? "jadi 2 poin"
            : id === "keraton"
              ? `jadi ${JAGAT_KERATON.points} poin`
              : id === "bengkel" && j.smithy && !top
                ? `jadi ${j.smithy + 1} poin`
                : "",
    };
  });
  const picked = list.find((x) => x.id === chosen),
    held = list.find((x) => x.id === s?.id);
  // Yang sedang dipilih tempatnya tetap menyala; selesai atau batal, lampunya padam
  useEffect(() => {
    pegang(picked ? { id: picked.id, cost: picked.cost } : null);
  }, [picked?.id, game.round, live]);
  useEffect(
    () => () => {
      kursor = null;
      pegang(null);
    },
    [],
  );
  // Harganya bisa berubah selagi disorot, misalnya bengkelnya baru naik level
  useEffect(() => {
    if (held && held.cost.join() !== s!.cost.join()) {
      const x = { id: held.id, cost: held.cost };
      if (kursor) tunjuk(x);
      else pegang(x);
    }
  });
  const plus = (id: Bangunan) =>
    add > 0 && !["jalur", "galian", "bengkel"].includes(id);
  return (
    <section className="jg-bangun" aria-label="Bangun">
      <h3>
        Bangun <small>{naikLine(game)}</small>
      </h3>
      <div>
        {list.map((x) => {
          const ok = live && !x.no;
          return (
            <button
              key={x.id}
              type="button"
              className={`${ok ? "ok" : live ? "belum" : ""}${held?.id === x.id ? " sorot" : ""}`}
              aria-label={`${x.name}${ok ? ", siap dibangun" : x.no ? `, ${x.no}` : ""}`}
              aria-pressed={chosen === x.id}
              onPointerEnter={(e) =>
                e.pointerType === "mouse" && tunjuk({ id: x.id, cost: x.cost })
              }
              onPointerLeave={() => tunjuk(null)}
              onFocus={(e) =>
                e.currentTarget.matches(":focus-visible") &&
                tunjuk({ id: x.id, cost: x.cost })
              }
              onBlur={() => tunjuk(null)}
              onClick={() => {
                if (ok) onPick(x.id);
                else
                  pegang(
                    tahan?.id === x.id ? null : { id: x.id, cost: x.cost },
                  );
              }}
            >
              <i aria-hidden="true">{gambar(x.id, seat)}</i>
              <span>{x.name}</span>
              {x.lack > 0 && <em aria-hidden="true">-{x.lack}</em>}
            </button>
          );
        })}
      </div>
      <p role="status">
        {held ? (
          <>
            <span>
              <b>{held.full}</b>
              {held.no ? (
                <strong className="no">{held.no}</strong>
              ) : live ? (
                <strong className="ya">
                  {held.id === "jalur" && game.free
                    ? "Gratis"
                    : chosen === held.id
                      ? "Pilih tempatnya di papan"
                      : "Siap, tekan ikonnya"}
                </strong>
              ) : null}
              {plus(held.id) && <small>+{add} barang bebas</small>}
              {beda(held.id, held.cost) && (
                <small>pasar: {beda(held.id, held.cost)}</small>
              )}
            </span>
            {held.worth && <em>{held.worth}</em>}
          </>
        ) : (
          <small>Sorot atau tekan bangunan untuk melihat bahannya</small>
        )}
      </p>
    </section>
  );
}
