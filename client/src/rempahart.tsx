// Gambar Jalur Rempah: ikon barang, petak, kampung, dan kapal. Semua digambar sendiri dalam satuan sisi segi enam = 1.
import type { ReactNode } from "react";
import { chance, GOODS, type Goods } from "../../server/src/rempah-map";

/** Warna petak dan tintanya, urutannya sama dengan GOODS */
export const LAND = ["#3f7d54", "#d9e6ec", "#c3cf5a", "#c4573f", "#eba63c"];
const ART: ReactNode[] = [
  // Kayu: dua gelondong
  <><rect x="2" y="12" width="17" height="8" rx="4" fill="#8a5427" /><circle cx="18" cy="16" r="4" fill="#e6bd83" /><circle cx="18" cy="16" r="1.600" fill="none" /><rect x="4" y="4" width="15" height="8" rx="4" fill="#a4682f" /><circle cx="18" cy="8" r="4" fill="#e6bd83" /><circle cx="18" cy="8" r="1.600" fill="none" /></>,
  // Garam: gundukan kristal
  <><path d="M2 20L9 8l4 5 3-4 6 11z" fill="#fff" /><path d="M9 8l-1 12M16 9l1 11" fill="none" opacity=".45" /><path d="M5 5l1.500 1.500L5 8 3.500 6.500zM15 2l1.500 1.500L15 5l-1.500-1.500z" fill="#fff" /></>,
  // Padi: setangkai bulir merunduk
  <><path d="M7 22C8 13 11 7 18 4" fill="none" stroke="#4f6b1c" strokeWidth="2" />{[[17, 4.500, 30], [13, 5, -20], [17.500, 8.500, 60], [10, 8.500, -30], [14, 11.500, 50], [7.500, 12.500, -40], [11.500, 15.500, 45]].map(([x, y, r]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="3.300" ry="1.800" transform={`rotate(${r} ${x} ${y})`} fill="#f4c430" />)}</>,
  // Cengkih: paku berkepala empat
  <><path d="M10.500 11h3l-.7 11h-1.600z" fill="#8b2f1d" /><path d="M7 9l-4-3 5-.5L9 1l3 3.500L15 1l1 4.500 5 .5-4 3-2 3.500H9z" fill="#b8442b" /><circle cx="12" cy="6.500" r="2.900" fill="#f0a08a" /></>,
  // Pala: buah terbelah dengan fuli merah
  <><path d="M12 2c6 0 10 4.500 10 10.500S17.500 22 12 22 2 18.500 2 12.500 6 2 12 2z" fill="#f7d584" /><ellipse cx="12" cy="13" rx="5.500" ry="6.500" fill="#6b3a1e" /><path d="M8 9c2 2 1 4 2.500 6M12.500 6.800c0 3 1.500 5 .5 8M16 9c-1 2 0 4-1.500 7" fill="none" stroke="#e2402c" strokeWidth="1.900" /></>,
];
const Ink = ({ g }: { g: number }) => <g stroke="#2a1c12" strokeWidth="1.300" strokeLinejoin="round" strokeLinecap="round">{ART[g]}</g>;
export const GoodIcon = ({ g, label = false }: { g: number; label?: boolean }) => <svg className="rp-good" viewBox="0 0 24 24" {...(label ? { role: "img", "aria-label": GOODS[g] } : { "aria-hidden": true })}><Ink g={g} /></svg>;
export const Kepeng = () => <svg className="rp-good" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9 9h6v6H9z" fill="#c98f2c" fillRule="evenodd" stroke="#4a2f08" strokeWidth="1.400" /></svg>;
/** "2 padi, 1 garam" sebagai ikon */
export const Pile = ({ goods, have }: { goods: Goods; /** Kalau diisi, barang yang belum dipunya diredupkan */ have?: Goods }) => (
  <span className="rp-pile">{goods.flatMap((n, g) => Array.from({ length: n }, (_, k) => <i key={`${g}${k}`} className={have && have[g] <= k ? "lack" : ""}><GoodIcon g={g} label={k === 0} /></i>))}</span>
);

const HEX = Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k - Math.PI / 2; return [Math.cos(a), Math.sin(a)]; });
export const hex = (x: number, y: number, r: number) => HEX.map(([dx, dy]) => `${(x + dx * r).toFixed(3)},${(y + dy * r).toFixed(3)}`).join(" ");

