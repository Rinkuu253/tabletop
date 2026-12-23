import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Card, Color, GameEvent, GameView, RoomView, SeatView } from "../../server/src/protocol";
import { ModePicker } from "./App";
import { CardFace, cardName, COLOR_NAME, COLORS, MODES, Shape } from "./cards";
import { act, leave, oops, send } from "./net";

type Seats = { me: SeatView; others: SeatView[] };

/** Semua yang dibutuhkan kedua layout. Tidak ada aturan main di sini, itu urusan server. */
interface Shared {
  view: RoomView; game: GameView; seats: Seats; cardW: number;
  myTurn: boolean; status: string; play: (c: Card) => void; draw: () => void;
}

function useViewport() {
  const get = () => ({ w: innerWidth, h: innerHeight });
  const [v, set] = useState(get);
  useEffect(() => {
    const f = () => set(get());
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  return v;
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (a: number, x: number, b: number) => Math.max(a, Math.min(x, b));

function say(e: GameEvent, seats: SeatView[], you: string): string {
  const who = (id: string) => (id === you ? "Kamu" : seats.find((s) => s.id === id)?.name ?? "Pemain");
  switch (e.t) {
    case "start": return "Ronde dimulai";
    case "play": return `${who(e.p)} main ${cardName(e.card)}${e.card.color ? "" : `, pilih ${COLOR_NAME[e.color]}`}`;
    case "draw":
      if (e.why === "mesin") return e.n ? `Mesin mengeluarkan ${e.n} kartu untuk ${who(e.p).toLowerCase() === "kamu" ? "kamu" : who(e.p)}` : `Mesin kosong, ${who(e.p)} selamat`;
      return e.why === "hukuman" ? `${who(e.p)} kena ${e.n} kartu` : `${who(e.p)} ambil kartu`;
    case "pass": return `${who(e.p)} lewat`;
    case "skip": return `${who(e.p)} dilewati`;
    case "bounce": return `${who(e.p)} memantulkan +${e.n}`;
    case "call": return `${who(e.p)}: SATU!`;
    case "catch": return `${who(e.p)} menangkap ${e.victim === you ? "kamu" : who(e.victim)}`;
    case "win": return `${who(e.p)} menang`;
  }
}

/** Kartu terbang dari tumpukan ke pemain yang mengambil. */
function flyDraw(seat: string, n: number) {
  const from = document.querySelector(".deck")?.getBoundingClientRect();
  const to = document.querySelector(`[data-seat="${seat}"]`)?.getBoundingClientRect();
  if (!from || !to || calm()) return;
  for (let i = 0; i < Math.min(n, 5); i++) {
    const el = document.createElement("span");
    el.className = "back flying";
    Object.assign(el.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
    document.body.append(el);
    const dx = to.left + to.width / 2 - from.left - from.width / 2;
    const dy = to.top + to.height / 2 - from.top - from.height / 2;
    el.animate(
      [{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) rotate(${dx > 0 ? 40 : -40}deg) scale(.45)`, opacity: 0.7 }],
      { duration: 380, delay: i * 80, easing: "cubic-bezier(.3,.1,.3,1)", fill: "backwards" },
    ).finished.finally(() => el.remove());
  }
}

export function Table({ view }: { view: RoomView }) {
  const game = view.game!;
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait ? clamp(58, Math.min(w * 0.2, h * 0.12), 104) : clamp(52, Math.min(h * 0.145, w * 0.1), 124);
  const [wild, setWild] = useState<Card | null>(null);

  const seats = useMemo<Seats>(() => {
    const i = Math.max(0, view.seats.findIndex((s) => s.id === view.you));
    const order = [...view.seats.slice(i), ...view.seats.slice(0, i)];
    return { me: order[0], others: order.slice(1) };
  }, [view.seats, view.you]);

  const myTurn = game.turn === view.you && !game.winner;
  useEffect(() => { if (!myTurn) setWild(null); }, [myTurn]);

  const seen = useRef(view.events.at(-1)?.n ?? 0);
  useEffect(() => {
    for (const { n, e } of view.events) if (n > seen.current && e.t === "draw") flyDraw(e.p, e.n);
    seen.current = view.events.at(-1)?.n ?? seen.current;
  }, [view.events]);

  const turnName = view.seats.find((s) => s.id === game.turn)?.name ?? "";
  const status = game.winner ? "Ronde selesai"
    : !myTurn ? `Giliran ${turnName}`
    : game.pending ? (game.playable.length ? `Kena +${game.pending}. Balas atau ambil` : `Kena +${game.pending}. Ambil kartunya`)
    : game.canPass ? "Mainkan kartu baru, atau lewat"
    : game.playable.length ? "Giliran kamu" : "Tidak ada yang cocok. Ambil kartu";

  const shared: Shared = {
    view, game, seats, cardW, myTurn, status,
    play: (c) => {
      if (!myTurn) return oops("Belum giliran kamu");
      if (!game.playable.includes(c.id)) return oops(game.canPass ? "Cuma kartu yang baru diambil" : `${cardName(c)} belum cocok`);
      if (c.color) act({ t: "play", cardId: c.id }); else setWild(c);
    },
    draw: () => { if (game.canDraw) act({ t: "draw" }); else if (!myTurn) oops("Belum giliran kamu"); },
  };

  return (
    <div className={`table ${portrait ? "portrait" : "landscape"}${h < 480 ? " short" : ""}`} style={{ "--cw": `${cardW}px` } as CSSProperties}>
      {portrait ? <Portrait {...shared} /> : <Landscape {...shared} />}
      {wild && <ColorPicker onPick={(color) => { act({ t: "play", cardId: wild.id, color }); setWild(null); }} onCancel={() => setWild(null)} />}
      {view.phase === "over" && <Result view={view} />}
    </div>
  );
}

// ---------- dua layout, komponen yang sama ----------

const SPOTS: Record<number, string[]> = {
  1: ["top"], 2: ["left", "right"], 3: ["left", "top", "right"],
  4: ["left", "top-a", "top-c", "right"], 5: ["left", "top-a", "top", "top-c", "right"],
};

function Landscape(p: Shared) {
  return (
    <>
      <TopBar view={p.view} />
      {p.seats.others.map((s, i) => <Opponent key={s.id} seat={s} game={p.game} spot={SPOTS[p.seats.others.length][i]} />)}
      <Center {...p} />
      <div className="bottom">
        <Me {...p} />
        <Hand {...p} fan />
        <Actions {...p} />
      </div>
    </>
  );
}

function Portrait(p: Shared) {
  return (
    <>
      <TopBar view={p.view} />
      <div className="row">{p.seats.others.map((s) => <Opponent key={s.id} seat={s} game={p.game} />)}</div>
      <Center {...p} />
      <div className="bottom">
        <Me {...p} />
        <Actions {...p} />
        <Hand {...p} />
      </div>
    </>
  );
}

function TopBar({ view }: { view: RoomView }) {
  return (
    <header className="topbar">
      <span><b>{view.code}</b> {MODES.find((m) => m.id === view.mode)!.name}</span>
      <button className="link" onClick={() => { if (view.phase !== "playing" || confirm("Keluar? Kartumu akan dimainkan otomatis.")) leave(); }}>Keluar</button>
    </header>
  );
}

function Timer({ game }: { game: GameView }) {
  const from = game.totalMs ? Math.min(1, game.remainingMs / game.totalMs) : 0;
  return <i className="timer" key={`${game.turn}-${game.remainingMs}`} style={{ "--from": from, animationDuration: `${game.remainingMs}ms` } as CSSProperties} />;
}

function Opponent({ seat, game, spot = "" }: { seat: SeatView; game: GameView; spot?: string }) {
  const active = game.turn === seat.id && !game.winner;
  const note = !seat.online ? "terputus" : seat.autopilot ? "otomatis" : seat.cards === 1 && seat.called ? "SATU!" : "";
  return (
    <div className={`opp ${spot}${active ? " active" : ""}`} data-seat={seat.id}>
      <div className="mini" aria-hidden="true">{Array.from({ length: Math.min(seat.cards, 6) }, (_, i) => <span key={i} className="back" />)}</div>
      <div className="plate">
        <span className="who">{seat.name}</span>
        <b className={seat.cards === 1 ? "last" : ""} aria-label={`${seat.cards} kartu`}>{seat.cards}</b>
        {active && <Timer game={game} />}
      </div>
      {note && <span className="note">{note}</span>}
    </div>
  );
}

function Me({ seats, game, myTurn }: Shared) {
  return (
    <div className={`me${myTurn ? " active" : ""}`}>
      <div className="plate"><span className="who">{seats.me.name}</span><b>{seats.me.cards}</b>{myTurn && <Timer game={game} />}</div>
    </div>
  );
}

function Center({ view, game, status, myTurn, draw }: Shared) {
  const last = view.events.findLast((x) => x.e.t === "play");
  const n = last?.n ?? 0;
  const from = last?.e.t === "play" ? last.e.p : null;
  const top = useRef<HTMLDivElement>(null);
  const prev = useRef(n);

  useLayoutEffect(() => {
    if (n === prev.current) return;
    prev.current = n;
    const a = from && document.querySelector(`[data-seat="${from}"]`)?.getBoundingClientRect();
    const b = top.current?.getBoundingClientRect();
    if (!a || !b || calm()) return;
    const dx = a.left + a.width / 2 - b.left - b.width / 2;
    const dy = a.top + a.height / 2 - b.top - b.height / 2;
    top.current!.animate(
      [{ transform: `translate(${dx}px, ${dy}px) rotate(${dx > 0 ? 25 : -25}deg) scale(.7)` }, { transform: "scale(1.080)", offset: 0.8 }, { transform: "none" }],
      { duration: 340, easing: "cubic-bezier(.2,.7,.3,1)" },
    );
  }, [n, from]);

  const line = view.events.findLast((x) => x.e.t !== "start" && x.e.t !== "skip") ?? view.events.at(-1);
  return (
    <div className="center">
      <div className={`marble ring-${game.color}`}>
        <svg className={`dir${game.dir === 1 ? "" : " ccw"}`} viewBox="0 0 100 100" aria-label={game.dir === 1 ? "Arah searah jarum jam" : "Arah berlawanan jarum jam"}>
          {[0, 180].map((a) => <path key={a} transform={`rotate(${a} 50 50)`} d="M47 1.500l6 4-6 4" />)}
        </svg>
        <button className={`deck back${game.canDraw && !game.playable.length ? " hint" : ""}`} onClick={draw} aria-disabled={!game.canDraw}
          aria-label={game.pending && myTurn ? `Ambil ${game.pending} kartu` : `Ambil kartu, sisa ${game.deck}`}>
          <span>{game.pending ? `+${game.pending}` : game.deck}</span>
        </button>
        <div className="pile" aria-label={`Kartu teratas ${cardName(game.top)}, warna ${COLOR_NAME[game.color]}`}>
          <div ref={top} className="card"><CardFace card={game.top} as={game.color} /></div>
        </div>
        <span className={`now c-${game.color}`}><Shape color={game.color} />{COLOR_NAME[game.color]}</span>
      </div>
      <div className="say" aria-live="polite">
        <strong className={myTurn ? "mine" : ""}>{status}</strong>
        <span>{line ? say(line.e, view.seats, view.you) : ""}</span>
      </div>
    </div>
  );
}

function Actions({ game, draw }: Shared) {
  return (
    <div className="actions">
      {game.canCatch && <button className="btn danger" onClick={() => act({ t: "catch" })}>Tangkap!</button>}
      {game.canPass
        ? <button className="btn" onClick={() => act({ t: "pass" })}>Lewat</button>
        : <button className="btn" disabled={!game.canDraw} onClick={draw}>{game.canDraw && game.pending ? `Ambil ${game.pending}` : "Ambil"}</button>}
      <button className="btn shout" disabled={!game.canCall} onClick={() => act({ t: "call" })}>SATU!</button>
    </div>
  );
}

const ORDER = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "skip", "reverse", "draw2", "wild", "wild4"];
const rank = (c: Card) => (c.color ? COLORS.indexOf(c.color) : 9) * 100 + ORDER.indexOf(c.value);

function Hand({ game, myTurn, play, cardW, seats, fan = false }: Shared & { fan?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [picked, setPicked] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean; touch: boolean } | null>(null);
  const tap = useRef<"key" | "mouse" | "touch" | "drag">("key");

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const cards = useMemo(() => [...game.hand].sort((a, b) => rank(a) - rank(b)), [game.hand]);
  const n = cards.length;
  const gap = (count: number) => Math.min(cardW * 0.86, (width - cardW - 8) / Math.max(1, count - 1));
  const twoRows = gap(n) < Math.max(30, cardW * 0.4);
  const perRow = twoRows ? Math.ceil(n / 2) : n;
  const rows = twoRows ? [cards.slice(0, perRow), cards.slice(perRow)] : [cards];

  const down = (e: PointerEvent, id: string) => {
    if (e.button) return;
    tap.current = "key";
    start.current = { id, x: e.clientX, y: e.clientY, moved: false, touch: e.pointerType !== "mouse" };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) < 8) return;
    s.moved = true;
    setDrag({ id: s.id, dx, dy });
  };
  const up = (e: PointerEvent, c: Card) => {
    const s = start.current;
    start.current = null;
    setDrag(null);
    if (!s) return;
    if (s.moved && e.clientY - s.y < -cardW * 0.7) play(c);
    tap.current = s.moved ? "drag" : s.touch ? "touch" : "mouse";
  };
  // Dijalankan di click, bukan pointerup: kalau dialog warna terbuka lebih dulu,
  // click susulan dari jari yang sama akan langsung menutupnya.
  const click = (c: Card) => {
    const kind = tap.current;
    tap.current = "key";
    if (kind === "drag") return;
    // Di layar sentuh kartu rapat, jadi tap pertama mengangkat dan tap kedua memainkan
    if (kind === "touch" && picked !== c.id) return setPicked(c.id);
    setPicked(null);
    play(c);
  };

  return (
    <div className={`hand${myTurn ? " mine" : ""}`} ref={box} data-seat={seats.me.id} role="group" aria-label="Kartu kamu">
      {rows.map((row, r) => (
        <div className="hand-row" key={r}>
          {row.map((c, i) => {
            const mid = i - (row.length - 1) / 2;
            const arc = fan && !twoRows;
            const isDrag = drag?.id === c.id;
            const style = {
              marginLeft: i ? gap(perRow) - cardW : 0,
              "--rot": arc ? `${mid * Math.min(2.5, 14 / n)}deg` : "0deg",
              "--y": arc ? `${mid * mid * Math.min(1.2, 36 / (n * n))}px` : "0px",
              ...(isDrag ? { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.060)`, zIndex: 50, transition: "none" } : {}),
            } as CSSProperties;
            const cls = ["card", game.playable.includes(c.id) && "ok", picked === c.id && "up", game.drawnId === c.id && "fresh"].filter(Boolean).join(" ");
            return (
              <button key={c.id} className={cls} style={style} aria-label={cardName(c)}
                onPointerDown={(e) => down(e, c.id)} onPointerMove={move} onPointerUp={(e) => up(e, c)}
                onPointerCancel={() => { start.current = null; setDrag(null); }}
                onClick={() => click(c)}>
                <CardFace card={c} />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function ColorPicker({ onPick, onCancel }: { onPick: (c: Color) => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opened = useRef(0);
  useEffect(() => { ref.current?.showModal(); opened.current = performance.now(); }, []);
  return (
    <dialog ref={ref} className="sheet" onCancel={onCancel} onClick={(e) => { if (e.target === ref.current && performance.now() - opened.current > 350) onCancel(); }} aria-label="Pilih warna">
      <h2>Pilih warna</h2>
      <div className="colors">{COLORS.map((c) => <button key={c} className={`c-${c}`} onClick={() => onPick(c)}><Shape color={c} />{COLOR_NAME[c]}</button>)}</div>
    </dialog>
  );
}

function Result({ view }: { view: RoomView }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      ref.current?.showModal();
      ref.current?.querySelector<HTMLElement>(".btn.primary")?.focus();
    }, calm() ? 0 : 700); // biarkan kartu terakhir mendarat
    return () => clearTimeout(t);
  }, []);
  const won = view.game!.winner === view.you;
  const name = view.seats.find((s) => s.id === view.game!.winner)?.name ?? "Pemain";
  const host = view.host === view.you;
  const board = [...view.seats].sort((a, b) => b.wins - a.wins);
  return (
    <dialog ref={ref} className="sheet result" onCancel={(e) => e.preventDefault()} aria-label="Hasil ronde">
      <h2>{won ? "Kamu menang!" : `${name} menang`}</h2>
      <ol>{board.map((s) => <li key={s.id}><span>{s.name}</span><span className="muted">sisa {s.cards}</span><b>{s.wins} menang</b></li>)}</ol>
      {host && <ModePicker view={view} />}
      {host
        ? <button className="btn primary" disabled={view.seats.length < 2} onClick={() => send("start")}>Main lagi</button>
        : <p>Menunggu {view.seats.find((s) => s.id === view.host)?.name ?? "host"} memulai ronde baru.</p>}
      <button className="link" onClick={leave}>Keluar dari meja</button>
    </dialog>
  );
}
