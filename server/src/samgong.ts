// Samgong: tiga kartu, paling dekat ke 30. Bandarnya bergiliran. Taruhan dipasang setelah melihat dua kartu,
// kartu ketiga baru dibuka bersamaan.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { slips } from "./ponder.js";
import type {
  GameEvent,
  PCard,
  RecapView,
  SamgongView,
  Suit,
} from "./protocol.js";
import { BETS, compare, MODAL, pip, times, total } from "./samgong-rules.js";

/** 52 kartu dengan 2 sebagai 2 dan As sebagai 14 */
export const deck = (): PCard[] =>
  Array.from({ length: 52 }, (_, i) => {
    const rank = 2 + Math.floor(i / 4),
      suit = (i % 4) as Suit;
    return { id: `${rank}-${suit}`, rank, suit };
  });

interface Player {
  id: string;
  hand: PCard[];
  chips: number;
  bet: number;
  /** Untung atau rugi tangan terakhir */ net: number;
  won: number;
  samgong: number;
}

export class Samgong implements Game {
  readonly clockMs = 25_000;
  readonly pauseMs = 14_000;
  lagMs = 0;
  seq = 0;
  /** Yang sudah menekan Lanjut di layar hasil, dan kursi yang tidak perlu ditunggu */
  private ready: string[] = [];
  private idle: string[] = [];
  winner: string | null = null;
  private phase: "bet" | "show" = "bet";
  private round = 1;
  private rounds: number;
  private banker: number;
  private players: Player[];

  constructor(
    ids: string[],
    laps: number,
    first: number,
    private rng: Rng,
    stacks?: number[],
  ) {
    need(ids.length >= 2 && ids.length <= 6, "Samgong untuk 2 sampai 6 pemain");
    this.players = ids.map((id, i) => ({
      id,
      hand: [],
      chips: stacks?.[i] ?? MODAL,
      bet: 0,
      net: 0,
      won: 0,
      samgong: 0,
    }));
    this.rounds = laps * ids.length;
    this.banker = first % ids.length;
    this.deal();
  }
  private deal() {
    const d = shuffle(deck(), this.rng);
    for (const p of this.players)
      Object.assign(p, { hand: p.chips ? d.splice(0, 3) : [], bet: 0, net: 0 });
    this.phase = "bet";
    this.seq++;
  }
  private get waiting() {
    return this.players.filter(
      (p, i) => i !== this.banker && p.hand.length && !p.bet,
    );
  }
  get turn() {
    return "";
  }
  get actors() {
    return this.winner || this.phase !== "bet"
      ? []
      : this.waiting.map((p) => p.id);
  }

  crew(bots: string[], away: string[]) {
    this.idle = [...bots, ...away];
  }

  act(id: string, m: any): GameEvent[] {
    if (m?.t === "next") return this.next(id);
    need(this.actors.includes(id), "Sekarang bukan waktunya pasang");
    need(m?.t === "bet" && BETS.includes(m.n), "Taruhan itu tidak ada");
    const me = this.players.find((p) => p.id === id)!;
    me.bet = Math.min(m.n, me.chips);
    const ev = [say(`{p} pasang ${me.bet}`, id)];
    return this.waiting.length ? ev : [...ev, ...this.open()];
  }

  /** Semua sudah pasang: buka kartu, bandar menagih yang kalah lalu membayar yang menang */
  private open(): GameEvent[] {
    const n = this.players.length,
      bank = this.players[this.banker],
      others = Array.from(
        { length: n - 1 },
        (_, k) => this.players[(this.banker + 1 + k) % n],
      ).filter((p) => p.hand.length),
      beat = others.filter((p) => compare(p.hand, bank.hand) > 0),
      ev: GameEvent[] = [];
    const move = (from: Player, to: Player, amount: number) => {
      const paid = Math.min(amount, from.chips);
      from.chips -= paid;
      from.net -= paid;
      to.chips += paid;
      to.net += paid;
    };
    for (const p of others)
      if (!beat.includes(p)) {
        move(p, bank, p.bet * times(bank.hand));
        bank.won++;
      }
    for (const p of beat) {
      move(bank, p, p.bet * times(p.hand));
      p.won++;
    }
    for (const p of [bank, ...others])
      if (total(p.hand) === 30) {
        p.samgong++;
        ev.push(say("SAMGONG! {p} pas 30", p.id));
      }
    ev.push(
      say(
        !beat.length
          ? "Bandar {p} menyapu bersih"
          : beat.length === others.length
            ? "Semua mengalahkan bandar {p}"
            : `${beat.length} orang mengalahkan bandar {p}`,
        bank.id,
      ),
    );
    this.phase = "show";
    this.seq++;
    if (
      this.round >= this.rounds ||
      this.players.filter((p) => p.chips).length < 2
    ) {
      const best = Math.max(...this.players.map((p) => p.chips)),
        top = this.players.filter((p) => p.chips === best);
      this.winner = top.length === 1 ? top[0].id : "draw";
      if (top.length === 1) ev.push({ t: "win", p: top[0].id });
    }
    return ev;
  }

