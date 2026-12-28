// Duel Pendekar: susun dek dari satu perguruan, lalu adu jurus. Tiap babak kedua pendekar memilih diam-diam, dibuka bersamaan.
// Serang memotong Siasat, Tangkis menahan Serang, Siasat menembus Tangkis.
import type { BotLevel } from "./bots.js";
import { slips } from "./ponder.js";
import {
  CARDS,
  clash,
  deckProblem,
  ENERGY_MAX,
  ENERGY_START,
  HAND,
  HAND_MAX,
  hpOf,
  MAX_ROUNDS,
  poolOf,
  PRESETS,
  SCHOOLS,
  SERANG,
  SIASAT,
  TANGKIS,
  TYPE_NAME,
  type DuelCard,
  type Fighter,
  type SchoolId,
} from "./duel-cards.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { DuelLast, DuelView, GameEvent } from "./protocol.js";

interface Player extends Fighter {
  id: string;
  ready: boolean;
  hand: number[];
  deck: number[];
  /** Kartu yang sudah keluar, terlihat semua orang */
  used: number[];
  /** Pilihan babak ini: nomor kartu, -1 = tarik napas, null = belum memilih */
  pick: number | null;
  dealt: number;
  stopped: number;
  played: [number, number, number];
}
/** Memilih dek lama: ada waktu untuk membaca kartunya */
const CLOCK = { dek: 180_000, main: 40_000 };

export class Duel implements Game {
  seq = 0;
  winner: string | null = null;
  phase: DuelView["phase"] = "dek";
  round = 1;
  lagMs = 0;
  players: [Player, Player];
  last: DuelLast | null = null;
  /** Nyawa keduanya setelah tiap babak */
  private trail: [number, number][];

  constructor(
    ids: string[],
    mode: string,
    private rng: Rng,
  ) {
    need(ids.length === 2, "Duel Pendekar untuk 2 pemain");
    const max = hpOf(mode);
    this.players = ids.map((id) => ({
      id,
      ready: false,
      school: 0 as SchoolId,
      hp: max,
      max,
      energy: ENERGY_START,
      poison: 0,
      focus: 0,
      chain: false,
      hand: [],
      deck: [],
      used: [],
      pick: null,
      dealt: 0,
      stopped: 0,
      played: [0, 0, 0],
    })) as unknown as [Player, Player];
    this.trail = [[max, max]];
  }
  get turn() {
    return "";
  }
  get actors() {
    return this.winner
      ? []
      : this.players
          .filter((p) => (this.phase === "dek" ? !p.ready : p.pick === null))
          .map((p) => p.id);
  }
  get clockMs() {
    return CLOCK[this.phase];
  }
  private at(id: string) {
    const p = this.players.find((x) => x.id === id);
    need(p, "Kamu tidak ikut ronde ini");
    return p;
  }

  act(id: string, m: any): GameEvent[] {
    const p = this.at(id);
    need(!this.winner, "Rondenya sudah selesai");
    if (m?.t === "deck") {
      need(this.phase === "dek" && !p.ready, "Dekmu sudah dikunci");
      const bad = deckProblem(m.school, m.cards);
      need(!bad, bad);
      this.setup(p, m.school as SchoolId, m.cards as number[]);
      if (!this.players.every((x) => x.ready))
        return [say("{p} sudah menyusun dek", id)];
      this.phase = "main";
      this.seq++;
      this.lagMs = 1200;
      const [a, b] = this.players;
      return [
        { t: "duel", do: "start" },
        say(
          `Duel dimulai: {p} dari ${SCHOOLS[a.school].name}, {q} dari ${SCHOOLS[b.school].name}`,
          a.id,
          b.id,
        ),
      ];
    }
    need(this.phase === "main", "Susun dek dulu");
    need(p.pick === null, "Jurusmu sudah dikunci");
    if (m?.t === "rest") p.pick = -1;
    else {
      need(
        m?.t === "play" && typeof m.card === "number",
        "Pesan tidak dikenal",
      );
      need(p.hand.includes(m.card), "Kartu itu tidak ada di tanganmu");
      need(CARDS[m.card].cost <= p.energy, "Tenagamu belum cukup");
      p.pick = m.card;
    }
    return this.players.every((x) => x.pick !== null) ? this.resolve() : [];
  }
  private setup(p: Player, school: SchoolId, cards: number[]) {
    p.school = school;
    p.ready = true;
    p.deck = shuffle([...cards], this.rng);
    p.hand = p.deck.splice(0, HAND);
  }
  private draw(p: Player, n: number) {
    for (; n > 0 && p.hand.length < HAND_MAX; n--) {
      // Dek habis: kartu yang sudah keluar dikocok lagi
      if (!p.deck.length) {
        p.deck = shuffle(p.used, this.rng);
        p.used = [];
      }
      const c = p.deck.pop();
      if (c === undefined) break;
      p.hand.push(c);
    }
  }

