// QiuQiu (Kiu Kiu): domino, 4 batu dibagi jadi dua pasang, taruhan dan gertak. Chip meja, chip terbanyak menang.
import type { BotLevel } from "./bots.js";
import { deck28 } from "./domino.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { slips } from "./ponder.js";
import type { Domino, GameEvent, QiuqiuView } from "./protocol.js";
import { qiuHand } from "./qiuqiu-rules.js";

export const STACK = 1000,
  HANDS = 10;

interface Player {
  id: string;
  chips: number;
  cards: Domino[];
  /** Taruhan di putaran ini, dan total di tangan ini */
  bet: number;
  put: number;
  folded: boolean;
  acted: boolean;
  won: number;
  /** Berapa kali menaikkan taruhan di tangan ini */
  grit: number;
}

export class Qiuqiu implements Game {
  seq = 0;
  winner: string | null = null;
  phase: "bet" | "run" | "show" = "bet";
  players: Player[];
  handNo = 0;
  cur = 0;
  private dealer: number;
  private deck: Domino[] = [];
  private high = 0;
  private revealed = false;
  readonly clockMs = 30_000;

  constructor(
    ids: string[],
    first: number,
    private rng: Rng,
    stacks?: number[],
  ) {
    need(ids.length >= 2 && ids.length <= 6, "QiuQiu untuk 2-6 pemain");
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

  /** Taruhan wajib tiap tangan, naik dua kali lipat tiap 4 tangan */
  get ante() {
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
    return this.phase === "show" ? 7000 : 1200;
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
    this.deck = shuffle(deck28(), this.rng);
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
      if (!p.folded) p.cards = this.deck.splice(0, 3);
    }
    this.dealer = this.next(this.dealer, (p) => !p.folded);
    for (const p of this.live) {
      this.pay(p, this.ante);
      p.bet = 0;
    }
    this.high = 0;
    this.phase = "bet";
    this.cur = this.dealer;
    this.advance();
  }

