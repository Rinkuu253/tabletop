import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BAIL, BOARD, buildCost, MAX_LEVEL, rentOf, SIZE, stationRent, TAX, THEMES, type Theme } from "../../server/src/juragan-data";
import type { GameEvent, JuraganView, RoomView } from "../../server/src/protocol";
import { Die } from "./Die";
import type { JuraganFit, JuraganStage } from "./juragan3d";
import { spot } from "./juraganspot";
import { Modal } from "./Modal";
import { act } from "./net";
import { calm, Frame, lastLine, presence, sayLog, schedule, Timer, TopBar, useNewEvents, useViewport } from "./parts";
import { useStage } from "./useStage";

const priceOf = (i: number) => { const t = BOARD[i]; return "price" in t ? t.price : 0; };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Memutar event dadu, langkah, dan kartu satu per satu supaya enak diikuti. */
function usePlayback(view: RoomView, game: JuraganView) {
  const real = () => Object.fromEntries(game.players.map((p) => [p.id, p.pos]));
  const [pos, setPos] = useState<Record<string, number>>(real);
  const [busy, setBusy] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [card, setCard] = useState<string | null>(null);
  const queue = useRef<GameEvent[]>([]);
  const running = useRef(false);
  const latest = useRef(real);
  latest.current = real;
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const run = async () => {
    running.current = true;
    setBusy(true);
    while (queue.current.length && alive.current) {
      // Tab lama di belakang layar: langsung loncat ke keadaan terakhir
      if (queue.current.length > 14 || document.hidden || calm()) { queue.current = []; break; }
      const e = queue.current.shift()!;
      if (e.t === "roll") { setCard(null); setRolling(true); await wait(550); setRolling(false); await wait(150); }
      else if (e.t === "card") { setCard(e.text); await wait(1300); }
      else if (e.t === "move") {
        const beat = schedule();
        for (let k = 1; k <= Math.abs(e.steps) && alive.current; k++) {
          const at = (e.from + Math.sign(e.steps) * k + SIZE) % SIZE;
          setPos((x) => ({ ...x, [e.p]: at }));
          await beat(130);
        }
        if (!e.steps) await wait(300);
      }
    }
    running.current = false;
    if (alive.current) { setPos(latest.current()); setBusy(false); }
  };
  useNewEvents(view, (e) => {
    if (e.t !== "roll" && e.t !== "move" && e.t !== "card") return;
    queue.current.push(e);
    if (!running.current) void run();
  });
  return { pos, busy, rolling, card: card ?? (busy ? null : game.card) };
}

interface Shared {
  view: RoomView; game: JuraganView; theme: Theme; play: ReturnType<typeof usePlayback>;
  nameOf: (id: string) => string; seatNo: (id: string) => number; open: (i: number) => void; build: () => void;
}

export function Juragan({ view, game }: { view: RoomView; game: JuraganView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const play = usePlayback(view, game);
  const [tile, setTile] = useState<number | null>(null);
  const [building, setBuilding] = useState(false);
  const canBuild = game.buildable.length > 0;
  useEffect(() => { if (!canBuild) setBuilding(false); }, [canBuild]);
  const p: Shared = {
    view, game, play, theme: THEMES[game.theme],
    nameOf: (id) => (id === view.you ? "Kamu" : view.seats.find((s) => s.id === id)?.name ?? "Pemain"),
    seatNo: (id) => game.players.findIndex((x) => x.id === id),
    open: setTile, build: () => setBuilding(true),
  };
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80} room="green">
      <div className="juragan">
        {portrait ? <Portrait {...p} w={w} h={h} /> : <Landscape {...p} w={w} h={h} />}
      </div>
      {tile !== null && <TileSheet {...p} i={tile} close={() => setTile(null)} />}
      {building && <BuildSheet {...p} close={() => setBuilding(false)} />}
    </Frame>
  );
}
type Sized = Shared & { w: number; h: number };

