// Juragan Permata: ambil nampan berisi permata, pekerjakan perajin supaya semuanya lebih murah, lalu buat perhiasan pesanan orang.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import {
  boxOf,
  CARDS,
  EACH,
  FIRST,
  fits,
  GEMS,
  goalOfPermata,
  KINDS,
  LATER,
  none,
  ORDERS,
  payGap,
  quote,
  REFILL,
  ROW,
  SALE_MAX,
  total,
  TRAY_MAX,
  traysFor,
  TYPES,
  type Order,
  type PermataCard,
  type Pile,
  type Purse,
  type Row,
} from "./permata-cards.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { GameEvent, PermataView } from "./protocol.js";

interface Player extends Purse {
  id: string;
  cards: number[];
  points: number;
  /** Nomor pesanan rahasia, dan sudah terpenuhi atau belum */ secret: number;
  paid: boolean;
  orders: number;
  swapped: number;
  saved: number;
}
type Move =
  { t: "take"; at: number } | { t: "buy"; row: Row; id: number; pay?: Pile };
const CLOCK = { turn: 45_000, drop: 25_000 };
const MAX_ROUNDS = 60;

export class Permata implements Game {
  seq = 0;
  winner: string | null = null;
  phase: PermataView["phase"] = "turn";
  cur: number;
  round = 1;
  lagMs = 0;
  readonly goal: number;
  players: Player[];
  bag: Pile = KINDS.map(() => EACH);
  trays: Pile[];
  decks: [number[], number[]];
  rows: [number[], number[]];
  /** Berapa giliran kartu paling kanan di tiap baris belum laku */
  age: [number, number] = [0, 0];
  /** Nomor giliran saat tiap nampan terakhir diambil; yang paling lama ditinggal bertambah isinya */
  private taken: number[];
  private turns = 0;
  /** Pesanan terbuka, dan siapa saja yang sudah memenuhinya */
  orders: { k: number; by: string[] }[];
  /** Pesanan yang tidak dipakai; pemain tidak tahu yang mana */
  private rest: number[];
  last = false;
  private first: number;

  constructor(
    ids: string[],
    mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(
      ids.length >= 2 && ids.length <= 4,
      "Juragan Permata untuk 2-4 pemain",
    );
    this.goal = goalOfPermata(mode);
    this.cur = this.first = first % ids.length;
    const deck = (row: Row) =>
      shuffle(
        CARDS.filter((c) => c.row === row).map((c) => c.id),
        rng,
      );
    this.decks = [deck(0), deck(1)];
    this.rows = [this.decks[0].splice(0, ROW), this.decks[1].splice(0, ROW)];
    const ks = shuffle(
      ORDERS.map((_, i) => i),
      rng,
    );
    this.orders = ks.splice(0, 3).map((k) => ({ k, by: [] }));
    this.players = ids.map((id) => ({
      id,
      gems: none(),
      cut: none(),
      perks: [],
      types: none(),
      crew: 0,
      cards: [],
      points: 0,
      secret: ks.pop()!,
      paid: false,
      orders: 0,
      swapped: 0,
      saved: 0,
    }));
    this.rest = ks;
    // Yang jalan ketiga dan keempat mulai dengan 1 butir lebih banyak
    this.players.forEach((p, i) =>
      this.draw(p.gems, (i - this.cur + ids.length) % ids.length < 2 ? 2 : 3),
    );
    this.trays = Array.from({ length: traysFor(ids.length) }, () =>
      this.draw(none(), 3),
    );
    this.taken = this.trays.map(() => 0);
  }
  private get me() {
    return this.players[this.cur];
  }
  get turn() {
    return this.winner ? "" : this.me.id;
  }
  get actors() {
    return this.winner ? [] : [this.me.id];
  }
  get clockMs() {
    return CLOCK[this.phase];
  }

