// Bagian layar yang cuma ada di Jagat Rempah: jagoan dan monster di papan, tombol-tombolnya, dan lembar bengkel.
// Papan, dagang, dan sisanya memakai Rempah.tsx.
import { BEASTS, CASH, DIG, RECRUIT, GEAR, GEAR_IDS, JOB_IDS, JOBS, NOBLE_MAX, NOBLE_PRICE, ORDERS_MAX, ORDERS_POINTS, WARE_MAX, WARES, type Beast, type Gear, type Job } from "../../server/src/jagat-data";
import type { RempahView, RoomView } from "../../server/src/protocol";
import { covers, gridOf, METALS, ORE, type Goods } from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { act } from "./net";
import { nameIn } from "./parts";
import { GoodIcon, Koin, Pile } from "./rempahart";
import "./jagat.css";

/** Bahan dan besi jadi satu deret ikon */
const withOre = (cost: Goods, metal: number[]) => [...cost, ...metal];

export const BeastArt = ({ kind }: { kind: Beast }) => kind === "babi" ? <g stroke="#2a1c12" strokeWidth=".035" strokeLinejoin="round">
  <ellipse cx="0" cy=".04" rx=".3" ry=".2" fill="#8a5a3c" /><path d="M-.3 0L-.44-.04-.42.12-.26.12z" fill="#b57b58" /><path d="M-.34.1l-.05-.1M-.3.11l-.01-.09" stroke="#fff" strokeWidth=".04" fill="none" /><path d="M-.18-.13l.04-.14.1.1z" fill="#6b4029" /><circle cx="-.22" cy="-.02" r=".03" fill="#1b1512" stroke="none" /><path d="M-.14.22v.1M.02.24v.1M.18.2v.1" strokeWidth=".06" fill="none" /><path d="M-.04-.16l.06-.08.04.08.06-.07.03.08" fill="#4a2a18" />
</g> : kind === "gendruwo" ? <g stroke="#1b1512" strokeWidth=".035" strokeLinejoin="round">
  <path d="M-.28.34C-.34.04-.3-.24 0-.28.3-.24.34.04.28.34z" fill="#3c6b46" /><path d="M-.2-.2L-.32-.44-.08-.27zM.2-.2L.32-.44.08-.27z" fill="#e8dfc4" /><circle cx="-.09" cy="-.08" r=".055" fill="#ffdb3d" /><circle cx=".09" cy="-.08" r=".055" fill="#ffdb3d" /><path d="M-.13.07Q0 .17.13.07L.08.07.05.13.01.08-.04.13-.08.07z" fill="#fff" />
</g> : <g stroke="#1b1512" strokeWidth=".035" strokeLinejoin="round">
  <path d="M-.14-.02L-.5-.34-.42-.06-.54.02-.3.14zM.14-.02L.5-.34.42-.06.54.02.3.14z" fill="#c4432f" /><path d="M-.22.34C-.3.04-.14-.1-.12-.2-.24-.34-.08-.52.06-.44.24-.4.3-.3.2-.22L.06-.18C.04-.08.28.04.22.34z" fill="#e2572f" /><path d="M-.06-.46L-.12-.62.02-.5zM.08-.45L.14-.6.17-.42z" fill="#ffd34d" /><circle cx=".06" cy="-.33" r=".035" fill="#ffe14d" /><path d="M-.04.02h.1M-.06.14h.16" stroke="#ffd9a0" strokeWidth=".05" fill="none" />
</g>;

/** Jagoan: orang bertombak dengan warna pemiliknya */
export const HeroArt = ({ seat, out = false }: { seat: number; out?: boolean }) => <g className={out ? "jg-out" : ""} stroke="#1b1512" strokeWidth=".035" strokeLinejoin="round">
  <path d="M.2.24V-.42" stroke="#6f4a22" strokeWidth=".05" /><path d="M.2-.56L.27-.42H.13z" fill="#dfe4ee" />
  <path d="M-.2.26C-.2-.02-.1-.1 0-.1S.2-.02.2.26z" fill={`var(--s${seat})`} /><circle cy="-.22" r=".13" fill="#f2c99a" /><path d="M-.14-.26Q0-.46.14-.26z" fill={`var(--s${seat})`} />
