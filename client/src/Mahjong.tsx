import { useMemo, useState, type CSSProperties } from "react";
import type { MahjongView, MjMeld, MjTile, RoomView, SeatView } from "../../server/src/protocol";
import { act, oops } from "./net";
import { around, clamp, Frame, Hand, lastLine, Timer, TopBar, useViewport } from "./parts";

const WIND = ["Timur", "Selatan", "Barat", "Utara"];
const NUM = "一二三四五六七八九";
const HONOR = ["東", "南", "西", "北", "中", "發"];
export const tileName = (k: number) =>
  k < 27 ? `${(k % 9) + 1} ${["Karakter", "Lingkaran", "Bambu"][Math.floor(k / 9)]}`
    : k < 31 ? `Angin ${WIND[k - 27]}` : `Naga ${["Merah", "Hijau", "Putih"][k - 31]}`;

/** Letak titik 1-9 pada bidang 30x40 */
const PIPS: [number, number][][] = [
  [[15, 20]], [[15, 11], [15, 29]], [[8, 9], [15, 20], [22, 31]], [[8, 11], [22, 11], [8, 29], [22, 29]],
  [[8, 9], [22, 9], [15, 20], [8, 31], [22, 31]], [[8, 8], [22, 8], [8, 20], [22, 20], [8, 32], [22, 32]],
  [[6, 6], [15, 10], [24, 14], [8, 23], [22, 23], [8, 33], [22, 33]], [[8, 6], [22, 6], [8, 15.300], [22, 15.300], [8, 24.600], [22, 24.600], [8, 34], [22, 34]],
  [[6, 8], [15, 8], [24, 8], [6, 20], [15, 20], [24, 20], [6, 32], [15, 32], [24, 32]],
];

export function TileFace({ kind }: { kind: number }) {
  const suit = Math.floor(kind / 9), n = kind % 9;
  if (kind >= 27) {
    return <span className={`tile honor k${kind}`}>{kind === 33 ? <i className="blank" /> : <span className="han">{HONOR[kind - 27]}</span>}</span>;
  }
  return (
    <span className={`tile s${suit}`}>
      <span className="idx">{n + 1}</span>
      {suit === 0
        ? <span className="han num">{NUM[n]}<em>萬</em></span>
        : <svg viewBox="0 0 30 40" aria-hidden="true">
            {PIPS[n].map(([x, y], i) => suit === 1
              ? <g key={i}><circle cx={x} cy={y} r={n ? 4 : 9} className={i % 2 ? "b" : "a"} /><circle cx={x} cy={y} r={n ? 1.500 : 4} className="hole" /></g>
              : <rect key={i} x={x - (n ? 1.800 : 3)} y={y - (n > 5 ? 3.900 : n ? 5 : 13)} width={n ? 3.600 : 6} height={n > 5 ? 7.800 : n ? 10 : 26} rx="1.600" className={n === 4 && i === 2 ? "b" : "a"} />)}
          </svg>}
    </span>
  );
}
const Mini = ({ t, mark = false }: { t: MjTile; mark?: boolean }) => (
  <span className={`mj${mark ? " mark" : ""}`} role="img" aria-label={tileName(t.kind)}><TileFace kind={t.kind} /></span>
);
const Meld = ({ m }: { m: MjMeld }) => (
  <span className="meld">{m.tiles.length ? m.tiles.map((t) => <Mini key={t.id} t={t} />) : [0, 1, 2, 3].map((i) => <span key={i} className="mj back" />)}</span>
);