  private resolve(): GameEvent[] {
    const [a, b] = this.players,
      cards = this.players.map((p) =>
        p.pick! < 0 ? null : CARDS[p.pick!],
      ) as [DuelCard | null, DuelCard | null];
    this.players.forEach((p, i) => {
      const c = cards[i];
      if (!c) return;
      p.hand.splice(p.hand.indexOf(c.id), 1);
      p.played[c.type]++;
    });
    const out = clash([a, b], cards);
    this.players.forEach((p, i) => {
      const o = out[i],
        c = cards[i];
      if (c) p.used.push(c.id);
      for (let n = o.discard; n > 0 && p.hand.length; n--)
        p.used.push(
          ...p.hand.splice(Math.floor(this.rng() * p.hand.length), 1),
        );
      this.draw(p, o.draw);
      this.players[1 - i].dealt += o.hurt;
      p.stopped += o.blocked;
    });
    this.last = {
      round: this.round,
      sides: this.players.map((p, i) => ({
        id: p.id,
        card: cards[i]?.id ?? -1,
        ...out[i],
      })),
    };
    this.players.forEach((p) => {
      p.pick = null;
    });
    this.trail.push([a.hp, b.hp]);
    this.seq++;
    this.lagMs = 2200;
    const ev: GameEvent[] = [{ t: "duel", do: "reveal" }];
    const cut = this.players.findIndex(
      (_, i) => cards[i] && !out[i].worked && cards[i]!.type === SIASAT,
    );
    const guard = this.players.findIndex(
      (_, i) => cards[i]?.type === TANGKIS && out[i].worked,
    );
    const slip = this.players.findIndex(
      (_, i) =>
        cards[i]?.type === SIASAT &&
        out[i].worked &&
        cards[1 - i]?.type === TANGKIS,
    );
    if (cut >= 0)
      ev.push(
        say(
          `{p} memotong siasat {q}`,
          this.players[1 - cut].id,
          this.players[cut].id,
        ),
      );
    else if (guard >= 0)
      ev.push(
        say(
          `{p} menahan serangan {q}`,
          this.players[guard].id,
          this.players[1 - guard].id,
        ),
      );
    else if (slip >= 0)
      ev.push(
        say(
          `{p} menembus tangkisan {q}`,
          this.players[slip].id,
          this.players[1 - slip].id,
        ),
      );
    else
      ev.push(
        say(
          `Babak ${this.round}: ${cards.map((c) => c?.name ?? "Tarik napas").join(" lawan ")}`,
        ),
      );
    if (a.hp <= 0 || b.hp <= 0 || this.round >= MAX_ROUNDS) {
      // Dua-duanya tumbang: yang lukanya lebih sedikit melewati batas yang menang
      this.winner = a.hp === b.hp ? "draw" : a.hp > b.hp ? a.id : b.id;
      if (a.hp > 0 && b.hp > 0) ev.push(say("Terlalu lama, duel dihentikan"));
      ev.push({ t: "win", p: this.winner });
    } else this.round++;
    return ev;
  }

  timeout(id: string): GameEvent[] {
    const p = this.at(id);
    if (this.phase === "main") return this.act(id, { t: "rest" });
    const school = Math.floor(this.rng() * SCHOOLS.length);
    return this.act(id, { t: "deck", school, cards: PRESETS[school] });
  }

  // ---------- bot ----------

