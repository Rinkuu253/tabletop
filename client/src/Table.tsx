import { useRef } from "react";
import type { RoomView } from "../../server/src/protocol";
import { Blackjack } from "./Blackjack";
import { Bola } from "./Bola";
import { Cangkul } from "./Cangkul";
import { Capsa } from "./Capsa";
import { Congklak } from "./Congklak";
import { Gaple } from "./Gaple";
import { Juragan, MonopolyEnd } from "./Juragan";
import { Ludo } from "./Ludo";
import { Mahjong, WinningHand } from "./Mahjong";
import { Result, useNewEvents } from "./parts";
import { Poker } from "./Poker";
import { Pool } from "./Pool";
import { Remi, Reveal } from "./Remi";
import { Satu } from "./Satu";
import { announce, Opening, Shouts } from "./Show";
import { Ular } from "./Ular";
import { Xox } from "./Xox";

function Screen({ view }: { view: RoomView }) {
  const game = view.game!;
  switch (game.kind) {
    case "satu": return <Satu view={view} game={game} />;
    case "capsa": return <Capsa view={view} game={game} />;
    case "blackjack": return <Blackjack view={view} game={game} />;
    case "juragan": return <Juragan view={view} game={game} />;
    case "mahjong": return <Mahjong view={view} game={game} />;
    case "gaple": return <Gaple view={view} game={game} />;
    case "remi": return <Remi view={view} game={game} />;
    case "cangkul": return <Cangkul view={view} game={game} />;
    case "poker": return <Poker view={view} game={game} />;
    case "ludo": return <Ludo view={view} game={game} />;
    case "congklak": return <Congklak view={view} game={game} />;
    case "xox": return <Xox view={view} game={game} />;
    case "ular": return <Ular view={view} game={game} />;
    case "pool": return <Pool view={view} game={game} />;
    case "bola": return <Bola view={view} game={game} />;
  }
}

export function Table({ view }: { view: RoomView }) {
  const game = view.game!;
  // Ronde baru = layar baru, supaya posisi pion dan pilihan dari ronde lama tidak terbawa
  const round = useRef(0);
  round.current = view.events.findLast((x) => x.e.t === "start")?.n ?? round.current;
  // Game dengan antrean animasi (useQueue) berteriak sendiri tepat saat animasinya sampai
  const queued = ["juragan", "ludo", "congklak", "ular", "bola", "pool"].includes(game.kind);
  useNewEvents(view, (e) => { if (!queued) announce(e, view); });
  return (
    <>
      <Screen key={round.current} view={view} />
      <Shouts />
      <Opening view={view} />
      {view.phase === "over" && (
        <Result view={view}>
          {game.kind === "mahjong" && game.result && <WinningHand result={game.result} view={view} />}
          {game.kind === "juragan" && <MonopolyEnd view={view} game={game} />}
          {game.kind === "remi" && <Reveal game={game} />}
        </Result>
      )}
    </>
  );
}
