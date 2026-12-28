// Bot lawan bot: satu bot tingkat `up` di antara bot tingkat `down`, kursinya bergantian.
import type { BotLevel, Levels } from "../src/bots.js";
import type { Game, Rng } from "../src/game.js";
import { GAMES } from "../src/games.js";
import { SEATS } from "../src/seats.js";
import type { GameId } from "../src/protocol.js";
import { seeded } from "./rng.js";

export interface Duel {
  /** Bagian kemenangan bot `up`; seri dibagi rata */ share: number;
  /** Bagian kalau semua sama kuat */ fair: number;
  games: number;
  /** Lama satu keputusan bot `up`, ms */ avg: number;
  max: number;
}

/** Memainkan satu ronde sampai selesai, termasuk reaksi bot di luar giliran seperti di room */
export function play(
  g: Game,
  ids: string[],
  levels: Levels,
  rng: Rng,
  time?: (id: string, ms: number) => void,
) {
  for (let n = 0; !g.winner; n++) {
    if (n > 60_000) throw new Error("macet");
    g.crew?.(ids, [], levels);
    g.packets?.();
    if (g.react && rng() < 0.8) {
      const run = g.react(ids, levels);
      if (run?.().length) continue;
    }
    const id = g.actors[0];
    if (!id) {
      g.step!();
      continue;
    }
    const t = performance.now();
    g.bot(id, levels[id]);
    time?.(id, performance.now() - t);
  }
}
export function duel(
  gameId: GameId,
  up: BotLevel,
  down: BotLevel,
  games: number,
  {
    mode = GAMES[gameId].modes[0] ?? "",
    players = Math.min(4, SEATS[gameId][1]),
    seed = 1,
  } = {},
): Duel {
  const n = Math.max(players, SEATS[gameId][0]),
    ids = Array.from({ length: n }, (_, i) => `p${i}`);
  /** Main berpasangan: temannya ikut setingkat */
  const pair = gameId === "truf";
  let share = 0,
    sum = 0,
    count = 0,
    max = 0;
  for (let k = 0; k < games; k++) {
    // Kursi dan yang jalan duluan digilir terpisah, supaya tidak ada yang selalu untung
    const rng = seeded(seed * 100_003 + Math.floor(k / n)),
      hero = ids[k % n],
      levels = Object.fromEntries(
        ids.map((id, i) => [
          id,
          i === k % n || (pair && i % 2 === (k % n) % 2) ? up : down,
        ]),
      );
    const g = GAMES[gameId].create(ids, mode, Math.floor(k / n) % n, rng);
    play(g, ids, levels, rng, (id, ms) => {
      if (id === hero) {
        sum += ms;
        count++;
        max = Math.max(max, ms);
      }
    });
    const won = g.winners ?? [g.winner];
    if (pair) {
      share += Number(won.includes(hero));
      continue;
    }
    share +=
      g.winner === "draw" ? 1 / n : won.includes(hero) ? 1 / won.length : 0;
  }
  return {
    share: share / games,
    fair: pair ? 0.5 : 1 / n,
    games,
    avg: sum / Math.max(1, count),
    max,
  };
}
