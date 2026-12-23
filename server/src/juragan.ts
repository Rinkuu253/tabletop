// Game papan properti, 24 petak, maksimal 20 putaran. Kekayaan terbesar menang.
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import {
  BAIL, BOARD, buildCost, JAIL, MAX_LEVEL, rentOf, ROUNDS, SALARY, SIZE, START_CASH, stationRent, TAX, THEMES, type Effect, type ThemeId,
} from "./juragan-data.js";
import type { GameEvent, JuraganView } from "./protocol.js";

interface Player { id: string; pos: number; cash: number; jailed: boolean; tries: number; out: boolean }
interface Own { p: number; level: number }

export class Juragan implements Game {
  seq = 0;
  winner: string | null = null;
  phase: JuraganView["phase"] = "roll";
  round = 1;
  dice: [number, number] | null = null;
  pot = 0;
  lagMs = 0;
  cur = 0;
  players: Player[];
  own: Record<number, Own> = {};
  private doubles = 0;
  private again = false;
  private deck: number[] = [];
  private lastCard: string | null = null;
  private ev: GameEvent[] = [];
  readonly clockMs = 25_000;

  constructor(ids: string[], readonly theme: ThemeId, first: number, private rng: Rng) {
    need(ids.length >= 2, "Minimal 2 pemain");
    this.players = ids.map((id) => ({ id, pos: 0, cash: START_CASH, jailed: false, tries: 0, out: false }));
    this.cur = this.first = first % ids.length;
  }
  private first: number;

  get turn() { return this.players[this.cur].id; }
  get actors() { return this.winner ? [] : [this.turn]; }
  private get T() { return THEMES[this.theme]; }
  private price(i: number) { const t = BOARD[i]; return "price" in t ? t.price : 0; }
  private group(i: number) {
    const t = BOARD[i];
    if (t.t === "prop") return BOARD.flatMap((x, j) => (x.t === "prop" && x.group === t.group ? [j] : []));
    return BOARD.flatMap((x, j) => (x.t === "station" ? [j] : []));
  }
  private full(i: number, p: number) { return this.group(i).every((j) => this.own[j]?.p === p); }
  rent(i: number): number {
    const o = this.own[i];
    if (!o) return 0;
    if (BOARD[i].t === "station") return stationRent(this.group(i).filter((j) => this.own[j]?.p === o.p).length);
    return rentOf(this.price(i), o.level, this.full(i, o.p));
  }
  worth(p: number) {
    return this.players[p].cash + Object.entries(this.own).reduce(
      (n, [i, o]) => (o.p === p ? n + this.price(+i) + o.level * buildCost(this.price(+i)) : n), 0);
  }
  private takeoverCost(i: number) { return this.price(i) * 2; }
  private buildable(p: number) {
    const cash = this.players[p].cash;
    return Object.entries(this.own).flatMap(([k, o]) => {
      const i = +k;
      return o.p === p && BOARD[i].t === "prop" && o.level < MAX_LEVEL && this.full(i, p) && cash >= buildCost(this.price(i)) ? [i] : [];
    });
  }

  // ---------- uang ----------

  /** Menarik uang; kalau kurang, aset dijual otomatis dari yang termurah. to null = kas. */
  private pay(p: number, n: number, to: number | null) {
    const me = this.players[p];
    while (me.cash < n) {
      const mine = Object.keys(this.own).map(Number).filter((i) => this.own[i].p === p);
      const built = mine.filter((i) => this.own[i].level).sort((a, b) => this.price(a) - this.price(b));
      if (built.length) {
        const i = built[0];
        this.own[i].level--;
        me.cash += buildCost(this.price(i)) / 2;
        this.ev.push(say(`{p} menjual bangunan di ${this.T.tiles[i]}`, me.id));
      } else if (mine.length) {
        const i = mine.sort((a, b) => this.price(a) - this.price(b))[0];
        delete this.own[i];
        me.cash += this.price(i) / 2;
        this.ev.push(say(`{p} menjual ${this.T.tiles[i]}`, me.id));
      } else break;
    }
    const paid = Math.min(me.cash, n);
    me.cash -= paid;
    if (to === null) this.pot += paid; else this.players[to].cash += paid;
    if (paid < n) {
      me.out = true;
      this.ev.push(say("{p} bangkrut", me.id));
    }
  }

  // ---------- gerak ----------

  private move(p: number, steps: number) {
    const me = this.players[p];
    const from = me.pos;
    me.pos = (from + steps + SIZE) % SIZE;
    this.ev.push({ t: "move", p: me.id, from, steps });
    this.lagMs += Math.abs(steps) * 130 + 500;
    if (steps > 0 && from + steps >= SIZE) {
      me.cash += SALARY;
      this.ev.push(say(`{p} lewat ${this.T.tiles[0]}, dapat ${SALARY}`, me.id));
    }
    this.land(p);
  }
  private toJail(p: number) {
    const me = this.players[p];
    this.ev.push({ t: "move", p: me.id, from: me.pos, steps: 0 }, say(`{p} masuk ${this.T.tiles[JAIL]}`, me.id));
    Object.assign(me, { pos: JAIL, jailed: true, tries: 0 });
    this.again = false;
    this.lagMs += 600;
  }

