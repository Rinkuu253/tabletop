// Perang Petasan: semua bergerak bersamaan di labirin, pasang petasan, hancurkan peti, pungut bekal, yang terakhir berdiri menang ronde.
// Waktunya dihitung sendiri (pulse), jadi bisa disimpan dan diteruskan persis sama. Langkah orang dikirim client-nya (quick), diperiksa di sini.
import type { BotLevel, Levels } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import {
  at,
  beside,
  blast,
  CELLS,
  CLOSE_MS,
  COUNT_MS,
  CRATE,
  FLAME_MS,
  FLOOR,
  FUSE_MS,
  GRACE_MS,
  H,
  LIMIT_MS,
  MAPS,
  MAX_BOMBS,
  MAX_RANGE,
  near,
  SHIELD_MS,
  SPIRAL,
  STARTS,
  STEP_MS,
  W,
  WALL,
  type Board,
  type Item,
  type Kid,
  type PetasanPacket,
} from "./petasan-map.js";
import type { GameEvent, PetasanView } from "./protocol.js";

export const TICK_MS = 50;
/** Jeda melihat hasil ronde */
const BREAK_MS = 3500;
/** Kelonggaran langkah yang datang bergerombol karena sinyal tersendat */
const SLACK_MS = 700;
/** Yang putus selama ini digerakkan server, sampai kembali */
const AWAY_MS = 2000;
/** Kabar berkala walau tidak ada yang berubah, supaya client tahu sambungannya masih hidup */
const BEAT_MS = 500;
/** Ronde paling banyak, supaya seri terus tidak membuat permainan abadi */
const MAX_ROUNDS = 12;
const HURRY_MS = 3000;

/** think = lama sebelum petasan baru diperhitungkan, idle = peluang bengong, hunt = peluang sengaja mengejar lawan, slow = pengali lama langkah */
const SKILL: Record<
  BotLevel,
  { think: number; idle: number; hunt: number; slow: number }
> = {
  pemula: { think: 900, idle: 0.3, hunt: 0.1, slow: 1.5 },
  mudah: { think: 900, idle: 0.3, hunt: 0.1, slow: 1.5 },
  sedang: { think: 350, idle: 0.08, hunt: 0.45, slow: 1.15 },
  sulit: { think: 0, idle: 0, hunt: 0.9, slow: 1 },
};

export class Petasan implements Game {
  readonly turn = "";
  readonly actors: string[] = [];
  readonly clockMs = 0;
  readonly tickMs = TICK_MS;
  seq = 0;
  winner: string | null = null;
  readonly target: number;
  round = 0;
  wins: number[];
  map = 0;
  t = 0;
  grid: number[] = [];
  /** Bekal yang tersembunyi di bawah peti */
  hidden: (Item | null)[] = [];
  items = new Map<number, Item>();
  bombs: Board["bombs"] = [];
  flames: Board["flames"] = [];
  kids: Kid[] = [];
  over: number | null = null;
  fence = LIMIT_MS;
  /** Kapan langkah berikutnya idealnya boleh, tiap pemain */
  free: number[] = [];
  /** Sejak kapan tiap pemain ada di petaknya */
  since: number[] = [];
  /** Sudah berapa lama tidak tersambung */
  gone: number[];
  private away: boolean[];
  private bots: boolean[];
  private levels: Levels = {};
  private closed = 0;
  private v = 0;
  private sent = -1;
  private beat = 0;

  constructor(
    readonly ids: string[],
    readonly mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(
      ids.length >= 2 && ids.length <= STARTS.length,
      `Perang Petasan untuk 2 sampai ${STARTS.length} pemain`,
    );
    this.target = Number(mode) || 2;
    this.wins = ids.map(() => 0);
    this.gone = ids.map(() => 0);
    this.away = ids.map(() => false);
    this.bots = ids.map(() => false);
    this.map = first % MAPS.length;
    this.begin();
  }