/** Angka dadu di atas petak; batang di bawahnya menunjukkan seberapa sering keluar */
export function Token({ x, y, n }: { x: number; y: number; n: number }) {
  const k = chance(n);
  return (
    <g className={`rp-token${k === 5 ? " hot" : ""}`} transform={`translate(${x} ${y})`}>
      <rect x="-.340" y="-.260" width=".68" height=".56" rx=".16" />
      <text y=".12">{n}</text>
      {Array.from({ length: k }, (_, i) => <rect key={i} className="pip" x={(i - k / 2) * 0.105 + 0.012} y=".185" width=".08" height=".06" rx=".02" />)}
    </g>
  );
}
export function Tile({ x, y, good, num, id }: { x: number; y: number; good: number; num: number; id?: number }) {
  return (
    <g className="rp-tile" data-tile={id}>
      <polygon points={hex(x, y, 0.95)} fill={LAND[good]} />
      <polygon points={hex(x, y, 0.83)} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth=".04" />
      <g transform={`translate(${x - 0.31} ${y - 0.72}) scale(.0258)`}><Ink g={good} /></g>
      <Token x={x} y={y + 0.32} n={num} />
    </g>
  );
}
/** Kampung panggung; bandar punya atap bertingkat dan bendera */
export function Town({ x, y, seat, big = false, ghost = false }: { x: number; y: number; seat: number; big?: boolean; ghost?: boolean }) {
  return (
    <g className={`rp-town${ghost ? " ghost" : ""}`} transform={`translate(${x} ${y}) scale(.86)`} style={{ fill: `var(--s${seat})` }}>
      {big ? <>
        <path d="M-.36.3V-.02L-.46-.02C-.3-.1-.22-.2-.2-.32H.2C.22-.2.3-.1.46-.02L.36-.02V.3z" />
        <path d="M-.3-.3C-.16-.38-.06-.5 0-.64.06-.5.16-.38.3-.3z" /><path className="door" d="M-.08.3V.08H.08V.3z" /><path className="mast" d="M0-.64V-.86M0-.86L.2-.79 0-.72" />
      </> : <>
        <path d="M-.22.26V.02H.22V.26z" /><path d="M-.36.06C-.22-.04-.24-.2-.3-.32-.1-.2.1-.2.3-.32.24-.2.22-.04.36.06z" /><path className="door" d="M-.06.26V.1H.06V.26z" />
      </>}
    </g>
  );
}
/** Jalur di darat berupa jalan, di laut berupa lintasan perahu */
export function Route({ a, b, seat, sea, ghost = false }: { a: { x: number; y: number }; b: { x: number; y: number }; seat: number; sea: boolean; ghost?: boolean }) {
  const p = (t: number) => `${(a.x + (b.x - a.x) * t).toFixed(3)} ${(a.y + (b.y - a.y) * t).toFixed(3)}`, d = `M${p(0.17)}L${p(0.83)}`;
  return (
    <g className={`rp-route${sea ? " sea" : ""}${ghost ? " ghost" : ""}`} style={{ stroke: `var(--s${seat})` }}>
      <path className="edge" d={d} /><path d={d} />
      {sea && <g transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`}><path className="boat" d="M-.24.04H.24L.14.18H-.14zM.02 0V-.3L.2-.02z" style={{ fill: `var(--s${seat})` }} /></g>}
    </g>
  );
}
export const Pirate = ({ x, y }: { x: number; y: number }) => (
  <g className="rp-pirate" transform={`translate(${x} ${y})`}><circle r=".43" /><path className="hull" d="M-.3.1H.3L.19.27H-.19z" /><path className="sail" d="M-.02.06V-.32C.16-.27.24-.12.22.06zM-.06.06V-.2C-.18-.14-.24-.04-.24.06z" /></g>
);
