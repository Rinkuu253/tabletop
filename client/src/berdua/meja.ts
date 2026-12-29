// Meja satu HP: aturan game yang sama dengan di server, dijalankan di browser ini untuk dua orang yang bergantian.
// Layar gamenya juga sama; bedanya "kamu" selalu yang sedang giliran, dan aksinya lewat setLocal() alih-alih socket.
import { useEffect, useState } from "react";
import { RuleError, type Game, type Rng } from "../../../server/src/game";
import type {
  GameEvent,
  GameId,
  GameView,
  RoomView,
} from "../../../server/src/protocol";
import { oops, setLocal } from "../net";

export const IDS = ["a", "b"];

export function useMeja(
  gameId: GameId,
  mode: string,
  names: string[],
  make: (rng: Rng) => Game,
  onLeave: () => void,
) {
  const [view, setView] = useState<RoomView | null>(null);
  useEffect(() => {
    const game = make(Math.random);
    let events: { n: number; e: GameEvent }[] = [],
      no = 0,
      you = game.turn || game.actors[0] || IDS[0];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const push = (es: GameEvent[]) => {
      events = [...events, ...es.map((e) => ({ n: ++no, e }))].slice(-48);
    };
    const show = () => {
      you =
        game.turn ||
        game.actors[0] ||
        (game.winner && IDS.includes(game.winner) ? game.winner : you);
      setView({
        code: "",
        phase: game.winner ? "over" : "playing",
        gameId,
        mode,
        level: "sedang",
        you,
        host: null,
        minSeats: 2,
        maxSeats: 2,
        seats: IDS.map((id, i) => ({
          id,
          name: names[i],
          bot: false,
          online: true,
          autopilot: false,
          auto: false,
          wins: 0,
          worn: {},
          ...game.seat(id),
        })),
        game: { ...game.view(you), remainingMs: 0, totalMs: 0 } as GameView,
        kicked: [],
        events,
        opening: null,
        resuming: false,
        paused: false,
        recap: null,
        again: [],
        prize: null,
        stake: null,
        payout: null,
      });
    };
    // Di server, langkah otomatis (babak baru, kickoff) menunggu animasinya selesai; di sini sama
    const next = () => {
      clearTimeout(timer);
      if (game.step && !game.actors.length && !game.winner)
        timer = setTimeout(() => {
          push(game.step!());
          next();
          show();
        }, game.pauseMs ?? 1000);
    };
    setLocal((type, payload) => {
      if (type === "leave") return onLeave();
      if (type !== "action") return;
      try {
        push(game.act(you, payload));
      } catch (e) {
        if (!(e instanceof RuleError)) throw e;
        return oops(e.message);
      }
      next();
      show();
    });
    push([{ t: "start" } as GameEvent]);
    next();
    show();
    return () => {
      clearTimeout(timer);
      setLocal(null);
    };
  }, []);
  return view;
}