  /** Semua orang sudah menekan Lanjut: tidak perlu menunggu waktunya habis */
  private next(id: string): GameEvent[] {
    need(this.phase === "show" && !this.winner, "Belum bisa lanjut");
    need(
      this.players.some((p) => p.id === id),
      "Kamu tidak ikut ronde ini",
    );
    if (!this.ready.includes(id)) this.ready.push(id);
    const all = this.players.every(
      (p) => this.ready.includes(p.id) || this.idle.includes(p.id),
    );
    return all ? this.step() : [];
  }

  step(): GameEvent[] {
    this.ready = [];
    this.round++;
    do this.banker = (this.banker + 1) % this.players.length;
    while (!this.players[this.banker].chips);
    this.deal();
    return [say("{p} jadi bandar", this.players[this.banker].id)];
  }

  timeout(id: string) {
    return this.act(id, { t: "bet", n: BETS[0] });
  }

  bot(id: string, level: BotLevel = "sedang") {
    const me = this.players.find((p) => p.id === id)!,
      two = me.hand.slice(0, 2);
    if (slips(level, this.rng, 0.8, 0.15))
      return this.act(id, {
        t: "bet",
        n: BETS[Math.floor(this.rng() * BETS.length)],
      });
    if (level === "sulit") {
      // Hanya dari dua kartunya sendiri: kartu lain dikocok berkali-kali
      const rest = deck().filter((c) => !two.some((x) => x.id === c.id));
      let gain = 0;
      for (let k = 0; k < 600; k++) {
        for (let i = 0; i < 4; i++) {
          const j = i + Math.floor(this.rng() * (rest.length - i));
          [rest[i], rest[j]] = [rest[j], rest[i]];
        }
        const mine = [...two, rest[0]],
          his = rest.slice(1, 4);
        gain += compare(mine, his) > 0 ? times(mine) : -times(his);
      }
      return this.act(id, { t: "bet", n: gain > 0 ? BETS[2] : BETS[0] });
    }
    const sum = pip(two[0]) + pip(two[1]);
    return this.act(id, {
      t: "bet",
      n: sum >= 16 ? BETS[2] : sum >= 12 ? BETS[1] : BETS[0],
    });
  }

  /** Taruhan yang sudah dipasang di tangan yang belum dibuka tidak dihitung */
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
    return {
      cards: p?.hand.length ?? 0,
      called: false,
      score: `${p?.chips ?? 0} chip`,
    };
  }
  recap(ids: string[]): Partial<Pick<RecapView, "rows">> {
    const of = (id: string) => this.players.find((p) => p.id === id)!;
    return {
      rows: [
        { label: "Tangan menang", v: ids.map((id) => of(id).won) },
        { label: "Dapat samgong", v: ids.map((id) => of(id).samgong) },
      ],
    };
  }

  view(id: string): Omit<SamgongView, "remainingMs" | "totalMs"> {
    const show = this.phase === "show",
      me = this.players.find((p) => p.id === id);
    return {
      kind: "samgong",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      round: this.round,
      rounds: this.rounds,
      banker: this.players[this.banker].id,
      players: this.players.map((p) => ({
        id: p.id,
        chips: p.chips,
        bet: p.bet,
        net: show ? p.net : 0,
        cards: show ? p.hand : null,
        out: !p.hand.length,
      })),
      hand: (show ? me?.hand : me?.hand.slice(0, 2)) ?? [],
      canBet: this.actors.includes(id),
      ready: this.ready,
      pauseMs: this.pauseMs,
    };
  }
}