  private land(p: number) {
    const me = this.players[p], i = me.pos, tile = BOARD[i], name = this.T.tiles[i];
    switch (tile.t) {
      case "gotojail": return this.toJail(p);
      case "tax":
        this.ev.push(say(`{p} bayar ${name} ${TAX}`, me.id));
        return this.pay(p, TAX, null);
      case "free":
        if (this.pot) {
          this.ev.push(say(`{p} dapat uang kas ${this.pot}`, me.id));
          me.cash += this.pot;
          this.pot = 0;
        }
        return;
      case "card": {
        if (!this.deck.length) this.deck = shuffle(this.T.cards.map((_, k) => k), this.rng);
        const c = this.T.cards[this.deck.pop()!];
        this.lastCard = c.text;
        this.ev.push({ t: "card", p: me.id, text: c.text });
        this.lagMs += 1500;
        return this.effect(p, c.fx);
      }
      case "prop": case "station": {
        const o = this.own[i];
        if (!o) { if (me.cash >= tile.price) this.phase = "offer"; return; }
        if (o.p === p) return;
        const n = this.rent(i);
        this.ev.push(say(`{p} bayar sewa ${n} ke {q}`, me.id, this.players[o.p].id));
        this.pay(p, n, o.p);
        // Setelah bayar sewa, lahan yang belum dibangun boleh diambil alih
        if (!me.out && tile.t === "prop" && !o.level && this.own[i]?.p === o.p && me.cash >= this.takeoverCost(i)) this.phase = "offer";
      }
    }
  }

  private effect(p: number, fx: Effect) {
    const me = this.players[p];
    const sum = "money" in fx ? fx.money : "each" in fx ? fx.each : 0;
    if (sum) this.ev.push(say(`{p} ${sum > 0 ? "dapat" : "bayar"} ${Math.abs(sum)}${"each" in fx ? (sum > 0 ? " dari tiap pemain" : " ke tiap pemain") : ""}`, me.id));
    if ("money" in fx) { if (fx.money > 0) me.cash += fx.money; else this.pay(p, -fx.money, null); }
    else if ("each" in fx) {
      this.players.forEach((x, q) => {
        if (q === p || x.out || me.out) return;
        if (fx.each > 0) this.pay(q, fx.each, p); else this.pay(p, -fx.each, q);
      });
    }
    else if ("to" in fx) this.move(p, (fx.to - me.pos + SIZE) % SIZE || SIZE);
    else if ("back" in fx) this.move(p, -fx.back);
    else if ("jail" in fx) this.toJail(p);
    else {
      const n = Object.values(this.own).reduce((x, o) => x + (o.p === p ? 1 + o.level : 0), 0) * fx.repair;
      if (n) { this.ev.push(say(`{p} bayar ${n}`, me.id)); this.pay(p, n, null); }
    }
  }

  private roll() {
    const p = this.cur, me = this.players[p];
    const d = (): number => 1 + Math.floor(this.rng() * 6);
    this.dice = [d(), d()];
    this.lastCard = null;
    this.lagMs = 700;
    const [a, b] = this.dice, dbl = a === b;
    this.ev.push({ t: "roll", p: me.id, dice: this.dice });
    if (me.jailed) {
      this.again = false;
      if (dbl) { me.jailed = false; this.ev.push(say("{p} dapat angka kembar, bebas", me.id)); }
      else if (++me.tries >= 3) { me.jailed = false; this.ev.push(say(`{p} bayar ${BAIL} supaya bebas`, me.id)); this.pay(p, BAIL, null); }
      else { this.ev.push(say("{p} belum bebas", me.id)); return this.settle(); }
      if (me.out) return this.settle();
    } else {
      this.again = dbl;
      if (dbl && ++this.doubles >= 3) { this.toJail(p); return this.settle(); }
    }
    this.move(p, a + b);
    this.settle();
  }

