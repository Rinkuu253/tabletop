// Harga pasar di layar Jagat Rempah: panah naik turun di tiap barang, patokan nilai waktu barter, Lumbung, dan grafik harga
import { useState, type ReactNode } from "react";
import { BARN, MARKET } from "../../server/src/jagat-pasar";
import { JAGAT_KERATON, METAL_VALUE } from "../../server/src/jagat-data";
import type { RempahView, RoomView } from "../../server/src/protocol";
import { JAGAT_COST, ORE, type Goods } from "../../server/src/rempah-map";
import { LineChart } from "./Chart";
import { Modal } from "./Modal";
import { nameIn } from "./parts";
import { deret, goodName } from "./rasa";
import { GoodIcon, Koin } from "./rempahart";

export type Berpasar = "kampung" | "bandar" | "keraton";
/** Harga pokok sebelum pasar, keraton dengan logamnya di belakang */
export const pokok = (id: Berpasar): number[] =>
  id === "keraton"
    ? [...JAGAT_KERATON.cost, ...JAGAT_KERATON.metal]
    : JAGAT_COST[id];
/** Bahan bangunan yang berlaku untukku sekarang */
export const hargaOf = (game: RempahView, id: Berpasar): Goods =>
  (game.jagat?.pasar?.harga[id] ?? pokok(id)) as Goods;

/** Panah kecil di barang yang harganya bergeser: naik karena melimpah, turun karena langka */
export function Geser({ game, g }: { game: RempahView; g: number }) {
  const n = game.jagat?.pasar?.geser[g] ?? 0;
  return n ? (
    <i
      className={`jp-geser ${n > 0 ? "naik" : "turun"}`}
      role="img"
      aria-label={n > 0 ? "melimpah, harga naik" : "langka, harga turun"}
      title={
        n > 0
          ? `${goodName(g)} melimpah: bangunan minta sampai ${n} lebih banyak`
          : `${goodName(g)} langka: bangunan minta 1 lebih sedikit`
      }
    >
      {n > 0 ? "▲" : "▼"}
    </i>
  ) : null;
}

/** Yang berubah dari harga pokoknya, misalnya "kayu +2, padi −1" */
export function bedaHarga(now: number[], base: number[]) {
  return now
    .flatMap((n, g) => {
      const d = n - (base[g] ?? 0);
      return d
        ? [`${goodName(g).toLowerCase()} ${d > 0 ? `+${d}` : `−${-d}`}`]
        : [];
    })
    .join(", ");
}

/** Nilai sekumpulan barang dalam koin. null = ada barang jadi, yang tidak punya harga pasar */
export const nilai = (game: RempahView, goods: number[]) => {
  const koin = game.jagat?.pasar?.koin;
  if (!koin) return null;
  let sum = 0;
  for (const [g, n] of goods.entries()) {
    if (!n) continue;
    const each = g < ORE ? koin[g] : METAL_VALUE[g - ORE] * 3;
    if (!each) return null;
    sum += n * each;
  }
  return sum;
};
/** Patokan nilai kedua sisi barter. Cuma informasi, sepakatnya tetap bebas */
export function Patokan({
  game,
  dapat,
  lepas,
}: {
  game: RempahView;
  dapat: number[];
  lepas: number[];
}) {
  const a = nilai(game, dapat),
    b = nilai(game, lepas);
  if (!a || !b) return null;
  return (
    <p className="jp-patokan" role="status">
      <span>
        Kamu dapat senilai <Koin />
        <b>{a}</b>
      </span>
      <span>
        melepas senilai <Koin />
        <b>{b}</b>
      </span>
      <strong className={a > b ? "untung" : a < b ? "rugi" : ""}>
        {a > b ? `Untung ${a - b}` : a < b ? `Rugi ${b - a}` : "Seimbang"}
      </strong>
    </p>
  );
}

