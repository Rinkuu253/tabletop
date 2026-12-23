import type { RoomView } from "../../server/src/protocol";
import { Blackjack } from "./Blackjack";
import { Capsa } from "./Capsa";
import { Juragan } from "./Juragan";
import { Mahjong, WinningHand } from "./Mahjong";
import { Result } from "./parts";
import { Satu } from "./Satu";

function Screen({ view }: { view: RoomView }) {
  const game = view.game!;
  switch (game.kind) {
    case "satu": return <Satu view={view} game={game} />;
    case "capsa": return <Capsa view={view} game={game} />;
    case "blackjack": return <Blackjack view={view} game={game} />;
    case "juragan": return <Juragan view={view} game={game} />;
    case "mahjong": return <Mahjong view={view} game={game} />;
  }
}

export function Table({ view }: { view: RoomView }) {
  const game = view.game!;
  return (
    <>
      <Screen view={view} />
      {view.phase === "over" && (
        <Result view={view}>{game.kind === "mahjong" && game.result && <WinningHand result={game.result} view={view} />}</Result>
      )}
    </>
  );
}