  private begin() {
    this.round++;
    if (this.round > 1) this.map = (this.map + 1) % MAPS.length;
    const rows = MAPS[this.map].rows;
    this.grid = Array.from({ length: CELLS }, (_, c) =>
      rows[Math.floor(c / W)][c % W] === "#" ? WALL : FLOOR,
    );
    this.hidden = Array<Item | null>(CELLS).fill(null);
    const clear = new Set<number>();
    for (const s of STARTS) {
      clear.add(s);
      for (let d = 0; d < 4; d++) {
        const a = near(s, d);
        if (a < 0) continue;
        clear.add(a);
        const b = near(a, d);
        if (b >= 0) clear.add(b);
      }
    }
    // Seperempat papan diundi, lalu dicerminkan: semua sudut dapat bagian yang sama
    for (let y = 0; y <= H >> 1; y++)
      for (let x = 0; x <= W >> 1; x++) {
        const crate = this.rng() < 0.72,
          r = this.rng();
        const item: Item | null =
          r < 0.14
            ? "petasan"
            : r < 0.28
              ? "mesiu"
              : r < 0.37
                ? "sandal"
                : r < 0.42
                  ? "sarung"
                  : null;
        for (const c of [
          at(x, y),
          at(W - 1 - x, y),
          at(x, H - 1 - y),
          at(W - 1 - x, H - 1 - y),
        ]) {
          if (!crate || this.grid[c] !== FLOOR || clear.has(c)) continue;
          this.grid[c] = CRATE;
          this.hidden[c] = item;
        }
      }
    this.items.clear();
    this.bombs = [];
    this.flames = [];
    this.over = null;
    this.closed = 0;
    this.fence = LIMIT_MS;
    this.t = -COUNT_MS;
    const epoch = this.round * 10_000;
    this.kids = this.ids.map((_, p) => ({
      c: STARTS[p],
      n: epoch,
      alive: true,
      drive: this.bots[p] || this.away[p],
      speed: 0,
      max: 1,
      range: 2,
      shield: false,
      safe: 0,
    }));
    this.free = this.ids.map(() => 0);
    this.since = this.ids.map(() => 0);
    this.seq++;
    this.v++;
  }

  crew(bots: string[], away: string[], levels: Levels = {}) {
    this.levels = levels;
    this.bots = this.ids.map((id) => bots.includes(id));
    this.away = this.ids.map((id) => away.includes(id));
    this.ids.forEach((_, p) => {
      const k = this.kids[p];
      if (this.bots[p]) k.drive = true;
      else if (!this.away[p] && k.drive) {
        k.drive = false;
        k.n++;
        this.gone[p] = 0;
        this.v++;
      } // orangnya kembali: client mulai dari sini
    });
  }

  private speedOf(p: number) {
    return STEP_MS[Math.min(this.kids[p].speed, STEP_MS.length - 1)];
  }
  private bombAt(c: number) {
    return this.bombs.find((b) => b.c === c);
  }
  private open(c: number) {
    return c >= 0 && this.grid[c] === FLOOR && !this.bombAt(c);
  }

  private move(p: number, c: number, ev: GameEvent[]) {
    const k = this.kids[p];
    k.c = c;
    this.since[p] = this.t;
    this.free[p] = Math.max(this.free[p], this.t) + this.speedOf(p);
    const item = this.items.get(c);
    if (item) {
      this.items.delete(c);
      if (item === "petasan") k.max = Math.min(MAX_BOMBS, k.max + 1);
      else if (item === "mesiu") k.range = Math.min(MAX_RANGE, k.range + 1);
      else if (item === "sandal")
        k.speed = Math.min(STEP_MS.length - 1, k.speed + 1);
      else k.shield = true;
    }
    this.v++;
    this.burn(p, ev);
  }

  private place(p: number) {
    const k = this.kids[p];
    if (
      this.bombAt(k.c) ||
      this.bombs.filter((b) => b.who === p).length >= k.max
    )
      return false;
    this.bombs.push({ c: k.c, at: this.t + FUSE_MS, range: k.range, who: p });
    this.v++;
    return true;
  }

