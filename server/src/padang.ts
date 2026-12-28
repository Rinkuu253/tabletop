// Nasi Padang: semua orang mengambil satu hidangan dari bakinya bersamaan, lalu bakinya digeser ke sebelah.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import {
  billOf,
  DISH_IDS,
  DISHES,
  HOT_COST,
  HOT_OK,
  TRAY,
  type Bill,
  type Dish,
  type DishCard,
} from "./padang-cards.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { GameEvent, PadangView } from "./protocol.js";

/** seen: yang sudah pernah memegang baki ini. Semua yang diambil terbuka, jadi mereka tahu persis sisanya */
interface Tray {
  cards: DishCard[];
  seen: string[];
}
interface Player {
  id: string;
  plate: DishCard[];
  /** Pilihan yang belum dibuka */ pick: string[];
  /** Jatah Tambuah masih ada */ extra: boolean;
  /** Nilai tiap babak yang sudah selesai */ scores: number[];
  hot: number;
  ok: boolean;
}
const PICK_MS = 35_000,
  BILL_MS = 14_000;

export class Padang implements Game {
  seq = 0;
  winner: string | null = null;
  phase: PadangView["phase"] = "pick";
  round = 0;
  /** Urutan kursi. Baki ke-i sedang dipegang pemain ke-i */
  players: Player[];
  trays: Tray[] = [];
  /** Sisa tumpukan babak ini; tidak pernah dibagikan lagi sampai dikocok */
  private rest: DishCard[] = [];
  /** Yang keluar bersamaan barusan */
  private last: { p: string; kinds: Dish[] }[] = [];
  private turnNo = 0;
  private bots: string[] = [];
  private best = { p: "", n: 0 };
  readonly clockMs = PICK_MS;
  readonly pauseMs = BILL_MS;

