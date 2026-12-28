// Bangun Kampung: tiap giliran satu ubin disambung ke peta, dan boleh dijaga satu warga. Ubin dan hitungan wilayahnya di kampung-tiles.ts.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import {
  claims,
  fedBy,
  fits,
  JOB,
  keyOf,
  type Land,
  landOf,
  type Man,
  owners,
  PART_NAME,
  type Part,
  type Placed,
  plusTile,
  POIN,
  readKampung,
  region,
  type Region,
  spots,
  TILES,
  WARGA,
  worth,
} from "./kampung-tiles.js";
import { pickAny, slips } from "./ponder.js";
import type { GameEvent, KampungView } from "./protocol.js";

interface Side {
  id: string;
  score: number;
  men: number;
  parts: Record<Part, number>;
  tree: number;
}
type Move = { x: number; y: number; r: number; f: number | null };

export class Kampung implements Game {
  seq = 0;
  winner: string | null = null;
  lagMs = 0;
  readonly clockMs = 60_000;
  private sides: Side[];
  private cur = 0;
  private land: Land = landOf([{ k: 0, x: 0, y: 0, r: 0 }], []);
  private deck: number[];
  private now: number;
  private farm: boolean;
  private total: number;
  private last: KampungView["last"] = null;
  private ending: KampungView["ending"] = null;
  /** Kampung selesai yang paling besar */
  private big = { p: "", n: 0 };

  constructor(
    ids: string[],
    private mode: string,
    first: number,
    private rng: Rng,
  ) {
    const { tiles, farm } = readKampung(mode);
    this.sides = ids.map((_, i) => ({
      id: ids[(first + i) % ids.length],
      score: 0,
      men: WARGA,
      parts: { k: 0, j: 0, b: 0, s: 0 },
      tree: 0,
    }));
    this.farm = farm;
    this.total = tiles;
    this.deck = shuffle(
      TILES.flatMap((t, k) => Array<number>(t.n - (k ? 0 : 1)).fill(k)),
      rng,
    ).slice(0, tiles - 1);
    this.now = this.deck.pop()!; // ubin pertama selalu muat: pembukanya punya ketiga macam tepi
  }
  get turn() {
    return this.sides[this.cur].id;
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }

  private side(id: string) {
    return this.sides.find((s) => s.id === id)!;
  }

