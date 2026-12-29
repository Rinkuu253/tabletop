// Poker Texas Hold'em, chip virtual. Satu ronde = 12 tangan, chip terbanyak menang.
import type { BotLevel } from "./bots.js";
import { deck52 } from "./capsa.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { slips } from "./ponder.js";
import type { GameEvent, PCard, PokerView } from "./protocol.js";

export const STACK = 1000,
  HANDS = 12;
const num = (c: PCard) => (c.rank === 15 ? 2 : c.rank);
export const HAND_NAME = [
  "Kartu tinggi",
  "Satu pair",
  "Dua pair",
  "Tris",
  "Straight",
  "Flush",
  "Full house",
  "Four of a kind",
  "Straight flush",
];

/** Nilai 5 kartu terbaik dari 5-7 kartu; angka lebih besar = lebih kuat. */
export function strength(cards: PCard[]): number {
  const by = new Array<number>(15).fill(0),
    suits: number[][] = [[], [], [], []];
  for (const c of cards) {
    by[num(c)]++;
    suits[c.suit].push(num(c));
  }
  const straight = (has: (n: number) => boolean) => {
    for (let hi = 14; hi >= 5; hi--)
      if ([0, 1, 2, 3, 4].every((k) => has(hi - k === 1 ? 14 : hi - k)))
        return hi;
    return 0;
  };
  const score = (kind: number, ks: number[]) =>
    [0, 1, 2, 3, 4].reduce((v, i) => v * 15 + (ks[i] ?? 0), kind);
  const flush = suits.find((s) => s.length >= 5)?.sort((a, b) => b - a);
  if (flush) {
    const hi = straight((n) => flush.includes(n));
    if (hi) return score(8, [hi]);
  }
  const ranks: number[] = [];
  for (let n = 14; n >= 2; n--) if (by[n]) ranks.push(n);
  const kick = (skip: number[], n: number) =>
    ranks.filter((r) => !skip.includes(r)).slice(0, n);
  const four = ranks.find((r) => by[r] === 4);
  if (four) return score(7, [four, ...kick([four], 1)]);
  const three = ranks.filter((r) => by[r] === 3),
    pair = ranks.filter((r) => by[r] === 2);
  const under = Math.max(three[1] ?? 0, pair[0] ?? 0);
  if (three.length && under) return score(6, [three[0], under]);
  if (flush) return score(5, flush.slice(0, 5));
  const hi = straight((n) => by[n] > 0);
  if (hi) return score(4, [hi]);
  if (three.length) return score(3, [three[0], ...kick([three[0]], 2)]);
  if (pair.length > 1)
    return score(2, [pair[0], pair[1], ...kick(pair.slice(0, 2), 1)]);
  if (pair.length) return score(1, [pair[0], ...kick([pair[0]], 3)]);
  return score(0, ranks.slice(0, 5));
}
export const kindOf = (v: number) => HAND_NAME[Math.floor(v / 15 ** 5)];

interface Player {
  id: string;
  chips: number;
  cards: PCard[];
  /** Taruhan di putaran ini, dan total di tangan ini */
  bet: number;
  put: number;
  folded: boolean;
  acted: boolean;
  won: number;
  /** Berapa kali menaikkan taruhan di tangan ini */
  grit: number;
}

export class Holdem implements Game {
  seq = 0;
  winner: string | null = null;
  phase: "bet" | "run" | "show" = "bet";
  players: Player[];
  board: PCard[] = [];
  handNo = 0;
  cur = 0;
  private dealer: number;
  private deck: PCard[] = [];
  private high = 0;
  private minRaise = 0;
  private revealed = false;
  readonly clockMs = 30_000;

  constructor(
    ids: string[],
    first: number,
    private rng: Rng,
    stacks?: number[],
  ) {
    need(ids.length >= 2 && ids.length <= 6, "Poker untuk 2-6 pemain");
    this.players = ids.map((id, i) => ({
      id,
      chips: stacks?.[i] ?? STACK,
      cards: [],
      bet: 0,
      put: 0,
      folded: true,
      acted: false,
      won: 0,
      grit: 0,
    }));
    this.dealer = (first + ids.length - 1) % ids.length;
    this.deal();
  }
  /** Blind naik dua kali lipat tiap 4 tangan */
  get big() {
    return 20 * 2 ** Math.floor((this.handNo - 1) / 4);
  }
  get turn() {
    return this.phase === "bet" && !this.winner
      ? this.players[this.cur].id
      : "";
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }
  get pauseMs() {
    return this.phase === "show" ? 6000 : 1200;
  }
  private get pot() {
    return this.players.reduce((n, p) => n + p.put, 0);
  }
  private get live() {
    return this.players.filter((p) => !p.folded);
  }
  private next(from: number, ok: (p: Player) => boolean) {
    for (let k = 1; k <= this.players.length; k++) {
      const i = (from + k) % this.players.length;
      if (ok(this.players[i])) return i;
    }
    return -1;
  }
  private pay(p: Player, n: number) {
    const x = Math.min(n, p.chips);
    p.chips -= x;
    p.bet += x;
    p.put += x;
    return x;
  }