/** Lumbung: rumah panggung beratap ijuk tempat Sedekah Bumi disimpan */
export const LumbungArt = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path
      d="M11 30v13M37 30v13M20 30v13M28 30v13"
      stroke="#7a4522"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path d="M9 21h30l-3 11H12z" fill="#c98b4a" />
    <path d="M20 23h8v9h-8z" fill="#7a4522" />
    <path d="M24 3C16 8 9 14 5 23h38C39 14 32 8 24 3z" fill="#5b4632" />
    <path
      d="M24 3C20 10 17 16 16 23M24 3c4 7 7 13 8 20"
      stroke="#8a6d4c"
      strokeWidth="1.500"
      fill="none"
    />
    <path d="M8 32h32" stroke="#7a4522" strokeWidth="2.500" />
  </svg>
);

/** Satu harga dari waktu ke waktu. Garisnya bertangga, karena harga cuma berubah tiap ganti musim */
function Kecil({
  name,
  icon,
  nums,
  lo,
  hi,
  at,
  onAt,
}: {
  name: string;
  icon?: ReactNode;
  nums: number[];
  lo: number;
  hi: number;
  at: number | null;
  onAt: (i: number | null) => void;
}) {
  const n = nums.length,
    i = Math.min(at ?? n - 1, n - 1),
    now = nums[i],
    beda = now - nums[0],
    w = 120,
    h = 40,
    x = (k: number) => 3 + (k / n) * (w - 6),
    y = (v: number) => 4 + (1 - (v - lo) / Math.max(1, hi - lo)) * (h - 8);
  return (
    <li
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onAt(
          Math.max(
            0,
            Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)),
          ),
        );
      }}
      onPointerLeave={() => onAt(null)}
    >
      <header>
        {icon}
        <span>{name}</span>
        <b>{now}</b>
        <small>{beda ? `${beda > 0 ? "+" : "−"}${Math.abs(beda)}` : "="}</small>
      </header>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`${name}: ${nums.join(", ")}`}
      >
        <path className="grid" d={`M3 ${y(lo)}H${w - 3}M3 ${y(hi)}H${w - 3}`} />
        {at !== null && (
          <path className="sorot" d={`M${x(i)} 0H${x(i + 1)}V${h}H${x(i)}z`} />
        )}
        <path
          className="garis"
          d={nums
            .map((v, k) => `${k ? "L" : "M"}${x(k)} ${y(v)}H${x(k + 1)}`)
            .join("")}
        />
      </svg>
    </li>
  );
}