  /** Memindahkan n butir acak dari kantong */
  private draw(to: Pile, n: number) {
    for (; n > 0; n--) {
      let r = Math.floor(this.rng() * total(this.bag));
      const g = KINDS.find((i) => (r -= this.bag[i]) < 0);
      if (g === undefined) break;
      this.bag[g]--;
      to[g]++;
    }
    return to;
  }
  /** Potongan kartu paling kanan: 1 butir, dan 1 lagi tiap satu putaran belum laku */
  private get sale(): [number, number] {
    return this.age.map((n) =>
      Math.min(SALE_MAX, 1 + Math.floor(n / this.players.length)),
    ) as [number, number];
  }
  private saleOf(row: Row, id: number) {
    return this.rows[row].at(-1) === id ? this.sale[row] : 0;
  }
  private blocked(p: Purse, c: PermataCard) {
    return !!c.perk && p.perks.includes(c.perk);
  }

  // ---------- langkah ----------

  act(id: string, m: any): GameEvent[] {
    const p = this.players.find((x) => x.id === id);
    need(p, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Rondenya sudah selesai");
    need(p === this.me, "Belum giliran kamu");
    if (this.phase === "drop") {
      const over = total(p.gems) - boxOf(p),
        xs = m?.gems;
      need(
        m?.t === "drop" &&
          Array.isArray(xs) &&
          xs.length === 5 &&
          xs.every(
            (n: unknown, i: number) =>
              Number.isInteger(n) &&
              (n as number) >= 0 &&
              (n as number) <= p.gems[i],
          ) &&
          total(xs) === over,
        `Pilih ${over} butir untuk dikembalikan`,
      );
      for (const i of KINDS) {
        p.gems[i] -= xs[i];
        this.bag[i] += xs[i];
      }
      return [
        { t: "permata", do: "drop", p: id, at: -1, card: -1, gems: [...xs] },
        say(`{p} mengembalikan ${over} butir`, id),
        ...this.next(),
      ];
    }
    if (m?.t === "take") return this.take(p, m.at);
    need(m?.t === "buy", "Pesan tidak dikenal");
    return this.buy(p, m);
  }
  private take(p: Player, at: unknown): GameEvent[] {
    const tray = typeof at === "number" ? this.trays[at] : undefined;
    need(tray && total(tray), "Pilih salah satu nampan");
    const got = [...tray];
    this.trays[at as number] = none();
    if (p.perks.includes("pendulang")) this.draw(got, 1);
    for (const i of KINDS) p.gems[i] += got[i];
    this.draw(this.trays[at as number], REFILL);
    this.taken[at as number] = this.turns + 1;
    const ev: GameEvent[] = [
      {
        t: "permata",
        do: "take",
        p: p.id,
        at: at as number,
        card: -1,
        gems: got,
      },
      say(
        `{p} mengambil ${KINDS.filter((i) => got[i])
          .map((i) => `${got[i]} ${GEMS[i].name.toLowerCase()}`)
          .join(", ")}`,
        p.id,
      ),
    ];
    if (total(p.gems) > boxOf(p)) {
      this.phase = "drop";
      this.lagMs = 500;
      this.seq++;
      return ev;
    }
    return [...ev, ...this.next()];
  }
  private buy(p: Player, m: any): GameEvent[] {
    const row = m.row as Row;
    need(
      (row === 0 || row === 1) && this.rows[row].includes(m.id),
      "Kartu itu sudah tidak ada",
    );
    const c = CARDS[m.id],
      sale = this.saleOf(row, c.id);
    need(!this.blocked(p, c), "Kamu sudah punya keahlian itu");
    const q = quote(c, p, sale);
    need(q.ok, `Permatamu kurang ${q.lack} butir`);
    const pay: Pile = m.pay ?? q.pay;
    need(
      Array.isArray(pay) &&
        pay.length === 5 &&
        pay.every((n, i) => Number.isInteger(n) && n >= 0 && n <= p.gems[i]) &&
        payGap(c, p, sale, pay) === 0,
      "Pembayarannya belum pas",
    );
    for (const i of KINDS) {
      p.gems[i] -= pay[i];
      this.bag[i] += pay[i];
    }
    p.saved += Math.max(0, total(c.cost) - total(pay));
    if (q.extra) p.swapped++;
    this.gain(p, c);
    if (sale) this.age[row] = -1;
    this.rows[row] = this.rows[row].filter((x) => x !== c.id);
    if (this.decks[row].length) this.rows[row].unshift(this.decks[row].pop()!);
    const ev: GameEvent[] = [
      { t: "permata", do: "buy", p: p.id, at: -1, card: c.id, gems: [...pay] },
      say(
        c.row
          ? `{p} membuat ${c.name}, ${c.points} poin`
          : `{p} mempekerjakan ${c.name}`,
        p.id,
      ),
    ];
    for (const o of this.orders)
      if (!o.by.includes(p.id) && fits(ORDERS[o.k], p)) {
        const n = o.by.length ? LATER : FIRST;
        o.by.push(p.id);
        this.earn(p, n);
        ev.push(
          { t: "permata", do: "order", p: p.id, at: o.k, card: -1, gems: [] },
          say(`{p} memenuhi pesanan ${ORDERS[o.k].name}, +${n} poin`, p.id),
        );
      }
    if (!p.paid && fits(ORDERS[p.secret], p)) {
      p.paid = true;
      this.earn(p, FIRST);
      ev.push(
        {
          t: "permata",
          do: "order",
          p: p.id,
          at: p.secret,
          card: -1,
          gems: [],
        },
        say(
          `{p} memenuhi pesanan rahasia ${ORDERS[p.secret].name}, +${FIRST} poin`,
          p.id,
        ),
      );
    }
    this.lagMs = ev.length > 2 ? 1100 : 500;
    return [...ev, ...this.next()];
  }
  private gain(p: Player, c: PermataCard) {
    p.cards.push(c.id);
    p.points += c.points;
    if (c.row) p.types[c.type]++;
    else {
      p.crew++;
      if (c.perk) p.perks.push(c.perk);
      else p.cut[c.gem]++;
    }
  }
  private earn(p: Player, n: number) {
    p.points += n;
    p.orders++;
  }

  /** Giliran berikutnya. Nampan yang paling lama ditinggal dapat 1 butir, dan kartu paling kanan makin dekat ke potongan berikutnya */
  private next(): GameEvent[] {
    const ev: GameEvent[] = [],
      done = this.me;
    this.phase = "turn";
    this.seq++;
    this.turns++;
    this.age = [this.age[0] + 1, this.age[1] + 1];
    const old = this.trays.reduce(
      (a, t, i) =>
        total(t) < TRAY_MAX && (a < 0 || this.taken[i] < this.taken[a]) ? i : a,
      -1,
    );
    if (old >= 0) this.draw(this.trays[old], 1);
    if (!this.last && done.points >= this.goal) {
      this.last = true;
      if ((this.cur + 1) % this.players.length !== this.first)
        ev.push(
          say(`Putaran terakhir! {p} sudah ${done.points} poin`, done.id),
        );
    }
    this.cur = (this.cur + 1) % this.players.length;
    if (this.cur !== this.first) return ev;
    if (this.last || this.round >= MAX_ROUNDS) {
      const top = this.ranked()[0];
      if (!this.last)
        ev.push(say("Terlalu lama, toko tutup. {p} yang paling maju", top.id));
      this.winner = top.id;
      ev.push({ t: "win", p: top.id });
      return ev;
    }
    this.round++;
    return ev;
  }
  /** Poin terbanyak; kalau sama, kartunya paling sedikit, lalu sisa permatanya paling banyak, lalu yang jalan lebih belakang */
  private ranked() {
    const late = (p: Player) =>
      (this.players.indexOf(p) - this.first + this.players.length) %
      this.players.length;
    return [...this.players].sort(
      (a, b) =>
        b.points - a.points ||
        a.cards.length - b.cards.length ||
        total(b.gems) - total(a.gems) ||
        late(b) - late(a),
    );
  }

  // ---------- otomatis ----------

  /** Perkiraan kekuatan: poin, potongan harga selama permainan masih panjang, pesanan yang hampir jadi, dan kartu yang hampir terbeli */
  private worth(
    p: Purse & { id: string; points: number; secret: number; paid: boolean },
    left: number,
    gone = -1,
  ): number {
    let v = p.points + total(p.gems) * 0.08;
    for (const i of KINDS)
      v += [0, 2.2, 3.7, 4.6, 5, 5.2][Math.min(5, p.cut[i])] * left;
    v += p.perks.length * 1.2 * left;
    for (const o of this.orders)
      if (!o.by.includes(p.id))
        v += near(ORDERS[o.k], p) * (o.by.length ? LATER : FIRST) * 0.6;
    if (!p.paid) v += near(ORDERS[p.secret], p) * FIRST * 0.6;
    let a = 0,
      b = 0;
    for (const row of [0, 1] as Row[])
      for (const id of this.rows[row]) {
        if (id === gone) continue;
        const c = CARDS[id];
        if (this.blocked(p, c)) continue;
        const q = quote(c, p, this.saleOf(row, id)),
          n =
            (c.points + (row ? 0.6 : 2 * left)) /
            (1.6 + (q.ok ? 0 : 0.5 + q.lack * 0.45) + total(q.pay) * 0.05);
        if (n > a) {
          b = a;
          a = n;
        } else if (n > b) b = n;
      }
    return v + a * 1.6 + b * 0.64;
  }
  private get left() {
    return Math.max(
      0.05,
      1 - Math.max(...this.players.map((p) => p.points)) / this.goal,
    );
  }
  /** Butir yang paling tidak dibutuhkan, sebanyak yang harus dikembalikan */
  private spare(p: Player): Pile {
    const out = none(),
      left = this.left,
      gems = [...p.gems];
    for (let n = total(gems) - boxOf(p); n > 0; n--) {
      let k = -1,
        best = -Infinity;
      for (const i of KINDS)
        if (gems[i]) {
          gems[i]--;
          const v = this.worth({ ...p, gems }, left);
          gems[i]++;
          if (v > best) {
            best = v;
            k = i;
          }
        }
      gems[k]--;
      out[k]++;
    }
    return out;
  }
  /** Semua langkah yang sah, dari yang paling menjanjikan */
  private plan(p: Player): Move[] {
    const left = this.left,
      all: { v: number; m: Move }[] = [],
      box = boxOf(p);
    this.trays.forEach((t, at) => {
      if (!total(t)) return;
      const gems = p.gems.map((n, i) => n + t[i]),
        over = total(gems) - box;
      all.push({
        v: this.worth({ ...p, gems }, left) - Math.max(0, over) * 0.35,
        m: { t: "take", at },
      });
    });
    for (const row of [0, 1] as Row[])
      for (const id of this.rows[row]) {
        const c = CARDS[id];
        if (this.blocked(p, c)) continue;
        const q = quote(c, p, this.saleOf(row, id));
        if (!q.ok) continue;
        const x = {
          ...p,
          gems: p.gems.map((n, i) => n - q.pay[i]),
          cut: [...p.cut],
          perks: [...p.perks],
          types: [...p.types],
          cards: [...p.cards],
        };
        this.gain(x, c);
        let bonus = 0;
        for (const o of this.orders)
          if (!o.by.includes(p.id) && fits(ORDERS[o.k], x))
            bonus += (o.by.length ? LATER : FIRST) * 0.4;
        if (!p.paid && fits(ORDERS[p.secret], x)) bonus += FIRST * 0.4;
        all.push({
          v: this.worth(x, left, id) + bonus,
          m: { t: "buy", row, id },
        });
      }
    return all.sort((a, b) => b.v - a.v).map((x) => x.m);
  }
  timeout(id: string): GameEvent[] {
    const p = this.me;
    if (this.phase === "drop")
      return this.act(id, { t: "drop", gems: this.spare(p) });
    // Habis waktu: nampan yang paling penuh
    return this.act(id, {
      t: "take",
      at: this.trays.reduce(
        (a, t, i) => (total(t) > total(this.trays[a]) ? i : a),
        0,
      ),
    });
  }
  blur(id: string, rng: Rng) {
    for (const d of this.decks) shuffle(d, rng);
    const foes = this.players.filter((p) => p.id !== id && !p.paid),
      pool = shuffle([...this.rest, ...foes.map((p) => p.secret)], rng);
    for (const p of foes) p.secret = pool.pop()!;
    this.rest = pool;
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    if (this.phase === "drop") return this.timeout(id);
    const all = this.plan(this.me);
    if (slips(level, this.rng, 0.3, 0.06))
      return this.act(id, pickAny(all, this.rng));
    if (level !== "sulit") return this.act(id, all[0]);
    const share = (g: Permata) => {
      if (g.winner) return Number(g.winner === id);
      const left = g.left,
        v = g.players.map((p) => Math.exp(g.worth(p, left) / 4)),
        i = g.players.findIndex((p) => p.id === id);
      return v[i] / v.reduce((a, b) => a + b, 0);
    };
    return this.act(
      id,
      ponder<Permata, Move>(this, id, all.slice(0, 5), this.rng, {
        steps: 500,
        depth: this.players.length * 4,
        habit: true,
        score: share,
      }),
    );
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: p?.cards.length ?? 0,
      called: false,
      score: `${p?.points ?? 0} poin`,
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.players.find((x) => x.id === id)!,
      best = this.players.reduce((a, b) => (b.saved > a.saved ? b : a));
    const kind = (id: string) =>
        TYPES.map((name, i) => ({ name, n: of(id).types[i] })).reduce((a, b) =>
          b.n > a.n ? b : a,
        ),
      fan = this.players
        .map((p) => ({ p, k: kind(p.id) }))
        .reduce((a, b) => (b.k.n > a.k.n ? b : a));
    return {
      rows: [
        {
          label: "Perhiasan",
          v: ids.map((id) => of(id).cards.length - of(id).crew),
        },
        { label: "Perajin", v: ids.map((id) => of(id).crew) },
        { label: "Pesanan terpenuhi", v: ids.map((id) => of(id).orders) },
        { label: "Butir dihemat", v: ids.map((id) => of(id).saved) },
      ],
      facts: [
        { label: "Lamanya", text: `${this.round} putaran`, p: "", q: "" },
        ...(best.saved
          ? [
              {
                label: "Paling pintar menawar",
                text: `{p}, hemat ${best.saved} butir`,
                p: best.id,
                q: "",
              },
            ]
          : []),
        ...(fan.k.n > 1
          ? [
              {
                label: "Spesialis",
                text: `{p}, ${fan.k.n} ${fan.k.name.toLowerCase()}`,
                p: fan.p.id,
                q: "",
              },
            ]
          : []),
      ],
    };
  }
  view(id: string): Omit<PermataView, "remainingMs" | "totalMs"> {
    return {
      kind: "permata",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      goal: this.goal,
      round: this.round,
      last: this.last,
      trays: this.trays,
      bag: total(this.bag),
      rows: this.rows,
      decks: [this.decks[0].length, this.decks[1].length],
      sale: this.sale,
      orders: this.orders,
      players: this.players.map((p) => ({
        id: p.id,
        gems: p.gems,
        cut: p.cut,
        perks: p.perks,
        types: p.types,
        crew: p.crew,
        cards: p.cards,
        points: p.points,
        secret: p.id === id || p.paid || this.winner ? p.secret : null,
        paid: p.paid,
      })),
    };
  }
}
/** Sejauh mana pesanan ini terpenuhi, 0-1; yang tinggal sedikit jauh lebih berharga */
function near(o: Order, p: Purse) {
  let have = 0,
    all = 0;
  if (o.crew) {
    all = o.crew;
    have = Math.min(o.crew, p.crew);
  } else if (o.mix) {
    all = o.mix;
    have = Math.min(o.mix, p.cut.filter((n) => n > 0).length);
  } else
    for (let i = 0; i < 4; i++) {
      all += o.need[i];
      have += Math.min(o.need[i], p.types[i]);
    }
  return (have / all) ** 2;
}
