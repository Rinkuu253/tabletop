import type { RoomView } from "../../server/src/protocol";
import { Capsa } from "./Capsa";
import { Result } from "./parts";
import { Satu } from "./Satu";

export function Table({ view }: { view: RoomView }) {
  const game = view.game!;
  return (
    <>
      {game.kind === "satu" ? <Satu view={view} game={game} /> : <Capsa view={view} game={game} />}
      {view.phase === "over" && <Result view={view} />}
    </>
  );
}
