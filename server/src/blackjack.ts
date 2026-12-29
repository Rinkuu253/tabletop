// Blackjack lawan bandar, chip virtual. Satu ronde = 8 tangan, chip terbanyak menang.
import type { BotLevel } from "./bots.js";
import { need, RuleError, say, shuffle, type Game, type Rng } from "./game.js";
import { slips } from "./ponder.js";
import type {
  BjHand,
  BlackjackView,
  GameEvent,
  PCard,
  Suit,
} from "./protocol.js";

export const START_CHIPS = 1000,
  MIN_BET = 10,
  MAX_BET = 500,
  HANDS = 8;

const worth = (c: PCard) =>
  c.rank === 14 ? 11 : c.rank === 15 ? 2 : Math.min(10, c.rank);
export function total(cards: PCard[]): { n: number; soft: boolean } {
  let n = cards.reduce((x, c) => x + worth(c), 0);
  let aces = cards.filter((c) => c.rank === 14).length;
  while (n > 21 && aces) {
    n -= 10;
    aces--;
  }
  return { n, soft: aces > 0 };
}
const natural = (cards: PCard[]) => cards.length === 2 && total(cards).n === 21;

interface Player {
  id: string;
  chips: number;
  bet: number;
  hands: BjHand[];
  /** Chip awalnya */
  start: number;
}

export class Blackjack implements Game {
  seq = 0;
  winner: string | null = null;
  phase: BlackjackView["phase"] = "bet";
  handNo = 1;
  dealer: PCard[] = [];
  players: Player[];
  private cur: { p: number; h: number } | null = null;
  private shoe: PCard[] = [];

  constructor(
    ids: string[],
    private rng: Rng,
    stacks?: number[],
  ) {
    this.players = ids.map((id, i) => ({
      id,
      chips: stacks?.[i] ?? START_CHIPS,
      start: stacks?.[i] ?? START_CHIPS,
      bet: 0,
      hands: [],
    }));
  }

  private can(p: Player) {
    return p.chips >= MIN_BET;
  }
  get actors() {
    if (this.winner) return [];
    if (this.phase === "bet")
      return this.players.filter((p) => !p.bet && this.can(p)).map((p) => p.id);
    return this.cur ? [this.players[this.cur.p].id] : [];
  }
  get turn() {
    return this.cur ? this.players[this.cur.p].id : "";
  }
  get clockMs() {
    return this.phase === "bet" ? 20_000 : 25_000;
  }
  get pauseMs() {
    return this.phase === "show" ? 4500 : 900;
  }

  private draw() {
    if (this.shoe.length < 1) {
      this.shoe = shuffle(
        Array.from({ length: 6 * 52 }, (_, i) => {
          const rank = 3 + (Math.floor(i / 4) % 13),
            suit = (i % 4) as Suit;
          return { id: `${rank}-${suit}-${i}`, rank, suit };
        }),
        this.rng,
      );
    }
    return this.shoe.pop()!;
  }

  private bet(p: Player, n: number): GameEvent[] {
    p.bet = n;
    p.chips -= n;
    const ev = [say(`{p} pasang ${n}`, p.id)];
    if (!this.actors.length) this.deal();
    return ev;
  }

  private deal() {
    if (this.shoe.length < 80) this.shoe = [];
    for (const p of this.players)
      p.hands = p.bet
        ? [
            {
              cards: [this.draw(), this.draw()],
              bet: p.bet,
              done: false,
              result: null,
              net: 0,
            },
          ]
        : [];
    this.dealer = [this.draw(), this.draw()];
    this.phase = "play";
    this.cur = null;
    // Bandar blackjack: tidak ada gunanya menambah kartu
    if (natural(this.dealer)) this.phase = "dealer";
    else this.next();
    this.seq++;
  }

  private next() {
    for (let p = this.cur?.p ?? 0; p < this.players.length; p++)
      for (let h = 0; h < this.players[p].hands.length; h++) {
        const x = this.players[p].hands[h];
        if (!x.done && total(x.cards).n >= 21) x.done = true;
        if (!x.done) {
          this.cur = { p, h };
          return;
        }
      }
    this.cur = null;
    this.phase = "dealer";
  }

