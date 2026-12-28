// Empat Satu: empat kartu di tangan, ambil satu buang satu, kumpulkan satu lambang sampai mendekati 41.
import { deck52 } from "./capsa.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { EmpatSatuView, GameEvent, PCard, RecapView } from "./protocol.js";
import type { BotLevel } from "./bots.js";
import { pickAny, ponder, slips } from "./ponder.js";
import { rank, tally, worth } from "./empatsatu-rules.js";

interface Player {
  id: string;
  hand: PCard[];
  pile: PCard[];
  score: number;
  wins: number;
  closes: number;
  takes: number;
  best: number;
  /** Lambang yang pernah dia pungut di ronde ini */ wants: number[];
}

/** Nilai angan-angan sebuah tangan: yang sudah terkumpul, ditambah harapan untuk kartu yang masih kurang */
function hope(hand: PCard[]) {
  let best = -Infinity;
  for (let s = 0; s < 4; s++) {
    let own = 0,
      off = 0,
      n = 0;
    for (const c of hand)
      if (c.suit === s) {
        own += worth(c);
        n++;
      } else off += worth(c);
    if (n) best = Math.max(best, own - off * 0.4 + (4 - n) * 3.5);
  }
  return best;
}

export class EmpatSatu implements Game {
  seq = 0;
  winner: string | null = null;
  phase: EmpatSatuView["phase"] = "draw";
  round = 1;
  players: Player[];
  deck: PCard[] = [];
  cur: number;
  result: EmpatSatuView["result"] = null;
  history: EmpatSatuView["history"] = [];
  private fresh: string | null = null;
  private taken: string | null = null;
  /** Banyaknya giliran yang sudah lewat di ronde ini */
  private turns = 0;
  /** Hanya di salinan yang dibayangkan bot: menaksir isi tumpukan dari beberapa kartu saja, supaya cepat */
  private rough = false;
  readonly clockMs = 30_000;
  readonly pauseMs = 10_000;