/** Papan 3D. Kalau petaknya terlalu kecil untuk dibaca, kamera mengikuti pion dan peta kecil menunjukkan sisanya. */
function useSolid(p: Shared, portrait: boolean) {
  const { game, play, theme, view } = p;
  const [fit, setFit] = useState<JuraganFit>({ cell: 100, x: 0, y: 0 });
  const [look, setLook] = useState<number | null>(null);
  useEffect(() => setLook(null), [game.turn, play.busy]);
  const { canvas, stage, on, flat } = useStage<JuraganStage>(() => Promise.all([import("./juragan3d"), document.fonts?.load("800 20px 'Bricolage Grotesque Variable'")]).then(([m]) => (el, giveUp) => m.juragan3d(el, theme, calm(), setFit, giveUp)), game.theme);
  const close = portrait || fit.cell < 78;
  const at = look ?? play.pos[game.turn] ?? 0, [r, c] = spot(at);
  const scene = {
    own: game.own.map((o) => ({ tile: o.tile, level: o.level, rent: o.rent, color: p.seatNo(o.p) })), pot: game.pot,
    pawns: game.players.flatMap((x, color) => (x.out ? [] : [{ key: x.id, color, tile: play.pos[x.id] ?? x.pos, letter: (view.seats.find((q) => q.id === x.id)?.name[0] ?? "?").toUpperCase(), lit: x.id === game.turn && !game.winner }])),
    dice: (game.dice ?? [1, 1]) as [number, number], rolling: play.rolling, offer: play.busy ? null : game.offer?.tile ?? null,
    look: at, want: close ? (portrait ? 104 : 92) : 0,
  };
  useEffect(() => stage.current?.draw(scene), [JSON.stringify(scene), on]);
  const node = flat ? null : (
    <div className="jr-stage">
      <canvas ref={canvas} tabIndex={0} role="application" aria-label={`Papan ${theme.name}. Petak ${theme.tiles[at]}. Panah kiri dan kanan untuk melihat petak lain, Enter untuk rinciannya`}
        onClick={(e) => { const i = stage.current?.pick(e.clientX, e.clientY); if (i != null) p.open(i); }}
        onKeyDown={(e) => { if (e.key === "Enter") p.open(at); else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); setLook((at + (e.key === "ArrowRight" ? 1 : SIZE - 1)) % SIZE); } }} />
      {close ? <MiniMap {...p} onLook={setLook} corner={`${r < 3 ? "low" : ""} ${c > 3 ? "west" : ""}`} />
        : <div className="jr-center" style={{ left: fit.x, top: fit.y }}><Middle {...p} solid /></div>}
    </div>
  );
  return { node, close };
}

/** Laptop dan tablet: seluruh papan terlihat. Kalau petaknya jadi terlalu kecil, pakai kamera. */
function Landscape(p: Sized) {
  const { node, close } = useSolid(p, false);
  const size = Math.min(p.h - 24, p.w * 0.62);
  const cam = node ? close : size / 7 < 78;
  return (
    <>
      {node ?? <div className="jr-board">
        {cam ? <Camera {...p} width={p.w - 330} height={p.h - 16} cell={92} /> : <Board {...p} cell={size / 7}><Middle {...p} /></Board>}
      </div>}
      <aside className="jr-panel">
        <TopBar view={p.view} />
        <Players {...p} />
        {cam ? <Middle {...p} solid={!!node} /> : <History view={p.view} />}
        <Actions {...p} />
      </aside>
    </>
  );
}

/** HP: kamera mengikuti pion, seluruh papan ada di peta kecil. */
function Portrait(p: Sized) {
  const { node } = useSolid(p, true);
  const height = Math.max(200, Math.min(p.w * 0.95, p.h - 440));
  return (
    <>
      <TopBar view={p.view} />
      <Players {...p} />
      {node ?? <Camera {...p} width={p.w} height={height} cell={104} />}
      <Middle {...p} solid={!!node} />
      <Actions {...p} />
    </>
  );
}

function Camera(p: Shared & { width: number; height: number; cell: number }) {
  const { game, play, cell, width, height } = p;
  const [look, setLook] = useState<number | null>(null);
  useEffect(() => setLook(null), [game.turn, play.busy]);
  const [r, c] = spot(look ?? play.pos[game.turn] ?? 0);
  const size = cell * 7, pad = 10;
  const fit = (at: number, view: number) => (size + pad * 2 <= view ? (view - size) / 2 : Math.max(view - size - pad, Math.min(pad, view / 2 - (at + 0.5) * cell)));
  return (
    <div className="camera" style={{ width, height }}>
      <div className="pan" style={{ transform: `translate(${fit(c, width)}px, ${fit(r, height)}px)` }}><Board {...p} /></div>
      {/* Selalu di sisi seberang petak yang dilihat, jadi menutupi tengah papan saja */}
      <MiniMap {...p} onLook={setLook} corner={`${r < 3 ? "low" : ""} ${c > 3 ? "west" : ""}`} />
    </div>
  );
}