  private deal() {
    this.handNo++;
    this.deck = shuffle(deck52(), this.rng);
    this.board = [];
    this.revealed = false;
    for (const p of this.players) {
      Object.assign(p, {
        cards: [],
        bet: 0,
        put: 0,
        folded: p.chips <= 0,
        acted: false,
        won: 0,
        grit: 0,
      });
      if (!p.folded) p.cards = this.deck.splice(0, 2);
    }
    const inGame = (p: Player) => !p.folded;
    this.dealer = this.next(this.dealer, inGame);
    // Berdua: dealer pasang small blind
    const small =
      this.live.length === 2 ? this.dealer : this.next(this.dealer, inGame);
    const bigP = this.next(small, inGame);
    this.pay(this.players[small], this.big / 2);
    this.pay(this.players[bigP], this.big);
    this.high = this.big;
    this.minRaise = this.big;
    this.phase = "bet";
    this.cur = bigP;
    this.advance();
  }

  /** Cari pemain berikutnya yang masih harus bicara, atau lanjut ke kartu berikutnya. */
  private advance(): GameEvent[] {
    this.seq++;
    if (this.live.length === 1) return this.finish();
    const i = this.next(
      this.cur,
      (p) => !p.folded && p.chips > 0 && (!p.acted || p.bet < this.high),
    );
    const canBet = this.live.filter((p) => p.chips > 0);
    // Tinggal satu yang punya chip dan sudah menyamakan: tidak ada lawan taruhan
    if (i >= 0 && !(canBet.length === 1 && canBet[0].bet >= this.high)) {
      this.cur = i;
      return [];
    }
    this.phase = "run";
    return [];
  }

  step(): GameEvent[] {
    if (this.phase === "show") {
      this.deal();
      return [
        say(`Tangan ke-${this.handNo}, blind ${this.big / 2}/${this.big}`),
      ];
    }
    if (this.board.length === 5) return this.finish();
    const names =
      this.board.length === 0
        ? "Flop"
        : this.board.length === 3
          ? "Turn"
          : "River";
    this.board.push(...this.deck.splice(0, this.board.length ? 1 : 3));
    for (const p of this.players) {
      p.bet = 0;
      p.acted = false;
    }
    this.high = 0;
    this.minRaise = this.big;
    this.phase = "bet";
    this.cur = this.dealer;
    return [say(names), ...this.advance()];
  }

  private finish(): GameEvent[] {
    const ev: GameEvent[] = [];
    const live = this.live;
    this.revealed = live.length > 1;
    const val = new Map(
      live.map((p) => [
        p,
        live.length > 1 ? strength([...p.cards, ...this.board]) : 0,
      ]),
    );
    // Bagi pot per lapisan supaya yang all-in kecil tidak mengambil lebih dari haknya
    const levels = [...new Set(live.map((p) => p.put))].sort((a, b) => a - b);
    let from = 0;
    for (const top of levels) {
      const amount = this.players.reduce(
        (n, p) => n + Math.max(0, Math.min(p.put, top) - from),
        0,
      );
      const can = live.filter((p) => p.put >= top);
      const best = Math.max(...can.map((p) => val.get(p)!));
      const win = can.filter((p) => val.get(p) === best);
      const share = Math.floor(amount / win.length);
      win.forEach(
        (p, i) => (p.won += share + (i < amount - share * win.length ? 1 : 0)),
      );
      from = top;
    }
    // Uang pemain yang fold di atas taruhan tertinggi pemain aktif (blind besar yang dilipat)
    const extra = this.pot - this.players.reduce((n, p) => n + p.won, 0);
    if (extra) live.reduce((a, b) => (b.won > a.won ? b : a)).won += extra;
    for (const p of this.players) p.chips += p.won;
    for (const p of live)
      if (p.won > p.put || (p.won && live.length === 1))
        ev.push(
          say(
            `{p} ambil ${p.won}${this.revealed ? `, ${kindOf(val.get(p)!).toLowerCase()}` : ""}`,
            p.id,
          ),
        );
    if (!ev.length) ev.push(say("Pot dibagi rata"));
    this.phase = "show";
    this.seq++;
    if (
      this.handNo >= HANDS ||
      this.players.filter((p) => p.chips > 0).length === 1
    ) {
      const best = this.players.reduce((a, b) => (b.chips > a.chips ? b : a));
      this.winner = best.id;
      ev.push({ t: "win", p: best.id });
    }
    return ev;
  }