</g>;

const Bar = ({ hp, max, color }: { hp: number; max: number; color: string }) => <g transform="translate(-.3 .36)"><rect width=".6" height=".09" rx=".045" fill="#1b1512" /><rect x=".012" y=".012" width={0.576 * (hp / max)} height=".066" rx=".033" fill={color} /></g>;

/** Lapisan di papan. Tidak menangkap ketukan, supaya petak dan titik di bawahnya tetap bisa dipilih */
export function JagatPieces({ game, seatOf }: { game: RempahView; seatOf: (id: string) => number }) {
  const { cells } = gridOf(game.map.size), j = game.jagat!;
  const hex = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, k) => `${x + r * Math.cos((Math.PI / 3) * k - Math.PI / 2)},${y + r * Math.sin((Math.PI / 3) * k - Math.PI / 2)}`).join(" ");
  return (
    <g className="jg-layer">
      {j.lairs.map((c) => <g key={`l${c}`} className="jg-lair" transform={`translate(${cells[c].x + 0.5} ${cells[c].y - 0.28})`}><circle r=".2" /><path d="M-.13.08C-.13-.1-.07-.13 0-.13S.13-.1.13.08z" /></g>)}
      {j.areas.map((c) => <polygon key={`a${c}`} className="jg-area" points={hex(cells[c].x, cells[c].y, 0.86)} />)}
      {j.mines.map((m) => <g key={`m${m.c}`} className={`jg-mine${m.closing ? " shut" : m.left === 1 ? " low" : ""}`} transform={`translate(${cells[m.c].x} ${cells[m.c].y - 0.62})`}>
        <rect x="-.36" y="-.15" width=".72" height=".3" rx=".15" />
        <text y=".075">{m.closing ? "habis" : `${m.left}${m.level > 1 ? " " + "▼".repeat(m.level - 1) : ""}`}</text>
        {m.digs.map((id, i) => <circle key={id} cx={(i - (m.digs.length - 1) / 2) * 0.15} cy=".23" r=".06" fill={`var(--s${seatOf(id)})`} />)}
      </g>)}
      {j.monsters.map((m) => <g key={m.id} className={`jg-beast${m.kind === "naga" ? " boss" : ""}`} style={{ transform: `translate(${cells[m.at].x}px, ${cells[m.at].y - 0.14}px)` }}>
        <g transform={m.kind === "naga" ? "scale(1.2)" : ""}><BeastArt kind={m.kind} /></g><Bar hp={m.hp} max={m.max} color="#ff5a4d" />
      </g>)}
      {j.heroes.filter((h) => !h.out).map((h) => {
        const seat = seatOf(h.p), same = j.heroes.filter((x) => !x.out && x.at === h.at), k = same.findIndex((x) => x.p === h.p), beast = j.monsters.some((m) => m.at === h.at);
        // Beberapa jagoan di satu petak berjajar, dan minggir kalau ada monsternya
        const x = cells[h.at].x + (k - (same.length - 1) / 2) * 0.34 + (beast ? 0.45 : 0), y = cells[h.at].y + (beast ? 0.2 : -0.18);
        return <g key={h.p} className="jg-hero" style={{ transform: `translate(${x}px, ${y}px)` }}><ellipse cy=".27" rx=".24" ry=".07" fill="#10141c" opacity=".3" /><HeroArt seat={seat} out={h.out} />{h.hp < h.max && <Bar hp={h.hp} max={h.max} color="#46d17a" />}</g>;
      })}
    </g>
  );
}