  constructor(
    ids: string[],
    private rounds: number,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 4, "Empat Satu untuk 2-4 pemain");
    this.players = ids.map((id) => ({
      id,
      hand: [],
      pile: [],
      score: 0,
      wins: 0,
      closes: 0,
      takes: 0,
      best: -99,
      wants: [],
    }));
    this.cur = first % ids.length;
    this.deal();
  }
  private deal() {
    this.deck = shuffle(deck52(), this.rng);
    for (const p of this.players)
      Object.assign(p, { hand: this.deck.splice(0, 4), pile: [], wants: [] });
    this.phase = "draw";
    this.result = this.fresh = this.taken = null;
    this.turns = 0;
  }
  get turn() {
    return this.winner || this.phase === "show"
      ? ""
      : this.players[this.cur].id;
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }
  private get before() {
    return this.players[
      (this.cur + this.players.length - 1) % this.players.length
    ];
  }
  private get offer() {
    return this.before.pile.at(-1) ?? null;
  }
  private suited(hand: PCard[]) {
    return hand.length === 4 && hand.every((c) => c.suit === hand[0].suit);
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    const me = this.players[this.cur];
    if (this.phase === "draw") {
      if (m?.t === "close") {
        if (!this.deck.length) return this.show("habis", id);
        need(this.suited(me.hand), "Menutup butuh empat kartu selambang");
        me.closes++;
        return this.show("tutup", id);
      }
      need(m?.t === "draw" || m?.t === "take", "Ambil kartu dulu");
      const c = m.t === "take" ? this.offer : this.deck.at(-1);
      need(
        c,
        m.t === "take"
          ? "Belum ada buangan yang bisa diambil"
          : "Tumpukan habis",
      );
      if (m.t === "take") {
        this.before.pile.pop();
        me.takes++;
        me.wants.push(c.suit);
      } else this.deck.pop();
      me.hand.push(c);
      this.fresh = c.id;
      this.taken = m.t === "take" ? c.id : null;
      this.phase = "discard";
      this.seq++;
      return [
        m.t === "take"
          ? say("{p} ambil buangan {q}", id, this.before.id)
          : say("{p} ambil dari tumpukan", id),
      ];
    }
    need(m?.t === "discard", "Buang satu kartu");
    const c = me.hand.find((x) => x.id === m.id);
    need(c, "Kartu itu tidak ada di tanganmu");
    need(
      c.id !== this.taken,
      "Kartu yang baru diambil dari buangan tidak boleh langsung dibuang",
    );
    me.hand = me.hand.filter((x) => x !== c);
    me.pile.push(c);
    this.fresh = this.taken = null;
    this.phase = "draw";
    this.turns++;
    this.seq++;
    const ev: GameEvent[] = [{ t: "toss", p: id, card: c }];
    if (tally(me.hand).value === 41) return [...ev, ...this.show("pas", id)];
    this.cur = (this.cur + 1) % this.players.length;
    return ev;
  }

  /** Semua kartu dibuka dan nilainya masuk skor */
  private show(how: "tutup" | "pas" | "habis", by: string): GameEvent[] {
    const order = [...this.players].sort((a, b) => rank(a.hand, b.hand)),
      top = order[0];
    this.phase = "show";
    this.seq++;
    this.result = {
      by,
      how,
      hands: order.map((p) => ({ id: p.id, hand: p.hand, ...tally(p.hand) })),
    };
    for (const h of this.result.hands) {
      const p = this.players.find((x) => x.id === h.id)!;
      p.score += h.value;
      p.best = Math.max(p.best, h.value);
    }
    top.wins++;
    this.history.push({
      p: top.id,
      values: Object.fromEntries(this.result.hands.map((h) => [h.id, h.value])),
    });
    this.cur = this.players.indexOf(top);
    const ev = [
      say(
        how === "pas"
          ? "{p} dapat 41 pas!"
          : how === "tutup"
            ? "{p} MENUTUP ronde"
            : "Tumpukan habis, {p} membuka kartu",
        by,
      ),
      say(
        `{p} menang ronde ini dengan nilai ${this.result.hands[0].value}`,
        top.id,
      ),
    ];
    if (this.round < this.rounds) return ev;
    // Poin sama: yang lebih sering menang ronde, lalu yang urutannya lebih tinggi di ronde terakhir
    this.winner = [...order].sort(
      (a, b) => b.score - a.score || b.wins - a.wins,
    )[0].id;
    return [...ev, { t: "win", p: this.winner }];
  }
  step(): GameEvent[] {
    this.round++;
    this.seq++;
    this.deal();
    return [
      say(
        `Ronde ${this.round} dimulai, {p} jalan duluan`,
        this.players[this.cur].id,
      ),
    ];
  }

  /** Buangan terbaik: sisa tangannya paling menjanjikan, dan sebisa mungkin bukan yang dicari pemain berikutnya */
  private toss(hand: PCard[]) {
    const next = this.players[(this.cur + 1) % this.players.length];
    return hand
      .filter((c) => c.id !== this.taken)
      .map((c) => ({
        c,
        v:
          hope(hand.filter((x) => x !== c)) -
          (next.wants.includes(c.suit) ? worth(c) * 0.12 : 0),
      }))
      .sort((a, b) => b.v - a.v)[0].c;
  }
  private after(hand: PCard[], c: PCard, keep: boolean) {
    const all = [...hand, c];
    return Math.max(
      ...all
        .filter((x) => !keep || x !== c)
        .map((x) => hope(all.filter((y) => y !== x))),
    );
  }
  timeout(id: string) {
    return this.bot(id);
  }
  blur(id: string, rng: Rng) {
    const foes = this.players.filter((p) => p.id !== id),
      pool = shuffle([...this.deck, ...foes.flatMap((p) => p.hand)], rng);
    for (const p of foes) p.hand = pool.splice(0, p.hand.length);
    this.deck = pool;
    this.rough = true;
  }
  /** Semua langkah yang sah untuk yang sedang jalan */
  private choices(): Record<string, unknown>[] {
    const { hand } = this.players[this.cur];
    if (this.phase === "discard")
      return hand
        .filter((c) => c.id !== this.taken)
        .map((c) => ({ t: "discard", id: c.id }));
    return [
      ...(this.deck.length ? [{ t: "draw" }] : []),
      ...(this.offer ? [{ t: "take" }] : []),
      ...(!this.deck.length || this.suited(hand) ? [{ t: "close" }] : []),
    ];
  }
  /** Unggul berapa poin dari rata-rata lawan, 0-1 */
  private lead(id: string) {
    const v = (p: Player) =>
        p.score +
        (this.phase === "show" || this.winner ? 0 : tally(p.hand).value),
      foes = this.players.filter((p) => p.id !== id);
    return (
      0.5 +
      (v(this.players.find((p) => p.id === id)!) -
        foes.reduce((n, p) => n + v(p), 0) / foes.length) /
        200
    );
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    // Mudah: sering asal ambil dan asal buang, tapi tidak asal menutup
    if (slips(level, this.rng, 0.3, 0.05))
      return this.act(
        id,
        pickAny(
          this.choices().filter(
            (m, _, all) => m.t !== "close" || all.length === 1,
          ),
          this.rng,
        ),
      );
    if (level === "sulit") {
      const usual = this.plain(id),
        all = this.choices(),
        first = all.find((m) => m.t === usual.t && m.id === usual.id)!;
      return this.act(
        id,
        ponder<EmpatSatu, Record<string, unknown>>(
          this,
          id,
          [first, ...all.filter((m) => m !== first)],
          this.rng,
          {
            steps: 4000,
            depth: 40,
            habit: true,
            done: (g) => g.phase === "show",
            score: (g) => g.lead(id),
          },
        ),
      );
    }
    return this.act(id, this.plain(id));
  }
  /** Langkah bot biasa */
  private plain(id: string): Record<string, unknown> {
    const me = this.players.find((p) => p.id === id)!;
    if (this.phase === "discard")
      return { t: "discard", id: this.toss(me.hand).id };
    const mine = tally(me.hand).value,
      laps = this.turns / this.players.length;
    // Makin lama ronde berjalan makin besar peluang lawan sudah bagus, jadi batas menutupnya turun
    if (
      this.suited(me.hand) &&
      mine >= CLOSE[this.players.length - 2] - laps * 0.5
    )
      return { t: "close" };
    const { offer } = this;
    if (!this.deck.length)
      return {
        t:
          offer && this.after(me.hand, offer, true) > hope(me.hand)
            ? "take"
            : "close",
      };
    if (!offer) return { t: "draw" };
    // Yang belum terlihat olehnya: tumpukan dan tangan lawan, dihitung sama rata
    const unseen = this.rough
      ? this.deck.slice(0, 6)
      : [
          ...this.deck,
          ...this.players.filter((p) => p !== me).flatMap((p) => p.hand),
        ];
    const blind =
      unseen.reduce((n, c) => n + this.after(me.hand, c, false), 0) /
      unseen.length;
    return { t: this.after(me.hand, offer, true) > blind ? "take" : "draw" };
  }

  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: p?.hand.length ?? 0,
      called: false,
      score: `${p?.score ?? 0} poin`,
    };
  }
  recap(ids: string[]): Partial<Pick<RecapView, "chart" | "rows" | "facts">> {
    const ps = ids.map((id) => this.players.find((p) => p.id === id)!),
      top = ps.reduce((a, b) => (b.best > a.best ? b : a));
    let sums = ids.map(() => 0);
    const steps = [
      sums,
      ...this.history.map(
        (h) => (sums = sums.map((s, i) => s + h.values[ids[i]])),
      ),
    ];
    return {
      ...(steps.length > 2
        ? {
            chart: {
              label: "Poin",
              x: "Ronde",
              lines: ids.map((_, i) => steps.map((s) => s[i])),
            },
          }
        : {}),
      rows: [
        { label: "Menang ronde", v: ps.map((p) => p.wins) },
        { label: "Menutup ronde", v: ps.map((p) => p.closes) },
        { label: "Ambil buangan", v: ps.map((p) => p.takes) },
        ...(this.rounds > 1
          ? [{ label: "Nilai tertinggi", v: ps.map((p) => p.best) }]
          : []),
      ],
      facts: [
        {
          label: "Tangan terbaik",
          text: `{p}, nilai ${top.best}`,
          p: top.id,
          q: "",
        },
      ],
    };
  }
  view(id: string): Omit<EmpatSatuView, "remainingMs" | "totalMs"> {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [],
      mine = this.turn === id,
      sum = tally(hand);
    return {
      kind: "empatsatu",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      round: this.round,
      rounds: this.rounds,
      deck: this.deck.length,
      players: this.players.map((p) => ({
        id: p.id,
        score: p.score,
        pile: p.pile.slice(-3),
      })),
      offer: mine && this.phase === "draw" ? this.offer : null,
      from:
        this.turn && this.phase === "draw" && this.offer
          ? this.before.id
          : null,
      hand: [...hand].sort(
        (a, b) =>
          Number(b.suit === sum.suit) - Number(a.suit === sum.suit) ||
          b.suit - a.suit ||
          worth(b) - worth(a),
      ),
      suit: sum.suit,
      value: hand.length ? sum.value : 0,
      freshId: mine ? this.fresh : null,
      takenId: mine ? this.taken : null,
      canClose: mine && this.phase === "draw" && this.suited(hand),
      empty: !this.deck.length,
      result: this.result,
      history: this.history,
      pauseMs: this.pauseMs,
    };
  }
}
/** Nilai minimal untuk menutup di awal ronde, untuk 2, 3, dan 4 pemain */
const CLOSE = [36, 37, 38];
