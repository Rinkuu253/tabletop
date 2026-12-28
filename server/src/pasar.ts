// Juragan Pasar: kumpulkan barang sejenis sampai lapaknya lengkap, tagih lawan, dan jaga lapakmu dari yang usil.
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { BotLevel } from "./bots.js";
import { pickAny, ponder, slips } from "./ponder.js";
import {
  DEAL,
  GOODS,
  goalOfPasar,
  HAND_MAX,
  isFull,
  IURAN,
  needOf,
  PASAR,
  PASAR_KINDS,
  payment,
  PLAYS,
  rentOf,
  UTANG,
  worth,
  type GoodsId,
  type PasarAct,
  type PasarCard,
  type Stall,
} from "./pasar-cards.js";
import type { GameEvent, PasarAsk, PasarView } from "./protocol.js";

interface Player {
  id: string;
  hand: PasarCard[];
  cash: PasarCard[];
  stalls: Stall[];
  /** Uang dan barang yang pernah diterima dari lawan */ got: number;
  sets: number;
}
const CLOCK = { turn: 45_000, ask: 25_000, discard: 20_000 };
/** Kartunya bisa saja macet di laci semua orang; setelah ini yang paling maju menang */
const MAX_ROUNDS = 60;

export class Pasar implements Game {
  seq = 0;
  winner: string | null = null;
  phase: PasarView["phase"] = "turn";
  cur: number;
  plays = PLAYS;
  round = 1;
  lagMs = 0;
  players: Player[];
  deck: PasarCard[];
  pile: PasarCard[] = [];
  boost = 1;
  asks: PasarAsk[] = [];
  private turns = 0;
  readonly goal: number;

