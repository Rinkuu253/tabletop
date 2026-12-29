import { useEffect, useMemo, useState } from "react";
import { beats, evaluate, legalPlays, power } from "../../server/src/combo";
import type {
  CapsaView,
  ComboType,
  GameEvent,
  PCard,
  RoomView,
  SeatView,
} from "../../server/src/protocol";
import { act, oops } from "./net";
import { Face, name } from "./faces";
import {
  around,
  clamp,
  Frame,
  Hand,
  Me,
  Opponent,
  SPOTS,
  tilt,
  TopBar,
  useLanding,
  useViewport,
} from "./parts";
import "./capsa.css";

const COMBO: Record<ComboType, string> = {
  single: "Satuan",
  pair: "Pair",
  triple: "Tris",
  straight: "Straight",
  flush: "Flush",
  fullhouse: "Full house",
  four: "Four of a kind",
  straightflush: "Straight flush",
};

function say(e: GameEvent, seats: SeatView[], you: string): string {
  const who =
    "p" in e
      ? e.p === you
        ? "Kamu"
        : (seats.find((s) => s.id === e.p)?.name ?? "Pemain")
      : "";
  switch (e.t) {
    case "start":
      return "Ronde dimulai";
    case "combo":
      return `${who} main ${e.cards.length === 1 ? name(e.cards[0]) : COMBO[e.type].toLowerCase()}`;
    case "pass":
      return `${who} lewat`;
    case "lead":
      return `Semua lewat, ${who === "Kamu" ? "kamu" : who} bebas main`;
    case "win":
      return `${who} menang`;
    case "log":
      return e.text.replace("{p}", who);
    default:
      return "";
  }
}

interface Shared {
  view: RoomView;
  game: CapsaView;
  seats: ReturnType<typeof around>;
  cardW: number;
  status: string;
  myTurn: boolean;
  hand: PCard[];
  picked: Set<string>;
  tap: (c: PCard) => void;
  fling: (c: PCard) => void;
  problem: string | null;
  play: () => void;
  pass: () => void;
  hint: () => void;
  canHint: boolean;
  bySuit: boolean;
  sort: () => void;
}

export function Capsa({ view, game }: { view: RoomView; game: CapsaView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(56, Math.min(w * 0.185, h * 0.105), 100)
    : clamp(52, Math.min(h * 0.145, w * 0.09), 118);
  const seats = around(view);
  const myTurn = game.turn === view.you && !game.winner;

  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bySuit, setBySuit] = useState(false);
  const [hintNo, setHintNo] = useState(0);

  const hand = useMemo(
    () =>
      [...game.hand].sort((a, b) =>
        bySuit ? a.suit - b.suit || a.rank - b.rank : power(a) - power(b),
      ),
    [game.hand, bySuit],
  );
  // Kartu yang sudah keluar tidak boleh tetap terpilih
  useEffect(() => {
    setPicked(
      (p) => new Set([...p].filter((id) => game.hand.some((c) => c.id === id))),
    );
    setHintNo(0);
  }, [game.hand.length]);
  const tableKey = game.open
    ? ""
    : (game.table?.cards.map((c) => c.id).join() ?? "");
  useEffect(() => setHintNo(0), [tableKey]);

  const current = useMemo(
    () => (game.open || !game.table ? null : evaluate(game.table.cards)),
    [tableKey],
  );
  const plays = useMemo(
    () => (myTurn ? legalPlays(game.hand, current, game.must) : []),
    [myTurn, game.hand, current, game.must],
  );

  /** Alasan pilihan ini belum bisa dimainkan; null = sah. Server tetap mengecek ulang. */
  const check = (ids: Set<string>): string | null => {
    const cards = game.hand.filter((c) => ids.has(c.id));
    if (!cards.length) return "Pilih kartu dulu";
    const combo = evaluate(cards);
    if (current && cards.length !== current.cards.length)
      return `Harus ${current.cards.length} kartu`;
    if (!combo) return "Bukan kombinasi";
    if (game.must && !ids.has(game.must))
      return `Harus pakai ${name(game.hand.find((c) => c.id === game.must)!)}`;
    if (current && !beats(combo, current)) return "Kurang tinggi";
    return null;
  };
  const submit = (ids: Set<string>) => {
    if (!myTurn) return oops("Belum giliran kamu");
    const why = check(ids);
    if (why) return oops(why);
    act({ t: "play", cards: [...ids] });
  };

  const turnName = view.seats.find((s) => s.id === game.turn)?.name ?? "";
  const picks = game.hand.filter((c) => picked.has(c.id));
  const combo = picks.length ? evaluate(picks) : null;
  const place = game.done.indexOf(view.you) + 1;
  const status = game.winner
    ? "Ronde selesai"
    : place
      ? `Kamu juara ${place}! Tunggu yang lain`
      : !myTurn
        ? `Giliran ${turnName}`
        : combo && !check(picked)
          ? combo.type === "single"
            ? "Giliran kamu"
            : COMBO[combo.type]
          : game.must
            ? "Kamu jalan duluan"
            : !current
              ? "Bebas, main apa saja"
              : plays.length
                ? "Giliran kamu"
                : "Tidak ada yang lebih tinggi";

  const shared: Shared = {
    view,
    game,
    seats,
    cardW,
    status,
    myTurn,
    hand,
    picked,
    bySuit,
    tap: (c) =>
      setPicked((p) => {
        const n = new Set(p);
        if (!n.delete(c.id)) n.add(c.id);
        return n;
      }),
    // Melempar kartu yang terpilih memainkan semua pilihan; kartu lain dimainkan sendirian
    fling: (c) => submit(picked.has(c.id) ? picked : new Set([c.id])),
    problem: myTurn ? check(picked) : "",
    play: () => submit(picked),
    pass: () => {
      act({ t: "pass" });
      setPicked(new Set());
    },
    hint: () => {
      setPicked(new Set(plays[hintNo % plays.length].cards.map((c) => c.id)));
      setHintNo(hintNo + 1);
    },
    canHint: plays.length > 0,
    sort: () => setBySuit(!bySuit),
  };
  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="green">
      {portrait ? <Portrait {...shared} /> : <Landscape {...shared} />}
    </Frame>
  );
}

