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
export const Koin = () => <svg className="rp-good" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9 9h6v6H9z" fill="#c98f2c" fillRule="evenodd" stroke="#4a2f08" strokeWidth="1.400" /></svg>;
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
const Tree = ({ x, y, s = 1, crown, fruit }: { x: number; y: number; s?: number; crown: string; fruit?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx=".02" cy=".02" rx=".17" ry=".05" fill="#10141c" opacity=".22" stroke="none" /><path d="M-.025 0V-.14H.025V0z" fill="#6b4423" />
    <path d="M-.17-.17C-.2-.3-.09-.34-.07-.4 0-.48.1-.42.1-.35.2-.32.2-.18.12-.13.04-.08-.12-.08-.17-.17z" fill={crown} /><path d="M-.1-.25C-.07-.33-.03-.36.03-.37" fill="none" stroke="#fff" strokeOpacity=".45" />
    {fruit && [[-0.08, -0.17], [0.05, -0.15], [0.1, -0.25], [-0.01, -0.27]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r=".028" fill={fruit} strokeWidth=".012" />)}
  </g>
);
/** Letak pohon di pinggir petak; tengahnya untuk ikon dan angka */
const GROVE: [number, number, number][] = [[-0.36, -0.36, 0.8], [0.37, -0.34, 0.85], [-0.62, -0.02, 1], [0.62, 0.02, 1.05], [-0.56, 0.38, 0.95], [0.57, 0.42, 0.9]];
const SCENE: ReactNode[] = [
  <>{GROVE.map(([x, y, s]) => <Tree key={x} x={x} y={y} s={s * 1.15} crown={y < 0 ? "#2f6a44" : "#28603c"} />)}</>,
  <>{[[-0.6, -0.22], [0.6, -0.2], [-0.6, 0.16], [0.6, 0.18]].map(([x, y], i) => <g key={x + y}><path d={`M${x - 0.17} ${y + 0.12}L${x - 0.13} ${y - 0.13}H${x + 0.17}L${x + 0.13} ${y + 0.12}z`} fill={i % 2 ? "#b9dbe8" : "#c9e6ef"} stroke="#8fa9b5" /><path d={`M${x - 0.09} ${y + 0.07}L${x} ${y - 0.09}L${x + 0.08} ${y + 0.07}z`} fill="#fff" stroke="#8fa9b5" /></g>)}</>,
  <>{[-0.42, -0.2, 0.02, 0.24, 0.46].map((y, i) => <path key={y} d={`M${-0.76} ${y}q.19-.1.38 0t.38 0 .38 0 .38 0`} fill="none" stroke={i % 2 ? "#e0e58a" : "#94a63a"} strokeWidth=".06" />)}{[[-0.63, -0.08], [-0.5, 0.18], [0.62, -0.1], [0.5, 0.16], [-0.6, 0.4], [0.62, 0.4]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y}V${y - 0.15}M${x} ${y}L${x - 0.07} ${y - 0.12}M${x} ${y}L${x + 0.07} ${y - 0.12}`} fill="none" stroke="#5d7422" strokeWidth=".035" />)}</>,
  <>{GROVE.map(([x, y, s]) => <Tree key={x} x={x} y={y} s={s} crown="#4f7a3a" fruit="#ff6b57" />)}</>,
  <>{GROVE.map(([x, y, s]) => <Tree key={x} x={x} y={y} s={s * 1.05} crown="#7d8f34" fruit="#ffd35c" />)}</>,
];
const Mist = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <polygon points={hex(0, 0, 0.95)} fill="#8ea4b3" />
    <path d="M-.7.12a.2.2 0 0 1 .04-.4.27.27 0 0 1 .5-.1.23.23 0 0 1 .38.13.19.19 0 0 1 .05.37z" fill="#c9d6de" /><path d="M-.32.56a.19.19 0 0 1 .03-.37.28.28 0 0 1 .52-.08.22.22 0 0 1 .36.14.16.16 0 0 1 .04.31z" fill="#e2eaef" />
    <path d="M-.48-.52q.12-.09.24 0t.24 0 .24 0M-.62.36q.08-.06.16 0" fill="none" stroke="#e2eaef" strokeWidth=".05" strokeLinecap="round" />
  </g>
);
/** Petak yang masih tertutup kabut */
export const FogTile = ({ x, y, id }: { x: number; y: number; id?: number }) => <g className="rp-tile rp-fog" data-tile={id}><Mist x={x} y={y} /><text x={x} y={y + 0.17}>?</text></g>;
/** Kabut yang sedang menyingkap, sekali jalan */
export const Unfog = ({ x, y }: { x: number; y: number }) => <g className="rp-unfog"><Mist x={x} y={y} /></g>;
/** `bare`: tanpa angka, untuk papan yang menggambar angkanya di lapisan atas */
export function Tile({ x, y, good, num, id, bare = false }: { x: number; y: number; good: number; num: number; id?: number; bare?: boolean }) {
  return (
    <g className="rp-tile" data-tile={id}>
      <polygon points={hex(x, y, 0.95)} fill={LAND[good]} />
      <path d={`M${x - 0.823} ${y + 0.3}V${y + 0.475}L${x} ${y + 0.95}L${x + 0.823} ${y + 0.475}V${y + 0.3}L${x} ${y + 0.775}z`} fill="#10141c" opacity=".13" /><path d={`M${x - 0.79} ${y - 0.43}L${x} ${y - 0.885}L${x + 0.79} ${y - 0.43}`} fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth=".05" strokeLinecap="round" />
      <g className="rp-scene" transform={`translate(${x} ${y})`}>{SCENE[good]}</g>
      <Crop x={x} y={y} good={good} />
      {!bare && <Token x={x} y={y + 0.32} n={num} />}
    </g>
  );
}
export const Crop = ({ x, y, good }: { x: number; y: number; good: number }) => <g transform={`translate(${x - 0.31} ${y - 0.72}) scale(.0258)`}><Ink g={good} /></g>;
/** Kampung panggung; bandar punya atap bertingkat dan bendera */
export function Town({ x, y, seat, big = false, top = false, ghost = false, fresh = false }: { x: number; y: number; seat: number; big?: boolean; /** Keraton */ top?: boolean; ghost?: boolean; fresh?: boolean }) {
  return (
    <g className={`rp-town${ghost ? " ghost" : ""}${fresh ? " fresh" : ""}`} transform={`translate(${x} ${y}) scale(.86)`} style={{ fill: `var(--s${seat})` }}>
      <g className="body">{top ? <>
        <path d="M-.56.32V.02H.56V.32z" /><path d="M-.68.05C-.46-.05-.38-.14-.34-.26H.34C.38-.14.46-.05.68.05z" /><path d="M-.3-.24V-.36H.3V-.24z" /><path d="M-.42-.34C-.24-.44-.1-.62 0-.84.1-.62.24-.44.42-.34z" className="gold" />
        <path className="door" d="M-.1.32V.1H.1V.32zM-.4.24V.12H-.26V.24zM.26.24V.12H.4V.24z" /><path className="mast" d="M0-.84V-1.04" /><circle className="gold" cy="-1.06" r=".07" />
      </> : big ? <>
        <path d="M-.36.3V-.02L-.46-.02C-.3-.1-.22-.2-.2-.32H.2C.22-.2.3-.1.46-.02L.36-.02V.3z" />
        <path d="M-.3-.3C-.16-.38-.06-.5 0-.64.06-.5.16-.38.3-.3z" /><path className="door" d="M-.08.3V.08H.08V.3z" /><path className="mast" d="M0-.64V-.86M0-.86L.2-.79 0-.72" />
      </> : <>
        <path d="M-.22.26V.02H.22V.26z" /><path d="M-.36.06C-.22-.04-.24-.2-.3-.32-.1-.2.1-.2.3-.32.24-.2.22-.04.36.06z" /><path className="door" d="M-.06.26V.1H.06V.26z" />
      </>}</g>
    </g>
  );
}
/** Jalur di darat berupa jalan, di laut berupa lintasan perahu */
export function Route({ a, b, seat, sea, ghost = false, fresh = false, boat = false }: { a: { x: number; y: number }; b: { x: number; y: number }; seat: number; sea: boolean; ghost?: boolean; fresh?: boolean; boat?: boolean }) {
  const p = (t: number) => `${(a.x + (b.x - a.x) * t).toFixed(3)} ${(a.y + (b.y - a.y) * t).toFixed(3)}`, d = `M${p(0.17)}L${p(0.83)}`;
  return (
    <g className={`rp-route${sea ? " sea" : ""}${ghost ? " ghost" : ""}${fresh ? " fresh" : ""}`} style={{ stroke: `var(--s${seat})` }}>
      <path className="edge" d={d} /><path d={d} />
      {sea && boat && <g transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`}><path className="boat" d="M-.24.04H.24L.14.18H-.14zM.02 0V-.3L.2-.02z" style={{ fill: `var(--s${seat})` }} /></g>}
    </g>
  );
}
/** Letaknya lewat style, supaya CSS bisa membuatnya berlayar dari petak lama ke petak baru */
export const Pirate = ({ x, y, away = false }: { x: number; y: number; away?: boolean }) => (
  <g className={`rp-pirate${away ? " away" : ""}`} style={{ transform: `translate(${x}px, ${y}px)` }}><circle r=".43" /><path className="hull" d="M-.3.1H.3L.19.27H-.19z" /><path className="sail" d="M-.02.06V-.32C.16-.27.24-.12.22.06zM-.06.06V-.2C-.18-.14-.24-.04-.24.06z" /></g>
);
