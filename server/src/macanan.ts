// Macanan, permainan papan Jawa: satu pemain memegang macan, satu lagi memimpin orang-orang yang mengepungnya.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import {
  champion,
  make,
  menLeft,
  moves,
  NEXT,
  pounces,
  SETUP,
  start,
  type MacananMove,
  type MacananState,
  type Tigers,
} from "./macanan-board.js";
import { rank, WIN, type Position } from "./minimax.js";
import { pickAny, slips } from "./ponder.js";
import type { GameEvent, MacananView } from "./protocol.js";

/** Sekian langkah (dua pihak) tanpa terkaman setelah semua orang turun = seri */
export const QUIET = 80;
export const MACANAN_ROLES = ["acak", "macan", "orang"] as const;
/** "<banyaknya macan>-<peran kursi pertama>" */
export const MACANAN_MODES = ["1", "2"]
  .flatMap((n) => MACANAN_ROLES.map((r) => `${n}-${r}`))
  .sort((a, b) => Number(b === "1-acak") - Number(a === "1-acak"));
export const readMacanan = (mode: string) => {
  const [n, r] = mode.split("-");
  return {
    tigers: (n === "2" ? 2 : 1) as Tigers,
    role: MACANAN_ROLES.find((x) => x === r) ?? "acak",
  };
};

/** Nilai posisi untuk macan */
function worth(s: MacananState): number {
  const odd = SETUP[s.tigers].odd;
  let v = -menLeft(s) * 100,
    free = 0;
  for (let p = 0; p < s.cells.length; p++) {
    if (s.cells[p] !== 2) continue;
    let room = 0;
    for (const q of NEXT[p]) if (!s.cells[q]) room++;
    const hunt = pounces(s.cells, p, odd);
    // Terkaman yang tersedia cuma berarti kalau giliran macan akan datang
    for (const m of hunt) v += m.eat.length * (s.side === 0 ? 60 : 14);
    free += room + hunt.length;
    // Macan yang terjepit hampir kalah
    if (!room && !hunt.length) v -= 150;
    v += NEXT[p].length * 2;
  }
  return v + free * 9;
}
function position(s: MacananState): Position<MacananMove> {
  return {
    // Terkaman didahulukan supaya alpha-beta cepat memangkas
    moves: () => moves(s).sort((a, b) => b.eat.length - a.eat.length),
    make: (m) => make(s, m),
    score: () => (s.side === 0 ? worth(s) : -worth(s)),
    over: () => {
      const w = champion(s);
      return w === null ? null : w === s.side ? WIN : -WIN;
    },
  };
}

export class Macanan implements Game {
  seq = 0;
  winner: string | null = null;
  lagMs = 0;
  readonly clockMs = 45_000;
  /** [macan, orang] */
  readonly ids: string[];
  private s: MacananState;
  private last: MacananMove | null = null;
  private quiet = 0;
  private plies = 0;
  private pounced = [0, 0];
  private seen = new Map<string, number>();

  constructor(
    seats: string[],
    mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(seats.length === 2, "Macanan untuk 2 pemain");
    const { tigers, role } = readMacanan(mode),
      tiger = role === "macan" ? 0 : role === "orang" ? 1 : first % 2;
    this.ids = [seats[tiger], seats[1 - tiger]];
    this.s = start(tigers);
  }
  get turn() {
    return this.ids[this.s.side];
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }

  private key(s: MacananState) {
    return `${s.cells.join("")}${s.side}${s.hand}`;
  }
  private go(m: MacananMove): GameEvent[] {
    const id = this.turn,
      side = this.s.side;
    make(this.s, m);
    this.last = m;
    this.seq++;
    this.plies++;
    this.lagMs = m.eat.length ? 900 : 500;
    this.quiet = m.eat.length || this.s.hand ? 0 : this.quiet + 1;
    this.seen.set(this.key(this.s), (this.seen.get(this.key(this.s)) ?? 0) + 1);
    const ev: GameEvent[] = [{ t: "place", p: id, take: m.eat.length > 0 }];
    if (m.eat.length) {
      this.pounced[0]++;
      this.pounced[1] += m.eat.length;
      ev.push(say(`{p} menerkam ${m.eat.length} orang`, id));
    } else
      ev.push(
        say(
          m.from >= 0
            ? "{p} geser satu langkah"
            : side === 0
              ? "{p} melepas macan"
              : "{p} menurunkan satu orang",
          id,
        ),
      );
    return [...ev, ...this.check()];
  }
  private finish(winner: string, why: string): GameEvent[] {
    this.winner = winner;
    return winner === "draw"
      ? [say(why)]
      : [say(why, winner), { t: "win", p: winner }];
  }
  private check(): GameEvent[] {
    const w = champion(this.s);
    if (w !== null)
      return this.finish(
        this.ids[w],
        w === 0
          ? "Orangnya tinggal sedikit, {p} menang"
          : "Macannya terkepung, {p} menang",
      );
    if (this.quiet >= QUIET)
      return this.finish("draw", "Terlalu lama tanpa terkaman, seri");
    // Orang yang tidak bisa bergerak dilewati
    if (this.s.side === 1 && !moves(this.s).length) {
      this.s.side = 0;
      return [say("{p} tidak bisa bergerak, dilewati", this.ids[1])];
    }
    return [];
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
    const move = moves(this.s).find((x) => x.from === m.from && x.to === m.to);
    need(move, "Langkah itu tidak sah");
    return this.go(move);
  }

  private think(level: BotLevel): MacananMove {
    const all = moves(this.s);
    if (slips(level, this.rng, 0.5, 0.08)) return pickAny(all, this.rng);
    const s: MacananState = { ...this.s, cells: [...this.s.cells] };
    const [depth, nodes] =
      level === "sulit"
        ? [7, 10_000]
        : level === "sedang"
          ? [3, 1500]
          : [1, 400];
    const scored = rank(position(s), depth, nodes).map(({ m, v }) => {
      const undo = make(s, m),
        again = this.seen.get(this.key(s)) ?? 0;
      undo();
      // Sedikit acak supaya tidak selalu sama, dan jangan bolak-balik
      return {
        m,
        v: v + this.rng() * (level === "sulit" ? 8 : 40) - again * 45,
      };
    });
    return scored.sort((a, b) => b.v - a.v)[0].m;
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
    const macan = id === this.ids[0];
    return {
      cards: 0,
      called: false,
      score: macan
        ? `macan, ${SETUP[this.s.tigers].men - menLeft(this.s)} orang dimakan`
        : `${menLeft(this.s)} orang tersisa`,
    };
  }
  recap(ids: string[]) {
    const of = (f: (side: number) => number) =>
      ids.map((id) => f(this.ids.indexOf(id)));
    return {
      rows: [
        { label: "Terkaman", v: of((s) => (s === 0 ? this.pounced[0] : 0)) },
        {
          label: "Orang dimakan",
          v: of((s) => (s === 0 ? this.pounced[1] : 0)),
        },
      ],
      facts: [
        {
          label: "Lama permainan",
          text: `${Math.ceil(this.plies / 2)} giliran`,
          p: "",
          q: "",
        },
        { label: "Jadi macan", text: "{p}", p: this.ids[0], q: "" },
      ],
    };
  }
  view(): Omit<MacananView, "remainingMs" | "totalMs"> {
    return {
      kind: "macanan",
      turn: this.winner ? "" : this.turn,
      winner: this.winner,
      ids: this.ids,
      tigers: this.s.tigers,
      cells: this.s.cells,
      hand: this.s.hand,
      dens: this.s.dens,
      side: this.s.side,
      left: menLeft(this.s),
      last: this.last,
    };
  }
}