  /** Setelah langkah selesai: bangkrut, tawaran, atau pindah giliran. */
  private settle() {
    this.seq++;
    for (const [i, o] of Object.entries(this.own)) if (this.players[o.p].out) delete this.own[+i];
    const alive = this.players.filter((x) => !x.out);
    if (alive.length === 1) return this.finish();
    const me = this.players[this.cur];
    if (me.out) this.phase = "roll";
    if (this.phase === "offer") return;
    if (this.again && !me.out && !me.jailed) { this.ev.push(say("{p} dapat angka kembar, jalan lagi", me.id)); return; }
    this.doubles = 0;
    this.again = false;
    do {
      this.cur = (this.cur + 1) % this.players.length;
      if (this.cur === this.first) this.round++;
    } while (this.players[this.cur].out);
    if (this.round > ROUNDS) this.finish();
  }
  private finish() {
    this.round = Math.min(this.round, ROUNDS);
    const best = this.players.map((x, i) => ({ x, w: x.out ? -1 : this.worth(i) })).reduce((a, b) => (b.w > a.w ? b : a)).x;
    this.winner = best.id;
    this.ev.push({ t: "win", p: best.id });
  }

  act(id: string, m: any): GameEvent[] {
    need(!this.winner, "Ronde sudah selesai");
    need(id === this.turn, "Belum giliran kamu");
    this.ev = [];
    const p = this.cur, me = this.players[p], i = me.pos;
    if (m?.t === "build") {
      need(this.phase === "roll" && Number.isInteger(m.tile) && this.buildable(p).includes(m.tile), "Belum bisa membangun di sini");
      this.lagMs = 0;
      me.cash -= buildCost(this.price(m.tile));
      const level = ++this.own[m.tile].level;
      this.ev.push(say(`{p}: ${this.T.levels[level - 1]} di ${this.T.tiles[m.tile]}`, me.id));
      return this.ev;
    }
    if (this.phase === "offer") {
      const o = this.own[i];
      need(m?.t === "buy" || m?.t === "skip", "Beli atau lewati dulu");
      this.lagMs = 0;
      this.phase = "roll";
      if (m.t === "buy") {
        const n = o ? this.takeoverCost(i) : this.price(i);
        me.cash -= n;
        if (o) this.players[o.p].cash += n;
        this.ev.push(o ? say(`{p} ambil alih ${this.T.tiles[i]} dari {q}`, me.id, this.players[o.p].id) : say(`{p} beli ${this.T.tiles[i]}`, me.id));
        this.own[i] = { p, level: 0 };
      }
      this.settle();
      return this.ev;
    }
    if (m?.t === "bail") {
      need(me.jailed && me.cash >= BAIL, "Tidak bisa bayar");
      me.jailed = false;
      this.pay(p, BAIL, null);
      this.ev.push(say(`{p} bayar ${BAIL} supaya bebas`, me.id));
      return this.ev;
    }
    need(m?.t === "roll", "Pesan tidak dikenal");
    this.roll();
    return this.ev;
  }

  timeout(id: string) { return this.act(id, { t: this.phase === "offer" ? "skip" : "roll" }); }

  bot(id: string) {
    const p = this.cur, me = this.players[p], i = me.pos;
    if (this.phase === "offer") {
      const o = this.own[i];
      const completes = this.group(i).every((j) => j === i || this.own[j]?.p === p);
      const n = o ? this.takeoverCost(i) : this.price(i);
      const ok = me.cash - n >= (completes ? 60 : 150) && (!o || completes);
      return this.act(id, { t: ok ? "buy" : "skip" });
    }
    const b = this.buildable(p).filter((x) => me.cash - buildCost(this.price(x)) >= 250).sort((x, y) => this.price(y) - this.price(x));
    if (b.length) return this.act(id, { t: "build", tile: b[0] });
    if (me.jailed && this.round < 12 && me.cash > 400) return this.act(id, { t: "bail" });
    return this.act(id, { t: "roll" });
  }

  seat(id: string) {
    const p = this.players.findIndex((x) => x.id === id);
    return { cards: 0, called: false, score: p < 0 ? "" : this.players[p].out ? "bangkrut" : `${this.worth(p)} ${this.T.unit}` };
  }
  view(id: string) {
    const mine = id === this.turn && !this.winner;
    const i = this.players[this.cur].pos, o = this.own[i];
    return {
      kind: "juragan" as const, turn: this.turn, winner: this.winner, theme: this.theme, phase: this.phase,
      round: this.round, rounds: ROUNDS, dice: this.dice, pot: this.pot, card: this.lastCard,
      players: this.players.map((x, k) => ({ id: x.id, pos: x.pos, cash: x.cash, worth: x.out ? 0 : this.worth(k), jailed: x.jailed, out: x.out })),
      own: Object.entries(this.own).map(([k, v]) => ({ tile: +k, p: this.players[v.p].id, level: v.level, rent: this.rent(+k) })),
      offer: this.phase === "offer" ? { tile: i, price: o ? this.takeoverCost(i) : this.price(i), from: o ? this.players[o.p].id : null } : null,
      buildable: mine && this.phase === "roll" ? this.buildable(this.cur) : [],
      canRoll: mine && this.phase === "roll", canBail: mine && this.phase === "roll" && this.players[this.cur].jailed && this.players[this.cur].cash >= BAIL,
    };
  }
}