export function Mahjong({ view, game }: { view: RoomView; game: MahjongView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait ? clamp(40, Math.min((w - 34) / 7 / 1.05, h * 0.07), 78) : clamp(34, Math.min((w - 440) / 14.5, h * 0.115), 74);
  const { me, others } = around(view);
  const [picked, setPicked] = useState<string | null>(null);

  const mine = game.turn === view.you && !game.winner;
  const hand = useMemo(() => {
    const drawn = game.hand.find((t) => t.id === game.drawnId);
    return drawn ? [...game.hand.filter((t) => t !== drawn), drawn] : game.hand;
  }, [game.hand, game.drawnId]);
  const discard = (t: MjTile) => (mine ? act({ t: "discard", id: t.id }) : oops(game.claiming ? "Tunggu dulu, buangan sedang ditawarkan" : "Belum giliran kamu"));

  const nameOf = (id: string | null) => (id === view.you ? "kamu" : view.seats.find((s) => s.id === id)?.name ?? "");
  const status = game.winner ? "Ronde selesai"
    : game.claim ? `Ambil buangan ${nameOf(game.lastBy)}?`
    : game.claiming ? "Menunggu yang mau ambil"
    : mine ? (game.canHu ? "Tanganmu jadi!" : "Buang satu ubin") : `Giliran ${nameOf(game.turn)}`;

  // Giliran berputar ke kanan, jadi CHI selalu dari pemain di kirimu
  const sides = [["right", others[0]], ["top", others[1]], ["left", others[2]], ["me", me]] as const;
  const most = Math.max(...game.players.map((p) => p.discards.length + p.melds.length));
  const lastTile = game.players.find((p) => p.id === game.lastBy)?.discards.find((t) => t.id === game.last);

  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW}>
      <div className="mahjong">
        <TopBar view={view} />
        {/* Makin banyak buangan, makin kecil ubinnya, supaya semua sisi tetap muat */}
        <div className="mj-table" style={{ "--k": most <= 10 ? 1 : most <= 15 ? 0.86 : 0.72 } as CSSProperties}>
          {sides.map(([side, s]) => <Side key={side} side={side} seat={s} game={game} />)}
          <div className="compass">
            {sides.map(([side, s]) => <i key={side} className={`${side}${game.turn === s.id ? " on" : ""}`}>{WIND[game.players.find((p) => p.id === s.id)!.wind][0]}</i>)}
            {lastTile ? <Mini t={lastTile} /> : <span className="mj back" />}
            <small>{lastTile ? `dari ${nameOf(game.lastBy)}` : game.last ? "diambil" : "mulai"}</small>
          </div>
        </div>
        <div className="mj-info">
          <div className="say" aria-live="polite"><strong>{status}</strong><span>{lastLine(view) || "Ronde dimulai"}</span></div>
          <span className="wall">Sisa {game.wall}</span>
          {game.waits.length > 0 && <span className="waits">Nunggu {game.waits.map((k) => <Mini key={k} t={{ id: String(k), kind: k }} />)}</span>}
        </div>
        <Claims game={game} />
        <Hand cards={hand} cardW={cardW} owner={view.you} fan={false} spread={1.05} fresh={game.drawnId}
          up={(t) => picked === t.id} dim={() => false} label={(t) => tileName(t.kind)} face={(t) => <TileFace kind={t.kind} />} onFling={discard}
          onTap={(t, touch) => {
            if (touch && picked !== t.id) return setPicked(t.id);
            setPicked(null);
            discard(t);
          }} />
      </div>
    </Frame>
  );
}

/** Satu sisi meja: nama, ubin tertutup, set terbuka, lalu buangan yang menghadap ke tengah. */
function Side({ side, seat, game }: { side: string; seat: SeatView; game: MahjongView }) {
  const p = game.players.find((x) => x.id === seat.id)!;
  const active = game.turn === seat.id && !game.winner;
  return (
    <section className={`mj-side ${side}${active ? " active" : ""}`} aria-label={`Sisi ${seat.name}`}>
      <div className="plate">
        <span className="who">{seat.name}</span><b>{WIND[p.wind][0]}</b>
        {active && <Timer game={game} />}
      </div>
      {!seat.online && <span className="note">terputus</span>}
      {side !== "me" && <div className="wallet" aria-label={`${seat.cards} ubin tertutup`}>{Array.from({ length: seat.cards }, (_, i) => <i key={i} />)}</div>}
      {p.melds.length > 0 && <div className="melds">{p.melds.map((m, i) => <Meld key={i} m={m} />)}</div>}
      <div className="river">{p.discards.map((t) => <Mini key={t.id} t={t} mark={t.id === game.last} />)}</div>
    </section>
  );
}

function Claims({ game }: { game: MahjongView }) {
  const c = game.claim;
  const tile = (id: string) => game.hand.find((t) => t.id === id)!;
  return (
    <div className="claims">
      {(c?.hu || game.canHu) && <button className="btn danger" onClick={() => act({ t: "hu" })}>HU!</button>}
      {c?.kan && <button className="btn" onClick={() => act({ t: "kan" })}>Kan</button>}
      {c?.pon && <button className="btn" onClick={() => act({ t: "pon" })}>Pon</button>}
      {c?.chi.map((use, i) => (
        <button key={i} className="btn chi" onClick={() => act({ t: "chi", i })}>Chi {use.map((id) => <Mini key={id} t={tile(id)} />)}</button>
      ))}
      {game.kans.map((k) => <button key={k} className="btn chi" onClick={() => act({ t: "kan", kind: k })}>Kan <Mini t={{ id: "k", kind: k }} /></button>)}
      {c && <button className="btn" onClick={() => act({ t: "pass" })}>Lewat</button>}
      {c && <Timer game={game} />}
    </div>
  );
}

export function WinningHand({ result, view }: { result: NonNullable<MahjongView["result"]>; view: RoomView }) {
  return (
    <div className="winning">
      <div className="river">{result.hand.map((t) => <Mini key={t.id} t={t} />)}</div>
      {result.melds.length > 0 && <div className="melds">{result.melds.map((m, i) => <Meld key={i} m={m} />)}</div>}
      <p>{result.fans.map((f) => `${f.name} ${f.fan}`).join(", ")}</p>
      {result.from && <p className="muted">Dari buangan {result.from === view.you ? "kamu" : view.seats.find((s) => s.id === result.from)?.name}</p>}
    </div>
  );
}