  /** Langkah dan petasan dari client. Tidak melempar galat: yang tidak sah cukup dibetulkan lewat kabar berikutnya */
  quick(id: string, m: any) {
    const p = this.ids.indexOf(id),
      k = this.kids[p];
    if (
      !k ||
      !k.alive ||
      this.over !== null ||
      this.winner ||
      this.t < 0 ||
      this.bots[p] ||
      m?.n !== k.n
    )
      return;
    if (m.t === "go") {
      if (
        Number.isInteger(m.c) &&
        beside(k.c, m.c) &&
        this.open(m.c) &&
        this.t >= this.free[p] - SLACK_MS
      ) {
        const ev: GameEvent[] = [];
        this.move(p, m.c, ev);
        this.pending.push(...ev);
      } else {
        k.n++;
        this.v++;
      }
    } else if (m.t === "bomb" && m.c === k.c) this.place(p);
  }
  /** Kejadian dari quick(), disiarkan pada detak berikutnya */
  private pending: GameEvent[] = [];
  act(): GameEvent[] {
    need(false, "Perang Petasan dimainkan langsung dari papannya");
    return [];
  }
  timeout(): GameEvent[] {
    return [];
  }
  bot(): GameEvent[] {
    return this.pulse();
  }
  step() {
    return this.pulse();
  }

  /** Kena api yang sedang menyala? */
  private burn(p: number, ev: GameEvent[]) {
    const k = this.kids[p];
    if (!k.alive || k.safe > this.t) return;
    const f = this.flames.find(
      ([c, from, to]) => c === k.c && this.t >= from && this.t < to,
    );
    if (f) this.hit(p, ev);
  }
  private hit(p: number, ev: GameEvent[]) {
    const k = this.kids[p];
    this.v++;
    if (k.shield) {
      k.shield = false;
      k.safe = this.t + SHIELD_MS;
      return;
    }
    k.alive = false;
    ev.push(say("{p} kena petasan", this.ids[p]));
  }

  private explode(b: Board["bombs"][number]) {
    this.bombs = this.bombs.filter((x) => x !== b);
    for (const c of blast(this.grid, b.c, b.range)) {
      this.flames.push([c, this.t + GRACE_MS, this.t + FLAME_MS]);
      if (this.grid[c] === CRATE) {
        this.grid[c] = FLOOR;
        const item = this.hidden[c];
        if (item) {
          this.items.set(c, item);
          this.hidden[c] = null;
        }
      } else this.items.delete(c);
      const other = this.bombAt(c);
      if (other) other.at = Math.min(other.at, this.t + 100);
    }
    this.v++;
  }

  private close(ev: GameEvent[]) {
    const c = SPIRAL[this.closed++];
    this.grid[c] = WALL;
    this.hidden[c] = null;
    this.items.delete(c);
    this.bombs = this.bombs.filter((b) => b.c !== c);
    const alive = this.kids.filter((k) => k.alive).length;
    const under = this.kids
      .flatMap((k, p) => (k.alive && k.c === c ? [p] : []))
      .sort((a, b) => this.since[a] - this.since[b]);
    // Semua yang tersisa berdesakan di petak ini: yang sampai duluan bertahan, supaya tidak berakhir seri
    if (under.length > 1 && under.length === alive) under.shift();
    for (const p of under) {
      this.kids[p].shield = false;
      this.hit(p, ev);
    }
    this.v++;
  }

  pulse(): GameEvent[] {
    if (this.winner) return [];
    const ev = this.pending.splice(0);
    this.t += TICK_MS;
    if (this.over !== null) {
      if (this.t >= 0) this.begin();
      return ev;
    }
    this.ids.forEach((_, p) => {
      const k = this.kids[p];
      if (this.bots[p] || !this.away[p]) {
        this.gone[p] = 0;
        return;
      }
      this.gone[p] += TICK_MS;
      if (!k.drive && this.gone[p] >= AWAY_MS) {
        k.drive = true;
        this.v++;
      }
    });
    if (this.t < 0) return ev;
    this.kids.forEach((k, p) => {
      if (k.alive && k.drive && this.t >= this.free[p]) this.think(p, ev);
    });
    for (const b of [...this.bombs])
      if (this.t >= b.at && this.bombs.includes(b)) this.explode(b);
    const n = this.flames.length;
    this.flames = this.flames.filter(([, , to]) => to > this.t);
    if (n !== this.flames.length) this.v++;
    this.kids.forEach((_, p) => this.burn(p, ev));
    // Orangnya sudah kena semua: pagarnya langsung menutup, supaya tidak menonton bot lama-lama
    if (
      this.fence > this.t + HURRY_MS &&
      this.bots.some((b) => !b) &&
      this.kids.every((k, p) => this.bots[p] || !k.alive)
    ) {
      this.fence = this.t + HURRY_MS;
      this.v++;
    }
    while (
      this.closed < SPIRAL.length &&
      this.t >= this.fence + this.closed * CLOSE_MS
    )
      this.close(ev);
    this.judge(ev);
    return ev;
  }

