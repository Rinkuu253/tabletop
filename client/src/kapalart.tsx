// Laut dan kapal untuk Perang Kapal. Satu petak = 1 satuan.
import type { ReactNode } from "react";
import { cellName, FLEET, SIZE, type Ship } from "../../server/src/kapal-map";

/** Kapal mendatar dari 0,0 sepanjang len petak, haluannya di kanan */
export function Hull({ k }: { k: number }) {
  const { len } = FLEET[k], e = len - 0.08;
  const gun = (x: number, flip = false) => <g key={x} transform={`translate(${x} .5)${flip ? " scale(-1 1)" : ""}`}><path d="M.1-.06H.42M.1 .06H.42" className="gun" /><circle r=".17" className="deckhouse" /></g>;
  return (
    <g className="kp-ship">
      {k === 0 ? <path className="hull" d={`M.1 .2L.3 .1H${e - 0.35}L${e} .28V.72L${e - 0.35} .9H.3L.1 .8z`} />
        : k === 3 ? <path className="hull" d={`M.08 .5C.2 .2 .6 .22 .9 .22H${e - 0.5}C${e - 0.1} .22 ${e} .4 ${e} .5S${e - 0.1} .78 ${e - 0.5} .78H.9C.6 .78 .2 .8 .08 .5z`} />
        : <path className="hull" d={`M.1 .28Q.1 .16 .3 .16H${e - 0.75}Q${e - 0.2} .2 ${e} .5 ${e - 0.2} .8 ${e - 0.75} .84H.3Q.1 .84 .1 .72z`} />}
      {k === 0 && <><path d={`M.4 .5H${e - 0.3}`} className="lane" /><rect x="2.500" y=".62" width=".9" height=".22" rx=".06" className="deckhouse" />{[0.7, 1.35, 3.75].map((x) => <path key={x} d={`M${x} .3l.26-.09-.07 .09 .07 .09z`} className="jet" />)}</>}
      {k === 1 && <>{gun(0.6, true)}<rect x="1.250" y=".3" width="1" height=".4" rx=".1" className="deckhouse" /><circle cx="1.550" cy=".5" r=".1" className="dark" /><circle cx="1.950" cy=".5" r=".1" className="dark" />{gun(2.75)}</>}
      {k === 2 && <>{gun(0.6, true)}<rect x="1.050" y=".32" width=".7" height=".36" rx=".1" className="deckhouse" /><circle cx="1.400" cy=".5" r=".1" className="dark" />{gun(2.1)}</>}
      {k === 3 && <><rect x="1.150" y=".36" width=".7" height=".28" rx=".14" className="deckhouse" /><circle cx="1.600" cy=".5" r=".07" className="dark" /><path d="M.35 .3V.7" className="gun" /></>}
      {k === 4 && <><rect x=".4" y=".33" width=".55" height=".34" rx=".09" className="deckhouse" />{gun(1.25)}</>}
    </g>
  );
}
export const Vessel = ({ k, spot, className = "" }: { k: number; spot: Ship; className?: string }) => {
  const x = spot.at % SIZE, y = Math.floor(spot.at / SIZE);
  return <g className={className} transform={`translate(${x + (spot.down ? 1 : 0)} ${y})${spot.down ? " rotate(90)" : ""}`}><Hull k={k} /></g>;
};
export const Miss = () => <g className="kp-miss"><circle r=".2" /><circle r=".07" className="mid" /></g>;
export const Hit = () => <g className="kp-hit"><path d="M0-.4L.11-.16 .34-.26 .22-.04 .42 .1 .17 .13 .15 .4 0 .2-.15 .4-.17 .13-.42 .1-.22-.04-.34-.26-.11-.16z" /><circle r=".13" /></g>;

/** Laut 10x10 dengan huruf di atas dan angka di kiri */
export function Sea({ children, label, className = "", ...rest }: { children: ReactNode; label: string; className?: string } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg className={`kp-sea ${className}`} viewBox="-.62 -.62 10.740 10.740" role="group" aria-label={label} {...rest}>
      <rect x="-.62" y="-.62" width="10.740" height="10.740" rx=".4" className="rim" />
      <rect width="10" height="10" className="water" />
      <path className="swell" d={Array.from({ length: 10 }, (_, i) => `M${(i * 3.7) % 8.6} ${i + 0.55}q.2-.16 .4 0t.4 0M${(i * 3.7 + 4.900) % 8.6} ${i + 0.35}q.2-.16 .4 0t.4 0`).join("")} />
      <path className="net" d={Array.from({ length: 11 }, (_, i) => `M${i} 0V10M0 ${i}H10`).join("")} />
      {Array.from({ length: 10 }, (_, i) => <g key={i} className="mark"><text x={i + 0.5} y="-.17">{cellName(i)[0]}</text><text x="-.32" y={i + 0.64}>{i + 1}</text></g>)}
      {children}
    </svg>
  );
}
/** Siluet armada; yang tenggelam dicoret */
export const Roster = ({ ships }: { ships: { sunk: boolean }[] }) => (
  <span className="kp-roster" role="img" aria-label={`${ships.filter((s) => !s.sunk).length} kapal tersisa`}>
    {ships.map((s, k) => <i key={k} className={s.sunk ? "sunk" : ""} style={{ width: `${FLEET[k].len * 7}px` }} />)}
  </span>
);
