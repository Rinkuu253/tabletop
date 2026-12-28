// Truf: empat orang, yang berhadapan satu tim. Semua menebak lewat satu kartu, lalu tiap tim berusaha mengambil
// trik persis sebanyak jumlah tebakannya.
import { deck52 } from "./capsa.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type {
  GameEvent,
  PCard,
  RecapView,
  Suit,
  TrufRound,
  TrufView,
} from "./protocol.js";
import type { BotLevel } from "./bots.js";
import { pickAny, slips } from "./ponder.js";
import { chooseBid, choosePlay, NOISE, SAMPLES, strength } from "./truf-bot.js";
import { bidOf, gain, legal, num, over, SUIT_WORD } from "./truf-rules.js";

interface Player {
  id: string;
  hand: PCard[];
  bid: PCard | null;
  /** Geseran saat jumlah tebakan pas 13 */ shift: number;
  took: number;
}
type Phase = TrufView["phase"];
const PAUSE: Partial<Record<Phase, number>> = {
  reveal: 4500,
  trick: 1700,
  score: 9000,
};
/** Urutan lambang di tangan, supaya merah dan hitam berselang-seling */
const LAY = [2, 1, 0, 3];

export class Truf implements Game {
  seq = 0;
  winner: string | null = null;
  phase: Phase = "bid";
  round = 1;
  players: Player[];
  score = [0, 0];
  trump: Suit | null = null;
  broken = false;
  trick: { p: string; card: PCard }[] = [];
  /** Trik sebelumnya, supaya masih bisa dilihat lagi */
  prev: { p: string; card: PCard }[] = [];
  cur: number;
  history: TrufRound[] = [];
  private seen: string[] = [];
  /** empty[pemain][lambang] = ketahuan tidak punya */
  private empty: boolean[][] = [];
  private stats: { exact: number; tricks: number; cuts: number }[];
  lagMs = 0;