  constructor(
    ids: string[],
    mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 5, "Juragan Pasar untuk 2-5 pemain");
    this.goal = goalOfPasar(mode);
    this.deck = shuffle(
      PASAR_KINDS.flatMap((k) => Array<string>(PASAR[k].n).fill(k)),
      rng,
    ).map((kind, i) => ({ id: `k${i}`, kind }));
    this.players = ids.map((id) => ({
      id,
      hand: this.deck.splice(0, DEAL),
      cash: [],
      stalls: [],
      got: 0,
      sets: 0,
    }));
    this.cur = first % ids.length;
    this.draw(this.me, 2);
  }
  private get me() {
    return this.players[this.cur];
  }
  private of(id: unknown) {
    const p = this.players.find((x) => x.id === id);
    need(p, "Pilih salah satu lawan");
    return p;
  }
  get actors() {
    if (this.winner) return [];
    if (this.phase !== "ask") return [this.me.id];
    return [...new Set(this.asks.map((a) => (a.refused ? a.p : a.q)))];
  }
  get turn() {
    return this.winner
      ? ""
      : this.phase === "ask"
        ? this.asks[0].refused
          ? this.asks[0].p
          : this.asks[0].q
        : this.me.id;
  }
  get clockMs() {
    return CLOCK[this.phase];
  }

  private draw(p: Player, n: number) {
    for (let i = 0; i < n; i++) {
      if (!this.deck.length) {
        this.deck = shuffle(this.pile, this.rng);
        this.pile = [];
      }
      const c = this.deck.shift();
      if (c) p.hand.push(c);
    }
  }
  private take(p: Player, id: unknown) {
    const c = p.hand.find((x) => x.id === id);
    need(c, "Kartu itu tidak ada di tanganmu");
    return c;
  }
  private done(p: Player) {
    return p.stalls.filter(isFull).length;
  }
  private stall(p: Player, g: GoodsId) {
    let s = p.stalls.find((x) => x.g === g);
    if (!s) p.stalls.push((s = { g, cards: [], lock: false }));
    return s;
  }
  private room(p: Player, g: GoodsId) {
    return (p.stalls.find((s) => s.g === g)?.cards.length ?? 0) < needOf(g);
  }
  /** Lapak terbaik untuk barang ini; null kalau semuanya sudah penuh */
  private spot(p: Player, kind: string): GoodsId | null {
    const has = (g: GoodsId) =>
      p.stalls.find((s) => s.g === g)?.cards.length ?? 0;
    const fit = PASAR[kind].goods.filter((g) => this.room(p, g));
    const v = (g: GoodsId) =>
      (has(g) ? 10 : 0) - (needOf(g) - has(g)) * 3 + GOODS[g].v * 0.1;
    return fit.length ? fit.reduce((a, b) => (v(b) > v(a) ? b : a)) : null;
  }
  /** Mengeluarkan barang dari lapak; gemboknya lepas kalau lapaknya jadi tidak lengkap */
  private pull(p: Player, id: string): PasarCard {
    const s = p.stalls.find((x) => x.cards.some((c) => c.id === id))!,
      c = s.cards.find((x) => x.id === id)!;
    s.cards = s.cards.filter((x) => x !== c);
    if (s.lock && !isFull(s)) s.lock = false;
    p.stalls = p.stalls.filter((x) => x.cards.length);
    return c;
  }
  /** Barang dari lawan: masuk lapak kalau muat, kalau tidak jadi simpanan di laci */
  private gain(p: Player, c: PasarCard, to: GoodsId | null = null) {
    const g =
      to && PASAR[c.kind].goods.includes(to) && this.room(p, to)
        ? to
        : PASAR[c.kind].goods.length
          ? this.spot(p, c.kind)
          : null;
    if (g) this.stall(p, g).cards.push(c);
    else p.cash.push(c);
  }

  // ---------- langkah ----------

  private go(phase: PasarView["phase"], lag = 0) {
    this.phase = phase;
    this.lagMs = lag;
    this.seq++;
  }
  private check(ev: GameEvent[]): GameEvent[] {
    for (const p of this.players) {
      const n = this.done(p);
      if (n > p.sets)
        ev.push(say(`{p} melengkapi lapak, ${n} dari ${this.goal}`, p.id));
      p.sets = n;
    }
    // Menang hanya di giliran sendiri
    if (!this.winner && this.phase !== "ask" && this.done(this.me) >= this.goal)
      this.win(this.me, ev);
    return ev;
  }
  private win(p: Player, ev: GameEvent[]) {
    this.winner = p.id;
    this.seq++;
    ev.push({ t: "win", p: p.id });
  }
  private spend(p: Player, c: PasarCard) {
    p.hand = p.hand.filter((x) => x !== c);
    this.plays--;
  }

  act(id: string, m: any): GameEvent[] {
    const p = this.players.find((x) => x.id === id);
    need(p, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Rondenya sudah selesai");
    need(
      this.actors.includes(id),
      this.phase === "ask"
        ? "Tunggu yang lain menjawab dulu"
        : "Belum giliran kamu",
    );
    if (this.phase === "ask") return this.answer(p, m);
    if (this.phase === "discard") {
      const over = p.hand.length - HAND_MAX;
      need(
        m?.t === "discard" &&
          Array.isArray(m.ids) &&
          new Set(m.ids).size === over &&
          m.ids.length === over,
        `Pilih ${over} kartu untuk dibuang`,
      );
      const out = m.ids.map((x: unknown) => this.take(p, x));
      p.hand = p.hand.filter((c) => !out.includes(c));
      this.pile.push(...out);
      return [say(`{p} membuang ${over} kartu`, id), ...this.next()];
    }
    if (m?.t === "end") {
      if (p.hand.length > HAND_MAX) {
        this.go("discard");
        return [];
      }
      return this.next();
    }
    if (m?.t === "move") return this.move(p, m);
    need(this.plays > 0, "Jatah mainmu habis. Akhiri giliran.");
    const c = this.take(p, m?.id),
      k = PASAR[c.kind];
    if (m.t === "bank") {
      need(
        k.type === "uang" || k.type === "aksi",
        "Barang tidak bisa masuk laci",
      );
      this.spend(p, c);
      p.cash.push(c);
      this.go("turn");
      return [
        { t: "pasar", do: "bank", p: id, q: "", kinds: [c.kind] },
        say(`{p} menyimpan ${k.v} ribu`, id),
      ];
    }
    if (m.t === "put") {
      need(k.goods.length, "Itu bukan barang dagangan");
      const g =
        m.to === undefined
          ? this.spot(p, c.kind)
          : k.goods.find((x) => x === m.to);
      need(g, "Barang itu tidak cocok di lapak itu");
      need(this.room(p, g), "Lapak itu sudah lengkap");
      this.spend(p, c);
      this.stall(p, g).cards.push(c);
      this.go("turn");
      return this.check([
        { t: "pasar", do: "put", p: id, q: "", kinds: [c.kind] },
        say(`{p} menggelar ${GOODS[g].name}`, id),
      ]);
    }
    need(m.t === "use" && k.act, "Pesan tidak dikenal");
    return this.use(p, c, k.act, m);
  }
  /** Barang titipan boleh pindah lapak tanpa memakan jatah main */
  private move(p: Player, m: any): GameEvent[] {
    const from = p.stalls.find((s) => s.cards.some((c) => c.id === m.id)),
      c = from?.cards.find((x) => x.id === m.id);
    need(
      c && PASAR[c.kind].type === "titip",
      "Cuma barang titipan yang bisa dipindah",
    );
    const g = PASAR[c.kind].goods.find((x) => x === m.to);
    need(g && g !== from!.g, "Barang itu tidak cocok di lapak itu");
    need(this.room(p, g), "Lapak itu sudah lengkap");
    this.pull(p, c.id);
    this.stall(p, g).cards.push(c);
    p.sets = Math.min(p.sets, this.done(p));
    this.go("turn");
    return this.check([say(`{p} memindah titipan ke ${GOODS[g].name}`, p.id)]);
  }
  private use(p: Player, c: PasarCard, act: PasarAct, m: any): GameEvent[] {
    const foe = () => {
      const q = this.of(m.q);
      need(q !== p, "Pilih salah satu lawan");
      return q;
    };
    const mine = () => {
      const s = p.stalls.find((x) => x.g === m.g);
      need(s, "Pilih salah satu lapakmu");
      return s;
    };
    const loose = (q: Player, id: unknown, whose: string) => {
      const s = q.stalls.find((x) => x.cards.some((y) => y.id === id));
      need(s, `Pilih satu barang ${whose}`);
      need(!isFull(s), "Lapak yang sudah lengkap tidak bisa disentuh");
      return s.cards.find((y) => y.id === id)!;
    };
    const foes = this.players.filter((x) => x !== p);
    const name = PASAR[c.kind].name;
    let text = `{p} pakai ${name}`,
      q = "";
    const bill = (who: Player[], n: number): PasarAsk[] =>
      who.map((x) => ({
        p: p.id,
        q: x.id,
        act,
        n,
        card: null,
        give: null,
        g: null,
        refused: false,
        chain: 0,
      }));
    let asks: PasarAsk[] = [];
    switch (act) {
      case "tagih": {
        const s = mine(),
          f = foe(),
          n = rentOf(s.g, s.cards.length, s.lock) * this.boost;
        asks = bill([f], n);
        q = f.id;
        text = `{p} menagih {q} ${n} ribu`;
        this.boost = 1;
        break;
      }
      case "keliling": {
        const s = mine(),
          n = rentOf(s.g, s.cards.length, s.lock) * this.boost;
        asks = bill(foes, n);
        text = `{p} tagih keliling, semua bayar ${n} ribu`;
        this.boost = 1;
        break;
      }
      case "ramai":
        need(this.plays > 1, "Sisakan jatah main untuk menagih");
        need(p.stalls.length, "Kamu belum punya lapak untuk menagih");
        this.boost *= 2;
        text = "{p} bikin pasar ramai, tagihan berikutnya dobel";
        break;
      case "iuran":
        asks = bill(foes, IURAN);
        text = `{p} menarik iuran, semua bayar ${IURAN} ribu`;
        break;
      case "utang": {
        const f = foe();
        asks = bill([f], UTANG);
        q = f.id;
        text = `{p} mengungkit utang lama {q}, ${UTANG} ribu`;
        break;
      }
      case "comot": {
        const f = foe(),
          x = loose(f, m.card, "lawan");
        asks = [{ ...bill([f], 0)[0], card: x.id }];
        q = f.id;
        text = "{p} mau comot barang {q}";
        break;
      }
      case "tukar": {
        const f = foe(),
          x = loose(f, m.card, "lawan"),
          y = loose(p, m.give, "milikmu");
        asks = [{ ...bill([f], 0)[0], card: x.id, give: y.id }];
        q = f.id;
        text = "{p} mau tukar guling dengan {q}";
        break;
      }
      case "borong": {
        const f = foe(),
          s = f.stalls.find((x) => x.g === m.g);
        need(s && isFull(s), "Pilih lapak lawan yang sudah lengkap");
        need(!s.lock, "Lapak itu digembok");
        asks = [{ ...bill([f], 0)[0], g: s.g }];
        q = f.id;
        text = `{p} mau memborong ${GOODS[s.g].name} {q}`;
        break;
      }
      case "kulakan":
        break;
      case "gembok": {
        const s = mine();
        need(isFull(s), "Lapaknya belum lengkap");
        need(!s.lock, "Lapak itu sudah digembok");
        s.lock = true;
        text = `{p} menggembok lapak ${GOODS[s.g].name}`;
        break;
      }
      default:
        need(false, "Ogah dipakai saat kamu ditagih");
    }
    this.spend(p, c);
    this.pile.push(c);
    if (act === "kulakan") {
      this.draw(p, 2);
      text = "{p} kulakan, ambil 2 kartu";
    }
    const ev: GameEvent[] = [
      { t: "pasar", do: "use", p: p.id, q, kinds: [c.kind] },
      say(text, p.id, q),
    ];
    this.asks = asks;
    // Yang tidak punya apa-apa tidak perlu ditunggu
    for (const a of [...asks])
      if (a.n && !worth(this.goodsOf(this.of(a.q)))) {
        this.asks = this.asks.filter((x) => x !== a);
        ev.push(say("{p} tidak punya apa-apa untuk dibayar", a.q));
      }
    this.go(this.asks.length ? "ask" : "turn", this.asks.length ? 900 : 300);
    return ev;
  }
  private goodsOf(p: Player) {
    return [...p.cash, ...p.stalls.flatMap((s) => s.cards)];
  }

  /** Yang ditagih membayar, menyerah, atau menolak; penagih boleh menolak penolakannya */
  private answer(p: Player, m: any): GameEvent[] {
    const a = this.asks.find(
      (x) =>
        (x.refused ? x.p : x.q) === p.id && (m?.q === undefined || x.q === m.q),
    );
    need(a, "Tidak ada yang perlu kamu jawab");
    if (m?.t === "ogah") {
      const c = p.hand.find((x) => x.kind === "ogah");
      need(c, "Kamu tidak punya kartu Ogah");
      p.hand = p.hand.filter((x) => x !== c);
      this.pile.push(c);
      a.refused = !a.refused;
      a.chain++;
      this.go("ask", 700);
      const other = p.id === a.p ? a.q : a.p;
      return [
        { t: "pasar", do: "ogah", p: p.id, q: other, kinds: ["ogah"] },
        say("{p} bilang OGAH ke {q}", p.id, other),
      ];
    }
    const ev: GameEvent[] = [];
    if (a.refused) {
      need(m?.t === "ok", "Terima, atau balas dengan Ogah");
      ev.push(say("{q} lolos", a.p, a.q));
    } else {
      const by = this.of(a.p);
      if (a.n) {
        need(
          m?.t === "pay" && Array.isArray(m.ids),
          "Pilih yang mau kamu bayarkan",
        );
        const own = this.goodsOf(p),
          pick = own.filter((c) => m.ids.includes(c.id)),
          total = worth(own);
        need(
          pick.length === m.ids.length && new Set(m.ids).size === pick.length,
          "Itu bukan milikmu",
        );
        need(
          pick.every((c) => PASAR[c.kind].v > 0),
          "Serba Ada tidak laku untuk membayar",
        );
        need(
          worth(pick) >= Math.min(a.n, total),
          `Masih kurang ${Math.min(a.n, total) - worth(pick)} ribu`,
        );
        for (const c of pick) {
          if (p.cash.includes(c)) {
            p.cash = p.cash.filter((x) => x !== c);
            by.cash.push(c);
          } else this.gain(by, this.pull(p, c.id));
        }
        by.got += worth(pick);
        ev.push(
          {
            t: "pasar",
            do: "pay",
            p: p.id,
            q: by.id,
            kinds: pick.map((c) => c.kind),
          },
          say(`{p} bayar ${worth(pick)} ribu ke {q}`, p.id, by.id),
        );
      } else {
        need(m?.t === "ok", "Relakan, atau tolak dengan Ogah");
        if (a.g) {
          const s = p.stalls.find((x) => x.g === a.g)!,
            kinds = s.cards.map((c) => c.kind);
          p.stalls = p.stalls.filter((x) => x !== s);
          for (const c of s.cards) this.gain(by, c, s.g);
          by.got += worth(s.cards);
          ev.push(
            { t: "pasar", do: "pay", p: p.id, q: by.id, kinds },
            say(`{p} memborong lapak ${GOODS[s.g].name} {q}`, by.id, p.id),
          );
        } else {
          const x = this.pull(p, a.card!),
            y = a.give && this.pull(by, a.give);
          this.gain(by, x);
          by.got += PASAR[x.kind].v;
          ev.push({
            t: "pasar",
            do: "pay",
            p: p.id,
            q: by.id,
            kinds: [x.kind],
          });
          if (y) {
            this.gain(p, y);
            ev.push(
              { t: "pasar", do: "pay", p: by.id, q: p.id, kinds: [y.kind] },
              say(
                `{p} menukar ${PASAR[y.kind].name} dengan ${PASAR[x.kind].name} {q}`,
                by.id,
                p.id,
              ),
            );
          } else
            ev.push(say(`{p} mencomot ${PASAR[x.kind].name} {q}`, by.id, p.id));
        }
      }
    }
    this.asks = this.asks.filter((x) => x !== a);
    // Yang lain masih memilih: waktunya tidak diulang
    if (!this.asks.length) this.go("turn", 700);
    return this.check(ev);
  }

  private next(): GameEvent[] {
    this.plays = PLAYS;
    this.boost = 1;
    this.cur = (this.cur + 1) % this.players.length;
    if (++this.turns % this.players.length === 0) this.round++;
    const p = this.me,
      n = p.hand.length ? 2 : 5,
      had = p.hand.length;
    this.draw(p, n);
    const ev: GameEvent[] = [
      { t: "pasar", do: "draw", p: p.id, q: "", kinds: [] },
      say(`{p} ambil ${p.hand.length - had} kartu`, p.id),
    ];
    this.go("turn", 500);
    if (this.round > MAX_ROUNDS) {
      const v = (x: Player) => this.done(x) * 1000 + worth(this.goodsOf(x));
      ev.push(
        say(
          "Terlalu lama, pasar tutup. {p} yang paling maju",
          this.players.reduce((a, b) => (v(b) > v(a) ? b : a)).id,
        ),
      );
      this.win(
        this.players.reduce((a, b) => (v(b) > v(a) ? b : a)),
        ev,
      );
      return ev;
    }
    return this.check(ev);
  }

  // ---------- otomatis ----------

  /** Makin besar makin sayang dilepas */
  private keep(p: Player, c: PasarCard) {
    const k = PASAR[c.kind];
    if (k.act)
      return {
        ogah: 9,
        borong: 9,
        comot: 7,
        tukar: 5,
        keliling: 6,
        tagih: 5,
        utang: 5,
        iuran: 4,
        gembok: this.done(p) ? 6 : 3,
        ramai: 2,
        kulakan: 4,
      }[k.act];
    if (k.type === "uang") return 1 + k.v * 0.5;
    return this.spot(p, c.kind) ? 6 + k.goods.length : 0;
  }
  private dump(p: Player) {
    return [...p.hand]
      .sort((a, b) => this.keep(p, a) - this.keep(p, b))
      .slice(0, p.hand.length - HAND_MAX)
      .map((c) => c.id);
  }
  private settle(p: Player): GameEvent[] {
    const a = this.asks.find((x) => (x.refused ? x.p : x.q) === p.id)!;
    return this.answer(
      p,
      a.n && !a.refused
        ? { t: "pay", q: a.q, ids: payment(p.cash, p.stalls, a.n) }
        : { t: "ok", q: a.q },
    );
  }
  timeout(id: string): GameEvent[] {
    const p = this.players.find((x) => x.id === id)!;
    if (this.phase === "ask") return this.settle(p);
    if (this.phase === "discard" || p.hand.length > HAND_MAX) {
      this.phase = "discard";
      return this.act(id, { t: "discard", ids: this.dump(p) });
    }
    return this.act(id, { t: "end" });
  }
  blur(id: string, rng: Rng) {
    const foes = this.players.filter((p) => p.id !== id),
      pool = shuffle([...this.deck, ...foes.flatMap((p) => p.hand)], rng);
    for (const p of foes) p.hand = pool.splice(0, p.hand.length);
    this.deck = pool;
  }
  /** Kekuatan satu pemain: lapak yang jadi, yang hampir jadi, uang, dan kartu di tangan */
  private power(p: Player) {
    return (
      p.stalls.reduce(
        (n, s) =>
          n +
          (isFull(s)
            ? 14 + (s.lock ? 2 : 0)
            : 7 * (s.cards.length / needOf(s.g)) ** 1.5),
        1,
      ) +
      worth(p.cash) * 0.35 +
      Math.min(HAND_MAX, p.hand.length) * 0.8
    );
  }
  private share(id: string) {
    const v = this.players.map((p) => this.power(p) ** 2),
      i = this.players.findIndex((p) => p.id === id);
    return this.winner
      ? Number(this.winner === id)
      : v[i] / v.reduce((a, b) => a + b, 0);
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    const p = this.players.find((x) => x.id === id)!;
    const think = (moves: Record<string, unknown>[]) =>
      this.act(
        id,
        ponder<Pasar, Record<string, unknown>>(this, id, moves, this.rng, {
          steps: 2500,
          depth: 30,
          habit: true,
          score: (g) => g.share(id),
        }),
      );
    if (this.phase === "ask") {
      const a = this.asks.find((x) => (x.refused ? x.p : x.q) === id)!;
      if (level === "sulit" && p.hand.some((c) => c.kind === "ogah"))
        return think([
          a.n && !a.refused
            ? { t: "pay", q: a.q, ids: payment(p.cash, p.stalls, a.n) }
            : { t: "ok", q: a.q },
          { t: "ogah", q: a.q },
        ]);
      if (slips(level, this.rng, 0.6)) return this.settle(p);
      const hurt = a.refused
        ? a.g
          ? 9
          : a.card
            ? 4
            : a.n
        : a.g
          ? 10
          : a.card
            ? 5
            : a.n - (worth(p.cash) >= a.n ? 2 : 0);
      if (
        p.hand.some((c) => c.kind === "ogah") &&
        hurt >= 4 &&
        this.rng() < 0.85
      )
        return this.answer(p, { t: "ogah", q: a.q });
      return this.settle(p);
    }
    if (this.phase === "discard") return this.timeout(id);
    const all = this.plan(p);
    if (slips(level, this.rng, 0.2)) return this.act(id, { t: "end" });
    if (slips(level, this.rng, 0.6) && all.length)
      return this.act(id, pickAny(all, this.rng));
    if (level === "sulit") return think([...all.slice(0, 5), { t: "end" }]);
    return this.act(id, all[0] ?? { t: "end" });
  }
  /** Langkah yang masuk akal, dari yang nilainya paling tinggi */
  private plan(p: Player): Record<string, unknown>[] {
    if (this.plays <= 0) return [];
    const foes = this.players.filter((x) => x !== p),
      has = (g: GoodsId, x = p) =>
        x.stalls.find((s) => s.g === g)?.cards.length ?? 0;
    const rich = foes.reduce((a, b) =>
      this.done(b) * 6 + worth(b.cash) > this.done(a) * 6 + worth(a.cash)
        ? b
        : a,
    );
    // Nilai menambah satu barang g ke lapakmu
    const add = (g: GoodsId | null) =>
      g
        ? has(g) + 1 >= needOf(g)
          ? 60
          : 14 + 10 * ((has(g) + 1) / needOf(g))
        : 0;
    const top = p.stalls.reduce<Stall | null>(
      (a, s) =>
        !a ||
        rentOf(s.g, s.cards.length, s.lock) >
          rentOf(a.g, a.cards.length, a.lock)
          ? s
          : a,
      null,
    );
    const bill = top
      ? rentOf(top.g, top.cards.length, top.lock) * this.boost
      : 0;
    const loose = foes.flatMap((f) =>
      f.stalls
        .filter((s) => !isFull(s))
        .flatMap((s) =>
          s.cards.map((c) => ({ f, c, g: this.spot(p, c.kind) })),
        ),
    );
    const loot = loose.reduce<(typeof loose)[number] | null>(
      (a, x) => (add(x.g) > add(a?.g ?? null) ? x : a),
      null,
    );
    const all: { v: number; m: Record<string, unknown> }[] = [];
    const offer = (v: number, m: Record<string, unknown>) => {
      if (v > 0) all.push({ v: v + this.rng() * 3, m });
    };
    for (const c of p.hand) {
      const k = PASAR[c.kind],
        id = c.id;
      if (k.type === "uang")
        offer(8 + k.v * (worth(p.cash) < 6 ? 2 : 0.6), { t: "bank", id });
      else if (k.goods.length) {
        const g = this.spot(p, c.kind);
        if (g)
          offer(
            add(g) - (k.type === "titip" && has(g) + 1 < needOf(g) ? 4 : 0),
            { t: "put", id, to: g },
          );
      } else
        switch (k.act!) {
          case "kulakan":
            offer(this.plays > 1 ? 34 : 12, { t: "use", id });
            break;
          case "borong": {
            const t = foes.flatMap((f) =>
              f.stalls
                .filter((s) => isFull(s) && !s.lock && !has(s.g))
                .map((s) => ({ f, s })),
            )[0];
            if (t) offer(80, { t: "use", id, q: t.f.id, g: t.s.g });
            break;
          }
          case "comot":
            if (loot)
              offer(add(loot.g) + 6, {
                t: "use",
                id,
                q: loot.f.id,
                card: loot.c.id,
              });
            break;
          case "tukar": {
            const spare = p.stalls
              .filter((s) => !isFull(s) && s.g !== loot?.g)
              .sort(
                (a, b) =>
                  a.cards.length / needOf(a.g) - b.cards.length / needOf(b.g),
              )[0];
            if (loot && spare && add(loot.g) > 40)
              offer(50, {
                t: "use",
                id,
                q: loot.f.id,
                card: loot.c.id,
                give: spare.cards[0].id,
              });
            break;
          }
          case "tagih":
            if (top && bill > 1)
              offer(10 + bill * 3, { t: "use", id, g: top.g, q: rich.id });
            break;
          case "keliling":
            if (top && bill > 1)
              offer(10 + bill * 2 * Math.min(3, foes.length), {
                t: "use",
                id,
                g: top.g,
              });
            break;
          case "ramai":
            if (
              top &&
              bill > 2 &&
              this.plays > 1 &&
              p.hand.some((x) => x.kind === "tagih" || x.kind === "keliling")
            )
              offer(48, { t: "use", id });
            break;
          case "iuran":
            offer(12 + 5 * foes.length, { t: "use", id });
            break;
          case "utang":
            if (worth(this.goodsOf(rich)) > 1)
              offer(27, { t: "use", id, q: rich.id });
            break;
          case "gembok": {
            const s = p.stalls.find((x) => isFull(x) && !x.lock);
            if (s) offer(30, { t: "use", id, g: s.g });
            break;
          }
        }
    }
    // Tangan kepenuhan: lebih baik jadi uang daripada dibuang
    if (!all.length && p.hand.length > HAND_MAX) {
      const c = [...p.hand]
        .filter((x) => PASAR[x.kind].act)
        .sort((a, b) => this.keep(p, a) - this.keep(p, b))[0];
      if (c) return [{ t: "bank", id: c.id }];
    }
    return all.sort((a, b) => b.v - a.v).map((x) => x.m);
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: p?.hand.length ?? 0,
      called: false,
      score: `${p ? this.done(p) : 0} lapak lengkap`,
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.players.find((x) => x.id === id)!,
      best = this.players.reduce((a, b) => (b.got > a.got ? b : a));
    return {
      rows: [
        {
          label: "Barang di lapak",
          v: ids.map((id) =>
            of(id).stalls.reduce((a, s) => a + s.cards.length, 0),
          ),
        },
        {
          label: "Uang di laci",
          v: ids.map((id) => worth(of(id).cash)),
          unit: " ribu",
        },
        {
          label: "Didapat dari lawan",
          v: ids.map((id) => of(id).got),
          unit: " ribu",
        },
      ],
      facts: [
        { label: "Lamanya", text: `${this.round} putaran`, p: "", q: "" },
        ...(best.got
          ? [
              {
                label: "Paling jago nagih",
                text: `{p}, ${best.got} ribu`,
                p: best.id,
                q: "",
              },
            ]
          : []),
      ],
    };
  }
  view(id: string): Omit<PasarView, "remainingMs" | "totalMs"> {
    const p = this.players.find((x) => x.id === id),
      order = (c: PasarCard) => PASAR_KINDS.indexOf(c.kind);
    const mine = this.asks.find((a) => (a.refused ? a.p : a.q) === id) ?? null;
    return {
      kind: "pasar",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      goal: this.goal,
      round: this.round,
      cur: this.me.id,
      plays: this.plays,
      boost: this.boost,
      deck: this.deck.length,
      top: this.pile.at(-1)?.kind ?? null,
      hand: p ? [...p.hand].sort((a, b) => order(a) - order(b)) : [],
      players: this.players.map((x) => ({
        id: x.id,
        cash: x.cash,
        stalls: x.stalls,
      })),
      asks: this.asks,
      mine,
      auto:
        mine && mine.n && !mine.refused && p
          ? payment(p.cash, p.stalls, mine.n)
          : [],
      waiting: this.actors,
    };
  }
}