  step(): GameEvent[] {
    if (this.phase === "dealer") {
      const live = this.players.some((p) =>
        p.hands.some(
          (h) =>
            total(h.cards).n <= 21 &&
            !(natural(h.cards) && p.hands.length === 1),
        ),
      );
      if (live && total(this.dealer).n < 17) {
        this.dealer.push(this.draw());
        this.seq++;
        return [];
      }
      return this.settle();
    }
    for (const p of this.players) {
      p.bet = 0;
      p.hands = [];
    }
    this.dealer = [];
    this.handNo++;
    this.phase = "bet";
    this.seq++;
    return [say(`Tangan ke-${this.handNo}`)];
  }

  private settle(): GameEvent[] {
    const d = total(this.dealer).n,
      dbj = natural(this.dealer);
    const ev: GameEvent[] = [
      say(
        d > 21
          ? `Bandar bust di ${d}`
          : dbj
            ? "Bandar blackjack"
            : `Bandar berhenti di ${d}`,
      ),
    ];
    for (const p of this.players) {
      if (!p.hands.length) continue;
      let net = 0;
      for (const h of p.hands) {
        const n = total(h.cards).n;
        const bj = natural(h.cards) && p.hands.length === 1;
        h.result =
          n > 21
            ? "bust"
            : bj && !dbj
              ? "blackjack"
              : dbj && !bj
                ? "kalah"
                : d > 21 || n > d
                  ? "menang"
                  : n < d
                    ? "kalah"
                    : "seri";
        h.net =
          h.result === "blackjack"
            ? h.bet * 1.5
            : h.result === "menang"
              ? h.bet
              : h.result === "seri"
                ? 0
                : -h.bet;
        p.chips += h.bet + h.net;
        net += h.net;
      }
      ev.push(
        say(
          net > 0
            ? `{p} menang ${net}`
            : net < 0
              ? `{p} kalah ${-net}`
              : "{p} seri",
          p.id,
        ),
      );
    }
    this.phase = "show";
    this.seq++;
    if (this.handNo >= HANDS || !this.players.some((p) => this.can(p))) {
      const best = this.players.reduce((a, b) => (b.chips > a.chips ? b : a));
      const lost =
        best.chips < MIN_BET ||
        (this.players.length === 1 && best.chips < best.start);
      this.winner = lost ? "house" : best.id;
      if (!lost) ev.push({ t: "win", p: best.id });
    }
    return ev;
  }

  private options() {
    const p = this.players[this.cur!.p],
      h = p.hands[this.cur!.h];
    const pair = h.cards.length === 2 && p.chips >= h.bet;
    return {
      p,
      h,
      double: pair,
      split:
        pair && p.hands.length === 1 && worth(h.cards[0]) === worth(h.cards[1]),
    };
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    if (this.phase === "bet") {
      const p = this.players.find((x) => x.id === id)!;
      need(
        m?.t === "bet" &&
          Number.isInteger(m.n) &&
          m.n % MIN_BET === 0 &&
          m.n >= MIN_BET &&
          m.n <= Math.min(MAX_BET, p.chips),
        "Taruhan tidak valid",
      );
      return this.bet(p, m.n);
    }
    const o = this.options();
    const { p, h } = o;
    let ev: GameEvent;
    if (m?.t === "hit") {
      h.cards.push(this.draw());
      ev = say("{p} tambah kartu", id);
    } else if (m?.t === "stand") {
      h.done = true;
      ev = say(`{p} berhenti di ${total(h.cards).n}`, id);
    } else if (m?.t === "double") {
      need(o.double, "Tidak bisa double");
      p.chips -= h.bet;
      h.bet *= 2;
      h.cards.push(this.draw());
      h.done = true;
      ev = say("{p} double", id);
    } else if (m?.t === "split") {
      need(o.split, "Tidak bisa split");
      p.chips -= h.bet;
      const c = h.cards.pop()!;
      h.cards.push(this.draw());
      p.hands.push({
        cards: [c, this.draw()],
        bet: h.bet,
        done: false,
        result: null,
        net: 0,
      });
      ev = say("{p} split", id);
    } else throw new RuleError("Pesan tidak dikenal");
    this.next();
    this.seq++;
    return [ev];
  }

  timeout(id: string) {
    return this.act(
      id,
      this.phase === "bet" ? { t: "bet", n: MIN_BET } : { t: "stand" },
    );
  }