  private limits(p: Player) {
    const call = Math.min(this.high - p.bet, p.chips);
    const max = p.bet + p.chips;
    // Sudah bicara dan lawan cuma all-in tanggung: boleh menyamakan, tidak boleh menaikkan lagi
    const raise =
      !p.acted &&
      max > this.high &&
      this.live.some((x) => x !== p && x.chips > 0);
    return { call, max, min: Math.min(max, this.high + this.minRaise), raise };
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    const p = this.players[this.cur],
      l = this.limits(p);
    let text: string;
    if (m?.t === "fold") {
      p.folded = true;
      text = "{p} fold";
    } else if (m?.t === "call") {
      const n = this.pay(p, l.call);
      text = n ? `{p} ${p.chips ? "call" : "all-in"} ${n}` : "{p} check";
    } else {
      need(
        m?.t === "raise" &&
          Number.isInteger(m.to) &&
          l.raise &&
          m.to >= l.min &&
          m.to <= l.max,
        "Nilai taruhan tidak valid",
      );
      const up = m.to - this.high;
      const first = this.high === 0;
      this.pay(p, m.to - p.bet);
      this.high = m.to;
      p.grit++;
      if (up >= this.minRaise) {
        this.minRaise = up;
        for (const x of this.players) if (x !== p) x.acted = false;
      }
      text = p.chips
        ? `{p} ${first ? "bet" : "raise ke"} ${m.to}`
        : `{p} all-in ${m.to}`;
    }
    p.acted = true;
    return [say(text, id), ...this.advance()];
  }
  timeout(id: string) {
    return this.act(id, {
      t: this.limits(this.players[this.cur]).call ? "fold" : "call",
    });
  }

