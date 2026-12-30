// Harga pasar di layar Jagat Rempah: panah naik turun di tiap barang, dan patokan nilai waktu barter
import { JAGAT_KERATON, METAL_VALUE } from "../../server/src/jagat-data";
import type { RempahView } from "../../server/src/protocol";
import { JAGAT_COST, ORE, type Goods } from "../../server/src/rempah-map";
import { goodName } from "./rasa";
import { Koin } from "./rempahart";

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