  /** Tingkat Sulit memasang taruhan untuk jadi yang teratas, bukan sekadar menambah chip: tertinggal berarti menyerang, unggul berarti menjaga jarak */
  private stake(me: Player): number {
    const left = HANDS - this.handNo,
      top = Math.max(
        0,
        ...this.players.filter((p) => p !== me).map((p) => p.chips + p.bet),
      );
    const lead = me.chips - top;
    if (!left)
      return lead > MIN_BET ? Math.min(lead - MIN_BET, 100) : -lead + 120;
    return lead > 150
      ? Math.min(lead * 0.5, me.chips * 0.12)
      : me.chips * (left < 3 ? 0.5 : 0.3);
  }
  bot(id: string, level: BotLevel = "sedang") {
    if (this.phase === "bet" && level === "sulit") {
      const me = this.players.find((p) => p.id === id)!,
        n = Math.round(this.stake(me) / 10) * 10;
      return this.act(id, {
        t: "bet",
        n: Math.max(
          MIN_BET,
          Math.min(n, MAX_BET, Math.floor(me.chips / 10) * 10),
        ),
      });
    }
    // Mudah: taruhannya kecil terus, jadi jarang bisa mengejar
    if (this.phase === "bet" && level === "mudah") return this.timeout(id);
    if (this.phase === "bet") {
      const c = this.players.find((p) => p.id === id)!.chips;
      const n = Math.round((c * (0.05 + this.rng() * 0.12)) / 10) * 10;
      return this.act(id, {
        t: "bet",
        n: Math.max(MIN_BET, Math.min(n, MAX_BET, Math.floor(c / 10) * 10)),
      });
    }
    const { h, double, split } = this.options();
    const { n, soft } = total(h.cards);
    const up = worth(this.dealer[0]);
    const v = worth(h.cards[0]);
    // Tingkat Mudah main perasaan: jarang melihat kartu bandar, dan suka kebablasan
    if (slips(level, this.rng, 0.7))
      return this.act(id, {
        t: n < 12 + Math.floor(this.rng() * 7) ? "hit" : "stand",
      });
    if (level === "sulit") {
      if (
        split &&
        ((v === 9 && up !== 7 && up < 10) || ([2, 3, 7].includes(v) && up <= 7))
      )
        return this.act(id, { t: "split" });
      if (double && n === 11 && !soft) return this.act(id, { t: "double" });
      if (double && soft && n >= 15 && n <= 18 && up >= 4 && up <= 6)
        return this.act(id, { t: "double" });
    }
    if (
      split &&
      (v === 11 || v === 8 || ([2, 3, 6, 7, 9].includes(v) && up <= 6))
    )
      return this.act(id, { t: "split" });
    if (
      double &&
      !soft &&
      (n === 11 || (n === 10 && up < 10) || (n === 9 && up >= 3 && up <= 6))
    )
      return this.act(id, { t: "double" });
    const stand = soft
      ? n >= 19 || (n === 18 && up <= 8)
      : n >= 17 || (n >= 13 && up <= 6) || (n === 12 && up >= 4 && up <= 6);
    return this.act(id, { t: stand ? "stand" : "hit" });
  }

  chips() {
    return Object.fromEntries(this.players.map((p) => [p.id, p.chips]));
  }
  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return { cards: 0, called: false, score: `${p ? p.chips : 0} chip` };
  }
  view(id: string) {
    const hide = this.phase === "play";
    const mine = !!this.cur && this.players[this.cur.p].id === id;
    const o = mine ? this.options() : null;
    return {
      kind: "blackjack" as const,
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      handNo: this.handNo,
      hands: HANDS,
      dealer: hide ? this.dealer.slice(0, 1) : this.dealer,
      hidden: hide,
      dealerTotal: this.dealer.length
        ? total(hide ? this.dealer.slice(0, 1) : this.dealer).n
        : 0,
      players: this.players.map((p, i) => ({
        id: p.id,
        chips: p.chips,
        bet: p.bet,
        out: !p.bet && !p.hands.length && !this.can(p),
        hands: p.hands.map((h, j) => ({
          ...h,
          total: total(h.cards).n,
          soft: total(h.cards).soft,
          active: this.cur?.p === i && this.cur.h === j,
        })),
      })),
      canBet: this.phase === "bet" && this.actors.includes(id),
      maxBet: Math.min(
        MAX_BET,
        Math.floor((this.players.find((p) => p.id === id)?.chips ?? 0) / 10) *
          10,
      ),
      canDouble: !!o?.double,
      canSplit: !!o?.split,
    };
  }
}