  /** Cari pemain berikutnya yang masih harus bicara, atau lanjut ke batu berikutnya. */
  private advance(): GameEvent[] {
    this.seq++;
    if (this.live.length === 1) return this.finish();
    const i = this.next(
      this.cur,
      (p) => !p.folded && p.chips > 0 && (!p.acted || p.bet < this.high),
    );
    const canBet = this.live.filter((p) => p.chips > 0);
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
      return [say(`Tangan ke-${this.handNo}, pasang ${this.ante}`)];
    }
    if (this.live[0].cards.length === 4) return this.finish();
    for (const p of this.players) {
      p.bet = 0;
      p.acted = false;
      if (!p.folded) p.cards.push(...this.deck.splice(0, 1));
    }
    this.high = 0;
    this.phase = "bet";
    this.cur = this.dealer;
    return [say("Batu keempat"), ...this.advance()];
  }

  private finish(): GameEvent[] {
    const ev: GameEvent[] = [];
    const live = this.live;
    this.revealed = live.length > 1;
    const val = new Map(
      live.map((p) => [p, live.length > 1 ? qiuHand(p.cards).score : 0]),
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
      can.reduce((a, b) => (val.get(b)! > val.get(a)! ? b : a)).won += amount;
      from = top;
    }
    // Uang pemain yang tutup di atas taruhan tertinggi pemain aktif
    const extra = this.pot - this.players.reduce((n, p) => n + p.won, 0);
    if (extra) live.reduce((a, b) => (b.won > a.won ? b : a)).won += extra;
    for (const p of this.players) p.chips += p.won;
    for (const p of live)
      if (p.won > p.put || (p.won && live.length === 1))
        ev.push(
          say(
            `{p} ambil ${p.won}${this.revealed ? `, ${qiuHand(p.cards).name}` : ""}`,
            p.id,
          ),
        );
    if (!ev.length) ev.push(say("Pot dibagi"));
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
    // Sudah bicara dan lawan cuma all-in tanggung: boleh ikut, tidak boleh menaikkan lagi
    const raise =
      !p.acted &&
      max > this.high &&
      this.live.some((x) => x !== p && x.chips > 0);
    return { call, max, min: Math.min(max, this.high + this.ante), raise };
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    const p = this.players[this.cur],
      l = this.limits(p);
    let text: string;
    if (m?.t === "fold") {
      p.folded = true;
      text = "{p} tutup";
    } else if (m?.t === "call") {
      const n = this.pay(p, l.call);
      text = n ? `{p} ${p.chips ? "ikut" : "all-in"} ${n}` : "{p} cek";
    } else {
      need(
        m?.t === "raise" &&
          Number.isInteger(m.to) &&
          // Kelipatan 5 supaya chip selalu bisa ditukar pas; habis-habisan boleh berapa pun
          (m.to % 5 === 0 || m.to === l.min || m.to === l.max) &&
          l.raise &&
          m.to >= l.min &&
          m.to <= l.max,
        "Nilai taruhan tidak valid",
      );
      const first = this.high === 0;
      this.pay(p, m.to - p.bet);
      this.high = m.to;
      p.grit++;
      for (const x of this.players) if (x !== p) x.acted = false;
      text = p.chips
        ? `{p} ${first ? "pasang" : "naik ke"} ${m.to}`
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

  /** Peluang menang dari simulasi acak; hanya memakai batu sendiri. `read`: yang menaikkan dianggap punya tangan bagus */
  private odds(p: Player, sims: number, read: boolean) {
    const mine = new Set(p.cards.map((c) => c.id));
    const rest = deck28().filter((c) => !mine.has(c.id));
    const rivals = this.live.filter((x) => x !== p);
    let win = 0;
    for (let s = 0; s < sims; s++) {
      shuffle(rest, this.rng);
      let at = 4 - p.cards.length;
      const me = qiuHand([...p.cards, ...rest.slice(0, at)]).score;
      let beaten = false;
      for (const x of rivals) {
        let score = qiuHand(rest.slice(at, at + 4)).score;
        // Penaikkan taruhan jarang dilakukan dengan tangan lemah: coba ambil ulang
        if (read && x.grit && Math.floor(score / 1e4) < 7)
          score = Math.max(
            score,
            qiuHand(shuffle(rest.slice(at), this.rng).slice(0, 4)).score,
          );
        at = Math.min(at + 4, rest.length - 4);
        if (score > me) {
          beaten = true;
          break;
        }
      }
      if (!beaten) win++;
    }
    return win / sims;
  }

  bot(id: string, level: BotLevel = "sedang") {
    const p = this.players[this.cur],
      l = this.limits(p),
      pot = this.pot;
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
    const sharp = level === "sulit",
      eq = this.odds(p, sharp ? 300 : 120, sharp),
      fair = 1 / this.live.length,
      mood = this.rng(),
      price = l.call / (pot + l.call || 1),
      size = (share: number) =>
        clampTo(this.high + Math.round((pot * share) / 5) * 5, l.min, l.max);
    // Tangan terakhir: yang tertinggal tidak rugi apa-apa kalau bertaruh habis-habisan
    if (sharp && this.handNo === HANDS) {
      const top = Math.max(
        ...this.players.filter((x) => x !== p).map((x) => x.chips + x.bet),
      );
      if (p.chips + p.bet < top) {
        if (l.raise && eq > fair)
          return this.act(id, { t: "raise", to: l.max });
      } else if (l.call > p.chips * 0.25 && eq < 0.7)
        return this.act(id, { t: "fold" });
    }
    const strong = eq > Math.max(0.55, fair * 1.6);
    if (l.raise && (strong ? mood < 0.8 : mood < (sharp ? 0.05 : 0.08))) {
      const to =
        eq > 0.85 && mood < 0.3 ? l.max : size(sharp ? 0.4 + eq * 0.6 : 0.5);
      return this.act(id, { t: "raise", to });
    }
    const margin = sharp && l.call > p.chips * 0.4 ? 0.08 : 0.02;
    if (!l.call || eq > price + margin) return this.act(id, { t: "call" });
    return this.act(id, { t: "fold" });
  }

  chips() {
    return Object.fromEntries(this.players.map((p) => [p.id, p.chips]));
  }
  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return { cards: 0, called: false, score: `${p?.chips ?? 0} chip` };
  }
  view(id: string): Omit<QiuqiuView, "remainingMs" | "totalMs"> {
    const mine = this.turn === id && !!id;
    const l = mine ? this.limits(this.players[this.cur]) : null;
    return {
      kind: "qiuqiu",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      handNo: this.handNo,
      hands: HANDS,
      ante: this.ante,
      pot: this.pot,
      high: this.high,
      players: this.players.map((p, i) => {
        const show = p.id === id || (this.revealed && !p.folded);
        const hand = show && p.cards.length ? qiuHand(p.cards) : null;
        return {
          id: p.id,
          chips: p.chips,
          bet: p.bet,
          folded: p.folded,
          dealer: i === this.dealer,
          inHand: p.cards.length > 0,
          won: this.phase === "show" ? p.won : 0,
          count: p.cards.length,
          tiles: hand?.tiles ?? [],
          name: hand?.name ?? null,
        };
      }),
      call: l?.call ?? 0,
      raise: l?.raise ? { min: l.min, max: l.max } : null,
    };
  }
}

const clampTo = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(n, b));