  /** Bot hanya memakai yang terlihat: tangannya sendiri, angka kedua pendekar, dan kartu lawan yang sudah keluar */
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    if (this.phase === "dek") return this.timeout(id);
    const me = this.at(id),
      foe = this.players.find((p) => p !== me)!;
    const mine = [...new Set(me.hand)]
      .filter((c) => CARDS[c].cost <= me.energy)
      .concat(-1);
    const send = (c: number) =>
      this.act(id, c < 0 ? { t: "rest" } : { t: "play", card: c });
    // Mudah sering asal pilih, Sedang sesekali
    if (slips(level, this.rng, 0.75, 0.3)) {
      const cards = mine.filter((c) => c >= 0);
      return send(
        cards.length && this.rng() < 0.85
          ? cards[Math.floor(this.rng() * cards.length)]
          : -1,
      );
    }
    // Tebakan tangan lawan: peluang dia memegang tiap jurus, dihitung dari yang belum keluar
    const unseen = poolOf(foe.school).flatMap((c) => [c.id, c.id]);
    for (const c of foe.used) {
      const i = unseen.indexOf(c);
      if (i >= 0) unseen.splice(i, 1);
    }
    const theirs = [-1],
      odds = [0.6];
    for (const c of new Set(unseen)) {
      if (CARDS[c].cost > foe.energy) continue;
      theirs.push(c);
      odds.push(
        1 -
          (1 - unseen.filter((x) => x === c).length / unseen.length) **
            foe.hand.length,
      );
    }
    const table = mine.map((a) => theirs.map((b) => this.worth(me, foe, a, b)));
    const [own, their] = guess(table, odds, level === "sulit" ? 40 : 1);
    if (level === "sulit") return send(mine[sample(own, this.rng)]);
    const score = table.map(
      (row) => row.reduce((x, y, j) => x + y * their[j], 0) + this.rng() * 5,
    );
    return send(mine[score.indexOf(Math.max(...score))]);
  }
  /** Seberapa bagus keadaan setelah satu babak, dari mata `me` */
  private worth(me: Player, foe: Player, a: number, b: number): number {
    const f: [Fighter, Fighter] = [{ ...me }, { ...foe }],
      cards: [DuelCard | null, DuelCard | null] = [
        a < 0 ? null : CARDS[a],
        b < 0 ? null : CARDS[b],
      ];
    const out = clash(f, cards),
      [x, y] = f;
    if (x.hp <= 0 || y.hp <= 0)
      return x.hp === y.hp ? 0 : x.hp > y.hp ? 200 : -200;
    const side = (s: Fighter, i: number, hand: number) => {
      const size =
        Math.min(HAND_MAX, hand - (cards[i] ? 1 : 0) + out[i].draw) -
        out[i].discard;
      // Luka makin berharga saat nyawa menipis, dan racun masih akan menggigit
      return (
        2.2 * Math.sqrt(s.hp * s.max) -
        s.poison * (s.poison + 1) * 0.4 +
        Math.min(s.energy, ENERGY_MAX - 1) * 0.55 +
        size * 0.7 +
        s.focus * 0.45 +
        (s.chain ? 0.4 : 0)
      );
    };
    return side(x, 0, me.hand.length) - side(y, 1, foe.hand.length);
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: p?.hand.length ?? 0,
      called: false,
      score: this.phase === "dek" ? "" : `${Math.max(0, p?.hp ?? 0)} nyawa`,
    };
  }
  view(id: string): Omit<DuelView, "remainingMs" | "totalMs"> {
    const me = this.players.find((p) => p.id === id),
      open = this.phase === "main";
    return {
      kind: "duel",
      turn: "",
      winner: this.winner,
      phase: this.phase,
      round: this.round,
      last: this.last,
      hand: me?.hand ?? [],
      pick: me?.pick ?? null,
      // Dek sendiri boleh dilihat isinya, tapi tidak urutannya
      deck: [...(me?.deck ?? [])].sort((a, b) => a - b),
      players: this.players.map((p) => ({
        id: p.id,
        school: open || p === me ? (p.ready ? p.school : null) : null,
        ready: this.phase === "dek" ? p.ready : p.pick !== null,
        hp: p.hp,
        max: p.max,
        energy: p.energy,
        poison: p.poison,
        focus: p.focus,
        chain: p.chain,
        hand: p.hand.length,
        pile: p.deck.length,
        used: p.used,
      })),
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.players.find((p) => p.id === id)!;
    const best = this.players.reduce((a, b) => (b.stopped > a.stopped ? b : a));
    return {
      chart: {
        label: "Nyawa",
        x: "babak",
        lines: ids.map((id) => {
          const i = this.players.indexOf(of(id));
          return this.trail.map((t) => Math.max(0, t[i]));
        }),
      },
      rows: [
        { label: "Luka diberikan", v: ids.map((id) => of(id).dealt) },
        { label: "Luka ditahan", v: ids.map((id) => of(id).stopped) },
        ...[SERANG, TANGKIS, SIASAT].map((t) => ({
          label: `Jurus ${TYPE_NAME[t]}`,
          v: ids.map((id) => of(id).played[t]),
        })),
      ],
      facts: [
        { label: "Lamanya", text: `${this.round} babak`, p: "", q: "" },
        ...(best.stopped
          ? [
              {
                label: "Paling alot",
                text: `{p}, menahan ${best.stopped} luka`,
                p: best.id,
                q: "",
              },
            ]
          : []),
      ],
    };
  }
}

/** Saling menebak: lawan cenderung memilih yang merugikan kita, kita membalas tebakan itu, berulang `turns` kali.
 *  Hasilnya peluang tiap pilihan, jadi susah ditebak. `odds` = seberapa mungkin lawan memegang tiap jurus. */
function guess(
  table: number[][],
  odds: number[],
  turns: number,
): [number[], number[]] {
  const soft = (xs: number[], w: number[], t: number) => {
    const top = Math.max(...xs),
      e = xs.map((x, i) => w[i] * Math.exp((x - top) / t)),
      sum = e.reduce((a, b) => a + b, 0);
    return e.map((x) => x / sum);
  };
  const even = table.map(() => 1),
    total = odds.reduce((a, b) => a + b, 0);
  let own = even.map((x) => x / table.length),
    their = odds.map((x) => x / total);
  for (let n = 1; n <= turns; n++) {
    const k = 1 / (n + 1);
    const t = soft(
      odds.map((_, j) => -table.reduce((a, row, i) => a + row[j] * own[i], 0)),
      odds,
      3,
    );
    their = turns === 1 ? their : their.map((x, j) => x + (t[j] - x) * k);
    const m = soft(
      table.map((row) => row.reduce((a, x, j) => a + x * their[j], 0)),
      even,
      0.5,
    );
    own = own.map((x, i) => x + (m[i] - x) * k);
  }
  return [own, their];
}
function sample(weights: number[], rng: Rng): number {
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  const i = weights.findIndex((w) => (r -= w) < 0);
  return i < 0 ? 0 : i;
}
