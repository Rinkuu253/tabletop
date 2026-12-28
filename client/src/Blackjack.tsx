import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BlackjackView, RoomView } from "../../server/src/protocol";
import { act } from "./net";
import {
  around,
  away,
  Chips,
  clamp,
  Frame,
  lastLine,
  Timer,
  TopBar,
  useViewport,
} from "./parts";
import { Face, name } from "./faces";
import "./blackjack.css";

type P = BlackjackView["players"][number];
interface Shared {
  view: RoomView;
  game: BlackjackView;
  me: P | undefined;
  others: P[];
  status: string;
}
const RESULT = {
  menang: "Menang",
  kalah: "Kalah",
  seri: "Seri",
  bust: "Bust",
  blackjack: "Blackjack!",
};

/** Isi meja berubah-ubah: jumlah pemain, kartu yang bertambah, tangan yang di-split. Ukuran kartu dari layar saja bisa membuat tombolnya terdorong keluar,
    jadi setelah digambar isinya diukur, dan kartunya dikecilkan sampai semuanya muat */
function useFit(cardW: number) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const over = () => {
      const last = el.lastElementChild as HTMLElement,
        tall = last.offsetTop + last.offsetHeight > el.clientHeight + 2;
      const hands = [
        ...el.querySelectorAll<HTMLElement>(
          ".bj-player:not(.mini-cards) .bj-hand",
        ),
      ];
      const room =
        el.clientWidth -
        16 -
        (el.closest(".landscape") ? el.clientWidth * 0.4 : 0);
      return (
        tall ||
        (hands.length > 1 &&
          hands.reduce((n, x) => n + x.offsetWidth + 8, 0) > room)
      );
    };
    let cw = cardW;
    const put = () => {
      for (const k of ["--cw", "--cwp"]) el.style.setProperty(k, `${cw}px`);
    };
    for (put(); cw > 30 && over(); put()) cw = Math.max(30, cw - 2);
  });
  return ref;
}

export function Blackjack({
  view,
  game,
}: {
  view: RoomView;
  game: BlackjackView;
}) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(54, Math.min(w * 0.19, h * 0.105), 100)
    : clamp(48, Math.min(h * 0.155, w * 0.09), 124);
  const seats = around(view),
    fit = useFit(cardW);
  const find = (id: string) => game.players.find((p) => p.id === id);
  const me = find(view.you);
  const turnName = view.seats.find((s) => s.id === game.turn)?.name;
  const status = game.winner
    ? "Ronde selesai"
    : game.canBet
      ? "Pasang taruhan"
      : game.phase === "bet"
        ? "Menunggu yang lain pasang"
        : game.phase === "play"
          ? game.turn === view.you
            ? "Giliran kamu"
            : `Giliran ${turnName}`
          : game.phase === "dealer"
            ? "Bandar buka kartu"
            : "Hasil";
  const p: Shared = {
    view,
    game,
    me,
    others: seats.others.flatMap((s) => find(s.id) ?? []),
    status,
  };
  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="green">
      <div className="bj" ref={fit}>
        {portrait ? <Portrait {...p} /> : <Landscape {...p} />}
      </div>
    </Frame>
  );
}

function Landscape(p: Shared) {
  // Kamu di tengah, lawan di kiri dan kanan seperti duduk melingkari meja
  const half = Math.ceil(p.others.length / 2);
  return (
    <>
      <TopBar view={p.view} />
      <Dealer {...p} />
      <div className="bj-seats">
        <div className="bj-side">
          {p.others.slice(0, half).map((x) => (
            <Player key={x.id} p={x} {...p} small />
          ))}
        </div>
        {p.me && <Player p={p.me} {...p} />}
        <div className="bj-side">
          {p.others.slice(half).map((x) => (
            <Player key={x.id} p={x} {...p} small />
          ))}
        </div>
      </div>
      <Actions {...p} />
    </>
  );
}

function Portrait(p: Shared) {
  return (
    <>
      <TopBar view={p.view} />
      <Dealer {...p} />
      {p.others.length > 0 && (
        <div className="bj-side">
          {p.others.map((x) => (
            <Player key={x.id} p={x} {...p} small />
          ))}
        </div>
      )}
      {p.me && <Player p={p.me} {...p} />}
      <Actions {...p} />
    </>
  );
}

