// Capsa Susun: 13 kartu disusun jadi tiga baris, semua menyusun bersamaan, lalu tiap baris diadu dengan semua lawan.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { GameEvent, PCard, RecapView, SusunView } from "./protocol.js";
import { deck } from "./samgong.js";
import { arrange } from "./susun-bot.js";
import { CHIP, MODAL, naga, ordered, SIZES, versus } from "./susun-rules.js";

interface Player {
  id: string;
  hand: PCard[];
  rows: PCard[][] | null;
  /** Saran susunan, dihitung sekali tiap ronde */
  tip: string[][] | null;
  chips: number;
  /** Untung atau rugi ronde terakhir */ net: number;
  won: number;
  sweeps: number;
}

export class Susun implements Game {
  readonly clockMs = 90_000;
  readonly pauseMs = 25_000;
  lagMs = 0;
  seq = 0;
  /** Yang sudah menekan Lanjut di layar hasil, dan kursi yang tidak perlu ditunggu */
  private ready: string[] = [];
  private idle: string[] = [];
  winner: string | null = null;
  private phase: "set" | "show" = "set";
  private round = 1;
  private players: Player[];

  constructor(
    ids: string[],
    private rounds: number,
    private rng: Rng,
    stacks?: number[],
  ) {
    need(
      ids.length >= 2 && ids.length <= 4,
      "Capsa Susun untuk 2 sampai 4 pemain",
    );
    this.players = ids.map((id, i) => ({
      id,
      hand: [],
      rows: null,
      tip: null,
      chips: stacks?.[i] ?? MODAL,
      net: 0,
      won: 0,
      sweeps: 0,
    }));
    this.deal();
  }
  private deal() {
    const d = shuffle(deck(), this.rng);
    for (const p of this.players)
      Object.assign(p, {
        hand: p.chips
          ? d.splice(0, 13).sort((a, b) => a.rank - b.rank || a.suit - b.suit)
          : [],
        rows: null,
        tip: null,
        net: 0,
      });
    this.phase = "set";
    this.seq++;
  }
  private get playing() {
    return this.players.filter((p) => p.hand.length);
  }
  get turn() {
    return "";
  }
  get actors() {
    return this.winner || this.phase !== "set"
      ? []
      : this.playing.filter((p) => !p.rows).map((p) => p.id);
  }

  crew(bots: string[], away: string[]) {
    this.idle = [...bots, ...away];
  }

  act(id: string, m: any): GameEvent[] {
    if (m?.t === "next") return this.next(id);
    need(this.actors.includes(id), "Susunanmu sudah masuk");
    const me = this.players.find((p) => p.id === id)!;
    need(
      m?.t === "set" &&
        Array.isArray(m.rows) &&
        m.rows.length === 3 &&
        m.rows.every(
          (r: unknown, i: number) => Array.isArray(r) && r.length === SIZES[i],
        ),
      "Isi 3 kartu di depan, 5 di tengah, 5 di belakang",
    );
    const ids: unknown[] = m.rows.flat();
    need(
      new Set(ids).size === 13 &&
        ids.every((x) => me.hand.some((c) => c.id === x)),
      "Kartu itu tidak ada di tanganmu",
    );
    const rows: PCard[][] = m.rows.map((r: string[]) =>
      r.map((x) => me.hand.find((c) => c.id === x)!),
    );
    need(
      ordered(rows) || naga(me.hand),
      "Belakang harus paling kuat, depan paling lemah",
    );
    me.rows = rows;
    const ev = [say("{p} sudah menyusun", id)];
    return this.actors.length ? ev : [...ev, ...this.open()];
  }

  private open(): GameEvent[] {
    const ps = this.playing,
      ev: GameEvent[] = [];
    for (const p of ps)
      if (naga(p.hand)) ev.push(say("NAGA! {p} memegang As sampai 2", p.id));
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) {
        const v = versus(ps[i].rows!, ps[j].rows!);
        if (!v.total) continue;
        const [win, lose] = v.total > 0 ? [ps[i], ps[j]] : [ps[j], ps[i]],
          paid = Math.min(Math.abs(v.total) * CHIP, lose.chips);
        lose.chips -= paid;
        lose.net -= paid;
        win.chips += paid;
        win.net += paid;
        if (v.sweep) {
          win.sweeps++;
          ev.push(say("{p} menyapu {q}, poinnya dobel", win.id, lose.id));
        }
      }
    const best = ps.reduce((a, b) => (b.net > a.net ? b : a));
    for (const p of ps) if (p.net > 0) p.won++;
    if (best.net > 0) ev.push(say(`{p} untung ${best.net} chip`, best.id));
    this.phase = "show";
    this.seq++;
    if (
      this.round >= this.rounds ||
      this.players.filter((p) => p.chips).length < 2
    ) {
      const most = Math.max(...this.players.map((p) => p.chips)),
        top = this.players.filter((p) => p.chips === most);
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
    this.deal();
    return [say(`Ronde ${this.round} dimulai`)];
  }

  timeout(id: string) {
    return this.bot(id);
  }
  bot(id: string, level: BotLevel = "sedang") {
    const me = this.players.find((p) => p.id === id)!,
      rows = arrange(me.hand, level, this.rng);
    return this.act(id, {
      t: "set",
      rows: rows.map((r) => r.map((c) => c.id)),
    });
  }

  chips() {
    return Object.fromEntries(this.players.map((p) => [p.id, p.chips]));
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
        { label: "Ronde untung", v: ids.map((id) => of(id).won) },
        { label: "Menyapu lawan", v: ids.map((id) => of(id).sweeps) },
      ],
    };
  }

  view(id: string): Omit<SusunView, "remainingMs" | "totalMs"> {
    const show = this.phase === "show",
      me = this.players.find((p) => p.id === id);
    return {
      kind: "susun",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      round: this.round,
      rounds: this.rounds,
      players: this.players.map((p) => ({
        id: p.id,
        chips: p.chips,
        net: show ? p.net : 0,
        ready: !!p.rows,
        rows: show ? p.rows : null,
        out: !p.hand.length,
      })),
      hand: me?.hand ?? [],
      mine: me?.rows ?? null,
      tip:
        me?.hand.length && !show && !me.rows
          ? (me.tip ??= arrange(me.hand, "sulit").map((r) =>
              r.map((c) => c.id),
            ))
          : null,
      ready: this.ready,
      pauseMs: this.pauseMs,
    };
  }
}
