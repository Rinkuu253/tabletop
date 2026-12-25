// Gambar Kereta Nusantara: muatan, gerbong, peta, dan kotaknya di halaman depan. Semua digambar sendiri.
import type { CSSProperties, ReactNode } from "react";
import { carOf } from "./kosmetikgame";
import { CITIES, LAUT, LINES, MASINIS, MUATAN } from "../../server/src/kereta-map";

const INK = "#10141c", PAPER = "#fffaf0", YELLOW = "#ffc23d";
const line = { stroke: INK, strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Isi tiap gerbong, kanvas 100x100 */
const CARGO: ReactNode[] = [
  <><path d="M50 26C24 14 6 32 8 56 10 80 30 92 50 92S90 80 92 56C94 32 76 14 50 26z" fill="#e8452e" {...line} /><path d="M50 28L30 18 40 32 24 38 44 40 50 54 56 40 76 38 60 32 70 18z" fill="#3f9a3c" {...line} strokeWidth="4" /><path d="M20 56Q20 72 32 80" fill="none" stroke="#ffb3a4" strokeWidth="6" strokeLinecap="round" /></>,
  <><path d="M50 6C70 14 74 44 68 74 62 92 38 92 32 74 26 44 30 14 50 6z" fill="#ffc62b" {...line} /><path d="M50 14V84M40 20V80M60 20V80M34 32H66M31 46H69M32 60H68M36 74H64" stroke="#c98500" strokeWidth="3.5" /><path d="M50 94C26 94 14 70 18 44 34 56 42 74 50 94zM50 94C74 94 86 70 82 44 66 56 58 74 50 94z" fill="#55a63f" {...line} /></>,
  <><path d="M50 94V44" {...line} strokeWidth="7" /><path d="M50 50C34 38 36 16 50 4 64 16 66 38 50 50z" fill="#8bd05f" {...line} /><path d="M48 68C30 72 12 60 6 40 28 36 44 46 48 68z" fill="#4fae48" {...line} /><path d="M52 68C70 72 88 60 94 40 72 36 56 46 52 68z" fill="#4fae48" {...line} /><path d="M50 14V40M16 46L40 62M84 46L60 62" stroke={INK} strokeWidth="3" /></>,
  <><path d="M24 34C10 60 12 92 24 92H76C88 92 90 60 76 34z" fill="#f3f7fb" {...line} /><path d="M24 34Q50 46 76 34L84 12Q70 20 62 10 50 20 38 10 30 20 16 12z" fill="#dbe7f3" {...line} /><path d="M26 34H74" stroke="#d8341f" strokeWidth="7" strokeLinecap="round" /><path d="M38 58l8-6 8 6v10l-8 6-8-6zM56 72l6-4 6 4v7l-6 4-6-4z" fill="#8fc4ec" {...line} strokeWidth="3" /></>,
  <><circle cx="50" cy="58" r="37" fill="#7b2f93" {...line} /><path d="M50 30C34 34 22 28 20 16 32 10 44 14 50 24 56 14 68 10 80 16 78 28 66 34 50 30z" fill="#74b04a" {...line} /><path d="M50 26V8" {...line} strokeWidth="8" /><path d="M24 58Q24 74 36 82" fill="none" stroke="#cf9be0" strokeWidth="6" strokeLinecap="round" /></>,
  <><g transform="rotate(28 50 50)"><ellipse cx="50" cy="50" rx="31" ry="43" fill="#8a5426" {...line} /><path d="M52 8C34 28 68 58 48 92" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" /></g><path d="M22 66Q18 50 28 34" fill="none" stroke="#d9a066" strokeWidth="6" strokeLinecap="round" /></>,
  <><path d="M14 96Q16 74 50 74T86 96z" fill="#1f4e79" {...line} /><path d="M28 40H72V56Q72 78 50 78T28 56z" fill="#e8b48a" {...line} /><path d="M18 40Q16 10 50 10T82 40z" fill="#1f4e79" {...line} /><path d="M16 40H84L78 48H22z" fill={INK} {...line} /><path d="M42 26H58" stroke={YELLOW} strokeWidth="8" strokeLinecap="round" /><path d="M38 66Q44 60 50 65 56 60 62 66" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" /><circle cx="41" cy="55" r="3.500" fill={INK} /><circle cx="59" cy="55" r="3.500" fill={INK} /></>,
];
export const Cargo = ({ k }: { k: number }) => <svg className="kt-cargo" viewBox="0 0 100 100" aria-hidden="true">{CARGO[k]}</svg>;

/** Satu gerbong tampak samping; Masinis menempati lokomotif */
export function Gerbong({ k, className = "" }: { k: number; className?: string }) {
  const { c } = MUATAN[k], loco = k === MASINIS;
  return (
    <svg className={`kt-car ${className}`} viewBox="0 0 120 112" aria-hidden="true">
      <path d="M0 88H120" stroke={INK} strokeWidth="7" />
      {loco ? <><path d="M10 14H78V34H104Q112 34 112 46V88H8V14z" fill={YELLOW} {...line} /><path d="M4 14H84" {...line} strokeWidth="9" /><path d="M92 34V18H104V34" fill={INK} {...line} /><path d="M8 78H112" stroke="#d8341f" strokeWidth="9" /></>
        : <><path d="M8 16H112V88H8z" fill={c} {...line} /><path d="M3 15H117" {...line} strokeWidth="9" /><path d="M20 26V80M100 26V80" stroke="#fff" strokeOpacity=".45" strokeWidth="5" /></>}
      <rect x={loco ? 16 : 29} y="22" width="62" height="60" rx="8" fill={PAPER} stroke={INK} strokeWidth="4" />
      <g transform={`translate(${loco ? 21 : 34} 26) scale(.52)`}>{CARGO[k]}</g>
      {[30, 90].map((x) => <g key={x}><circle cx={x} cy="96" r="13" fill="#59616e" {...line} /><circle cx={x} cy="96" r="4" fill={PAPER} /></g>)}
    </svg>
  );
}

// ---------- peta ----------

export interface XY { x: number; y: number }
/** Ukuran kanvas peta: agak lebar, mendekati tempatnya di HP dan laptop */
export const MAP_W = 1300, MAP_H = 1000;
export const spot = (c: number): XY => ({ x: (CITIES[c].x * MAP_W) / 100, y: (CITIES[c].y * MAP_H) / 100 });
const CITY_R = 17;
/** Titik pada jalur; t dari 0 sampai 1 */
function point(l: number, t: number): XY & { deg: number } {
  const a = spot(LINES[l].a), b = spot(LINES[l].b), d = Math.hypot(b.x - a.x, b.y - a.y), bend = LINES[l].bend * 20;
  const c = { x: (a.x + b.x) / 2 - ((b.y - a.y) / d) * bend, y: (a.y + b.y) / 2 + ((b.x - a.x) / d) * bend }, u = 1 - t;
  const dx = 2 * u * (c.x - a.x) + 2 * t * (b.x - c.x), dy = 2 * u * (c.y - a.y) + 2 * t * (b.y - c.y);
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y, deg: (Math.atan2(dy, dx) * 180) / Math.PI };
}
/** Tempat rel di tiap jalur, dan titik-titik untuk mengenali ketukan. Dihitung sekali */
export const TRACK = LINES.map((x, l) => {
  const a = spot(x.a), b = spot(x.b), d = Math.hypot(b.x - a.x, b.y - a.y), end = (CITY_R + 7) / d, step = (1 - 2 * end) / x.n;
  const slots = Array.from({ length: x.n }, (_, i) => ({ ...point(l, end + step * (i + 0.5)), w: Math.max(14, step * d - 7) }));
  return { slots, dots: Array.from({ length: 13 }, (_, i) => point(l, 0.14 + (0.72 * i) / 12)), path: Array.from({ length: 17 }, (_, i) => { const p = point(l, i / 16); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join("") };
});
/** Jalur terdekat dari satu titik di kanvas; null kalau lebih jauh dari `far` */
export function nearest(p: XY, far: number): number | null {
  let best: number | null = null, d = far;
  TRACK.forEach((t, l) => { for (const q of t.dots) { const v = Math.hypot(q.x - p.x, q.y - p.y); if (v < d) { d = v; best = l; } } });
  return best;
}
const LAND: { d: string; w?: number }[] = [
  { d: "M52 52C112 28 160 95 222 165 268 220 292 300 306 400 326 520 300 620 262 676 226 700 182 646 150 576 88 500 46 430 58 360 78 300 56 200 34 130 22 90 32 60 52 52z" },
  { d: "M150 762C168 722 260 734 330 738 400 706 446 718 482 748 546 730 624 740 634 790 640 850 584 898 540 936 470 972 380 950 300 956 220 940 146 850 150 762z" },
  { d: "M650 868C676 850 716 866 720 890 712 916 660 918 650 898 644 888 644 876 650 868z" }, { d: "M752 896C772 884 806 888 812 900 804 912 766 914 752 908z" }, { d: "M842 916C850 890 900 872 922 884 926 906 880 940 852 936z" },
  { d: "M342 336C330 256 396 236 420 164 440 74 532 60 546 122 566 204 612 256 602 344 602 430 582 520 542 604 510 642 446 612 428 542 398 480 344 432 342 336z" },
  { d: "M746 112L676 178 682 340 680 624M682 346L758 306M684 420L752 500", w: 74 },
  { d: "M786 462C792 436 846 432 860 458 862 492 800 502 786 478z" }, { d: "M806 176C816 150 838 160 836 190 846 214 830 236 818 222 806 210 800 192 806 176z" },
  { d: "M832 214C872 176 960 196 1010 250V770C950 768 880 732 866 684 898 604 858 520 884 444 880 380 816 300 832 214z" },
];
const SEA = "#9ed4d6", SAND = "#fbeabf", COAST = "#4f9fa8";
/** Laut dan pulau-pulaunya; tidak pernah berubah */
export const Islands = () => <g transform={`scale(${MAP_W / 1000} 1)`}>
  <path d="M-600-200H1600V1200H-600z" fill={SEA} />
  <g stroke="#fff" strokeOpacity=".5" strokeWidth="5" fill="none" strokeLinecap="round">{[[300, 60], [600, 40], [40, 800], [860, 800], [330, 640], [600, 690], [800, 360], [760, 760], [70, 930], [930, 100], [300, 210]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y}q11-13 22 0t22 0 22 0`} />)}</g>
  {[[COAST, 22, 9], [SAND, 0, 0]].map(([c, more, dy]) => <g key={c as string} transform={`translate(0 ${dy})`} stroke={c as string} strokeWidth={more as number} strokeLinejoin="round" strokeLinecap="round" fill={c as string}>{LAND.map((l, i) => <path key={i} d={l.d} {...(l.w ? { fill: "none", strokeWidth: l.w + (more as number) } : {})} />)}</g>)}
  <g fill="#e2c98a">{[[86, 300], [122, 520], [250, 850], [420, 850], [500, 840], [470, 300], [462, 440], [540, 230], [960, 330], [960, 560]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 26} ${y + 16}L${x - 5} ${y - 16}H${x + 5}L${x + 26} ${y + 16}z`} />)}</g>