function MiniMap({ game, play, theme, seatNo, onLook, corner }: Shared & { onLook: (i: number) => void; corner: string }) {
  return (
    <div className={`minimap ${corner}`} role="group" aria-label="Peta papan">
      {BOARD.map((_, i) => {
        const [r, c] = spot(i);
        const own = game.own.find((o) => o.tile === i);
        const here = game.players.filter((p) => !p.out && play.pos[p.id] === i);
        return (
          <button key={i} style={{ gridRow: r + 1, gridColumn: c + 1 }} className={own ? `own p${seatNo(own.p)}` : ""} aria-label={`Lihat ${theme.tiles[i]}`} onClick={() => onLook(i)}>
            {here.map((p) => <i key={p.id} className={`p${seatNo(p.id)}`} />)}
          </button>
        );
      })}
    </div>
  );
}

function Board({ view, game, theme, play, seatNo, nameOf, open, cell, children }: Shared & { cell: number; children?: React.ReactNode }) {
  const initial = (id: string) => view.seats.find((s) => s.id === id)?.name[0].toUpperCase();
  return (
    <div className="board" style={{ "--cell": `${cell}px` } as CSSProperties}>
      {BOARD.map((t, i) => {
        const [r, c] = spot(i);
        const own = game.own.find((o) => o.tile === i);
        const price = priceOf(i);
        return (
          <button key={i} className={`sq ${t.t}${own ? ` own p${seatNo(own.p)}` : ""}${t.t === "prop" ? ` g${t.group}` : ""}`} style={{ gridRow: r + 1, gridColumn: c + 1 }}
            onClick={() => open(i)} aria-label={`${theme.tiles[i]}${own ? `, milik ${nameOf(own.p)}` : ""}`}>
            {t.t === "prop" && <span className="band">{own && Array.from({ length: own.level }, (_, k) => <i key={k} />)}</span>}
            <span className="nm">{theme.tiles[i]}</span>
            {price > 0 && <span className="pr">{own ? `sewa ${own.rent}` : price}</span>}
            {t.t === "tax" && <span className="pr">bayar {TAX}</span>}
            {t.t === "free" && game.pot > 0 && <span className="pr">kas {game.pot}</span>}
          </button>
        );
      })}
      {children && <div className="inside">{children}</div>}
      {game.players.map((p, k) => {
        if (p.out) return null;
        const at = play.pos[p.id] ?? p.pos;
        const here = game.players.filter((x) => !x.out && (play.pos[x.id] ?? x.pos) === at);
        const n = here.indexOf(p);
        const [r, c] = spot(at);
        const off = [[0.22, 0.6], [0.52, 0.6], [0.22, 0.32], [0.52, 0.32], [0.37, 0.46], [0.67, 0.46]][here.length === 1 ? 4 : n];
        return (
          <span key={p.id} className={`pawn p${k}${game.turn === p.id ? " active" : ""}`} aria-hidden="true"
            style={{ transform: `translate(calc(var(--cell) * ${c + off[0]}), calc(var(--cell) * ${r + off[1]}))` }}>{initial(p.id)}</span>
        );
      })}
    </div>
  );
}

function Middle({ view, game, play, nameOf, solid = false }: Shared & { solid?: boolean }) {
  const mine = game.turn === view.you;
  const status = game.winner ? "Permainan selesai" : mine ? (game.offer && !play.busy ? "Mau beli?" : "Giliran kamu") : `Giliran ${nameOf(game.turn)}`;
  return (
    <div className={`middle${solid ? " only" : ""}`}>
      {!solid && <div className="dice">{(game.dice ?? [1, 1]).map((d, i) => <Die key={i} n={d} rolling={play.rolling} />)}</div>}
      <div className="say" aria-live="polite">
        <strong>{status}</strong>
        {play.card ? <span className="fate">{play.card}</span> : <span>{play.busy ? "" : lastLine(view)}</span>}
        <small>Putaran {game.round} dari {game.rounds}</small>
      </div>
    </div>
  );
}

function History({ view }: { view: RoomView }) {
  const lines = view.events.map(({ n, e }) => ({ n, text: sayLog(e, view) })).filter((x) => x.text).slice(-7);
  return <ol className="log" aria-label="Langkah terakhir">{lines.map((x) => <li key={x.n}>{x.text}</li>)}</ol>;
}

function Players({ view, game, nameOf }: Shared) {
  return (
    <ul className="jr-players">
      {game.players.map((p, k) => {
        const s = view.seats.find((x) => x.id === p.id);
        const active = game.turn === p.id && !game.winner;
        return (
          <li key={p.id} className={`${active ? "active" : ""}${p.out ? " out" : ""}`} data-seat={p.id}>
            <i className={`dot p${k}`} /><span className="who">{nameOf(p.id)}</span>
            <b>{p.out ? "bangkrut" : p.cash}</b>
            <small>{p.out ? "" : presence(s) ? presence(s) : p.jailed ? "tertahan" : `total ${p.worth}`}</small>
            {active && <Timer game={game} />}
          </li>
        );
      })}
    </ul>
  );
}

