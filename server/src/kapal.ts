// Perang Kapal. Letak kapal yang belum tenggelam tidak pernah keluar dari sini kecuali ke pemiliknya.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import {
  ARMS,
  armCells,
  armSpot,
  cellName,
  cellsOf,
  FLEET,
  inside,
  kapalMode,
  randomFleet,
  SIZE,
  sound,
  type Ship,
} from "./kapal-map.js";
import type { Arm, GameEvent, KapalMode, KapalView } from "./protocol.js";

const BASES: KapalMode[] = ["beruntun", "klasik", "salvo"];
/** Tiap mode dengan semua gabungan senjata khusus; tanpa senjata di urutan pertama */
export const KAPAL_MODES = Array.from({ length: 2 ** ARMS.length }, (_, n) =>
  ARMS.filter((_, i) => n & (1 << i)).map((a) => a.id),
).flatMap((arms) => BASES.map((m) => kapalMode(m, arms)));
const CELLS = SIZE * SIZE;
/** Berapa banyak letak kapal yang melewati tiap petak di laut kosong */
const CROWD = Array<number>(CELLS).fill(0);
for (const { len } of FLEET)
  for (let at = 0; at < CELLS; at++)
    for (const down of [false, true])
      if (inside({ at, down }, len))
        for (const c of cellsOf({ at, down }, len)) CROWD[c]++;
interface Navy {
  ships: Ship[];
  ready: boolean;
  /** Tembakan lawan ke laut ini, urut */ hits: number[];
  shots: number;
  good: number;
  /** Cuma ada kalau mejanya memakai senjata khusus: bekalnya, yang belum dipakai, dan petak laut lawan yang sudah diintip radar */
  kit?: Arm[];
  arms?: Arm[];
  seen?: number[];
}

export class Kapal implements Game {
  seq = 0;
  winner: string | null = null;
  phase: "setup" | "fire" = "setup";
  /** Bot dan jam menunggu pelurunya jatuh */
  lagMs = 0;
  private cur: number;
  private navy: Navy[];

  constructor(
    readonly ids: string[],
    readonly mode: KapalMode,
    first: number,
    private rng: Rng,
    arms: Arm[] = [],
  ) {
    need(ids.length === 2, "Perang Kapal untuk 2 pemain");
    this.cur = first % 2;
    this.navy = ids.map(() => ({
      ships: randomFleet(rng),
      ready: false,
      hits: [],
      shots: 0,
      good: 0,
      ...(arms.length ? { kit: arms, arms: [...arms], seen: [] } : {}),
    }));
  }
  get clockMs() {
    return this.phase === "setup"
      ? 90_000
      : this.mode === "salvo"
        ? 45_000
        : 30_000;
  }
  get turn() {
    return this.ids[this.cur];
  }
  get actors() {
    return this.winner
      ? []
      : this.phase === "setup"
        ? this.ids.filter((_, i) => !this.navy[i].ready)
        : [this.turn];
  }

  private sunk(n: Navy, k: number) {
    return cellsOf(n.ships[k], FLEET[k].len).every((c) => n.hits.includes(c));
  }
  private shipAt(n: Navy, c: number) {
    return n.ships.findIndex((s, k) => cellsOf(s, FLEET[k].len).includes(c));
  }
  private left(n: Navy) {
    return FLEET.filter((_, k) => !this.sunk(n, k)).length;
  }
  /** Banyaknya tembakan yang harus dilepas pemain di giliran ini */
  private get rounds() {
    return this.mode === "salvo"
      ? Math.min(
          this.left(this.navy[this.cur]),
          CELLS - this.navy[1 - this.cur].hits.length,
        )
      : 1;
  }