const note = (g: CapsaView, s: SeatView) =>
  g.done.includes(s.id)
    ? `juara ${g.done.indexOf(s.id) + 1}`
    : g.passed.includes(s.id)
      ? "lewat"
      : s.cards === 1
        ? "sisa 1!"
        : "";

function Landscape(p: Shared) {
  return (
    <>
      <TopBar view={p.view} />
      {p.seats.others.map((s, i) => (
        <Opponent
          key={s.id}
          seat={s}
          game={p.game}
          spot={SPOTS[p.seats.others.length][i]}
          status={note(p.game, s)}
        />
      ))}
      <Center {...p} />
      <div className="bottom">
        <div className="side">
          <Tools {...p} />
          <Me seat={p.seats.me} game={p.game} />
        </div>
        <MyHand {...p} fan />
        <div className="actions">
          <Buttons {...p} />
        </div>
      </div>
    </>
  );
}

function Portrait(p: Shared) {
  return (
    <>
      <TopBar view={p.view} />
      <div className="row">
        {p.seats.others.map((s) => (
          <Opponent
            key={s.id}
            seat={s}
            game={p.game}
            status={note(p.game, s)}
          />
        ))}
      </div>
      <Center {...p} />
      <div className="bottom capsa">
        <Me seat={p.seats.me} game={p.game} />
        <Tools {...p} />
        <div className="actions wide">
          <Buttons {...p} />
        </div>
        <MyHand {...p} />
      </div>
    </>
  );
}

function Center({ view, game, status, myTurn }: Shared) {
  const last = view.events.findLast((x) => x.e.t === "combo");
  const pile = useLanding(last?.n ?? 0, game.table?.by ?? null);
  const line =
    view.events.findLast((x) => x.e.t !== "start") ?? view.events.at(-1);
  const t = game.table;
  // Sebelum ada yang main: kartu 3 yang dibuang diperlihatkan di tengah, setelah layar pembuka tertutup
  const tossed = !t && !view.opening && game.thrown.length > 0;
  return (
    <div className="center">
      <div className="marble plain">
        <div
          ref={pile}
          className={`combo n${t?.cards.length ?? 0}${game.open ? " old" : ""}`}
          aria-label={
            t ? `Di meja: ${t.cards.map(name).join(", ")}` : "Meja kosong"
          }
        >
          {t?.cards.map((c, i) => (
            <div
              key={c.id}
              className="card"
              style={{ rotate: `${tilt((last?.n ?? 0) + i * 3) / 4}deg` }}
            >
              <Face card={c} />
            </div>
          ))}
        </div>
        {tossed && (
          <ul className="cp-thrown" aria-label="Kartu 3 yang dibuang">
            {game.thrown.map((x, i) => (
              <li key={x.p} style={{ animationDelay: `${i * 0.35}s` }}>
                <span>
                  {x.cards.map((c) => (
                    <span
                      key={c.id}
                      className="card"
                      role="img"
                      aria-label={name(c)}
                    >
                      <Face card={c} />
                    </span>
                  ))}
                </span>
                <small>
                  {x.p === view.you
                    ? "Kamu"
                    : view.seats.find((s) => s.id === x.p)?.name}
                </small>
              </li>
            ))}
          </ul>
        )}
        {t && !game.open && <span className="now tag">{COMBO[t.type]}</span>}
        {(!t || game.open) && !game.winner && !tossed && (
          <span className="now tag">Meja bebas</span>
        )}
      </div>
      <div className="say" aria-live="polite">
        <strong className={myTurn ? "mine" : ""}>{status}</strong>
        <span>{line ? say(line.e, view.seats, view.you) : ""}</span>
      </div>
    </div>
  );
}

function Tools({ hint, canHint, sort, bySuit }: Shared) {
  return (
    <div className="tools">
      <button className="btn small" onClick={sort}>
        {bySuit ? "Urut angka" : "Urut lambang"}
      </button>
      <button className="btn small" disabled={!canHint} onClick={hint}>
        Saran
      </button>
    </div>
  );
}

function Buttons({ game, myTurn, problem, picked, play, pass }: Shared) {
  return (
    <>
      <button className="btn" disabled={!myTurn || game.open} onClick={pass}>
        Lewat
      </button>
      <button
        className="btn primary"
        disabled={!myTurn || problem !== null}
        onClick={play}
      >
        {myTurn && picked.size && problem ? problem : "Main"}
      </button>
    </>
  );
}

function MyHand({
  hand,
  picked,
  tap,
  fling,
  cardW,
  seats,
  fan = false,
}: Shared & { fan?: boolean }) {
  return (
    <Hand
      cards={hand}
      cardW={cardW}
      owner={seats.me.id}
      fan={fan}
      multi
      up={(c) => picked.has(c.id)}
      dim={() => false}
      label={name}
      face={(c) => <Face card={c} />}
      onTap={tap}
      onFling={fling}
    />
  );
}