  constructor(
    ids: string[],
    private rounds: number,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length === 4, "Truf untuk 4 pemain");
    this.players = ids.map((id) => ({
      id,
      hand: [],
      bid: null,
      shift: 0,
      took: 0,
    }));
    this.stats = ids.map(() => ({ exact: 0, tricks: 0, cuts: 0 }));
    this.cur = first % 4;
    this.deal();
  }
  private deal() {
    // Tangan yang isinya cuma angka, atau cuma gambar dan As, dikocok ulang
    let hands: PCard[][];
    do {
      const deck = shuffle(deck52(), this.rng);
      hands = this.players.map(() => deck.splice(0, 13));
    } while (
      hands.some((h) => {
        const big = h.filter((c) => num(c) > 10).length;
        return big === 0 || big === 13;
      })
    );
    this.players.forEach((p, i) =>
      Object.assign(p, { hand: hands[i], bid: null, shift: 0, took: 0 }),
    );
    Object.assign(this, {
      phase: "bid",
      trump: null,
      broken: false,
      trick: [],
      prev: [],
      seen: [],
      empty: this.players.map(() => [false, false, false, false]),
    });
  }

  get clockMs() {
    return this.phase === "bid" ? 60_000 : 25_000;
  }
  get pauseMs() {
    return PAUSE[this.phase] ?? 1000;
  }
  get turn() {
    return !this.winner && (this.phase === "play" || this.phase === "shift")
      ? this.players[this.cur].id
      : "";
  }
  get actors() {
    return this.winner
      ? []
      : this.phase === "bid"
        ? this.players.filter((p) => !p.bid).map((p) => p.id)
        : this.turn
          ? [this.turn]
          : [];
  }
  get winners() {
    return this.winner
      ? this.players
          .filter((_, i) => i % 2 === Number(this.winner!.slice(4)))
          .map((p) => p.id)
      : [];
  }
  private value(p: Player) {
    return p.bid ? bidOf(p.bid) + p.shift : 0;
  }
  private get targets() {
    return [0, 1].map((t) =>
      this.players.reduce(
        (n, p, i) => (i % 2 === t ? n + this.value(p) : n),
        0,
      ),
    );
  }
  private get took() {
    return [0, 1].map((t) =>
      this.players.reduce((n, p, i) => (i % 2 === t ? n + p.took : n), 0),
    );
  }
  private get total() {
    return this.targets[0] + this.targets[1];
  }
  private best() {
    return this.trick.reduce((a, b) =>
      over(b.card, a.card, this.trump) ? b : a,
    );
  }
  private playable() {
    return legal(
      this.players[this.cur].hand,
      this.trick[0]?.card.suit ?? null,
      this.trump,
      this.broken,
    );
  }

  act(id: string, m: any): GameEvent[] {
    need(
      this.actors.includes(id),
      this.phase === "bid" ? "Tebakanmu sudah masuk" : "Belum giliran kamu",
    );
    this.lagMs = 0;
    const i = this.players.findIndex((p) => p.id === id),
      me = this.players[i];
    if (this.phase === "shift") {
      need(
        m?.t === "shift" && (m.by === 1 || m.by === -1),
        "Pilih naik atau turun",
      );
      me.shift = m.by;
      this.phase = "play";
      this.seq++;
      return [
        say(
          m.by > 0
            ? "{p} menaikkan tebakannya, jadi main atas"
            : "{p} menurunkan tebakannya, jadi main bawah",
          id,
        ),
      ];
    }
    if (this.phase === "bid") {
      const c = m?.t === "bid" ? me.hand.find((x) => x.id === m.id) : null;
      need(c, "Pilih satu kartu untuk tebakanmu");
      me.bid = c;
      if (this.players.some((p) => !p.bid))
        return [say("{p} sudah menebak", id)];
      const top = this.players
        .map((p, k) => ({ k, c: p.bid! }))
        .reduce((a, b) =>
          (bidOf(b.c) - bidOf(a.c) || b.c.suit - a.c.suit) > 0 ? b : a,
        );
      this.trump = top.c.suit;
      this.cur = top.k;
      this.phase = "reveal";
      this.seq++;
      return [
        say("{p} sudah menebak", id),
        say(
          `Truf ${SUIT_WORD[top.c.suit]}, dari tebakan {p}`,
          this.players[top.k].id,
        ),
      ];
    }
    need(m?.t === "play", "Pilih satu kartu");
    const c = me.hand.find((x) => x.id === m.id),
      lead = this.trick[0]?.card.suit ?? null;
    need(c, "Kartu itu tidak ada di tanganmu");
    need(
      this.playable().includes(c),
      lead === null
        ? "Truf belum boleh membuka trik"
        : `Harus ${SUIT_WORD[lead]}`,
    );
    me.hand = me.hand.filter((x) => x !== c);
    const ev: GameEvent[] = [{ t: "toss", p: id, card: c }];
    if (lead !== null && c.suit !== lead) {
      this.empty[i][lead] = true;
      if (c.suit === this.trump && over(c, this.best().card, this.trump)) {
        this.stats[i].cuts++;
        ev.push(say("{p} memotong dengan truf", id));
      }
    }
    if (c.suit === this.trump) this.broken = true;
    this.trick.push({ p: id, card: c });
    this.seen.push(c.id);
    this.seq++;
    if (this.trick.length === 4) {
      const w = this.players.findIndex((p) => p.id === this.best().p);
      this.players[w].took++;
      this.stats[w].tricks++;
      this.cur = w;
      this.phase = "trick";
    } else this.cur = (this.cur + 1) % 4;
    return ev;
  }

  step(): GameEvent[] {
    this.seq++;
    this.lagMs = 0;
    if (this.phase === "reveal") {
      const pas = this.total === 13;
      this.phase = pas ? "shift" : "play";
      return [
        say(
          pas
            ? "Jumlah tebakan pas 13. {p} harus naik atau turun satu"
            : `Jumlah tebakan ${this.total}, main ${this.total > 13 ? "atas" : "bawah"}`,
          this.players[this.cur].id,
        ),
      ];
    }
    if (this.phase === "score") {
      this.round++;
      this.deal();
      return [say(`Ronde ${this.round} dimulai`)];
    }
    const w = this.players[this.cur].id;
    this.prev = this.trick;
    this.trick = [];
    if (this.players[0].hand.length) {
      this.phase = "play";
      return [say("{p} ambil trik ini", w)];
    }

    // Semua kartu habis: hitung poin ronde ini
    const { targets, took } = this,
      gains = targets.map((t, k) => gain(t, took[k]));
    this.score = this.score.map((s, k) => s + gains[k]);
    this.history.push({ targets, took, gains, trump: this.trump! });
    this.players.forEach((p, i) => {
      if (p.took === this.value(p)) this.stats[i].exact++;
    });
    this.phase = "score";
    const hit = gains.findIndex((g) => g > 0),
      ev = [
        hit < 0
          ? say("Kedua tim meleset")
          : say(
              "{p} dan {q} pas menebak",
              this.players[hit].id,
              this.players[hit + 2].id,
            ),
      ];
    // Seri di ronde terakhir: tambah satu ronde lagi
    if (this.round >= this.rounds && this.score[0] !== this.score[1]) {
      this.winner = `tim-${this.score[0] > this.score[1] ? 0 : 1}`;
      ev.push({ t: "win", p: this.winners[0] });
    }
    return ev;
  }

  timeout(id: string) {
    return this.auto(id, "sedang");
  }
  bot(id: string, level: BotLevel = "sedang") {
    return this.auto(id, level);
  }
  private auto(id: string, level: BotLevel): GameEvent[] {
    const i = this.players.findIndex((p) => p.id === id),
      me = this.players[i];
    if (this.phase === "bid")
      return this.act(id, {
        t: "bid",
        id: chooseBid(me.hand, () => this.rng() * NOISE[level]).id,
      });
    if (this.phase === "shift") {
      // Penebak tertinggi menaikkan kalau kartunya memang lebih kuat dari tebakannya
      return this.act(id, {
        t: "shift",
        by: strength(me.hand, this.trump!) > this.value(me) ? 1 : -1,
      });
    }
    if (slips(level, this.rng, 0.6, 0.06))
      return this.act(id, {
        t: "play",
        id: pickAny(this.playable(), this.rng).id,
      });
    const gone = new Set([...this.seen, ...me.hand.map((c) => c.id)]);
    const unseen = this.players
      .flatMap((p) => p.hand)
      .filter((c) => !gone.has(c.id));
    const card = choosePlay(
      {
        me: i,
        hand: me.hand,
        counts: this.players.map((p) => p.hand.length),
        unseen,
        known: this.players.map((p) =>
          p !== me && p.bid && !this.seen.includes(p.bid.id) ? p.bid : null,
        ),
        empty: this.empty,
        trick: this.trick.map((x) => ({
          p: this.players.findIndex((p) => p.id === x.p),
          card: x.card,
        })),
        trump: this.trump!,
        broken: this.broken,
        took: this.took,
        targets: this.targets,
      },
      this.rng,
      SAMPLES[level],
    );
    return this.act(id, { t: "play", id: card.id });
  }

  seat(id: string) {
    const i = this.players.findIndex((p) => p.id === id);
    return {
      cards: this.players[i]?.hand.length ?? 0,
      called: false,
      score: `${this.score[Math.max(0, i) % 2]} poin`,
    };
  }
  recap(ids: string[]): Partial<Pick<RecapView, "chart" | "rows" | "facts">> {
    const of = (id: string) =>
      this.stats[this.players.findIndex((p) => p.id === id)];
    const best = this.history
      .map((h, k) => ({
        k,
        g: Math.max(...h.gains),
        t: h.gains[0] >= h.gains[1] ? 0 : 1,
      }))
      .sort((a, b) => b.g - a.g)[0];
    return {
      chart: null,
      rows: [
        { label: "Tebakan sendiri pas", v: ids.map((id) => of(id).exact) },
        { label: "Trik diambil", v: ids.map((id) => of(id).tricks) },
        { label: "Memotong dengan truf", v: ids.map((id) => of(id).cuts) },
      ],
      facts: [
        {
          label: "Jumlah ronde",
          text: `${this.history.length} ronde`,
          p: "",
          q: "",
        },
        ...(best && best.g > 0
          ? [
              {
                label: "Ronde terbaik",
                text: `{p} dan {q}, ${best.g} poin di ronde ${best.k + 1}`,
                p: this.players[best.t].id,
                q: this.players[best.t + 2].id,
              },
            ]
          : []),
      ],
    };
  }

  view(id: string): Omit<TrufView, "remainingMs" | "totalMs"> {
    const me = this.players.find((p) => p.id === id),
      shown = this.phase !== "bid",
      mine = this.turn === id && this.phase === "play";
    return {
      kind: "truf",
      turn: this.turn,
      winner: this.winner,
      winners: this.winners,
      phase: this.phase,
      round: this.round,
      rounds: this.rounds,
      score: this.score,
      players: this.players.map((p, i) => ({
        id: p.id,
        team: (i % 2) as 0 | 1,
        ready: !!p.bid,
        card: shown ? p.bid : null,
        bid: shown ? this.value(p) : null,
        took: p.took,
      })),
      targets: shown ? this.targets : null,
      took: this.took,
      trump: this.trump,
      broken: this.broken,
      trick: this.trick,
      prev: this.prev,
      top: this.phase === "trick" ? this.best().p : null,
      hand: [...(me?.hand ?? [])].sort(
        (a, b) => LAY[a.suit] - LAY[b.suit] || num(b) - num(a),
      ),
      playable: mine ? this.playable().map((c) => c.id) : [],
      mine: me?.bid?.id ?? null,
      tip: me && this.phase === "bid" && !me.bid ? chooseBid(me.hand).id : null,
      history: this.history,
      pauseMs: this.pauseMs,
    };
  }
}
