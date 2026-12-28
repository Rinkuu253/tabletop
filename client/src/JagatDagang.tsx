// Dagang di Jagat Rempah: kota di papan, karavan yang berjalan, dan lembar untuk melihat harga dan mengirim barang.
import { useState } from "react";
import { BAZAAR_EVERY, MONSTERS, ORDERS_COINS, ORDERS_MAX, ORDERS_POINTS, WARES } from "../../server/src/jagat-data";
import { BACK, emptyCargo, fills, GUARD_COINS, PACE, sell } from "../../server/src/jagat-dagang";
import type { JagatView, RempahView, RoomView } from "../../server/src/protocol";
import { goodName, gridOf, ORE, total, WARE, type Goods } from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { act } from "./net";
import { nameIn } from "./parts";
import { GoodIcon, hex, Koin } from "./rempahart";

/** Nomor muatan (barang lalu barang jadi) ke nomor di daftar gabungan */
const iconOf = (i: number) => (i < ORE ? i : WARE + i - ORE);
const Load = ({ cargo }: { cargo: number[] }) => <span className="rp-pile">{cargo.map((n, i) => n > 0 && <i key={i}><GoodIcon g={iconOf(i)} label /><b>x{n}</b></i>)}</span>;

/** Petak kota dagang: tanah berpaving dengan rumah dan menara pasar */
export const CityTile = ({ x, y, id }: { x: number; y: number; id?: number }) => (
  <g className="rp-tile" data-tile={id}>
    <polygon points={hex(x, y, 0.95)} fill="#e6cfa0" /><polygon points={hex(x, y, 0.8)} fill="#d8bb84" />
    <g transform={`translate(${x} ${y})`} stroke="#3a2415" strokeWidth=".03" strokeLinejoin="round">
      <path d="M-.62.36V.08H-.26V.36zM.26.36V.08H.62V.36z" fill="#fff3da" /><path d="M-.7.1L-.44-.14-.18.1zM.18.1L.44-.14.7.1z" fill="#c4432f" />
      <path d="M-.2.4V-.22H.2V.4z" fill="#fff8ea" /><path d="M-.32-.2C-.16-.28-.06-.42 0-.58.06-.42.16-.28.32-.2z" fill="#2f7f8f" /><path d="M-.08.4V.16Q0 .06.08.16V.4z" fill="#6b3a1e" /><circle cy="-.07" r=".07" fill="#ffd34d" />
      <path d="M-.5.62H-.14V.5H-.5zM.14.62H.5V.5H.14z" fill="#8a5427" /><path d="M-.54.5Q-.32.36-.1.5zM.1.5Q.32.36.54.5z" fill="#f2b01e" />
    </g>
  </g>
);

const Cart = ({ seat, sea }: { seat: number; sea: boolean }) => <g stroke="#1b1512" strokeWidth=".035" strokeLinejoin="round">
  <circle r=".33" fill="#fff" />
  {sea ? <><path d="M-.24.06H.24L.14.2H-.14z" fill="#8a5427" /><path d="M0 .04V-.24L.2 0z" fill={`var(--s${seat})`} /></> : <><path d="M-.22.08V-.02H.22V.08z" fill="#8a5427" /><path d="M-.2-.02C-.2-.26.2-.26.2-.02z" fill={`var(--s${seat})`} /><circle cx="-.12" cy=".12" r=".075" fill="#f2c99a" /><circle cx=".12" cy=".12" r=".075" fill="#f2c99a" /></>}
</g>;

/** Nama kota, tanda pesanan dan bazaar, serta karavan yang sedang jalan */
export function DagangPieces({ game, seatOf, onCity }: { game: RempahView; seatOf: (id: string) => number; onCity?: (city: number) => void }) {
  const { cells, verts } = gridOf(game.map.size), j = game.jagat!;
  return <>
    {j.cities.map((x, i) => { const { x: cx, y: cy } = cells[x.c], ask = j.asks.some((a) => a.city === i), fair = j.fairAt === i; return (
      <g key={x.c} className={`jg-city${onCity ? " tap" : ""}`} {...(onCity ? { role: "button", tabIndex: 0, "aria-label": `Kota ${x.name}, lihat harga`, onClick: () => onCity(i), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCity(i); } } } : {})}>
        <polygon points={hex(cx, cy, 0.93)} fill="transparent" />
        <rect x={cx - 0.56} y={cy - 0.88} width="1.12" height=".32" rx=".16" /><text x={cx} y={cy - 0.65}>{x.name}</text>
        {ask && <g transform={`translate(${cx - 0.62} ${cy - 0.34})`}><circle r=".17" fill="#46a35e" /><text y=".08">!</text></g>}
        {fair && <g transform={`translate(${cx + 0.62} ${cy - 0.34})`}><circle r=".17" fill="#f2b01e" /><text className="dark" y=".08">★</text></g>}
      </g>); })}
    {j.caravans.map((x) => <path key={`r${x.p}`} className="jg-trail" d={`M${x.path.map((v) => `${verts[v].x} ${verts[v].y}`).join("L")}`} style={{ stroke: `var(--s${seatOf(x.p)})` }} />)}
    {j.caravans.map((x) => { const v = verts[x.path[0]], sea = v.cells.every((c) => game.map.island[c] < 0) || (v.cells.some((c) => game.map.island[c] < 0) && !!x.path[1] && verts[x.path[1]].cells.every((c) => game.map.island[c] < 0)); return <g key={x.p} className="jg-hero" style={{ transform: `translate(${v.x}px, ${v.y - 0.1}px)` }}><Cart seat={seatOf(x.p)} sea={sea} /></g>; })}
  </>;
}