function Actions({ view, game, play, theme, nameOf, build }: Shared) {
  const mine = game.turn === view.you && !game.winner;
  if (mine && play.busy) return <div className="jr-actions" />;
  const o = mine ? game.offer : null;
  if (o) {
    return (
      <div className="jr-actions">
        <button className="btn" onClick={() => act({ t: "skip" })}>Lewati</button>
        <button className="btn primary hot" onClick={() => act({ t: "buy" })}>{o.from ? `Ambil alih dari ${nameOf(o.from)}` : `Beli ${theme.tiles[o.tile]}`} · {o.price}</button>
      </div>
    );
  }
  return (
    <div className="jr-actions">
      {game.canBail ? <button className="btn" onClick={() => act({ t: "bail" })}>Bayar {BAIL}</button>
        : <button className="btn" disabled={!game.buildable.length} onClick={build}>Bangun</button>}
      <button className="btn primary" disabled={!game.canRoll} onClick={() => act({ t: "roll" })}>{mine || game.winner ? "Lempar dadu" : `Tunggu ${nameOf(game.turn)}`}</button>
    </div>
  );
}

function Sheet({ label, close, children }: { label: string; close: () => void; children: React.ReactNode }) {
  return <Modal label={label} onClose={close} className="info">{children}<button className="btn" onClick={close}>Tutup</button></Modal>;
}

function TileSheet({ game, theme, nameOf, i, close }: Shared & { i: number; close: () => void }) {
  const t = BOARD[i], own = game.own.find((o) => o.tile === i), price = priceOf(i);
  const about = { start: "Lewat sini dapat gaji.", jail: "Kalau cuma lewat, aman. Kalau tertahan: bayar, atau dapat angka kembar.", free: `Ambil semua uang kas: ${game.pot}.`, gotojail: `Langsung ke ${theme.tiles[6]}.`, card: "Ambil satu kartu.", tax: `Bayar ${TAX} ke kas.`, prop: "", station: "" }[t.t];
  const rows: [string, number][] = t.t === "prop"
    ? [["Lahan", rentOf(price, 0, false)], ["Satu warna lengkap", rentOf(price, 0, true)], ...theme.levels.map((n, k): [string, number] => [n, rentOf(price, k + 1, true)])]
    : t.t === "station" ? [["Punya 1", stationRent(1)], ["Punya 2", stationRent(2)]] : [];
  return (
    <Sheet label={theme.tiles[i]} close={close}>
      <h2 className={t.t === "prop" ? `jr-tag g${t.group}` : ""}>{theme.tiles[i]}</h2>
      {about && <p>{about}</p>}
      {price > 0 && <p>Harga {price}. {own ? `Milik ${nameOf(own.p)}.` : "Belum ada pemilik."}</p>}
      {rows.length > 0 && <table><tbody>{rows.map(([n, v]) => <tr key={n} className={own?.rent === v ? "on" : ""}><td>{n}</td><td>{v}</td></tr>)}</tbody></table>}
      {t.t === "prop" && <p className="muted">Bangun {buildCost(price)} per tingkat, setelah satu warna lengkap.</p>}
      {game.buildable.includes(i) && <BuildButton game={game} theme={theme} i={i} />}
    </Sheet>
  );
}

function BuildButton({ game, theme, i }: { game: JuraganView; theme: Theme; i: number }) {
  const level = game.own.find((o) => o.tile === i)!.level;
  return <button className="btn primary" onClick={() => act({ t: "build", tile: i })}>{theme.levels[level]} · {buildCost(priceOf(i))}</button>;
}

function BuildSheet({ game, theme, close }: Shared & { close: () => void }) {
  return (
    <Sheet label="Bangun" close={close}>
      <h2>Bangun</h2>
      <ul className="builds">
        {game.buildable.map((i) => {
          const own = game.own.find((o) => o.tile === i)!, t = BOARD[i];
          return (
            <li key={i}>
              <span className={`jr-tag g${t.t === "prop" ? t.group : 0}`}>{theme.tiles[i]}</span>
              <small>sewa {own.rent} jadi {rentOf(priceOf(i), own.level + 1, true)}, tingkat {own.level} dari {MAX_LEVEL}</small>
              <BuildButton game={game} theme={theme} i={i} />
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
