// Pilihan Casual / Hardcore di lobby, dan hasil taruhannya di halaman hasil.
import {
  KURS,
  RUGI_HARIAN,
  TARUHAN,
  UNTUNG_HARIAN,
} from "../../server/src/taruhan-data";
import type { Payout, RoomView } from "../../server/src/protocol";
import { send } from "./net";

/** Masih ada yang belum setuju, atau kamu sendiri belum boleh duduk */
export const stakeWait = (view: RoomView) =>
  view.stake?.on
    ? (view.stake.why ??
      (view.seats.some(
        (s) => s.id !== view.host && !view.stake!.agreed.includes(s.id),
      )
        ? "Menunggu semua setuju ikut taruhan"
        : null))
    : null;

export function StakePicker({ view }: { view: RoomView }) {
  const s = view.stake,
    host = view.host === view.you,
    limit = TARUHAN[view.gameId];
  if (!s || !limit) return null;
  const agreed = s.agreed.includes(view.you);
  return (
    <fieldset className="modes" disabled={false}>
      <legend>Taruhan</legend>
      <div className="chips">
        {[false, true].map((on) => (
          <label key={`${on}`} className={s.on === on ? "on" : ""}>
            <input
              type="radio"
              name="taruhan"
              checked={s.on === on}
              disabled={!host}
              onChange={() => send("hardcore", on)}
            />
            {on ? "Hardcore" : "Casual"}
          </label>
        ))}
      </div>
      {s.on ? (
        <>
          <p>
            Poinmu dipertaruhkan: 1 poin = {KURS} chip, dan sisa chip kembali
            jadi poin. Bawaan paling banyak {limit.bawa} poin, paling sedikit{" "}
            {limit.paling}. Kalah atau untung dibatasi {RUGI_HARIAN} dan{" "}
            {UNTUNG_HARIAN} poin sehari. Tanpa bot, dan tidak ada poin main
            tambahan.
          </p>
          <p>
            <strong>
              {s.why ??
                `Kamu membawa ${s.bring} poin (${s.bring * KURS} chip).`}
            </strong>
          </p>
          {!host && (
            <button
              type="button"
              className={agreed ? "btn" : "btn primary"}
              disabled={!!s.why && !agreed}
              onClick={() => send("agree")}
            >
              {agreed ? "Batal ikut" : "Setuju ikut taruhan"}
            </button>
          )}
        </>
      ) : (
        <p>Chip gratis, poinmu tidak pernah berkurang.</p>
      )}
    </fieldset>
  );
}

export function PayoutCard({ payout }: { payout: Payout }) {
  const net = payout.out - payout.in;
  return (
    <section className="fin-card ks-prize" aria-label="Hasil taruhan">
      <h2>
        {net > 0 ? `+${net} poin` : net < 0 ? `-${-net} poin` : "Balik modal"}
      </h2>
      <p>
        Bawa {payout.in} poin, pulang {payout.out} poin.
        {payout.capped &&
          ` Untung di atas batas ${UNTUNG_HARIAN} poin sehari tidak dibayarkan.`}{" "}
        Poinmu sekarang {payout.total}.
      </p>
    </section>
  );
}