/** Kabar singkat karavanku, atau bazaar berikutnya */
export function dagangLine(view: RoomView, game: RempahView) {
  const j = game.jagat!, mine = j.caravans.find((x) => x.p === view.you);
  if (mine) return `Karavan: ${mine.rounds} putaran`;
  return `Bazaar ${j.cities[j.fairAt].name}: ${nextFair(game) - game.round} lagi`;
}
const nextFair = (game: RempahView) => (Math.floor(game.round / BAZAAR_EVERY) + 1) * BAZAAR_EVERY;

const askText = (ask: JagatView["asks"][number]) => (ask.wares.length < 2 ? `1 ${WARES[ask.wares[0]].name}` : ask.wares[0] === ask.wares[1] ? `2 ${WARES[ask.wares[0]].name}` : ask.wares.map((w) => WARES[w].name).join(" + "));

export function DagangSheet({ view, game, first, onClose }: { view: RoomView; game: RempahView; /** Kota yang dibuka duluan */ first: number | null; onClose: () => void }) {
  const j = game.jagat!, me = game.players.find((p) => p.id === view.you)!, turn = game.turn === view.you && game.phase === "main" && !game.winner;
  const [city, setCity] = useState(first ?? j.trips[0]?.city ?? 0), [raw, setCargo] = useState(emptyCargo), [guard, setGuard] = useState(false), [back, setBack] = useState(false);
  const stock = [...game.hand, ...j.wares], cargo = raw.map((n, i) => Math.min(n, stock[i])), n = total(cargo as Goods);
  const x = j.cities[city], trip = j.trips.find((t) => t.city === city), mine = j.caravans.find((c) => c.p === view.you), ask = j.asks.find((a) => a.city === city);
  const orders = j.kits.find((k) => k.p === view.you)?.orders ?? 0, arrive = game.round + (trip?.rounds ?? 0), fair = !!trip && j.fairAt === city && arrive === nextFair(game);
  const filled = !!ask && orders < ORDERS_MAX && fills(ask.wares, cargo.slice(ORE)), rest = [...cargo];
  if (filled) for (const w of ask!.wares) rest[ORE + w]--;
  const coins = sell(x, rest, fair).coins + (trip?.bonus ?? 0), escort = MONSTERS && guard && !!trip?.escort, hired = !MONSTERS && guard && me.coins >= GUARD_COINS;
  const buys = back ? Math.min(BACK, Math.floor(coins / x.cheap)) : 0;
  const put = (i: number, d: number) => setCargo(cargo.map((k, a) => (a === i ? Math.max(0, k + d) : k)));
  const rank = (i: number, at = x) => { const all = j.cities.map((c) => c.now[i]), n = at.now[i]; return n === Math.max(...all) && Math.min(...all) < n ? " best" : n === Math.min(...all) && Math.max(...all) > n ? " worst" : ""; };
  const signs = (i: number) => `${j.asks.some((a) => a.city === i) ? " !" : ""}${j.fairAt === i ? " ★" : ""}`;
  const why = !turn ? "Kirim di giliranmu" : mine ? "Karavanmu masih di jalan" : !trip ? "Jalurmu belum sampai" : !n ? "Pilih muatannya" : "";
  return (
    <Modal label="Kota dagang" onClose={onClose} className="info rp-sheet jg-sheet dagang">
      <h2>Kota dagang</h2>
      <div className="chips" role="group" aria-label="Pilih kota">{j.cities.map((c, i) => <label key={c.c} className={city === i ? "on" : ""}><input type="radio" name="jg-kota" checked={city === i} onChange={() => setCity(i)} />{c.name}{signs(i)}</label>)}</div>
      <div className="jg-trade"><div className="kabar">
      {mine && <p className="jg-note">Karavanmu menuju <b>{j.cities[mine.city].name}</b>, sampai {mine.rounds === 1 ? "putaran depan" : `${mine.rounds} putaran lagi`}{mine.guard && ", dikawal"}{mine.robbed && ", sudah kecurian 1 muatan"}{mine.escort && ", dikawal jagoan"}. <Load cargo={mine.cargo} /></p>}
      {ask && <p className="jg-note order"><b>! Pesanan:</b> {askText(ask)} jadi <b>{ORDERS_POINTS} poin dan {ORDERS_COINS} koin</b> <small>({orders}/{ORDERS_MAX} pesananmu)</small></p>}
      {j.fairAt === city && <p className="jg-note fair"><b>★ Bazaar putaran {nextFair(game)}</b> (sekarang {game.round}). Perhiasan dua kali lipat, barang jadi lain satu setengah.</p>}
      <p className="muted">{trip ? <>{trip.path.length > 1 ? `Lewat jalurmu ${trip.path.length - 1} ruas` : "Kampungmu di sebelah kota ini"}, sampai putaran {arrive}.{trip.bonus > 0 && ` Ongkos jalan +${trip.bonus} koin.`}{x.dear && " Kota gurun, membayar lebih mahal dari kota lain."}</> : <>Jalurmu belum menyentuh {x.name}. Bangun jalur sampai ke petaknya dulu.</>}</p>
      </div><div className="harga">
      <div className="jg-cities" aria-hidden="true">{j.cities.map((c, k) => <button key={c.c} type="button" tabIndex={-1} className={k === city ? "on" : ""} onClick={() => setCity(k)}>{c.name}{signs(k)}</button>)}</div>
      <ul className="jg-prices">{x.now.map((price, i) => <li key={i} className={cargo[i] ? "on" : ""}>
        <GoodIcon g={iconOf(i)} /><span><b>{goodName(iconOf(i))}</b><small>punya {stock[i]}</small></span>
        <em className={`price now${rank(i)}`}><Koin />{price}</em>
        <span className="jg-all">{j.cities.map((c, k) => <em key={c.c} className={`price${rank(i, c)}${k === city ? " on" : ""}`} onClick={() => setCity(k)}><Koin />{c.now[i]}</em>)}</span>
        <span className="jg-step"><button type="button" aria-label={`Kurangi ${goodName(iconOf(i))}`} disabled={!cargo[i]} onClick={() => put(i, -1)}>−</button><b>{cargo[i]}</b><button type="button" aria-label={`Tambah ${goodName(iconOf(i))}`} disabled={cargo[i] >= stock[i] || n >= j.load} onClick={() => put(i, 1)}>+</button></span>
      </li>)}</ul>
      <p className="muted">Hijau: harga terbaik dari semua kota. Merah: paling murah. Tiap terjual harganya turun.</p>
      </div><div className="kirim">
      {MONSTERS && <label className="jg-check"><input type="checkbox" checked={escort} disabled={!trip?.escort} onChange={(e) => setGuard(e.target.checked)} /><span>Dikawal jagoan<small>{trip && !trip.escort ? "Jagoanmu terlalu jauh dari titik berangkat, atau sudah jalan" : "Monster dan perompak tidak bisa mencegat"}</small></span></label>}
      {!MONSTERS && trip && <p className={`jg-note${trip.danger ? " awas" : ""}`}>{trip.danger ? <><b>Lewat di tepi perompak.</b> Tanpa pengawal, 1 muatan pasti dicuri. Barang mentah diambil duluan.</> : <>Jalannya aman sekarang, tapi perompak bisa pindah waktu angka 7 keluar.</>}</p>}
      {!MONSTERS && <label className="jg-check"><input type="checkbox" checked={hired} disabled={me.coins < GUARD_COINS} onChange={(e) => setGuard(e.target.checked)} /><Koin /><span>Bayar pengawal {GUARD_COINS} koin<small>{me.coins < GUARD_COINS ? "Koinmu belum cukup" : "Perompak tidak bisa mencuri sampai karavannya tiba"}</small></span></label>}
      <label className="jg-check"><input type="checkbox" checked={back} onChange={(e) => setBack(e.target.checked)} /><GoodIcon g={x.stuff} /><span>Belanja {goodName(x.stuff).toLowerCase()} untuk dibawa pulang<small>Sampai {BACK}, {x.cheap} koin satunya</small></span></label>
      <div className="jg-send"><span>{n ? <>Dapat <Koin /><b>{coins - buys * x.cheap + (filled ? ORDERS_COINS : 0)}</b>{buys > 0 && <> + <GoodIcon g={x.stuff} /><b>{buys}</b></>}{filled && <> + <b>{ORDERS_POINTS} poin</b></>}</> : <>Muatan paling banyak {j.load}</>}<small>koinmu {me.coins}{hired && `, bayar pengawal ${GUARD_COINS} sekarang`}</small></span>
        <button className="btn primary" disabled={!!why} onClick={() => { act({ t: "kirim", city, cargo, escort, guard: hired, back }); setCargo(emptyCargo()); onClose(); }}>{why || "Kirim karavan"}</button></div>
      {j.caravans.length > 0 && <><h3>Karavan di jalan <small>biasanya {PACE} ruas tiap putaran</small></h3><ul className="jg-list">{j.caravans.map((c) => <li key={c.p}><span><b>{nameIn(view, c.p)}</b> ke {j.cities[c.city].name} <Load cargo={c.cargo} /><small>{c.rounds === 1 ? "Sampai putaran depan" : `${c.rounds} putaran lagi`}{c.safe ? ", dijaga jagoan" : c.guard ? ", dikawal" : c.robbed ? ", sudah kecurian" : ", tanpa pengawal"}</small></span></li>)}</ul></>}
      </div></div>
      <button className="btn" onClick={onClose}>Tutup</button>
    </Modal>
  );
}
