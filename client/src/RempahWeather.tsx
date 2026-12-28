// Cuaca di atas papan selama satu kejadian berlaku. Hiasan saja; gerakannya diatur di rempah.css.
import type { HapId } from "../../server/src/rempah-map";

const MANY: Partial<Record<HapId, number>> = {
  hujan: 2,
  badai: 2,
  pasar: 8,
  festival: 14,
  musim: 18,
  rezeki: 22,
  obral: 10,
  saudagar: 10,
  patroli: 2,
  kemarau: 0,
  gotong: 0,
};
/** Sebaran yang tetap: posisi dan jeda dihitung dari urutannya */
const spot = (i: number, m: number) => (i * m) % 100;

export function Weather({ hap }: { hap: HapId }) {
  return (
    <div className={`rp-weather ${hap}`} aria-hidden="true">
      {Array.from({ length: MANY[hap] ?? 0 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${spot(i, 61) + 2}%`,
            top:
              hap === "hujan" ||
              hap === "badai" ||
              hap === "pasar" ||
              hap === "festival" ||
              hap === "patroli"
                ? undefined
                : `${spot(i, 37) + 4}%`,
            animationDelay: `${-spot(i, 29) / 12}s`,
          }}
        />
      ))}
    </div>
  );
}