const BANGUNAN = ["Kampung", "Bandar", "Keraton"];
/** Grafik harga dan keadaan pemain, satu titik tiap ganti musim. Dipakai selama ronde dan di halaman hasil */
export function PasarGrafik({
  view,
  game,
  hasil = false,
}: {
  /** Halaman hasil sudah punya grafik poinnya sendiri */ hasil?: boolean;
  view: RoomView;
  game: RempahView;
}) {
  const [at, setAt] = useState<number | null>(null),
    log = game.jagat?.pasar?.catatan ?? [],
    n = log.length;
  if (!n)
    return (
      <p className="muted">
        Grafiknya mulai terisi di putaran {MARKET.every + 1}, lalu bertambah
        tiap {MARKET.every} putaran.
      </p>
    );
  const rounds = log.map((x) => x.round),
    i = Math.min(at ?? n - 1, n - 1),
    most = Math.max(...log.flatMap((x) => x.cost)),
    pemain = game.players.map((p, seat) => ({
      name: nameIn(view, p.id),
      seat,
    })),
    garis = (pick: (x: (typeof log)[number]) => number[]) =>
      game.players.map((_, p) => log.map((x) => pick(x)[p] ?? 0));
  return (
    <div className="jp-grafik">
      <h3>
        Harga barang <small>koin, putaran {rounds[i]}</small>
      </h3>
      <ul>
        {deret(log[0].coins.length).map((g) => (
          <Kecil
            key={g}
            name={goodName(g)}
            icon={<GoodIcon g={g} />}
            nums={log.map((x) => x.coins[g])}
            lo={MARKET.coinMin}
            hi={MARKET.coinMax}
            at={at}
            onAt={setAt}
          />
        ))}
      </ul>
      <h3>
        Harga bangunan <small>jumlah bahan, putaran {rounds[i]}</small>
      </h3>
      <ul>
        {BANGUNAN.map((name, b) => (
          <Kecil
            key={name}
            name={name}
            nums={log.map((x) => x.cost[b])}
            lo={0}
            hi={most}
            at={at}
            onAt={setAt}
          />
        ))}
      </ul>
      <LineChart
        chart={{
          label: "Panen dibanding rata-rata",
          x: "Putaran",
          lines: garis((x) => x.wealth),
        }}
        players={pemain}
        rounds={rounds}
        unit="%"
      />
      {!hasil && (
        <LineChart
          chart={{ label: "Poin", x: "Putaran", lines: garis((x) => x.points) }}
          players={pemain}
          rounds={rounds}
        />
      )}
      <details>
        <summary>Lihat angkanya</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Putaran</th>
                {deret(log[0].coins.length).map((g) => (
                  <th key={g}>{goodName(g)}</th>
                ))}
                {BANGUNAN.map((b) => (
                  <th key={b}>{b}</th>
                ))}
                <th>Lumbung</th>
              </tr>
            </thead>
            <tbody>
              {log.map((x) => (
                <tr key={x.round}>
                  <th>{x.round}</th>
                  {deret(x.coins.length).map((g) => (
                    <td key={g}>{x.coins[g]}</td>
                  ))}
                  {x.cost.map((c, b) => (
                    <td key={b}>{c}</td>
                  ))}
                  <td>{x.barn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/** Isi Lumbung, Sedekah Bumi berikutnya, dan Festival */
function Lumbung({ game }: { game: RempahView }) {
  const p = game.jagat!.pasar!,
    x = p.lumbung;
  if (!x) return null;
  const isi = deret(x.isi.length).filter((g) => x.isi[g]);
  return (
    <section className="jp-lumbung">
      <LumbungArt />
      <div>
        <h3>
          Lumbung <small>{isi.length ? "" : "masih kosong"}</small>
        </h3>
        {isi.length > 0 && (
          <p className="isi">
            {isi.map((g) => (
              <span key={g} title={goodName(g)}>
                <GoodIcon g={g} />
                <b>{x.isi[g]}</b>
              </span>
            ))}
          </p>
        )}
        <p>
          <b>Sedekah Bumi</b> {p.next} putaran lagi:{" "}
          {x.sedekah
            ? `kamu menyerahkan sekitar ${x.sedekah} barang, paling banyak separuh isi tanganmu.`
            : "kamu tidak perlu menyerahkan apa-apa."}
        </p>
        <p>
          <b>Festival</b> {x.festival} putaran lagi:{" "}
          {p.panen > -FESTIVAL
            ? "isinya untuk yang panennya di bawah rata-rata dan poinnya tidak unggul."
            : p.bagian
              ? "kamu ikut dapat bagian."
              : "panenmu sedikit, tapi poinmu di atas rata-rata, jadi kamu tidak dapat bagian."}
        </p>
      </div>
    </section>
  );
}
const FESTIVAL = Math.round((1 - BARN.below) * 100);

export const PasarSheet = ({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) => (
  <Modal
    label="Pasar dan Lumbung"
    onClose={onClose}
    className="info rp-sheet jg-sheet lebar"
  >
    <h2>Pasar dan Lumbung</h2>
    <Lumbung game={game} />
    <PasarGrafik view={view} game={game} />
    <button className="btn" onClick={onClose}>
      Tutup
    </button>
  </Modal>
);

/** Di halaman hasil grafiknya dilipat, supaya peringkatnya tetap kelihatan duluan */
export const PasarHasil = ({
  view,
  game,
}: {
  view: RoomView;
  game: RempahView;
}) => (
  <details className="jp-hasil">
    <summary>Grafik harga ronde ini</summary>
    <PasarGrafik view={view} game={game} hasil />
  </details>
);
