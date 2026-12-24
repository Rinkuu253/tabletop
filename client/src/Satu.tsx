import { useEffect, useMemo, useState } from "react";
import type { Card, Color, GameEvent, RoomView, SatuView, SeatView } from "../../server/src/protocol";
import { CardFace, cardName, COLOR_NAME, COLORS, Shape } from "./cards";
import { Modal } from "./Modal";
import { act, oops } from "./net";
import { around, calm, clamp, Frame, Hand, Me, Opponent, SPOTS, thick, tilt, TopBar, useLanding, useNewEvents, useViewport } from "./parts";

/** Semua yang dibutuhkan kedua layout. Tidak ada aturan main di sini, itu urusan server. */
interface Shared {
  view: RoomView; game: SatuView; seats: ReturnType<typeof around>; cardW: number;
  myTurn: boolean; status: string; play: (c: Card) => void; draw: () => void;
}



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
    default: return "";
  }
}


export function Satu({ view, game }: { view: RoomView; game: SatuView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait ? clamp(58, Math.min(w * 0.2, h * 0.12), 104) : clamp(52, Math.min(h * 0.145, w * 0.1), 124);
  const [wild, setWild] = useState<Card | null>(null);

  const seats = around(view);
  const myTurn = game.turn === view.you && !game.winner;
  useEffect(() => { if (!myTurn) setWild(null); }, [myTurn]);

  useNewEvents(view, (e) => { if (e.t === "draw") flyDraw(e.p, e.n); });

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
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="navy">
      {portrait ? <Portrait {...shared} /> : <Landscape {...shared} />}
      {wild && <ColorPicker onPick={(color) => { act({ t: "play", cardId: wild.id, color }); setWild(null); }} onCancel={() => setWild(null)} />}
    </Frame>
  );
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
      [{ transform: "none" }, { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 50}px) rotateY(180deg) rotate(${dx > 0 ? 15 : -15}deg) scale(1.1)`, offset: 0.45 }, { transform: `translate(${dx}px, ${dy}px) rotateY(360deg) rotate(${dx > 0 ? 40 : -40}deg) scale(.45)`, opacity: 0.7 }],
      { duration: 460, delay: i * 80, easing: "cubic-bezier(.3,.1,.3,1)", fill: "backwards" },
    ).finished.finally(() => el.remove());
  }
}

// ---------- dua layout, komponen yang sama ----------


function Landscape(p: Shared) {
  return (
    <>
      <TopBar view={p.view} />
      {p.seats.others.map((s, i) => <Opponent key={s.id} seat={s} game={p.game} status={s.cards === 1 && s.called ? "SATU!" : ""} spot={SPOTS[p.seats.others.length][i]} />)}
      <Center {...p} />
      <div className="bottom">
        <Me seat={p.seats.me} game={p.game} />
        <MyHand {...p} fan />
        <Actions {...p} />
      </div>
    </>
  );
}

function Portrait(p: Shared) {
  return (
    <>
      <TopBar view={p.view} />
      <div className="row">{p.seats.others.map((s) => <Opponent key={s.id} seat={s} game={p.game} status={s.cards === 1 && s.called ? "SATU!" : ""} />)}</div>
      <Center {...p} />
      <div className="bottom">
        <Me seat={p.seats.me} game={p.game} />
        <Actions {...p} />
        <MyHand {...p} />
      </div>
    </>
  );
}





function Center({ view, game, status, myTurn, draw }: Shared) {
  const last = view.events.findLast((x) => x.e.t === "play");
  const n = last?.n ?? 0;
  const from = last?.e.t === "play" ? last.e.p : null;
  const top = useLanding(n, from);
  const under = view.events.filter((x) => x.e.t === "play" && x.n !== n).slice(-3);

  const line = view.events.findLast((x) => x.e.t !== "start" && x.e.t !== "skip") ?? view.events.at(-1);
  return (
    <div className="center">
      <div className={`marble ring-${game.color}`}>
        <svg className={`dir${game.dir === 1 ? "" : " ccw"}`} viewBox="0 0 100 100" aria-label={game.dir === 1 ? "Arah searah jarum jam" : "Arah berlawanan jarum jam"}>
          {[0, 180].map((a) => <path key={a} transform={`rotate(${a} 50 50)`} d="M47 1.500l6 4-6 4" />)}
        </svg>
        <button className={`deck back${game.canDraw && !game.playable.length ? " hint" : ""}`} onClick={draw} style={thick(game.deck)} aria-disabled={!game.canDraw}
          aria-label={game.pending && myTurn ? `Ambil ${game.pending} kartu` : `Ambil kartu, sisa ${game.deck}`}>
          <span>{game.pending ? `+${game.pending}` : game.deck}</span>
        </button>
        <div className="pile" aria-label={`Kartu teratas ${cardName(game.top)}, warna ${COLOR_NAME[game.color]}`}>
          {under.map((x) => x.e.t === "play" && <div key={x.n} className="card under" style={{ rotate: `${tilt(x.n)}deg` }}><CardFace card={x.e.card} as={x.e.color} /></div>)}
          <div className="lay" style={{ rotate: `${n ? tilt(n) / 2 : 0}deg` }}><div ref={top} className="card"><CardFace card={game.top} as={game.color} /></div></div>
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
      {game.canCatch && <button className="btn danger hot" onClick={() => act({ t: "catch" })}>Tangkap!</button>}
      {game.canPass
        ? <button className="btn" onClick={() => act({ t: "pass" })}>Lewat</button>
        : <button className="btn" disabled={!game.canDraw} onClick={draw}>{game.canDraw && game.pending ? `Ambil ${game.pending}` : "Ambil"}</button>}
      <button className={`btn shout${game.canCall ? " hot" : ""}`} disabled={!game.canCall} onClick={() => act({ t: "call" })}>SATU!</button>
    </div>
  );
}

const ORDER = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "skip", "reverse", "draw2", "wild", "wild4"];
const rank = (c: Card) => (c.color ? COLORS.indexOf(c.color) : 9) * 100 + ORDER.indexOf(c.value);


function MyHand({ game, seats, myTurn, play, cardW, fan = false }: Shared & { fan?: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const cards = useMemo(() => [...game.hand].sort((a, b) => rank(a) - rank(b)), [game.hand]);
  return (
    <Hand cards={cards} cardW={cardW} owner={seats.me.id} fan={fan} fresh={game.drawnId}
      up={(c) => picked === c.id} dim={(c) => myTurn && !game.playable.includes(c.id)}
      label={cardName} face={(c) => <CardFace card={c} />} onFling={play}
      onTap={(c, touch) => {
        // Di layar sentuh kartu rapat, jadi tap pertama mengangkat dan tap kedua memainkan
        if (touch && picked !== c.id) return setPicked(c.id);
        setPicked(null);
        play(c);
      }} />
  );
}

function ColorPicker({ onPick, onCancel }: { onPick: (c: Color) => void; onCancel: () => void }) {
  return (
    <Modal label="Pilih warna" onClose={onCancel}>
      <h2>Pilih warna</h2>
      <div className="colors">{COLORS.map((c) => <button key={c} className={`c-${c}`} onClick={() => onPick(c)}><Shape color={c} />{COLOR_NAME[c]}</button>)}</div>
    </Modal>
  );
}