/** Satu baris tentang jagoanku; ditekan untuk melihat semuanya */
export function JagatBar({ view, game, onOpen }: { view: RoomView; game: RempahView; onOpen: () => void }) {
  const j = game.jagat!, h = j.heroes.find((x) => x.p === view.you);
  if (!h) return null;
  return (
    <button type="button" className="jg-bar" onClick={onOpen} aria-label="Jagoan, bengkel, dan pesanan">
      <span><b>Lv {h.level}</b><i className="hp">{"♥".repeat(h.hp)}<u>{"♥".repeat(Math.max(0, h.max - h.hp))}</u></i></span>
      <span>Serang {h.atk}</span><span>Jalan {h.move}</span>
      <span className={`more${j.bazaar ? "" : " bazaar"}`}>{!j.bazaar ? "Bazaar buka!" : h.out ? "Jagoan gugur" : j.bazaar === 1 ? "Bazaar putaran depan" : `Bazaar ${j.bazaar} lagi`} ›</span>
    </button>
  );
}

export function JagatActions({ game, onWalk, onDig, onDeep, onJob, onBrace, onOpen }: { game: RempahView; onWalk: () => void; onDig: () => void; onDeep: () => void; onJob: (j: Job) => void; onBrace: () => void; onOpen: () => void }) {
  const j = game.jagat!, have = withOre(game.hand, j.metals);
  const jobs = JOB_IDS.filter((id) => j.jobs[id].length && covers(have, withOre(JOBS[id].cost, JOBS[id].metal)));
  return <>
    {j.targets.length > 0 && <div className="rp-extra">{j.targets.map((id) => { const m = j.monsters.find((x) => x.id === id)!; return <button key={id} className="btn rp-order hunt" onClick={() => act({ t: "strike", id })}><span>Serang {BEASTS[m.kind].name}</span><b>{m.hp}/{m.max}</b></button>; })}</div>}
    <div className="rp-extra">
      {j.digs.length > 0 && <button className={`btn rp-order${covers(game.hand, DIG) ? "" : " lack"}`} onClick={onDig}><span>Buka galian</span><Pile goods={DIG} have={game.hand} /></button>}
      {j.deeps.length > 0 && <button className="btn rp-order" onClick={onDeep}><span>Gali lebih dalam</span></button>}
      {j.recruit && <button className={`btn rp-order${covers(game.hand, RECRUIT) ? "" : " lack"}`} disabled={!covers(game.hand, RECRUIT)} onClick={() => act({ t: "recruit" })}><span>Rekrut jagoan baru</span><Pile goods={RECRUIT} have={game.hand} /></button>}
      {j.moves.length > 0 && <button className="btn rp-order tend" onClick={onWalk}>Jalankan jagoan</button>}
      {j.braces.length > 0 && <button className="btn rp-order rat" onClick={onBrace}><span>Perkuat jembatan</span><GoodIcon g={ORE} /></button>}
      {jobs.map((id) => <button key={id} className="btn rp-order" onClick={() => onJob(id)}><span>{JOBS[id].name}</span><Pile goods={withOre(JOBS[id].cost, JOBS[id].metal)} /></button>)}
      <button className="btn" onClick={onOpen}>{j.forge > 0 ? "Bengkel" : "Saudagar"}</button>
    </div>
  </>;
}