  act(id: string, m: any): GameEvent[] {
    const me = this.ids.indexOf(id);
    need(me >= 0 && !this.winner, "Kamu tidak ikut ronde ini");
    if (this.phase === "setup") {
      need(!this.navy[me].ready, "Armadamu sudah siap, tunggu lawan");
      if (m?.t === "lay") {
        const ships: Ship[] = Array.isArray(m.ships)
          ? m.ships.map((s: any) => ({ at: Number(s?.at), down: !!s?.down }))
          : [];
        need(sound(ships), "Susunan kapalnya tidak sah");
        this.navy[me].ships = ships;
        return [];
      }
      need(m?.t === "ready", "Pertempuran belum mulai");
      return this.ready(me);
    }
    need(this.cur === me, "Belum giliran kamu");
    if (m?.t === "arm") {
      const arm = ARMS.find((a) => a.id === m.arm);
      need(
        arm && this.navy[me].arms?.includes(arm.id),
        "Senjata itu tidak ada atau sudah dipakai",
      );
      need(Number.isInteger(m.at) && m.at >= 0 && m.at < CELLS, "Di luar laut");
      return this.launch(arm!.id, armSpot(arm!.id, m.at));
    }
    const at: number[] = m?.t === "fire" && Array.isArray(m.at) ? m.at : [];
    need(
      at.length === this.rounds && new Set(at).size === at.length,
      `Pilih ${this.rounds} petak`,
    );
    need(
      at.every((c) => Number.isInteger(c) && c >= 0 && c < CELLS),
      "Di luar laut",
    );
    need(
      at.every((c) => !this.navy[1 - me].hits.includes(c)),
      "Petak itu sudah ditembak",
    );
    return this.fire(at);
  }
  private ready(me: number): GameEvent[] {
    this.navy[me].ready = true;
    const ev = [say("{p} siap berlayar", this.ids[me])];
    if (this.navy.every((n) => n.ready)) {
      this.phase = "fire";
      this.seq++;
      this.lagMs = 900;
      ev.push(say("Armada siap, {p} menembak duluan", this.turn));
    }
    return ev;
  }
  /** Satu peluru jatuh di petak c */
  private strike(c: number) {
    const mine = this.navy[this.cur],
      foe = this.navy[1 - this.cur],
      k = this.shipAt(foe, c);
    foe.hits.push(c);
    mine.shots++;
    if (k >= 0) mine.good++;
    return { k, down: k >= 0 && this.sunk(foe, k) };
  }
  private open(arm: Arm, spot: number) {
    const { hits } = this.navy[1 - this.cur];
    return armCells(arm, spot).filter((c) => !hits.includes(c));
  }
  /** Senjata khusus, sekali pakai. Radar tidak menghabiskan giliran; bom dan torpedo selalu mengakhirinya */
  private launch(arm: Arm, spot: number): GameEvent[] {
    const id = this.turn,
      mine = this.navy[this.cur],
      foe = this.navy[1 - this.cur],
      other = this.ids[1 - this.cur],
      cells = this.open(arm, spot);
    need(cells.length > 0, "Semua petak di situ sudah ditembak");
    mine.arms = mine.arms!.filter((a) => a !== arm);
    this.seq++;
    if (arm === "radar") {
      mine.seen!.push(...armCells(arm, spot));
      this.lagMs = 1900;
      return [
        say(`{p} menyalakan radar di sekitar ${cellName(spot)}`, id),
        { t: "arm", p: id, arm, spot, at: [] },
      ];
    }
    const fell = cells.map((c) => ({ c, ...this.strike(c) })),
      down = fell.filter((f) => f.down),
      hit = fell.filter((f) => f.k >= 0).length;
    this.lagMs = 2300;
    const ev: GameEvent[] = [
      say(
        arm === "bom"
          ? `{p} menjatuhkan bom area di ${cellName(spot)}`
          : `{p} meluncurkan torpedo di baris ${Math.floor(spot / SIZE) + 1}`,
        id,
      ),
      {
        t: "arm",
        p: id,
        arm,
        spot,
        at: fell.map((f) => ({ at: f.c, hit: f.k >= 0 })),
      },
      say(
        hit
          ? `{p} mengenai ${hit} petak dengan ${arm === "bom" ? "bom" : "torpedo"}`
          : `{p} meleset dengan ${arm === "bom" ? "bom" : "torpedo"}`,
        id,
      ),
      ...down.map((f) =>
        say(
          `{p} menenggelamkan ${FLEET[f.k].name.toLowerCase()} {q}`,
          id,
          other,
        ),
      ),
    ];
    if (!this.left(foe)) {
      this.winner = id;
      return [...ev, { t: "win", p: id }];
    }
    this.cur = 1 - this.cur;
    return ev;
  }
  private fire(at: number[]): GameEvent[] {
    const id = this.turn,
      foe = this.navy[1 - this.cur],
      other = this.ids[1 - this.cur],
      ev: GameEvent[] = [];
    let hit = 0;
    for (const c of at) {
      const { k, down } = this.strike(c);
      if (k >= 0) hit++;
      ev.push({ t: "fire", p: id, at: c, hit: k >= 0 });
      ev.push(
        down
          ? say(
              `{p} menenggelamkan ${FLEET[k].name.toLowerCase()} {q}`,
              id,
              other,
            )
          : say(
              `{p} tembak ${cellName(c)}, ${k >= 0 ? "kena" : "meleset"}`,
              id,
            ),
      );
    }
    this.seq++;
    this.lagMs = at.length * 450 + 650;
    if (!this.left(foe)) {
      this.winner = id;
      return [...ev, { t: "win", p: id }];
    }
    if (!(this.mode === "beruntun" && hit)) this.cur = 1 - this.cur;
    return ev;
  }

