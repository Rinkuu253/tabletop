// Sevens: susun kartu per lambang mulai dari 7. Yang tidak bisa jalan lewat, dan di meja hardcore membayar ke tengah.
// Kartu habis duluan menang dan mengambil isi tengah. Di casual tidak ada chip sama sekali.
import type { BotLevel } from "./bots.js";
import { deck52 } from "./capsa.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { GameEvent, PCard, SevensView } from "./protocol.js";
import { BAYAR, bisa, urutan, type Baris } from "./sevens-rules.js";

const SEKOP = 3;

interface Player {
  id: string;
  hand: PCard[];
  chips: number;
  /** Sudah berapa kali lewat, dan apakah baru saja lewat */
  passes: number;
  passed: boolean;
}

export class Sevens implements Game {
  seq = 0;
  winner: string | null = null;
  players: Player[];
  rows: Baris[] = [null, null, null, null];
  pot = 0;
  cur: number;
  readonly clockMs = 25_000;
  /** Meja ini memakai chip */
  private stakes: boolean;

  constructor(
    ids: string[],
    private rng: Rng,
    stacks?: number[],
  ) {
    need(ids.length >= 3 && ids.length <= 6, "Sevens untuk 3-6 pemain");
    this.stakes = !!stacks;
    const deck = shuffle(deck52(), rng);
    this.players = ids.map((id, i) => ({
      id,
      hand: deck.filter((_, k) => k % ids.length === i),
      chips: stacks?.[i] ?? 0,
      passes: 0,
      passed: false,
    }));
    // Pemegang 7 sekop membuka
    this.cur = this.players.findIndex((p) =>
      p.hand.some((c) => c.suit === SEKOP && urutan(c) === 7),
    );
  }
  get turn() {
    return this.winner ? "" : this.players[this.cur].id;
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }
  private playable() {
    const { hand } = this.players[this.cur];
    // Kartu pertama ronde harus 7 sekop
    if (this.rows.every((r) => !r))
      return hand.filter((c) => c.suit === SEKOP && urutan(c) === 7);
    return hand.filter((c) => bisa(c, this.rows));
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    const me = this.players[this.cur],
      ok = this.playable();
    if (m?.t === "pass") {
      need(!ok.length, "Masih ada kartu yang bisa keluar");
      const paid = Math.min(BAYAR, me.chips);
      me.chips -= paid;
      this.pot += paid;
      me.passes++;
      me.passed = true;
      this.next();
      return [say(paid ? `{p} lewat, bayar ${paid}` : "{p} lewat", id)];
    }
    need(m?.t === "play", "Pilih satu kartu");
    const c = ok.find((x) => x.id === m.id);
    need(c, "Kartu itu belum bisa disambung");
    me.hand = me.hand.filter((x) => x.id !== c.id);
    me.passed = false;
    const n = urutan(c),
      r = this.rows[c.suit];
    this.rows[c.suit] = r ? [Math.min(r[0], n), Math.max(r[1], n)] : [n, n];
    const ev: GameEvent[] = [{ t: "toss", p: id, card: c }];
    if (me.hand.length) {
      this.next();
      return ev;
    }
    this.seq++;
    this.winner = id;
    if (this.pot) {
      me.chips += this.pot;
      ev.push(say(`{p} ambil ${this.pot} dari tengah`, id));
      this.pot = 0;
    }
    return [...ev, { t: "win", p: id }];
  }
  private next() {
    this.seq++;
    this.cur = (this.cur + 1) % this.players.length;
  }

  timeout(id: string) {
    const ok = this.playable();
    return this.act(
      id,
      ok.length ? { t: "play", id: this.pick(ok).id } : { t: "pass" },
    );
  }
  /** Kartu yang paling membuka jalan bagi sisa tangan sendiri, dan paling sedikit membuka jalan lawan */
  private pick(ok: PCard[]): PCard {
    const { hand } = this.players[this.cur];
    const worth = (c: PCard) => {
      const n = urutan(c);
      const side = (step: 1 | -1) => {
        let own = 0,
          open = 0,
          far = 0;
        for (let k = n + step; k >= 1 && k <= 13; k += step)
          if (hand.some((x) => x.suit === c.suit && urutan(x) === k)) {
            own++;
            far = Math.abs(k - n);
          } else open++;
        // Ada kartuku di ujung sana: makin cepat dibuka makin baik. Tidak ada: makin lama ditahan makin baik
        return own ? own * 3 + far : -open;
      };
      return n === 7 ? side(1) + side(-1) : side(n > 7 ? 1 : -1);
    };
    return ok.reduce((a, b) => (worth(b) > worth(a) ? b : a));
  }
  blur(id: string, rng: Rng) {
    const foes = this.players.filter((p) => p.id !== id),
      pool = shuffle(
        foes.flatMap((p) => p.hand),
        rng,
      );
    // Sebelum kartu pertama keluar, pemegang 7 sekop sudah diketahui dari gilirannya
    if (this.rows.every((r) => !r)) {
      const i = pool.findIndex((c) => c.suit === SEKOP && urutan(c) === 7);
      const owner = this.players[this.cur];
      if (i >= 0 && owner.id !== id) {
        const [seven] = pool.splice(i, 1);
        owner.hand = [seven, ...pool.splice(0, owner.hand.length - 1)];
        for (const p of foes)
          if (p !== owner) p.hand = pool.splice(0, p.hand.length);
        return;
      }
    }
    for (const p of foes) p.hand = pool.splice(0, p.hand.length);
  }
  bot(id: string, level: BotLevel = "sedang") {
    const ok = this.playable();
    if (ok.length < 2) return this.timeout(id);
    if (slips(level, this.rng, 0.8))
      return this.act(id, { t: "play", id: pickAny(ok, this.rng).id });
    const best = this.pick(ok);
    if (level !== "sulit") return this.act(id, { t: "play", id: best.id });
    return this.act(
      id,
      ponder(
        this,
        id,
        [best, ...ok.filter((c) => c !== best)].map((c) => ({
          t: "play",
          id: c.id,
        })),
        this.rng,
        { steps: 6000, habit: true },
      ),
    );
  }
  chips() {
    return Object.fromEntries(this.players.map((p) => [p.id, p.chips]));
  }
  seat(id: string) {
    const n = this.players.find((p) => p.id === id)?.hand.length ?? 0;
    return { cards: n, called: false, score: `sisa ${n}` };
  }
  view(id: string): Omit<SevensView, "remainingMs" | "totalMs"> {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [],
      mine = this.turn === id;
    return {
      kind: "sevens",
      turn: this.turn,
      winner: this.winner,
      rows: this.rows,
      stakes: this.stakes,
      pot: this.pot,
      players: this.players.map((p) => ({
        id: p.id,
        chips: p.chips,
        passes: p.passes,
        passed: p.passed,
      })),
      hand: [...hand].sort((a, b) => a.suit - b.suit || urutan(a) - urutan(b)),
      playable: mine ? this.playable().map((c) => c.id) : [],
    };
  }
}
