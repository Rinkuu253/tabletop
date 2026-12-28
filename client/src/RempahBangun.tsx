// Daftar bangunan Jalur Rempah: gambar, harga, dan sisa jatahnya, selalu kelihatan seperti kartu biaya.
// Di komputer jadi empat baris di panel, di HP empat tombol sejajar.
import type { RempahView } from "../../server/src/protocol";
import { costOf, sizeFor, type Goods } from "../../server/src/rempah-map";
import { gambar } from "./JagatBangun";
import { Pile } from "./rempahart";
import { CardPic } from "./RempahKabar";

export type Dasar = "jalur" | "kampung" | "bandar" | "kartu";
const NAMA: [Dasar, string, string][] = [
  ["jalur", "Jalur", "Jalan ke titik baru"],
  ["kampung", "Kampung", "1 poin"],
  ["bandar", "Bandar", "Jadi 2 poin"],
  ["kartu", "Kartu", "Kartu kabar rahasia"],
];

export function DaftarBangun({
  game,
  you,
  seat,
  hand,
  live,
  chosen,
  noRoute,
  onPick,
}: {
  game: RempahView;
  you: string;
  seat: number;
  hand: Goods;
  /** Giliranku dan boleh membangun */ live: boolean;
  /** Yang sedang dipilih tempatnya di papan */ chosen: string | null;
  noRoute: string | null;
  onPick: (what: Dasar) => void;
}) {
  const { stock } = sizeFor(game.map.size, game.goal),
    mine = game.towns.filter((t) => t.p === you),
    left: Record<Dasar, number> = {
      jalur: stock.jalur - game.routes.filter((r) => r.p === you).length,
      kampung: stock.kampung - mine.filter((t) => !t.big).length,
      bandar: stock.bandar - mine.filter((t) => t.big).length,
      kartu: game.deck,
    };
  const spots = {
    jalur: game.spots.route,
    kampung: game.spots.town,
    bandar: game.spots.city,
  };
  return (
    <div className="rp-bangun" role="group" aria-label="Bangun">
      {NAMA.map(([id, name, gain]) => {
        const cost = costOf(id, game.now),
          free = live && id === "jalur" && game.free > 0,
          paid = free || cost.every((n, g) => (hand[g] ?? 0) >= n),
          ok =
            live &&
            (id === "kartu" ? game.can.kartu : paid && spots[id].length > 0);
        return (
          <button
            key={id}
            type="button"
            className={ok ? "ok" : live && id !== "kartu" ? "belum" : ""}
            aria-pressed={chosen === id}
            aria-disabled={!live && id !== "kartu"}
            onClick={() => (live || id === "kartu") && onPick(id)}
          >
            <i aria-hidden="true">
              {id === "kartu" ? <CardPic id="jaga" /> : gambar(id, seat)}
            </i>
            <span>
              <b>{name}</b>
              <small>
                {gain}, sisa {left[id]}
              </small>
            </span>
            {free ? <em>Gratis</em> : <Pile goods={cost} have={hand} />}
            {live && id === "jalur" && noRoute && (
              <small className="jg-why">{noRoute}</small>
            )}
          </button>
        );
      })}
    </div>
  );
}