  // ---------- bot: cuma memakai yang juga terlihat pemain ----------

  /** Seberapa mungkin ada kapal di tiap petak. leads = petak yang pasti berisi kapal yang belum tenggelam */
  private guess() {
    const foe = this.navy[1 - this.cur],
      tried = new Set(foe.hits),
      gone = FLEET.map((_, k) => this.sunk(foe, k));
    const dead = new Set(
      foe.ships.flatMap((s, k) => (gone[k] ? cellsOf(s, FLEET[k].len) : [])),
    );
    const seen = this.navy[this.cur].seen ?? [],
      spied = seen.filter((c) => !tried.has(c) && this.shipAt(foe, c) >= 0),
      empty = new Set(seen.filter((c) => this.shipAt(foe, c) < 0));
    const burning = [
      ...foe.hits.filter((c) => !dead.has(c) && this.shipAt(foe, c) >= 0),
      ...spied,
    ];
    const open = (c: number) =>
        (!tried.has(c) || burning.includes(c)) && !empty.has(c),
      heat = new Float64Array(CELLS);
    FLEET.forEach(({ len }, k) => {
      if (gone[k]) return;
      for (let at = 0; at < CELLS; at++)
        for (const down of [false, true]) {
          const s = { at, down };
          if (!inside(s, len)) continue;
          const cells = cellsOf(s, len);
          if (!cells.every(open)) continue;
          // Letak yang melewati kapal yang sudah kena jauh lebih mungkin benar
          const w = burning.length
            ? 40 ** cells.filter((c) => burning.includes(c)).length
            : 1;
          for (const c of cells) heat[c] += w;
        }
    });
    // Yang sudah kelihatan di radar tinggal ditembak
    for (const c of spied) heat[c] = Math.max(...heat) + 1;
    return {
      heat,
      leads: burning,
      free: Array.from({ length: CELLS }, (_, c) => c).filter(
        (c) => !tried.has(c),
      ),
    };
  }
  private aim(n: number, level: BotLevel): number[] {
    const { heat, leads, free } = this.guess(),
      out: number[] = [];
    // Kapal yang bersebelahan bisa membuat hitungan di atas buntu; petak kosong apa pun tetap boleh
    while (out.length < n) {
      const rest = free.filter((c) => !out.includes(c)),
        top = Math.max(...rest.map((c) => heat[c]));
      // Saat mencari, sengaja tidak selalu memilih petak terbaik supaya masih bisa dikalahkan dan tidak tertebak
      // Tingkat Mudah menebak asal saat mencari, dan sering lupa meneruskan kapal yang sudah kena
      const near =
        level === "mudah"
          ? leads.length && this.rng() < 0.6
            ? 0.02
            : 0
          : level === "sulit"
            ? 0.97
            : leads.length
              ? 0.9
              : 0.55;
      const good = rest.filter((c) => heat[c] >= top * near);
      out.push(good[Math.floor(this.rng() * good.length)]);
    }
    return out;
  }
  /** Senjata khusus dipakai saat belum ada kapal yang sedang diburu. Tingkat Mudah memakainya di tempat asal */
  private special(level: BotLevel): GameEvent[] | null {
    const { arms, shots } = this.navy[this.cur];
    if (
      !arms?.length ||
      shots < 3 ||
      this.rng() > (level === "mudah" ? 0.15 : level === "sulit" ? 0.5 : 0.3)
    )
      return null;
    const { heat, leads } = this.guess();
    if (leads.length && level !== "mudah") return null;
    const arm = arms[Math.floor(this.rng() * arms.length)],
      worth = (s: number) => this.open(arm, s).reduce((n, c) => n + heat[c], 0);
    const spots = [
        ...new Set(Array.from({ length: CELLS }, (_, c) => armSpot(arm, c))),
      ].filter((s) => this.open(arm, s).length),
      top = Math.max(...spots.map(worth));
    const good =
      level === "mudah"
        ? spots
        : spots.filter(
            (s) => worth(s) >= top * (level === "sulit" ? 0.98 : 0.85),
          );
    return good.length
      ? this.launch(arm, good[Math.floor(this.rng() * good.length)])
      : null;
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    if (this.phase !== "setup")
      return this.special(level) ?? this.fire(this.aim(this.rounds, level));
    const me = this.ids.indexOf(id);
    // Tingkat Sulit menaruh kapalnya di tempat yang jarang ditebak orang: jauh dari petak yang paling sering dilewati kapal
    if (level === "sulit")
      this.navy[me].ships = Array.from({ length: 12 }, () =>
        randomFleet(this.rng),
      )
        .map((f) => ({
          f,
          n: f.reduce(
            (n, s, k) =>
              n + cellsOf(s, FLEET[k].len).reduce((x, c) => x + CROWD[c], 0),
            0,
          ),
        }))
        .sort((a, b) => a.n - b.n)[0].f;
    return this.ready(me);
  }
  timeout(id: string): GameEvent[] {
    if (this.phase === "setup") return this.ready(this.ids.indexOf(id));
    const free = Array.from({ length: CELLS }, (_, c) => c).filter(
        (c) => !this.navy[1 - this.cur].hits.includes(c),
      ),
      at: number[] = [];
    for (let n = this.rounds; n > 0; n--)
      at.push(...free.splice(Math.floor(this.rng() * free.length), 1));
    return [say("Waktu {p} habis, tembakannya acak", id), ...this.fire(at)];
  }