  constructor(
    ids: string[],
    readonly rounds: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 6, "Nasi Padang untuk 2-6 pemain");
    this.players = ids.map((id) => ({
      id,
      plate: [],
      pick: [],
      extra: true,
      scores: [],
      hot: 0,
      ok: false,
    }));
    this.deal();
  }
  private deal() {
    this.round++;
    this.turnNo = 0;
    this.last = [];
    let no = 0;
    const deck = shuffle(
      DISH_IDS.flatMap((kind) =>
        Array.from({ length: DISHES[kind].n }, () => kind),
      ),
      this.rng,
    ).map((kind) => ({ id: `d${this.round}-${no++}`, kind }));
    this.trays = this.players.map((p) => ({
      cards: deck.splice(0, TRAY[this.players.length]),
      seen: [p.id],
    }));
    this.rest = deck;
    for (const p of this.players) {
      p.plate = [];
      p.pick = [];
      p.ok = false;
    }
    this.phase = "pick";
    this.seq++;
  }
  crew(bots: string[], away: string[]) {
    this.bots = [...bots, ...away];
  }
  get turn() {
    return "";
  }
  /** Baki bisa habis duluan di depan orang yang sebelahnya memakai Tambuah; dia tinggal menunggu */
  get actors() {
    return this.winner || this.phase !== "pick"
      ? []
      : this.players
          .filter((p, i) => !p.pick.length && this.trays[i].cards.length)
          .map((p) => p.id);
  }
  /** Waktu melihat yang barusan diambil semua orang */
  get lagMs() {
    return this.turnNo ? 1100 : 600;
  }

  private shared(i: number) {
    return this.players.some(
      (p, k) => k !== i && p.plate.some((c) => c.kind === "kakap"),
    );
  }
  bill(i: number): Bill {
    return billOf(
      this.players[i].plate.map((c) => c.kind),
      this.shared(i),
    );
  }
  /** Poin yang sudah pasti ditambah piring sekarang */
  total(i: number) {
    return (
      this.players[i].scores.reduce((a, b) => a + b, 0) +
      (this.phase === "pick" ? this.bill(i).total : 0)
    );
  }

  act(id: string, m: any): GameEvent[] {
    const i = this.players.findIndex((x) => x.id === id),
      p = this.players[i];
    need(p, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Permainannya sudah selesai");
    if (m?.t === "ok") {
      need(this.phase === "bill", "Belum waktunya");
      p.ok = true;
      return this.players.every((x) => x.ok || this.bots.includes(x.id))
        ? this.step()
        : [];
    }
    need(m?.t === "pick", "Pesan tidak dikenal");
    need(this.phase === "pick", "Babaknya sudah selesai");
    need(
      Array.isArray(m.ids) &&
        (m.ids.length === 1 || m.ids.length === 2) &&
        new Set(m.ids).size === m.ids.length,
      "Pilih satu hidangan",
    );
    need(m.ids.length === 1 || p.extra, "Jatah Tambuah sudah terpakai");
    need(
      m.ids.every((x: unknown) => this.trays[i].cards.some((c) => c.id === x)),
      "Hidangan itu tidak ada di bakimu",
    );
    p.pick = m.ids; // boleh diganti selama yang lain belum selesai memilih
    return this.actors.length ? [] : this.serve();
  }
  /** Semua pilihan dibuka, lalu bakinya digeser */
  private serve(): GameEvent[] {
    const out: GameEvent[] = [],
      before = this.players.map(
        (_, i) =>
          this.shared(i) &&
          this.players[i].plate.some((c) => c.kind === "kakap"),
      );
    this.last = this.players.flatMap((p, i) => {
      if (!p.pick.length) return [];
      const got = p.pick.map((x) =>
        this.trays[i].cards.find((c) => c.id === x)!,
      );
      this.trays[i].cards = this.trays[i].cards.filter((c) => !got.includes(c));
      p.plate.push(...got);
      if (got.length > 1) {
        p.extra = false;
        out.push(say("{p} tambuah ciek! Ambil dua sekaligus", p.id));
      }
      p.pick = [];
      return [{ p: p.id, kinds: got.map((c) => c.kind) }];
    });
    out.unshift({ t: "padang", do: "serve", got: this.last });
    const clash = this.players.filter(
      (p, i) =>
        !before[i] && this.shared(i) && p.plate.some((c) => c.kind === "kakap"),
    );
    if (clash.length)
      out.push(
        say("Kepala Kakap jadi rebutan, nilainya turun untuk semua yang punya"),
      );
    this.turnNo++;
    this.seq++;
    if (this.trays.every((t) => !t.cards.length)) {
      this.players.forEach((p, i) => {
        const b = this.bill(i);
        p.scores.push(b.total);
        p.hot += b.hot;
        if (b.total > this.best.n) this.best = { p: p.id, n: b.total };
      });
      this.phase = "bill";
      out.push(
        { t: "padang", do: "bill", got: [] },
        say(`Babak ${this.round} selesai, waktunya hitung piring`),
      );
      return out;
    }
    this.trays =
      this.dir > 0
        ? [this.trays.at(-1)!, ...this.trays.slice(0, -1)]
        : [...this.trays.slice(1), this.trays[0]];
    this.trays.forEach((t, i) => {
      const id = this.players[i].id;
      if (!t.seen.includes(id)) t.seen.push(id);
    });
    // Bertiga atau lebih, baki kosong bisa sampai ke semua yang tersisa kecuali yang belum; actors mengurusnya
    return out;
  }
  /** 1 = baki digeser ke kursi berikutnya, -1 = ke sebelumnya */
  get dir() {
    return this.round % 2 ? 1 : -1;
  }

  step(): GameEvent[] {
    if (this.round < this.rounds) {
      this.deal();
      return [
        say(`Babak ${this.round}, baki sekarang digeser ke arah sebaliknya`),
      ];
    }
    const sum = (p: Player) => p.scores.reduce((a, b) => a + b, 0);
    // Seri: yang paling sedikit cabainya, lalu nilai babak terakhir
    const order = [...this.players].sort(
        (a, b) =>
          sum(b) - sum(a) ||
          a.hot - b.hot ||
          b.scores.at(-1)! - a.scores.at(-1)!,
      ),
      [a, b] = order;
    this.winner =
      sum(a) === sum(b) &&
      a.hot === b.hot &&
      a.scores.at(-1) === b.scores.at(-1)
        ? "draw"
        : a.id;
    this.seq++;
    return [
      ...(this.winner !== "draw" && sum(a) === sum(b)
        ? [say("Poinnya seri, {p} menang karena piringnya lebih adem", a.id)]
        : []),
      { t: "win", p: this.winner },
    ];
  }

  // ---------- bot ----------

  /** Taksiran nilai satu hidangan: tambahan poinnya sekarang, dan kemungkinannya nanti */
  private value(i: number, kind: Dish): number {
    const p = this.players[i],
      plate = p.plate.map((c) => c.kind),
      now = this.bill(i),
      left = this.trays[i].cards.length - 1;
    const next = billOf([...plate, kind], this.shared(i)),
      has = (k: Dish) => plate.filter((x) => x === k).length;
    const mains = plate.filter((k) => DISHES[k].sort === "lauk").length,
      room = now.seats - mains,
      late = Math.min(1, left / 5);
    let v = next.total - now.total;
    const d = DISHES[kind];
    if (d.sort === "lauk") {
      if (room <= 0) v += 2.5 * late;
      if (kind === "kakap" && !this.shared(i)) v -= 2.5 * late;
    }
    if (d.hot > 0)
      v -=
        Math.min(d.hot, Math.max(0, now.hot + d.hot + 1.5 * late - HOT_OK)) *
        HOT_COST *
        late *
        0.6;
    if (kind === "nasi")
      v += room <= 0 ? 6 * late : room === 1 ? 3.5 * late : 1.2 * late;
    if (kind === "sambal") v += Math.min(now.seats, 4) * 0.7 * late;
    if (kind === "esteh") v += (now.hot >= 2 ? 2.2 : 1) * late;
    if (d.sort === "sayur") v += (has(kind) ? 0.6 : 2.4) * late;
    if (kind === "perkedel") v += [2.2, 3, 0, 2][has("perkedel") % 3] * late;
    if (kind === "kerupuk") v += 1.8 * late;
    return v;
  }
  /** Hidangan di baki ini dari yang paling menarik; yang kembar cukup satu */
  private ranked(i: number) {
    const seen = new Set<Dish>();
    return this.trays[i].cards
      .filter((c) => !seen.has(c.kind) && seen.add(c.kind))
      .map((c) => ({ c, v: this.value(i, c.kind) }))
      .sort((a, b) => b.v - a.v);
  }
  timeout(id: string): GameEvent[] {
    return this.bot(id);
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    const i = this.players.findIndex((x) => x.id === id),
      tray = this.trays[i].cards;
    if (slips(level, this.rng, 0.6, 0.1))
      return this.act(id, { t: "pick", ids: [pickAny(tray, this.rng).id] });
    const top = this.ranked(i),
      plain = { t: "pick", ids: [top[0].c.id] };
    // Pasangan terbaik, termasuk dua kartu kembar
    const mate = tray
      .filter((c) => c !== top[0].c)
      .map((c) => ({ c, v: this.pairValue(i, top[0].c.kind, c.kind) }))
      .sort((a, b) => b.v - a.v)[0];
    const pair =
      this.players[i].extra && mate
        ? { t: "pick", ids: [top[0].c.id, mate.c.id] }
        : null;
    const good =
      pair &&
      mate.v >= (this.round === this.rounds ? 4.5 - this.turnNo * 0.3 : 7);
    if (level !== "sulit") return this.act(id, good ? pair : plain);
    const moves = [
      good ? pair : plain,
      ...(pair ? [good ? plain : pair] : []),
      ...top.slice(1, 5).map((x) => ({ t: "pick", ids: [x.c.id] })),
    ];
    const round = this.round;
    return this.act(
      id,
      ponder(this, id, moves, this.rng, {
        steps: 700,
        depth: 80,
        done: (g) => g.phase === "bill" || g.round !== round,
        score: (g) => {
          const mine = g.total(i),
            foe = Math.max(
              ...g.players.map((_, k) => (k === i ? -99 : g.total(k))),
            );
          return Math.max(
            0,
            Math.min(
              1,
              0.5 +
                (mine * 1.5 - foe * 0.5 - this.total(i)) / 90 +
                (g.players[i].extra && round < this.rounds ? 0.05 : 0),
            ),
          );
        },
      }),
    );
  }
  private pairValue(i: number, a: Dish, b: Dish) {
    const p = this.players[i],
      solo = this.value(i, b);
    const plate = p.plate.map((c) => c.kind),
      sh = this.shared(i);
    return (
      solo +
      (billOf([...plate, a, b], sh).total - billOf([...plate, a], sh).total) -
      (billOf([...plate, b], sh).total - billOf(plate, sh).total)
    );
  }
  /** Mengacak yang belum pernah dilihat pemain ini: baki yang belum lewat, sisa tumpukan, dan pilihan orang yang belum dibuka */
  blur(id: string, rng: Rng) {
    const dark = this.trays.filter((t) => !t.seen.includes(id)),
      pool = shuffle([...this.rest, ...dark.flatMap((t) => t.cards)], rng);
    for (const t of dark) t.cards = pool.splice(0, t.cards.length);
    this.rest = pool;
    this.players.forEach((p, i) => {
      if (p.id !== id && p.pick.length)
        p.pick = [pickAny(this.trays[i].cards, rng).id];
    });
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const i = this.players.findIndex((x) => x.id === id);
    return {
      cards: this.players[i]?.plate.length ?? 0,
      called: false,
      score: `${i < 0 ? 0 : this.total(i)} poin`,
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.players.find((x) => x.id === id)!;
    return {
      chart: {
        label: "Poin",
        x: "Babak",
        lines: ids.map((id) =>
          of(id).scores.reduce((a, n) => [...a, a.at(-1)! + n], [0]),
        ),
      },
      rows: [
        ...Array.from({ length: this.rounds }, (_, r) => ({
          label: `Babak ${r + 1}`,
          v: ids.map((id) => of(id).scores[r] ?? 0),
        })),
        { label: "Cabai di piring", v: ids.map((id) => of(id).hot) },
      ],
      facts: this.best.n
        ? [
            {
              label: "Piring paling mantap",
              text: `{p}, ${this.best.n} poin`,
              p: this.best.p,
              q: "",
            },
          ]
        : [],
    };
  }
  view(id: string): Omit<PadangView, "remainingMs" | "totalMs"> {
    const i = this.players.findIndex((x) => x.id === id),
      n = this.players.length,
      me = this.players[i];
    return {
      kind: "padang",
      turn: "",
      winner: this.winner,
      phase: this.phase,
      round: this.round,
      rounds: this.rounds,
      no: this.turnNo,
      tray: this.trays[i]?.cards ?? [],
      pick: me?.pick ?? [],
      extra: !!me?.extra,
      ok: !!me?.ok,
      waiting: this.actors,
      from: i < 0 ? "" : this.players[(i - this.dir + n) % n].id,
      to: i < 0 ? "" : this.players[(i + this.dir + n) % n].id,
      dir: this.dir,
      last: this.last,
      players: this.players.map((p, k) => ({
        id: p.id,
        plate: p.plate,
        extra: p.extra,
        scores: p.scores,
        total: this.total(k),
        bill: this.bill(k),
      })),
    };
  }
}