  /** Tinggal satu (atau habis): ronde selesai */
  private judge(ev: GameEvent[]) {
    const alive = this.kids.flatMap((k, p) => (k.alive ? [p] : []));
    if (alive.length > 1) return;
    this.over = alive[0] ?? -1;
    this.v++;
    if (this.over >= 0) {
      this.wins[this.over]++;
      ev.push(say(`{p} menang ronde ${this.round}`, this.ids[this.over]));
    } else ev.push(say(`Ronde ${this.round} seri`));
    const most = Math.max(...this.wins);
    if (most >= this.target || this.round >= MAX_ROUNDS) {
      const top = this.ids.filter((_, p) => this.wins[p] === most);
      this.winner = top.length === 1 ? top[0] : "draw";
      if (top.length === 1) ev.push({ t: "win", p: this.winner });
      return;
    }
    // Waktu ronde berikutnya: dihitung mundur sampai 0, lalu begin()
    this.t = -BREAK_MS;
    this.bombs = [];
    this.flames = [];
  }

  // ---------- bot ----------

  /** Kapan tiap petak kena api, dalam ms dari sekarang; Infinity = aman. `seen` = umur petasan paling muda yang diperhitungkan */
  private danger(seen: number, extra?: Board["bombs"][number]): number[] {
    const when = Array<number>(CELLS).fill(Infinity);
    for (const [c, from, to] of this.flames)
      if (to > this.t) when[c] = Math.min(when[c], Math.max(0, from - this.t));
    const bombs = [
      ...this.bombs.filter((b) => FUSE_MS - (b.at - this.t) >= seen),
      ...(extra ? [extra] : []),
    ].map((b) => ({ b, ms: b.at - this.t }));
    // Ledakan berantai: petasan yang kena api ikut meledak lebih cepat
    bombs.sort((a, b) => a.ms - b.ms);
    for (let i = 0; i < bombs.length; i++) {
      const { b, ms } = bombs[i];
      for (const c of blast(this.grid, b.c, b.range)) {
        when[c] = Math.min(when[c], ms);
        for (let j = i + 1; j < bombs.length; j++)
          if (bombs[j].b.c === c) bombs[j].ms = Math.min(bombs[j].ms, ms + 100);
      }
    }
    // Pagar yang akan menutup
    for (let i = this.closed; i < SPIRAL.length; i++) {
      const ms = this.fence + i * CLOSE_MS - this.t;
      if (ms > 4000) break;
      when[SPIRAL[i]] = Math.min(when[SPIRAL[i]], Math.max(0, ms));
    }
    return when;
  }

  /** Jalan terpendek dari petak pemain ke petak pertama yang lolos `want`, tanpa melewati api. Hasilnya langkah pertama */
  private path(
    p: number,
    when: number[],
    want: (c: number, ms: number) => boolean,
    step: number,
  ): { next: number; to: number; ms: number } | null {
    const start = this.kids[p].c,
      first = new Map<number, number>([[start, start]]),
      queue: [number, number][] = [[start, 0]];
    for (let i = 0; i < queue.length; i++) {
      const [c, d] = queue[i];
      if (want(c, d * step))
        return { next: first.get(c)!, to: c, ms: d * step };
      for (let k = 0; k < 4; k++) {
        const n = near(c, k),
          ms = (d + 1) * step;
        if (first.has(n) || !this.open(n)) continue;
        // Tidak boleh berada di petak itu saat apinya menyala
        if (ms + step > when[n] - 120 && ms < when[n] + FLAME_MS + 60) continue;
        first.set(n, c === start ? n : first.get(c)!);
        queue.push([n, d + 1]);
      }
    }
    return null;
  }

