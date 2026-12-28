// Kereta Nusantara: kumpulkan muatan dari peron, bangun jalur antar kota, sambungkan rute rahasia, dan rebut pesanan kilat.
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { BotLevel } from "./bots.js";
import { pickAny, ponder, slips } from "./ponder.js";
import {
  CITIES,
  COPIES,
  DECK_TAKE,
  HAND_START,
  KEEP,
  KERETA,
  keretaMode,
  LAST_REL,
  LATE,
  LINE_POINTS,
  LINES,
  LOOK,
  MASINIS,
  MUATAN,
  NUMPANG,
  ownersMax,
  payments,
  PERON,
  PERON_MAX,
  PESANAN,
  priceOf,
  reach,
  route,
  RUTE,
  total,
  widest,
  WILAYAH_POINTS,
  wrongPay,
  type Rute,
} from "./kereta-map.js";
import type { GameEvent, KeretaResult, KeretaView } from "./protocol.js";

interface Player {
  id: string;
  hand: number[];
  routes: number[];
  /** Rute yang sedang ditawarkan, belum tentu disimpan */ offer: number[];
  rel: number;
  track: number;
  orders: number[];
}
const CLOCK = { pick: 60_000, turn: 45_000, choose: 40_000 };
/** Pengaman kalau semua orang cuma menimbun kartu */
const MAX_ROUNDS = 90;
const none = () => Array<number>(7).fill(0);
/** "2 Teh, 1 Masinis" */
const list = (xs: readonly number[]) =>
  xs.flatMap((n, k) => (n ? [`${n} ${MUATAN[k].name}`] : [])).join(", ");
export const cityPair = (r: { a: number; b: number }) =>
  `${CITIES[r.a].name}-${CITIES[r.b].name}`;

export class Kereta implements Game {
  seq = 0;
  winner: string | null = null;
  phase: KeretaView["phase"] = "pick";
  cur: number;
  round = 1;
  lagMs = 0;
  players: Player[];
  deck: number[];
  pile: number[] = [];
  perons: number[][] = [];
  /** Pemilik tiap jalur, urut yang duluan membangun */
  owners: string[][] = LINES.map(() => []);
  routeDeck: number[];
  orderDeck: number[];
  orders: number[] = [];
  /** Giliran yang tersisa setelah peluit terakhir; null = belum berbunyi */
  last: number | null = null;
  result: KeretaResult[] | null = null;
  recent: { p: string; line: number } | null = null;
  private turns = 0;

  constructor(
    ids: string[],
    mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(
      ids.length >= 2 && ids.length <= 5,
      "Kereta Nusantara untuk 2-5 pemain",
    );
    const set = KERETA[keretaMode(mode)];
    this.deck = shuffle(
      COPIES.flatMap((n, k) => Array<number>(n).fill(k)),
      rng,
    );
    this.routeDeck = shuffle(
      RUTE.map((_, i) => i),
      rng,
    );
    this.orderDeck = shuffle(
      PESANAN.map((_, i) => i),
      rng,
    ).slice(0, set.orders);
    this.cur = first % ids.length;
    this.players = ids.map((id, i) => {
      // Yang jalan belakangan mulai dengan kartu lebih banyak
      const hand = none(),
        after = (i - this.cur + ids.length) % ids.length;
      for (const k of this.deck.splice(0, HAND_START + LATE[after])) hand[k]++;
      return {
        id,
        hand,
        routes: [],
        offer: this.routeDeck.splice(0, set.deal),
        rel: set.rel[ids.length],
        track: 0,
        orders: [],
      };
    });
    this.perons = Array.from({ length: PERON }, (_, i) =>
      this.deck.splice(0, i + 1),
    );
    this.orders = this.orderDeck.splice(0, 2);
  }
  private get me() {
    return this.players[this.cur];
  }
  get actors() {
    return this.winner
      ? []
      : this.phase === "pick"
        ? this.players.filter((p) => p.offer.length).map((p) => p.id)
        : [this.me.id];
  }
  get turn() {
    return this.winner || this.phase === "pick" ? "" : this.me.id;
  }
  get clockMs() {
    return CLOCK[this.phase];
  }

