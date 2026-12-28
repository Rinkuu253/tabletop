// Surakarta, permainan papan dari Jawa: geser satu titik, dan makan hanya lewat lingkaran di sudut papan.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import { rank, WIN, type Position } from "./minimax.js";
import { pickAny, slips } from "./ponder.js";
import type { GameEvent, SurakartaView } from "./protocol.js";
import {
  canEat,
  moves,
  start,
  xy,
  type Cells,
  type SurakartaMove,
} from "./surakarta-board.js";

/** Sekian langkah (dua pihak) tanpa ada yang makan: yang bidaknya lebih banyak menang */
export const QUIET = 60;

/** Bidak di tengah lebih leluasa; yang di pojok tidak pernah bisa makan */
const PLACE = Array.from({ length: 36 }, (_, p) => {
  const [x, y] = xy(p),
    edge = (v: number) => v === 0 || v === 5;
  return edge(x) && edge(y) ? -12 : edge(x) || edge(y) ? 0 : 8;
});
function position(cells: Cells, side: { n: number }): Position<SurakartaMove> {
  const count = (s: number) => cells.reduce((n, c) => n + (c === s ? 1 : 0), 0);
  return {
    moves: () => moves(cells, side.n),
    make: (m) => {
      const me = side.n,
        was = cells[m.to];
      cells[m.to] = me;
      cells[m.from] = 0;
      side.n = 3 - me;
      return () => {
        side.n = me;
        cells[m.from] = me;
        cells[m.to] = was;
      };
    },
    score: () => {
      let v = 0;
      for (let p = 0; p < 36; p++) {
        const c = cells[p];
        if (!c) continue;
        const sign = c === side.n ? 1 : -1;
        v += sign * (100 + PLACE[p]);
        // Yang sedang jalan bisa langsung mengambil satu dari ancamannya
        if (c === side.n && canEat(cells, p)) v += 30;
      }
      return v;
    },
    over: () => (!count(side.n) ? -WIN : !count(3 - side.n) ? WIN : null),
  };
}

export class Surakarta implements Game {
  seq = 0;
  winner: string | null = null;
  lagMs = 0;
  readonly clockMs = 45_000;
  /** ids[0] = pihak 1, yang jalan duluan */
  readonly ids: string[];
  private cells: Cells = start();
  private cur = 0;
  private last: SurakartaMove | null = null;
  private quiet = 0;
  private plies = 0;
  private long = [0, 0];
  private seen = new Map<string, number>();

  constructor(
    seats: string[],
    first: number,
    private rng: Rng,
  ) {
    need(seats.length === 2, "Surakarta untuk 2 pemain");
    this.ids = [seats[first % 2], seats[1 - (first % 2)]];
  }
  get turn() {
    return this.ids[this.cur];
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }

  private count(k: number) {
    return this.cells.reduce((n, c) => n + (c === k + 1 ? 1 : 0), 0);
  }
  private finish(winner: string, why: string): GameEvent[] {
    this.winner = winner;
    return winner === "draw"
      ? [say(why)]
      : [say(why, winner), { t: "win", p: winner }];
  }
  private go(m: SurakartaMove): GameEvent[] {
    const id = this.turn,
      c = this.cur,
      eat = !!m.route;
    this.cells[m.to] = c + 1;
    this.cells[m.from] = 0;
    this.last = m;
    this.seq++;
    this.plies++;
    this.lagMs = m.route ? m.route.length * 90 + 500 : 500;
    this.quiet = eat ? 0 : this.quiet + 1;
    if (m.route) this.long[c] = Math.max(this.long[c], m.route.length - 1);
    this.cur = 1 - c;
    const key = this.cells.join("") + this.cur;
    this.seen.set(key, (this.seen.get(key) ?? 0) + 1);
    const ev: GameEvent[] = [
      { t: "place", p: id, take: eat },
      say(eat ? "{p} makan satu bidak" : "{p} geser satu langkah", id),
    ];
    if (!this.count(1 - c))
      return [...ev, ...this.finish(id, "Bidak lawan habis, {p} menang")];
    if (this.quiet >= QUIET || !moves(this.cells, this.cur + 1).length) {
      const a = this.count(0),
        b = this.count(1);
      return [
        ...ev,
        ...(a === b
          ? this.finish("draw", "Terlalu lama tanpa ada yang makan, seri")
          : this.finish(
              this.ids[a > b ? 0 : 1],
              "Terlalu lama, {p} menang karena bidaknya lebih banyak",
            )),
      ];
    }
    return ev;
  }

  act(id: string, m: any): GameEvent[] {
    need(this.ids.includes(id) && !this.winner, "Kamu tidak ikut ronde ini");
    if (m?.t === "resign") {
      this.seq++;
      return [
        say("{p} menyerah", id),
        ...this.finish(
          this.ids.find((x) => x !== id)!,
          "{p} menang",
        ),
      ];
    }
    need(m?.t === "move", "Pesan tidak dikenal");
    need(this.turn === id, "Belum giliran kamu");
    const move = moves(this.cells, this.cur + 1).find(
      (x) => x.from === m.from && x.to === m.to,
    );
    need(move, "Langkah itu tidak sah");
    return this.go(move);
  }

  private think(level: BotLevel): SurakartaMove {
    const all = moves(this.cells, this.cur + 1);
    if (slips(level, this.rng, 0.45, 0.07)) return pickAny(all, this.rng);
    const cells = [...this.cells],
      side = { n: this.cur + 1 };
    const [depth, nodes] =
      level === "sulit" ? [6, 6000] : level === "sedang" ? [3, 1200] : [1, 200];
    const pos = position(cells, side);
    return rank(pos, depth, nodes)
      .map(({ m, v }) => {
        const undo = pos.make(m),
          again = this.seen.get(cells.join("") + (side.n - 1)) ?? 0;
        undo();
        return {
          m,
          v: v + this.rng() * (level === "sulit" ? 6 : 30) - again * 40,
        };
      })
      .sort((a, b) => b.v - a.v)[0].m;
  }
  bot(_id = this.turn, level: BotLevel = "sedang"): GameEvent[] {
    return this.go(this.think(level));
  }
  timeout(id: string): GameEvent[] {
    return [
      say("Waktu {p} habis, langkahnya dipilihkan", id),
      ...this.go(this.think("mudah")),
    ];
  }

  seat(id: string) {
    return {
      cards: 0,
      called: false,
      score: `${this.count(this.ids.indexOf(id))} bidak`,
    };
  }
  recap(ids: string[]) {
    const of = (f: (side: number) => number) =>
      ids.map((id) => f(this.ids.indexOf(id)));
    return {
      rows: [
        { label: "Bidak dimakan", v: of((s) => 12 - this.count(1 - s)) },
        { label: "Luncuran terpanjang", v: of((s) => this.long[s]) },
      ],
      facts: [
        {
          label: "Lama permainan",
          text: `${Math.ceil(this.plies / 2)} giliran`,
          p: "",
          q: "",
        },
      ],
    };
  }
  view(): Omit<SurakartaView, "remainingMs" | "totalMs"> {
    return {
      kind: "surakarta",
      turn: this.winner ? "" : this.turn,
      winner: this.winner,
      ids: this.ids,
      cells: this.cells,
      last: this.last,
      quiet: this.quiet,
    };
  }
}