function Dealer({ view, game, status }: Shared) {
  return (
    <section className="dealer" aria-label="Bandar">
      <div className="bj-cards">
        {game.dealer.map((c) => (
          <div key={c.id} className="card" role="img" aria-label={name(c)}>
            <Face card={c} />
          </div>
        ))}
        {game.hidden && (
          <div className="card back" role="img" aria-label="Kartu tertutup" />
        )}
        {!game.dealer.length && <div className="card slot" />}
      </div>
      <p className="bj-total">
        Bandar
        {game.dealer.length ? (
          <b>
            {game.dealerTotal}
            {game.hidden && "+"}
          </b>
        ) : null}
      </p>
      <div className="say" aria-live="polite">
        <strong>{status}</strong>
        <span>{lastLine(view)}</span>
        <small>
          Tangan {game.handNo} dari {game.hands}
        </small>
      </div>
    </section>
  );
}

function Player({
  p,
  view,
  game,
  small = false,
}: Shared & { p: P; small?: boolean }) {
  const seat = view.seats.find((s) => s.id === p.id);
  const active =
    game.turn === p.id || (game.phase === "bet" && !p.bet && !p.out);
  return (
    <section
      className={`bj-player${small ? " mini-cards" : ""}${game.turn === p.id ? " active" : ""}`}
      data-seat={p.id}
    >
      <div className={`bj-hands${p.hands.length > 1 ? " multi" : ""}`}>
        {p.hands.map((h, i) => (
          <div key={i} className={`bj-hand${h.active ? " now-hand" : ""}`}>
            <div className="bj-cards">
              {h.cards.map((c) => (
                <div
                  key={c.id}
                  className="card"
                  role="img"
                  aria-label={name(c)}
                >
                  <Face card={c} />
                </div>
              ))}
            </div>
            <p className="bj-total">
              <b>{h.total}</b>
              {h.result ? (
                <span
                  className={`res ${h.net > 0 ? "good" : h.net < 0 ? "bad" : ""}`}
                >
                  {RESULT[h.result]}
                  {h.net ? ` ${h.net > 0 ? "+" : ""}${h.net}` : ""}
                </span>
              ) : (
                <>
                  <Chips n={h.bet} />
                  <span className="coin">{h.bet}</span>
                </>
              )}
            </p>
          </div>
        ))}
        {!p.hands.length && (
          <p className="bj-total">
            {p.out ? (
              "Chip habis"
            ) : p.bet ? (
              <>
                <Chips n={p.bet} />
                <span className="coin">{p.bet}</span>
              </>
            ) : (
              "Belum pasang"
            )}
          </p>
        )}
      </div>
      <div className="plate">
        <span className="who">
          {seat?.name}
          {away(seat)}
        </span>
        <b>{p.chips}</b>
        {active && !game.winner && <Timer game={game} />}
      </div>
    </section>
  );
}

function Actions({ view, game, me }: Shared) {
  const [bet, setBet] = useState(50);
  useEffect(() => {
    if (game.canBet) setBet((b) => Math.max(10, Math.min(b, game.maxBet)));
  }, [game.canBet, game.maxBet]);
  if (game.canBet) {
    const add = (n: number) => setBet((b) => Math.min(game.maxBet, b + n));
    return (
      <div className="bj-actions" key="bet">
        <div className="coins">
          {[10, 50, 100].map((n) => (
            <button
              key={n}
              className={`coin chip v${n}`}
              disabled={bet + 10 > game.maxBet}
              onClick={() => add(n)}
              aria-label={`Tambah ${n}`}
            >
              +{n}
            </button>
          ))}
          <button className="btn small" onClick={() => setBet(10)}>
            Ulang
          </button>
          <button className="btn small" onClick={() => setBet(game.maxBet)}>
            Maks
          </button>
        </div>
        <button
          className="btn primary"
          onClick={() => act({ t: "bet", n: bet })}
        >
          Pasang {bet}
        </button>
      </div>
    );
  }
  const mine = game.turn === view.you;
  if (!me) return null;
  return (
    <div className="bj-actions" key="play">
      <div className="coins">
        <button
          className="btn"
          disabled={!game.canSplit}
          onClick={() => act({ t: "split" })}
        >
          Split
        </button>
        <button
          className="btn"
          disabled={!game.canDouble}
          onClick={() => act({ t: "double" })}
        >
          Double
        </button>
        <button
          className="btn"
          disabled={!mine}
          onClick={() => act({ t: "stand" })}
        >
          Berhenti
        </button>
      </div>
      <button
        className="btn primary"
        disabled={!mine}
        onClick={() => act({ t: "hit" })}
      >
        Tambah kartu
      </button>
    </div>
  );
}