  private think(p: number, ev: GameEvent[]) {
    const k = this.kids[p],
      level = this.levels[this.ids[p]] ?? "sedang",
      s = SKILL[level];
    const step = Math.round(this.speedOf(p) * s.slow);
    // Gerak bot diatur dari free juga, jadi sekali berpikir = paling banyak satu langkah
    const wait = () => {
      this.free[p] = this.t + step;
    };
    const go = (to: number) => {
      if (to === k.c) return wait();
      this.move(p, to, ev);
      this.free[p] = this.t + step;
    };
    const when = this.danger(s.think);
    if (when[k.c] !== Infinity) {
      const out = this.path(p, when, (c) => when[c] === Infinity, step);
      // Terkurung: diam di petak yang apinya paling belakangan
      return out
        ? go(out.next)
        : go(
            [
              k.c,
              ...[0, 1, 2, 3]
                .map((d) => near(k.c, d))
                .filter((c) => this.open(c)),
            ].sort((a, b) => when[b] - when[a] || 0)[0],
          );
    }
    if (this.rng() < s.idle) return wait();
    const foes = this.kids.flatMap((x, q) => (q !== p && x.alive ? [x.c] : []));
    const reach = new Set(blast(this.grid, k.c, k.range));
    const crates = [...reach].filter((c) => this.grid[c] === CRATE).length;
    const foe = foes.some((c) => reach.has(c));
    if (
      !this.bombAt(k.c) &&
      this.bombs.filter((b) => b.who === p).length < k.max
    ) {
      const after = this.danger(0, {
        c: k.c,
        at: this.t + FUSE_MS,
        range: k.range,
        who: p,
      });
      // Bot Sulit melihat kalau ada lawan yang bakal terkurung
      const trap =
        level === "sulit" &&
        this.kids.some(
          (x, q) =>
            q !== p &&
            x.alive &&
            after[x.c] !== Infinity &&
            !this.path(q, after, (c) => after[c] === Infinity, this.speedOf(q)),
        );
      const worth = trap || crates > 0 || (foe && this.rng() < s.hunt + 0.2);
      const out = this.path(p, after, (c) => after[c] === Infinity, step);
      // Bot yang belum jago kadang memasang tanpa memastikan ada jalan keluar
      if (
        worth &&
        (out && out.ms < FUSE_MS - 300
          ? true
          : level === "pemula" || (level === "mudah" && this.rng() < 0.12))
      ) {
        this.place(p);
        if (out) return go(out.next);
        return wait();
      }
    }
    const safe = (c: number) => when[c] === Infinity;
    const item = this.path(p, when, (c) => this.items.has(c) && safe(c), step);
    if (item && item.ms < step * 9) return go(item.next);
    const lane = new Set(foes.flatMap((c) => blast(this.grid, c, k.range)));
    const hunt =
      this.rng() < s.hunt
        ? this.path(p, when, (c) => lane.has(c) && safe(c), step)
        : null;
    if (hunt && hunt.to !== k.c) return go(hunt.next);
    const crate = this.path(
      p,
      when,
      (c) =>
        safe(c) && [0, 1, 2, 3].some((d) => this.grid[near(c, d)] === CRATE),
      step,
    );
    if (crate && crate.to !== k.c) return go(crate.next);
    const free = [0, 1, 2, 3]
      .map((d) => near(k.c, d))
      .filter((c) => this.open(c) && safe(c));
    if (free.length && this.rng() < 0.6)
      return go(free[Math.floor(this.rng() * free.length)]);
    wait();
  }

  // ---------- tampilan ----------

  private board(): Board {
    return {
      v: this.v,
      t: this.t,
      round: this.round,
      map: this.map,
      grid: this.grid.join(""),
      items: [...this.items],
      bombs: this.bombs,
      flames: this.flames,
      fence: this.fence,
      kids: this.kids,
      wins: this.wins,
      over: this.over,
    };
  }

  packets(): PetasanPacket[] {
    this.beat += TICK_MS;
    if (this.v === this.sent && this.beat < BEAT_MS) return [];
    this.sent = this.v;
    this.beat = 0;
    return [{ k: "petasan", s: this.board() }];
  }

  seat(id: string) {
    return {
      cards: 0,
      called: false,
      score: `${this.wins[this.ids.indexOf(id)] ?? 0} menang`,
    };
  }

  view(_id: string): Omit<PetasanView, "remainingMs" | "totalMs"> {
    return {
      kind: "petasan",
      turn: "",
      winner: this.winner,
      ids: this.ids,
      target: this.target,
      s: structuredClone(this.board()),
    };
  }
}