  seat(id: string) {
    const n = this.navy[this.ids.indexOf(id)];
    return {
      cards: 0,
      called: false,
      score: n ? `${this.left(n)} kapal tersisa` : "",
    };
  }
  recap(ids: string[]) {
    const of = (f: (n: Navy) => number) =>
      ids.map((id) => f(this.navy[this.ids.indexOf(id)]));
    return {
      rows: [
        { label: "Tembakan", v: of((n) => n.shots) },
        { label: "Kena", v: of((n) => n.good) },
        {
          label: "Ketepatan",
          v: of((n) => (n.shots ? Math.round((n.good / n.shots) * 100) : 0)),
          unit: "%",
        },
      ],
    };
  }
  view(id: string): Omit<KapalView, "remainingMs" | "totalMs"> {
    const me = this.ids.indexOf(id),
      foe = this.navy[1 - me];
    return {
      kind: "kapal",
      arms: this.navy[0].kit ?? [],
      seen: foe
        ? (this.navy[me]?.seen ?? []).map((at) => ({
            at,
            ship: this.shipAt(foe, at) >= 0,
          }))
        : [],
      mode: this.mode,
      phase: this.phase,
      turn: this.winner ? "" : this.turn,
      winner: this.winner,
      rounds: this.phase === "fire" && !this.winner ? this.rounds : 0,
      players: this.ids.map((p, i) => {
        const n = this.navy[i],
          all = i === me || !!this.winner;
        return {
          id: p,
          ready: n.ready,
          shots: n.hits.map((at) => ({ at, hit: this.shipAt(n, at) >= 0 })),
          arms: n.arms ?? [],
          ships: n.ships.map((s, k) => {
            const sunk = this.sunk(n, k);
            return { spot: all || sunk ? s : null, sunk };
          }),
        };
      }),
    };
  }
}