  private go({ x, y, r, f }: Move): GameEvent[] {
    const s = this.sides[this.cur],
      i = this.land.tiles.length,
      tile: Placed = { k: this.now, x, y, r },
      kind = TILES[this.now];
    this.land = plusTile(this.land, tile);
    if (f !== null) {
      this.land.men = [...this.land.men, { p: s.id, i, f }];
      s.men--;
    }
    const ev: GameEvent[] = [
      { t: "ubin", p: s.id },
      say(
        f === null
          ? "{p} menaruh ubin"
          : `{p} menaruh ubin dan menugaskan ${JOB[kind.feats[f].t]}`,
        s.id,
      ),
    ];
    const got: NonNullable<KampungView["last"]>["got"] = [];
    if (kind.prop === "beringin") {
      const near = this.around(x, y);
      if (near) {
        s.score += near * POIN.beringin;
        s.tree += near;
        got.push({ p: s.id, n: near, t: "s", tiles: [i], men: [] });
        ev.push(
          { t: "panen", p: s.id, n: near },
          say(
            `{p} dapat ${near} dari beringin yang dikelilingi ${near} ubin`,
            s.id,
          ),
        );
      }
    }
    const seen = new Set<string>();
    const close = (a: number, g: number) => {
      const reg = region(this.land, a, g),
        key = reg.t + Math.min(...reg.parts.map(([q, h]) => q * 16 + h));
      if (reg.open.length || seen.has(key)) return;
      seen.add(key);
      const n = worth(this.land, reg),
        who = owners(reg.men);
      if (reg.t === "k" && reg.tiles.length > this.big.n)
        this.big = { p: who.length === 1 ? who[0] : "", n: reg.tiles.length };
      if (!reg.men.length) return;
      for (const p of who) {
        this.pay(p, reg.t, n);
        got.push({ p, n, t: reg.t, tiles: reg.tiles, men: reg.men });
        ev.push(
          { t: "panen", p, n },
          say(`{p} dapat ${n} dari ${this.nameOf(reg)}`, p),
        );
      }
      for (const m of reg.men) this.side(m.p).men++;
      this.land.men = this.land.men.filter((m) => !reg.men.includes(m));
    };
    kind.feats.forEach((z, g) => {
      if (z.t !== "s") close(i, g);
    });
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const a = this.land.at.get(keyOf(x + dx, y + dy));
        if (a !== undefined && a !== i) {
          const g = TILES[this.land.tiles[a].k].feats.findIndex(
            (z) => z.t === "b",
          );
          if (g >= 0) close(a, g);
        }
      }
    this.last = { p: s.id, i, f, got };
    this.lagMs = got.length ? 1500 : 500;
    return [...ev, ...this.next()];
  }
  private around(x: number, y: number) {
    let n = 0;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        if ((dx || dy) && this.land.at.has(keyOf(x + dx, y + dy))) n++;
    return n;
  }
  private nameOf(r: Region) {
    const size = r.t === "b" ? "" : ` ${r.tiles.length} ubin`,
      plus = !r.plus
        ? ""
        : r.t === "k"
          ? `, ${r.plus} sumur`
          : `, ${r.plus} warung`;
    return `${PART_NAME[r.t]}${size}${plus}`;
  }
  private pay(p: string, t: Part, n: number) {
    const s = this.side(p);
    s.score += n;
    s.parts[t] += n;
  }

  private next(): GameEvent[] {
    this.seq++;
    const ev: GameEvent[] = [];
    this.cur = (this.cur + 1) % this.sides.length;
    for (;;) {
      if (!this.deck.length) return [...ev, ...this.finish()];
      this.now = this.deck.pop()!;
      if (spots(this.land, this.now).length) return ev;
      ev.push(say("Satu ubin tidak muat di mana pun, dibuang"));
    }
  }
  /** Ubin habis: wilayah yang belum jadi dihitung separuh, lalu petani */
  private finish(): GameEvent[] {
    const seen = new Set<Man>(),
      rows: NonNullable<KampungView["ending"]> = [];
    for (const m of this.land.men) {
      if (seen.has(m)) continue;
      const r = region(this.land, m.i, m.f);
      for (const x of r.men) seen.add(x);
      const n = worth(this.land, r, true);
      if (n)
        for (const p of owners(r.men)) {
          this.pay(p, r.t, n);
          rows.push({ p, n, t: r.t, i: m.i, tiles: r.tiles.length });
        }
    }
    this.ending = rows;
    const top = Math.max(...this.sides.map((s) => s.score)),
      best = this.sides.filter((s) => s.score === top);
    this.winner = best.length > 1 ? "draw" : best[0].id;
    const sum = this.sides
      .map(
        (s) =>
          [
            s.id,
            rows.filter((r) => r.p === s.id).reduce((n, r) => n + r.n, 0),
          ] as const,
      )
      .filter(([, n]) => n);
    return [
      say("Ubin habis, wilayah yang tersisa dihitung"),
      ...sum.map(([p, n]) => say(`{p} dapat ${n} dari hitungan akhir`, p)),
      ...(best.length > 1
        ? [say("Skornya sama, seri")]
        : [{ t: "win", p: best[0].id } as GameEvent]),
    ];
  }

  act(id: string, m: any): GameEvent[] {
    need(this.turn === id && !this.winner, "Belum giliran kamu");
    need(
      m?.t === "ubin" &&
        [m.x, m.y, m.r].every(Number.isInteger) &&
        m.r >= 0 &&
        m.r < 4 &&
        (m.f === null || Number.isInteger(m.f)),
      "Pesan tidak dikenal",
    );
    need(
      fits(this.land, this.now, m.x, m.y, m.r),
      "Ubinnya tidak nyambung di situ",
    );
    if (m.f !== null) {
      need(this.sides[this.cur].men, "Semua wargamu sedang bertugas");
      need(
        claims(
          this.land,
          { k: this.now, x: m.x, y: m.y, r: m.r },
          this.farm,
        ).includes(m.f),
        "Wilayah itu sudah ada yang jaga",
      );
    }
    return this.go({ x: m.x, y: m.y, r: m.r, f: m.f });
  }

  // ---------- bot ----------

  bot(_id = this.turn, level: BotLevel = "sedang"): GameEvent[] {
    const all = this.options(level === "sulit");
    if (slips(level, this.rng, 0.6, 0.12))
      return this.go(
        pickAny(all.slice(0, Math.ceil(all.length * 0.4)), this.rng),
      );
    return this.go(all[0]);
  }
  timeout(id: string): GameEvent[] {
    return [
      say("Waktu {p} habis, ubinnya ditaruhkan", id),
      ...this.go(this.options(false)[0]),
    ];
  }

  /** Semua langkah, yang terbaik di depan. `sharp`: menghitung ubin apa saja yang masih tersisa, seperti pemain yang hafal isi kotaknya */
  private options(sharp: boolean): Move[] {
    const me = this.sides[this.cur],
      rest = this.deck.length,
      part = rest / this.total,
      out: (Move & { v: number })[] = [];
    const left = sharp ? this.unseen() : null;
    const before = new Map<string, number>();
    /** Harga menugaskan satu warga: makin sedikit sisanya makin mahal, dan murah menjelang akhir */
    const price =
      [99, 5, 3, 2, 1.4, 1, 0.8, 0.6][me.men] * Math.min(1, part * 1.6);
    for (const { x, y, rs } of spots(this.land, this.now))
      for (const r of rs) {
        const tile = { k: this.now, x, y, r },
          land = plusTile(this.land, tile),
          i = this.land.tiles.length,
          holes = new Map<string, number>();
        let v = TILES[this.now].prop === "beringin" ? this.around(x, y) : 0;
        const touched: [number, number][] = TILES[tile.k].feats.map((_, g) => [
          i,
          g,
        ]);
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++) {
            const a = this.land.at.get(keyOf(x + dx, y + dy));
            if (a === undefined) continue;
            TILES[this.land.tiles[a].k].feats.forEach((z, g) => {
              if (z.t === "b") touched.push([a, g]);
            });
          }
        const seen = new Set<Man>(),
          claimable: [number, number][] = [];
        for (const [a, g] of touched) {
          const reg = region(land, a, g);
          if (!reg.men.length) {
            if (a !== i || !me.men || (reg.t === "s" && !this.farm)) continue;
            const mine = this.rate(
              land,
              { ...reg, men: [{ p: me.id, i, f: g }] },
              me.id,
              holes,
              left,
            );
            claimable.push([
              g,
              mine -
                (reg.open.length || reg.t === "s"
                  ? price * (reg.t === "s" ? 1.7 : 1)
                  : 0),
            ]);
            continue;
          }
          if (seen.has(reg.men[0])) continue;
          for (const m of reg.men) seen.add(m);
          v += this.rate(land, reg, me.id, holes, left);
          // Nilai wilayah-wilayah itu sebelum ubin ini ada
          const old = new Set<Man>();
          for (const m of reg.men)
            if (!old.has(m)) {
              const key = `${m.i}/${m.f}`,
                was = region(this.land, m.i, m.f);
              for (const z of was.men) old.add(z);
              if (!before.has(key))
                before.set(
                  key,
                  this.rate(this.land, was, me.id, new Map(), left),
                );
              v -= before.get(key)!;
            }
        }
        v += this.rng() * 0.05;
        out.push({ x, y, r, f: null, v });
        for (const [g, n] of claimable) out.push({ x, y, r, f: g, v: v + n });
      }
    return out.sort((a, b) => b.v - a.v);
  }
  /** Banyaknya tiap macam ubin yang belum keluar. Semua orang bisa menghitungnya dari peta */
  private unseen() {
    const n = TILES.map((t) => t.n);
    for (const t of this.land.tiles) n[t.k]--;
    n[this.now]--;
    return n;
  }
  /** Peluang satu lubang terisi ubin yang cocok sebelum habis */
  private fill(
    land: Land,
    key: string,
    holes: Map<string, number>,
    left: number[],
  ) {
    const old = holes.get(key);
    if (old !== undefined) return old;
    const [x, y] = key.split(",").map(Number);
    let good = 0,
      all = 0;
    left.forEach((n, k) => {
      if (n <= 0) return;
      all += n;
      if ([0, 1, 2, 3].some((r) => fits(land, k, x, y, r))) good += n;
    });
    // Di mode kilat sebagian ubin tetap di kotak
    const p = !good
      ? 0
      : 1 - (1 - good / all) ** Math.min(this.deck.length, 24);
    holes.set(key, p);
    return p;
  }
  /** Untung ruginya satu wilayah untuk pemain ini, dengan perkiraan peluang selesainya */
  private rate(
    land: Land,
    r: Region,
    me: string,
    holes: Map<string, number>,
    left: number[] | null,
  ): number {
    const who = owners(r.men),
      rest = this.deck.length;
    let v: number;
    if (r.t === "s") {
      const fed = fedBy(land, r).length,
        side = new Set(
          r.parts.flatMap(([i, f]) =>
            (TILES[land.tiles[i].k].feats[f].near ?? []).map(
              (n) => `${i}/${n}`,
            ),
          ),
        ).size;
      v =
        fed * POIN.petani +
        Math.max(0, side - fed) * 0.45 * Math.min(1, rest / 20) +
        r.open.length * 0.12 * Math.min(1, rest / 24);
    } else {
      const now = worth(land, r, true),
        open = r.open.length;
      if (!open) v = now;
      else {
        const full =
          r.t === "k"
            ? (r.tiles.length + r.plus + open * 0.6) * POIN.kampung
            : r.t === "j"
              ? r.tiles.length + open * 0.6 + r.plus * POIN.warung
              : 9;
        const turns = rest / this.sides.length;
        let p = 1;
        // Lubang yang ubinnya tinggal sedikit lebih susah diisi; yang tidak ada lagi ubinnya berarti buntu
        if (left)
          for (const key of r.open)
            p *= Math.min(0.86, this.fill(land, key, holes, left));
        else p = 0.8 ** open;
        p *= Math.min(1, turns / (open * (r.t === "b" ? 0.9 : 1.5)));
        // Balai desa tetap dapat sebagian besar poinnya walau tidak penuh
        v =
          r.t === "b"
            ? now +
              (full - now) * Math.min(1, turns / open) * 0.7 * (0.5 + p / 2)
            : now + (full - now) * p;
        // Warga yang terjebak di wilayah buntu tidak pernah pulang
        if (who.includes(me)) v -= (1 - p) * 1.6 * Math.min(1, rest / 25);
      }
    }
    const rivals = who.filter((p) => p !== me).length;
    return who.includes(me)
      ? v * (rivals ? 0.55 : 1)
      : -v * (this.sides.length === 2 ? 0.95 : 0.45);
  }

  seat(id: string) {
    const s = this.sides.find((x) => x.id === id);
    return { cards: 0, called: false, score: s ? `${s.score} poin` : "" };
  }
  recap(ids: string[]) {
    const of = (f: (s: Side) => number) => ids.map((id) => f(this.side(id)));
    return {
      rows: [
        { label: "Dari kampung", v: of((s) => s.parts.k) },
        { label: "Dari jalan", v: of((s) => s.parts.j) },
        { label: "Dari balai desa", v: of((s) => s.parts.b) },
        ...(this.farm
          ? [{ label: "Dari sawah", v: of((s) => s.parts.s) }]
          : []),
        { label: "Dari beringin", v: of((s) => s.tree) },
      ],
      facts: this.big.n
        ? [
            {
              label: "Kampung terbesar",
              text: this.big.p
                ? `${this.big.n} ubin, punya {p}`
                : `${this.big.n} ubin`,
              p: this.big.p,
              q: "",
            },
          ]
        : [],
    };
  }
  view(): Omit<KampungView, "remainingMs" | "totalMs"> {
    return {
      kind: "kampung",
      mode: this.mode,
      farm: this.farm,
      total: this.total,
      left: this.deck.length,
      tiles: this.land.tiles.map((t) => [t.k, t.x, t.y, t.r]),
      men: this.land.men,
      now: this.winner ? null : this.now,
      turn: this.winner ? "" : this.turn,
      winner: this.winner,
      players: this.sides.map(({ id, score, men }) => ({ id, score, men })),
      last: this.last,
      ending: this.ending,
    };
  }
}