export function JagatSheet({ view, game, onClose }: { view: RoomView; game: RempahView; onClose: () => void }) {
  const j = game.jagat!, me = j.heroes.find((x) => x.p === view.you), have = withOre(game.hand, j.metals), turn = game.turn === view.you && game.phase === "main" && !game.winner;
  const stat = (g: Gear) => (me ? (g === "tombak" ? me.weapon : g === "zirah" ? me.armor : me.potion) : 0);
  return (
    <Modal label="Jagoan dan bengkel" onClose={onClose} className="info rp-sheet jg-sheet">
      <h2>Jagoan dan bengkel</h2>
      {me && <p className="jg-me">Level <b>{me.level}</b>{me.next > 0 && ` (pengalaman ${me.xp}/${me.next})`}, nyawa <b>{me.hp}/{me.max}</b>{me.out && " (gugur)"}, serang <b>{me.atk}</b>, jalan <b>{me.move}</b>.
        {me.potion > 0 && <button className="btn" disabled={!turn || me.out || me.hp >= me.max} onClick={() => act({ t: "drink" })}>Minum ramuan ({me.potion})</button>}</p>}

      <h3>Pesanan saudagar <small>{ORDERS_POINTS} poin, paling banyak {ORDERS_MAX} kali</small></h3>
      <ul className="jg-list">{j.asks.map((ask, i) => { const ready = ask.every((w) => j.wares[w] > 0); return <li key={i}><span>{ask.map((w) => `${WARES[w].name}${j.wares[w] ? " ✓" : ""}`).join(" + ")}</span><button className="btn primary" disabled={!turn || !ready} onClick={() => act({ t: "deliver", i })}>Setor</button></li>; })}</ul>

      <h3>Uang dan gelar <small>{game.players.find((p) => p.id === view.you)?.coins ?? 0} koin</small></h3>
      <ul className="jg-list">
        {METALS.map((_, m) => <li key={m}><span><GoodIcon g={ORE + m} /><b>{METALS[m]}</b> x{j.metals[m]}</span><button className="btn" disabled={!turn || !j.metals[m]} onClick={() => act({ t: "cash", metal: m })}>Jadi <Koin />{CASH[m]}</button></li>)}
        <li><span><b>Gelar bangsawan</b> {j.noble}/{NOBLE_MAX}<small>{NOBLE_PRICE} koin jadi 1 poin</small></span><button className="btn" disabled={!turn || j.noble >= NOBLE_MAX || (game.players.find((p) => p.id === view.you)?.coins ?? 0) < NOBLE_PRICE} onClick={() => act({ t: "noble" })}>Beli <Koin />{NOBLE_PRICE}</button></li>
      </ul>

      <h3>Barang jualan <small>{j.workshops ? `bengkel bisa bekerja ${j.forge} kali lagi` : "butuh bengkel untuk membuat"}</small></h3>
      <ul className="jg-list">{WARES.map((w, i) => <li key={w.name}><span><b>{w.name}</b> x{j.wares[i]}<Pile goods={withOre(w.cost, w.metal)} have={have} />{w.jewel && <small>Perhiasan, dobel waktu bazaar</small>}</span>
        <button className="btn" disabled={!turn || !j.forge || j.wares[i] >= WARE_MAX || !covers(have, withOre(w.cost, w.metal))} onClick={() => act({ t: "craft", ware: i })}>Buat</button>
        <button className="btn" disabled={!turn || !j.wares[i]} onClick={() => act({ t: "vend", ware: i })}>Jual <Koin />{j.prices[i]}</button></li>)}</ul>

      <h3>Perlengkapan jagoan</h3>
      <ul className="jg-list">{GEAR_IDS.map((id) => { const g = GEAR[id], cost = withOre(g.cost, g.metal); return <li key={id}><span><b>{g.name}</b> {stat(id)}/{g.max}<Pile goods={cost} have={have} /><small>{g.gain}</small></span>
        <button className="btn" disabled={!turn || !j.forge || stat(id) >= g.max || !covers(have, cost)} onClick={() => act({ t: "forge", gear: id })}>Tempa</button></li>; })}</ul>

      <h3>Jurusan kampung</h3>
      <ul className="jg-list">{JOB_IDS.map((id) => <li key={id}><span><b>{JOBS[id].name}</b><Pile goods={withOre(JOBS[id].cost, JOBS[id].metal)} have={have} /><small>{JOBS[id].gain}. Paling banyak {JOBS[id].max}.</small></span></li>)}</ul>

      <h3>Para jagoan</h3>
      <ul className="jg-list">{j.heroes.map((h) => { const k = j.kits.find((x) => x.p === h.p)!; return <li key={h.p}><span><b>{nameIn(view, h.p)}</b><small>Level {h.level}, nyawa {h.hp}/{h.max}, {k.hunted} monster, {k.orders} pesanan, {k.noble} gelar</small></span></li>; })}</ul>
      <button className="btn" onClick={onClose}>Tutup</button>
    </Modal>
  );
}