  private card(): number | undefined {
    if (!this.deck.length) {
      this.deck = shuffle(this.pile, this.rng);
      this.pile = [];
    }
    return this.deck.shift();
  }
  private has(p: Player) {
    return (l: number) => this.owners[l].includes(p.id);
  }
  /** Kenapa jalur ini tidak bisa dibangun pemain itu; "" = bisa kalau kartunya cukup */
  private shut(p: Player, l: number): string {
    const o = this.owners[l];
    return o.includes(p.id)
      ? "Jalur ini sudah punyamu"
      : o.length >= ownersMax(this.players.length)
        ? "Jalur ini sudah diambil"
        : LINES[l].n > p.rel
          ? "Relmu tidak cukup"
          : "";
  }
  private done(p: Player, r: Rute) {
    return reach(r.a, this.has(p)).has(r.b);
  }
  /** Poin yang terlihat semua orang */
  private open(p: Player) {
    return p.track + total(p.orders.map((o) => PESANAN[o].v));
  }

  // ---------- langkah ----------

  act(id: string, m: any): GameEvent[] {
    const p = this.players.find((x) => x.id === id);
    need(p, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Rondenya sudah selesai");
    need(
      this.actors.includes(id),
      this.phase === "pick"
        ? "Tunggu yang lain memilih rute"
        : "Belum giliran kamu",
    );
    if (this.phase !== "turn") return this.keep(p, m);
    if (m?.t === "peron") {
      const cards = this.perons[m.i];
      need(Number.isInteger(m.i) && cards?.length, "Peron itu kosong");
      const got = none();
      for (const k of cards) {
        p.hand[k]++;
        got[k]++;
      }
      this.perons[m.i] = [];
      this.fill();
      return [
        { t: "kereta", do: "take", p: id, line: -1, cards: got },
        say(`{p} ambil ${list(got)}`, id),
        ...this.next(),
      ];
    }
    if (m?.t === "deck") {
      let n = 0;
      for (; n < DECK_TAKE; n++) {
        const k = this.card();
        if (k === undefined) break;
        p.hand[k]++;
      }
      need(n, "Tumpukannya habis");
      return [
        { t: "kereta", do: "deck", p: id, line: -1, cards: [] },
        say(`{p} ambil ${n} kartu tertutup`, id),
        ...this.next(),
      ];
    }
    if (m?.t === "rute") {
      need(this.routeDeck.length, "Kartu rutenya habis");
      p.offer = this.routeDeck.splice(0, LOOK);
      this.go("choose");
      return [
        { t: "kereta", do: "rute", p: id, line: -1, cards: [] },
        say("{p} melihat rute baru", id),
      ];
    }
    if (m?.t === "pass") {
      need(this.stuck(p), "Masih ada yang bisa kamu lakukan");
      return [say("{p} lewat", id), ...this.next()];
    }
    need(m?.t === "build", "Pesan tidak dikenal");
    return this.build(p, m.line, m.pay);
  }
  private stuck(p: Player) {
    return (
      !this.deck.length &&
      !this.pile.length &&
      this.perons.every((x) => !x.length) &&
      !this.routeDeck.length &&
      !LINES.some(
        (_, l) =>
          !this.shut(p, l) &&
          payments(p.hand, l, this.owners[l].length > 0).length,
      )
    );
  }

  private keep(p: Player, m: any): GameEvent[] {
    const least = Math.min(this.phase === "pick" ? KEEP : 1, p.offer.length),
      ids: unknown[] = Array.isArray(m?.ids) ? m.ids : [];
    need(m?.t === "keep", "Pilih rutemu dulu");
    need(
      new Set(ids).size === ids.length &&
        ids.every((x) => p.offer.includes(x as number)),
      "Rute itu tidak ditawarkan ke kamu",
    );
    need(ids.length >= least, `Simpan paling sedikit ${least} rute`);
    this.routeDeck.push(
      ...shuffle(
        p.offer.filter((r) => !ids.includes(r)),
        this.rng,
      ),
    );
    p.routes.push(...(ids as number[]));
    p.offer = [];
    const ev = [say(`{p} menyimpan ${ids.length} rute`, p.id)];
    if (this.phase === "choose") return [...ev, ...this.next()];
    // Memilih bersamaan: waktu yang lain tidak diulang
    if (this.players.every((x) => !x.offer.length)) this.go("turn", 600);
    return ev;
  }

  private build(p: Player, l: unknown, pay: unknown): GameEvent[] {
    need(typeof l === "number" && LINES[l], "Pilih jalurnya dulu");
    const why = this.shut(p, l);
    need(!why, why);
    const second = this.owners[l].length > 0;
    need(
      Array.isArray(pay) &&
        pay.length === 7 &&
        pay.every((x, k) => Number.isInteger(x) && x >= 0 && x <= p.hand[k]),
      "Kartumu tidak cukup",
    );
    const cards = pay as number[],
      bad = wrongPay(l, cards, second);
    need(!bad, bad);
    cards.forEach((n, k) => {
      p.hand[k] -= n;
      for (let i = 0; i < n; i++) this.pile.push(k);
    });
    this.owners[l].push(p.id);
    p.rel -= LINES[l].n;
    p.track += LINE_POINTS[LINES[l].n];
    this.recent = { p: p.id, line: l };
    this.fill(false);
    const ev: GameEvent[] = [
      { t: "kereta", do: "build", p: p.id, line: l, cards: [...cards] },
      say(
        `{p} membangun ${cityPair(LINES[l])}, ${LINE_POINTS[LINES[l].n]} poin`,
        p.id,
      ),
    ];
    // Pesanan pengganti yang sudah tersambung dilewati, jadi tiap pesanan selalu harus direbut
    for (let i = 0; i < this.orders.length; i++) {
      const o = PESANAN[this.orders[i]];
      if (!this.done(p, o)) continue;
      p.orders.push(this.orders[i]);
      ev.push(
        { t: "kereta", do: "order", p: p.id, line: l, cards: [] },
        say(`{p} merebut pesanan kilat ${cityPair(o)}, ${o.v} poin`, p.id),
      );
      const k = this.orderDeck.findIndex(
        (x) => !this.players.some((q) => this.done(q, PESANAN[x])),
      );
      if (k < 0) this.orders.splice(i--, 1);
      else [this.orders[i]] = this.orderDeck.splice(k, 1);
    }
    if (p.rel <= LAST_REL && this.last === null) {
      const n = this.players.length;
      this.last = n - (this.turns % n) + n;
      ev.push(
        say(
          "Peluit terakhir! Rel {p} hampir habis, tinggal satu putaran penuh lagi",
          p.id,
        ),
      );
    }
    return [...ev, ...this.next()];
  }
  /** Peron yang kosong diisi lagi, dan setelah ada yang mengambil, peron lain bertambah satu */
  private fill(grow = true) {
    this.perons.forEach((x) => {
      if (x.length < PERON_MAX && (grow || !x.length)) {
        const k = this.card();
        if (k !== undefined) x.push(k);
      }
    });
  }

  private go(phase: KeretaView["phase"], lag = 0) {
    this.phase = phase;
    this.lagMs = lag;
    this.seq++;
  }
  private next(): GameEvent[] {
    if (this.last !== null && --this.last <= 0) return this.finish();
    this.cur = (this.cur + 1) % this.players.length;
    if (++this.turns % this.players.length === 0) this.round++;
    if (this.round > MAX_ROUNDS)
      return [say("Terlalu lama, stasiunnya tutup"), ...this.finish()];
    this.go("turn", 700);
    return [];
  }

  /** Hitungan akhir: rute yang kurang sedikit boleh menumpang satu jalur lawan */
  private count(): KeretaResult[] {
    const fee = new Map<string, number>(),
      rows = this.players.map((p) => {
        const mine = this.has(p);
        let paid = 0;
        const routes = p.routes.map((r) => {
          const { a, b, v } = RUTE[r];
          if (this.done(p, RUTE[r])) return { r, v, ok: true, via: null };
          const way = route(a, b, (l) =>
            mine(l) ? 0.001 : this.owners[l].length ? 1 : Infinity,
          );
          if (!way || way.cost >= 1.5)
            return { r, v: -v, ok: false, via: null };
          const via = way.lines.find((l) => !mine(l))!,
            to = this.owners[via][0];
          paid += NUMPANG;
          fee.set(to, (fee.get(to) ?? 0) + NUMPANG);
          return { r, v, ok: true, via };
        });
        const net = widest(mine).size;
        return {
          id: p.id,
          track: p.track,
          orders: total(p.orders.map((o) => PESANAN[o].v)),
          routes,
          secret: total(routes.map((x) => x.v)),
          ride: -paid,
          wilayah: net,
          wide: WILAYAH_POINTS[net],
          total: 0,
        };
      });
    for (const x of rows) {
      x.ride += fee.get(x.id) ?? 0;
      x.total = x.track + x.orders + x.secret + x.ride + x.wide;
    }
    return rows;
  }
  private finish(): GameEvent[] {
    this.result = this.count();
    const ok = (x: KeretaResult) => x.routes.filter((r) => r.ok).length;
    // Seri: rute rahasia yang jadi paling banyak, lalu poin jalurnya
    const best = this.result.reduce((a, b) =>
      (b.total - a.total || ok(b) - ok(a) || b.track - a.track) > 0 ? b : a,
    );
    this.winner = best.id;
    this.seq++;
    return [
      say(`{p} menang dengan ${best.total} poin`, best.id),
      { t: "win", p: best.id },
    ];
  }

  // ---------- otomatis ----------

  /** Harga jalur untuk rencana: punya sendiri gratis, yang sudah penuh tidak bisa */
  private way(p: Player, r: Rute) {
    const mine = this.has(p),
      max = ownersMax(this.players.length);
    return route(r.a, r.b, (l) =>
      mine(l)
        ? 0
        : this.owners[l].length >= max || LINES[l].n > p.rel
          ? Infinity
          : priceOf(l, this.owners[l].length > 0) +
            0.3 -
            LINE_POINTS[LINES[l].n] * 0.12,
    );
  }
  /** Nilai tiap jalur yang belum dibangun untuk rencana pemain ini */
  private wants(p: Player): Map<number, number> {
    const want = new Map<number, number>(),
      mine = this.has(p),
      end = this.last !== null;
    const plan = (r: Rute, v: number, near: number) => {
      const w = this.way(p, r);
      if (!w) return;
      const left = w.lines.filter((l) => !mine(l)),
        n = total(left.map((l) => LINES[l].n));
      if (
        !left.length ||
        n > p.rel ||
        (end && left.length > 1) ||
        w.cost > near
      )
        return;
      for (const l of left) want.set(l, (want.get(l) ?? 0) + v / left.length);
    };
    for (const r of p.routes) plan(RUTE[r], RUTE[r].v * 2, Infinity);
    for (const o of this.orders) plan(PESANAN[o], PESANAN[o].v, 5);
    return want;
  }
  /** Rute yang paling murah disambung dari jaringan yang ada, sebanyak `least`, ditambah yang hampir gratis */
  private choice(p: Player): number[] {
    const least = Math.min(this.phase === "pick" ? KEEP : 1, p.offer.length);
    const cost = (r: number) => {
      const w = this.way(p, RUTE[r]);
      return w && w.cost <= p.rel ? w.cost - RUTE[r].v * 0.5 : 99;
    };
    const sorted = [...p.offer].sort((a, b) => cost(a) - cost(b));
    return sorted.filter(
      (r, i) => i < least || (cost(r) < 1.5 && this.phase !== "pick"),
    );
  }
  timeout(id: string): GameEvent[] {
    const p = this.players.find((x) => x.id === id)!;
    if (this.phase !== "turn")
      return this.act(id, { t: "keep", ids: this.choice(p) });
    const i = this.perons.reduce(
      (a, x, k) => (x.length > this.perons[a].length ? k : a),
      0,
    );
    if (this.perons[i].length) return this.act(id, { t: "peron", i });
    return this.act(
      id,
      this.deck.length || this.pile.length
        ? { t: "deck" }
        : this.routeDeck.length
          ? { t: "rute" }
          : this.plan(p)[0],
    );
  }
  blur(id: string, rng: Rng) {
    const foes = this.players.filter((p) => p.id !== id),
      cards = shuffle(
        [
          ...this.deck,
          ...foes.flatMap((p) =>
            p.hand.flatMap((n, k) => Array<number>(n).fill(k)),
          ),
        ],
        rng,
      );
    const routes = shuffle(
      [...this.routeDeck, ...foes.flatMap((p) => [...p.routes, ...p.offer])],
      rng,
    );
    for (const p of foes) {
      const n = total(p.hand);
      p.hand = none();
      for (const k of cards.splice(0, n)) p.hand[k]++;
      p.routes = routes.splice(0, p.routes.length);
      p.offer = routes.splice(0, p.offer.length);
    }
    this.deck = cards;
    this.routeDeck = routes;
    shuffle(this.orderDeck, rng);
  }
  /** Perkiraan poin akhir pemain ini kalau permainan berhenti tidak lama lagi */
  private worth(p: Player) {
    let v = this.open(p) + total(p.hand) * 0.5 + p.hand[MASINIS] * 0.5;
    for (const r of p.routes) {
      const w = this.way(p, RUTE[r]),
        left = w ? w.lines.filter((l) => !this.has(p)(l)).length : 0;
      v +=
        !w || w.cost > p.rel + 1
          ? -RUTE[r].v
          : left
            ? RUTE[r].v *
              (this.last !== null ? -0.8 : Math.max(-0.6, 0.85 - 0.11 * w.cost))
            : RUTE[r].v;
    }
    return v + WILAYAH_POINTS[widest(this.has(p)).size];
  }
  private share(id: string) {
    const mark = (p: Player) =>
        this.result?.find((x) => x.id === p.id)?.total ?? this.worth(p),
      me = this.players.find((p) => p.id === id)!;
    const gap =
      mark(me) - Math.max(...this.players.filter((p) => p !== me).map(mark));
    return 1 / (1 + Math.exp(-gap / 12));
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    const p = this.players.find((x) => x.id === id)!;
    if (this.phase !== "turn")
      return this.act(id, {
        t: "keep",
        ids: slips(level, this.rng, 0.6)
          ? p.offer.slice(0, KEEP)
          : this.choice(p),
      });
    const all = this.plan(p);
    if (slips(level, this.rng, 0.35))
      return this.act(id, pickAny(all, this.rng));
    if (level === "sulit")
      return this.act(
        id,
        ponder<Kereta, Record<string, unknown>>(
          this,
          id,
          all.slice(0, 5),
          this.rng,
          {
            steps: 350,
            depth: this.players.length * 4,
            habit: true,
            score: (g) => g.share(id),
          },
        ),
      );
    return this.act(id, all[0]);
  }
  /** Langkah yang masuk akal, dari yang paling bagus */
  private plan(p: Player): Record<string, unknown>[] {
    const want = this.wants(p),
      end = this.last !== null,
      all: { v: number; m: Record<string, unknown> }[] = [];
    // Muatan yang ditunggu jalur incaran
    const love = none();
    for (const [l, v] of want) {
      const { k, n } = LINES[l];
      if (k >= 0) love[k] += Math.min(6, v * 0.4) * (p.hand[k] < n ? 1 : 0.6);
    }
    const spare = !want.size,
      sum = total(p.hand);
    LINES.forEach((x, l) => {
      if (this.shut(p, l)) return;
      const second = this.owners[l].length > 0,
        ways = payments(p.hand, l, second, love);
      if (!ways.length) return;
      const pay = ways[0],
        v = want.get(l) ?? 0;
      const burn = spare || end ? 0 : total(pay.map((n, k) => n * love[k]));
      const good = v
        ? 20 + v * 2 + x.n
        : LINE_POINTS[x.n] * (spare || end ? 5 : sum > 14 ? 3 : 1) -
          burn -
          (spare || end ? 0 : 6);
      all.push({
        v: good - pay[MASINIS] * (end ? 0 : 2) - (second ? 2 : 0),
        m: { t: "build", line: l, pay },
      });
    });
    const useful = (k: number) =>
      1 +
      (k === MASINIS
        ? 3.5
        : Math.min(3, love[k]) + (spare ? p.hand[k] * 0.4 : 0));
    this.perons.forEach((x, i) => {
      if (x.length)
        all.push({
          v: (end ? 0 : 3) + total(x.map(useful)),
          m: { t: "peron", i },
        });
    });
    if (this.deck.length || this.pile.length)
      all.push({ v: end ? 0 : 5, m: { t: "deck" } });
    // Semua rute sudah jadi dan relnya masih banyak: cari rute lagi
    if (this.routeDeck.length) {
      const open = p.routes.filter((r) => !this.done(p, RUTE[r])).length;
      all.push({
        v: end || p.rel < 9 ? -20 : open ? -2 : 13 + Math.min(6, p.rel * 0.3),
        m: { t: "rute" },
      });
    }
    if (!all.length) return [{ t: "pass" }];
    for (const x of all) x.v += this.rng();
    return all.sort((a, b) => b.v - a.v).map((x) => x.m);
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: p ? total(p.hand) : 0,
      called: false,
      score: `${this.result?.find((x) => x.id === id)?.total ?? (p ? this.open(p) : 0)} poin`,
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.result?.find((x) => x.id === id),
      row = (label: string, f: (x: KeretaResult) => number) => ({
        label,
        v: ids.map((id) => {
          const x = of(id);
          return x ? f(x) : null;
        }),
      });
    const nets = this.players.map((p) => widest(this.has(p)).size),
      n = Math.max(...nets),
      far = this.players[nets.indexOf(n)];
    return {
      rows: [
        row("Jalur", (x) => x.track),
        row("Pesanan kilat", (x) => x.orders),
        row("Rute rahasia", (x) => x.secret),
        row("Numpang", (x) => x.ride),
        row("Keliling wilayah", (x) => x.wide),
        {
          label: "Sisa rel",
          v: ids.map((id) => this.players.find((p) => p.id === id)!.rel),
        },
      ],
      facts: [
        { label: "Lamanya", text: `${this.round} putaran`, p: "", q: "" },
        ...(n > 1
          ? [
              {
                label: "Paling jauh keliling",
                text: `{p}, ${n} wilayah`,
                p: far.id,
                q: "",
              },
            ]
          : []),
      ],
    };
  }
  view(id: string): Omit<KeretaView, "remainingMs" | "totalMs"> {
    const p = this.players.find((x) => x.id === id);
    return {
      kind: "kereta",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      cur: this.me.id,
      round: this.round,
      hand: p ? [...p.hand] : none(),
      perons: this.perons,
      deck: this.deck.length + this.pile.length,
      routeDeck: this.routeDeck.length,
      owners: this.owners,
      orders: this.orders,
      orderDeck: this.orderDeck.length,
      last: this.last,
      recent: this.recent,
      routes: p?.routes ?? [],
      offer: p?.offer ?? [],
      waiting: this.actors,
      canPass: !!p && this.phase === "turn" && this.me === p && this.stuck(p),
      players: this.players.map((x) => ({
        id: x.id,
        rel: x.rel,
        routes: x.routes.length,
        points: this.open(x),
        orders: x.orders,
      })),
      result: this.result,
    };
  }
}