  /** Peluang menang dari simulasi acak; hanya memakai kartu sendiri dan kartu meja. */
  private equity(p: Player, sims = 160, read = false) {
    const known = new Set([...p.cards, ...this.board].map((c) => c.id));
    const rest = deck52().filter((c) => !known.has(c.id));
    const rivals = this.live.filter((x) => x !== p),
      foes = rivals.length;
    let win = 0;
    for (let s = 0; s < sims; s++) {
      const need = 5 - this.board.length + foes * 2;
      for (let i = 0; i < need; i++) {
        const j = i + Math.floor(this.rng() * (rest.length - i));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      const board = [...this.board, ...rest.slice(0, 5 - this.board.length)];
      // Tingkat Sulit membaca taruhan: yang menaikkan kemungkinan besar memegang kartu bagus
      if (read)
        rivals.forEach((x, f) => {
          const at = 5 - this.board.length + f * 2;
          for (
            let t = 0;
            t < 4 && x.grit && !this.fits(rest[at], rest[at + 1], x.grit);
            t++
          )
            for (const i of [at, at + 1]) {
              const j = need + Math.floor(this.rng() * (rest.length - need));
              [rest[i], rest[j]] = [rest[j], rest[i]];
            }
        });
      const mine = strength([...p.cards, ...board]);
      let best = 0;
      for (let f = 0; f < foes; f++) {
        const at = 5 - this.board.length + f * 2;
        best = Math.max(best, strength([rest[at], rest[at + 1], ...board]));
      }
      win += mine > best ? 1 : mine === best ? 0.5 : 0;
    }
    return win / sims;
  }
  /** Kartu tangan yang wajar untuk orang yang sudah menaikkan sekian kali */
  private fits(a: PCard, b: PCard, grit: number) {
    if (
      this.board.length &&
      (num(a) === num(b) ||
        this.board.some((c) => num(c) === num(a) || num(c) === num(b)))
    )
      return true;
    const value =
      num(a) +
      num(b) +
      (num(a) === num(b) ? 14 : 0) +
      (a.suit === b.suit ? 2 : 0) +
      (Math.abs(num(a) - num(b)) === 1 ? 1 : 0);
    return value >= (grit > 1 ? 23 : 20);
  }
  private sharp(id: string, p: Player) {
    const l = this.limits(p),
      pot = this.pot,
      eq = this.equity(p, 260, true),
      fair = 1 / this.live.length,
      mood = this.rng();
    const odds = l.call / (pot + l.call || 1),
      top = Math.max(
        ...this.players.filter((x) => x !== p).map((x) => x.chips + x.bet),
      );
    // Tangan terakhir: yang tertinggal tidak rugi apa-apa kalau bertaruh habis-habisan
    const last = this.handNo === HANDS,
      behind = last && p.chips + p.bet < top;
    if (l.raise && behind && eq > fair * 1.05)
      return this.act(id, { t: "raise", to: l.max });
    if (last && !behind && l.call > p.chips * 0.25 && eq < 0.7)
      return this.act(id, { t: "fold" });
    if (l.raise && eq > Math.max(0.5, fair * 1.6) && mood < 0.9) {
      const size = this.high + Math.round((pot * (0.6 + eq * 0.6)) / 10) * 10;
      return this.act(id, {
        t: "raise",
        to:
          eq > 0.78 && mood < 0.5
            ? l.max
            : Math.max(l.min, Math.min(size, l.max)),
      });
    }
    if (l.raise && this.live.length === 2 && mood > 0.93)
      return this.act(id, { t: "raise", to: l.min });
    if (!l.call || eq > odds + 0.02 + (l.call > p.chips * 0.4 ? 0.06 : 0))
      return this.act(id, { t: "call" });
    return this.act(id, { t: "fold" });
  }
  bot(id: string, level: BotLevel = "sedang") {
    const p = this.players[this.cur],
      l = this.limits(p),
      pot = this.pot;
    if (level === "sulit") return this.sharp(id, p);
    // Tingkat Mudah penasaran: ikut terus dan sesekali menaikkan tanpa alasan
    if (slips(level, this.rng, 0.65)) {
      const r = this.rng();
      return this.act(
        id,
        l.raise && r < 0.15
          ? { t: "raise", to: l.min }
          : { t: r > 0.88 && l.call ? "fold" : "call" },
      );
    }
    const eq = this.equity(p),
      fair = 1 / this.live.length,
      mood = this.rng();
    const odds = l.call / (pot + l.call || 1);
    if (
      l.raise &&
      (eq > Math.max(0.55, fair * 1.7) ? mood < 0.75 : mood < 0.07)
    ) {
      const size =
        this.high + Math.round((pot * (0.4 + this.rng() * 0.5)) / 10) * 10;
      const to =
        eq > 0.85 && mood < 0.25
          ? l.max
          : Math.max(l.min, Math.min(size, l.max));
      return this.act(id, { t: "raise", to });
    }
    if (!l.call || eq > odds + 0.03) return this.act(id, { t: "call" });
    return this.act(id, { t: "fold" });
  }
  chips() {
    return Object.fromEntries(this.players.map((p) => [p.id, p.chips]));
  }
  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return { cards: 0, called: false, score: `${p?.chips ?? 0} chip` };
  }
  view(id: string): Omit<PokerView, "remainingMs" | "totalMs"> {
    const me = this.players.find((p) => p.id === id);
    const mine = this.turn === id && !!id;
    const l = mine ? this.limits(this.players[this.cur]) : null;
    return {
      kind: "poker",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      handNo: this.handNo,
      hands: HANDS,
      blinds: [this.big / 2, this.big],
      board: this.board,
      pot: this.pot,
      high: this.high,
      players: this.players.map((p, i) => ({
        id: p.id,
        chips: p.chips,
        bet: p.bet,
        folded: p.folded,
        dealer: i === this.dealer,
        inHand: p.put > 0 || p.cards.length > 0,
        won: this.phase === "show" ? p.won : 0,
        cards: p.id === id || (this.revealed && !p.folded) ? p.cards : [],
        name:
          this.revealed && !p.folded
            ? kindOf(strength([...p.cards, ...this.board]))
            : null,
      })),
      mine:
        me && !me.folded && me.cards.length && this.board.length >= 3
          ? kindOf(strength([...me.cards, ...this.board]))
          : null,
      call: l?.call ?? 0,
      raise: l?.raise ? { min: l.min, max: l.max } : null,
    };
  }
}
