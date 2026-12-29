// Ceme: 2 batu domino melawan bandar, dan bandarnya bergantian. Chip meja, chip terbanyak menang.
import { deck28, isDouble, pips } from "./domino.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny } from "./ponder.js";
import type { CemeView, Domino, GameEvent } from "./protocol.js";

export const STACK = 1000,
  MIN_BET = 5;
/** Berapa kali tiap orang jadi bandar, supaya satu ronde kira-kira 8-12 tangan */
export const lapsFor = (players: number) => Math.max(2, Math.ceil(8 / players));

/** Makin besar makin kuat: dua balak mengalahkan semua angka */
export const cemeValue = (cards: Domino[]) =>
  cards.length === 2 && cards.every(isDouble)
    ? 100 + pips(cards)
    : pips(cards) % 10;
export const cemeName = (cards: Domino[]) => {
  const v = cemeValue(cards);
  return v >= 100 ? "Balak kembar" : v === 9 ? "Ceme!" : `${v}`;
};

interface Player {
  id: string;
  chips: number;
  cards: Domino[];
  /** 0 = belum pasang */
  bet: number;
  /** Untung rugi di tangan ini */
  delta: number;
}

export class Ceme implements Game {
  seq = 0;
  winner: string | null = null;
  phase: "bet" | "show" = "bet";
  players: Player[];
  handNo = 0;
  hands: number;
  dealer: number;
  /** Taruhan paling tinggi di tangan ini, supaya bandar pasti sanggup bayar semua */
  cap = 0;
  readonly clockMs = 20_000;
  readonly pauseMs = 6500;

  constructor(
    ids: string[],
    first: number,
    private rng: Rng,
    stacks?: number[],
  ) {
    need(ids.length >= 2 && ids.length <= 6, "Ceme untuk 2-6 pemain");
    this.players = ids.map((id, i) => ({
      id,
      chips: stacks?.[i] ?? STACK,
      cards: [],
      bet: 0,
      delta: 0,
    }));
    this.hands = ids.length * lapsFor(ids.length);
    this.dealer = (first + ids.length - 1) % ids.length;
    this.deal();
  }

  readonly turn = "";
  private get punters() {
    return this.players.filter(
      (p, i) => i !== this.dealer && p.chips >= MIN_BET,
    );
  }
  get actors() {
    return this.winner || this.phase !== "bet"
      ? []
      : this.punters.filter((p) => !p.bet).map((p) => p.id);
  }

  private deal() {
    this.handNo++;
    const deck = shuffle(deck28(), this.rng);
    for (const p of this.players) Object.assign(p, { bet: 0, delta: 0 });
    // Giliran bandar berputar; yang chipnya tidak cukup untuk menanggung semua dilewati
    for (let k = 0; k < this.players.length; k++) {
      this.dealer = (this.dealer + 1) % this.players.length;
      const d = this.players[this.dealer],
        n = this.punters.length;
      this.cap = n ? Math.floor(d.chips / n / MIN_BET) * MIN_BET : 0;
      if (this.cap >= MIN_BET) break;
    }
    for (const p of this.players)
      p.cards =
        p === this.players[this.dealer] || p.chips >= MIN_BET
          ? deck.splice(0, 2)
          : [];
    this.phase = "bet";
    this.seq++;
  }

  step(): GameEvent[] {
    this.deal();
    return [
      say(
        `Tangan ke-${this.handNo}, {p} jadi bandar`,
        this.players[this.dealer].id,
      ),
    ];
  }

  private limit(p: Player) {
    return Math.min(this.cap, Math.floor(p.chips / MIN_BET) * MIN_BET);
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum saatnya pasang");
    const p = this.players.find((x) => x.id === id)!;
    need(
      m?.t === "bet" &&
        Number.isInteger(m.amount) &&
        m.amount % MIN_BET === 0 &&
        m.amount >= MIN_BET &&
        m.amount <= this.limit(p),
      "Taruhan tidak valid",
    );
    p.bet = m.amount;
    const ev = [say(`{p} pasang ${p.bet}`, id)];
    return this.actors.length ? ev : [...ev, ...this.open()];
  }
  /** Semua sudah pasang: buka batu dan bayar */
  private open(): GameEvent[] {
    const d = this.players[this.dealer],
      house = cemeValue(d.cards),
      ev: GameEvent[] = [say(`Bandar {p}: ${cemeName(d.cards)}`, d.id)];
    for (const p of this.punters) {
      // Seri dimenangkan bandar
      const won = cemeValue(p.cards) > house;
      p.delta = won ? p.bet : -p.bet;
      p.chips += p.delta;
      d.chips -= p.delta;
      d.delta -= p.delta;
      ev.push(
        say(
          `{p} ${cemeName(p.cards)}, ${won ? "menang" : "kalah"} ${p.bet}`,
          p.id,
        ),
      );
    }
    this.phase = "show";
    this.seq++;
    if (
      this.handNo >= this.hands ||
      this.players.filter((p) => p.chips >= MIN_BET).length < 2
    ) {
      const best = this.players.reduce((a, b) => (b.chips > a.chips ? b : a));
      this.winner = best.id;
      ev.push({ t: "win", p: best.id });
    }
    return ev;
  }

  /** Waktu habis, atau orangnya pergi di meja hardcore: taruhan sekecil mungkin */
  timeout(id: string) {
    return this.act(id, { t: "bet", amount: MIN_BET });
  }
  bot(id: string) {
    const p = this.players.find((x) => x.id === id)!,
      amount = Math.min(this.limit(p), pickAny([20, 40, 60, 100], this.rng));
    return this.act(id, { t: "bet", amount });
  }

  /** Taruhan yang sudah dipasang tapi belum dibuka tidak ikut dihitung */
  chips() {
    return Object.fromEntries(
      this.players.map((p) => [
        p.id,
        p.chips - (this.phase === "bet" ? p.bet : 0),
      ]),
    );
  }
  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return { cards: 0, called: false, score: `${p?.chips ?? 0} chip` };
  }
  view(id: string): Omit<CemeView, "remainingMs" | "totalMs"> {
    const show = this.phase === "show",
      me = this.players.find((p) => p.id === id);
    return {
      kind: "ceme",
      turn: "",
      winner: this.winner,
      phase: this.phase,
      handNo: this.handNo,
      hands: this.hands,
      players: this.players.map((p, i) => {
        const open = show && p.cards.length > 0;
        return {
          id: p.id,
          chips: p.chips,
          bet: p.bet,
          delta: show ? p.delta : 0,
          dealer: i === this.dealer,
          inHand: p.cards.length > 0,
          tiles: open ? p.cards : [],
          name: open ? cemeName(p.cards) : null,
        };
      }),
      limit: me && this.actors.includes(id) ? this.limit(me) : 0,
    };
  }
}