</g>;
const LABEL = { u: [0, -28, "middle"], d: [0, 46, "middle"], l: [-27, 9, "end"], r: [27, 9, "start"] } as const;
export function Kota({ c, mark, hot }: { c: number; mark: boolean; hot: boolean }) {
  const { x, y } = spot(c), [dx, dy, anchor] = LABEL[CITIES[c].side], shift = x > MAP_W - 100 ? MAP_W - 10 - x : 0;
  return <g className={`kt-city${hot ? " hot" : ""}`}>
    {(mark || hot) && <circle className="ring" cx={x} cy={y} r={CITY_R + 10} />}
    <circle cx={x} cy={y} r={CITY_R} fill={mark || hot ? YELLOW : PAPER} stroke={INK} strokeWidth="7" />
    <text x={x + dx + (shift && anchor === "middle" ? shift : 0)} y={y + dy} textAnchor={shift && anchor === "middle" ? "end" : anchor}>{CITIES[c].name}</text>
  </g>;
}
/** Satu petak rel: kosong berwarna muatannya, atau gerbong pemiliknya */
export function Rel({ l, owners, seatOf, fresh, skinOf }: { l: number; owners: string[]; seatOf: (id: string) => number; fresh: boolean; skinOf: (id: string) => string | undefined }) {
  const { k } = LINES[l], c = k >= 0 ? MUATAN[k].c : "#7c8494";
  const empty = (h: number, y: number) => (s: (typeof TRACK)[number]["slots"][number], i: number) => <rect key={`e${i}`} transform={`translate(${s.x} ${s.y}) rotate(${s.deg})`} x={-s.w / 2 + 3} y={y} width={s.w - 6} height={h} rx="6" fill={k === LAUT ? "#d9f0f0" : PAPER} stroke={k === LAUT ? "#1c6478" : c} strokeWidth={k === LAUT ? 4.5 : 8} strokeDasharray={k === LAUT ? "9 6" : undefined} />;
  if (!owners.length) return <g>{TRACK[l].slots.map(empty(20, -10))}</g>;
  const two = owners.length > 1;
  return <g>{owners.map((id, o) => <g key={id} className={fresh && o === owners.length - 1 ? "fresh" : ""}>{TRACK[l].slots.map((s, i) => <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.deg}) translate(0 ${two ? (o ? 10 : -10) : 0})`}>
    <g className={`car p${seatOf(id)}`} style={{ "--i": i } as CSSProperties}><rect x={-s.w / 2} y={two ? -9 : -15} width={s.w} height={two ? 18 : 30} rx="7" fill="var(--pc)" stroke={INK} strokeWidth="5" /><path d={`M${-s.w / 2 + 9} 0H${s.w / 2 - 9}`} stroke="#fff" strokeWidth={two ? 4 : 7} strokeLinecap="round" strokeDasharray="1 12" />{carOf(skinOf(id)) && <g transform={`scale(${s.w / 60} ${two ? 0.6 : 1})`} dangerouslySetInnerHTML={{ __html: carOf(skinOf(id))! }} />}</g>
  </g>)}</g>)}</g>;
}

// ---------- kotak di halaman depan ----------

const Mv = ({ to, o = "100px 100px", d = 0, children }: { to: string; o?: string; d?: number; children: ReactNode }) => <g className="mv" style={{ "--to": to, "--o": o, "--d": `${d}ms` } as CSSProperties}>{children}</g>;
/** Kanvas 200x200 */
export const KeretaTile = () => <>
  <circle cx="144" cy="50" r="30" fill="#ffe08a" />
  <path d="M-6 112L46 34Q52 28 58 34L112 112z" fill="#7a4a86" /><path d="M40 43L46 34Q52 28 58 34L64 43 57 49 51 42 46 49z" fill={PAPER} />
  <path d="M84 116L126 66Q132 60 138 66L186 116z" fill="#9a5c93" />
  <path d="M0 108Q50 90 100 106T200 100V200H0z" fill="#3f9a5c" /><path d="M0 128Q60 112 120 126T200 122V200H0z" fill="#2c7d4b" />
  <path d="M-10 160H210V170H-10z" fill="#6b4a2c" /><path d="M-4 164H206" stroke={INK} strokeWidth="14" strokeDasharray="7 11" /><path d="M-10 160H210" stroke="#d6dbe3" strokeWidth="5" />
  <g><path d="M168 118C168 92 170 74 178 60" fill="none" stroke="#6b3f1c" strokeWidth="7" strokeLinecap="round" /><Mv to="rotate(5deg)" o="178px 60px" d={90}><path d="M178 60Q160 44 146 58 162 54 178 60zM178 60Q168 36 152 34 168 44 178 60zM178 60Q184 34 200 34 186 44 178 60zM178 60Q196 46 206 62 192 56 178 60z" fill="#1f6a3c" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" /></Mv></g>
  <Mv to="translate(10px, 0)">
    {[["#8a3fa8", 4], ["#f0aa00", 1]].map(([c, k], i) => <g key={c} transform={`translate(${-22 + i * 50} 0)`}><path d="M42 146H52" stroke={INK} strokeWidth="6" /><rect x="0" y="112" width="44" height="40" rx="3" fill={c as string} stroke={INK} strokeWidth="4" /><path d="M-2 111H46" stroke={INK} strokeWidth="6" strokeLinecap="round" /><rect x="8" y="117" width="28" height="28" rx="4" fill={PAPER} /><g transform="translate(9.500 118.500) scale(.25)">{CARGO[k as number]}</g>{[11, 33].map((x) => <circle key={x} cx={x} cy="153" r="7" fill="#59616e" stroke={INK} strokeWidth="4" />)}</g>)}
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round"><path d="M80 90H114V118H158Q170 118 170 132V152H80z" fill="#d8341f" /><path d="M76 88H118" strokeWidth="7" strokeLinecap="round" /><rect x="87" y="97" width="19" height="19" rx="3" fill="#bfe6f2" /><path d="M136 118V98H130L132 90H154L156 98H150V118z" fill={INK} /><path d="M80 138H170" stroke={YELLOW} strokeWidth="6" /><path d="M170 140L186 158H160z" fill={YELLOW} /><circle cx="168" cy="124" r="5" fill="#ffe08a" />{[94, 118, 142].map((x) => <circle key={x} cx={x} cy="153" r={x === 142 ? 8 : 9} fill="#59616e" />)}</g>
  </Mv>
  <Mv to="translate(-14px, -8px) scale(1.150)" o="140px 74px" d={60}><g fill={PAPER}><circle cx="140" cy="76" r="9" /><circle cx="126" cy="64" r="12" /><circle cx="104" cy="56" r="15" /><circle cx="80" cy="54" r="10" /></g></Mv>
</>;
