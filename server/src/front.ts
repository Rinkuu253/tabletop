// Garis Depan: perang merebut wilayah untuk enam negara. Semua menyusun perintah bersamaan, lalu dibuka serentak.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import {
  ACT_NAME,
  actOf,
  AIR,
  ART,
  CAPITALS,
  CELLS,
  CENTER,
  costOf,
  count,
  dist,
  DOMINATE,
  ferries,
  hexCode,
  INF,
  makeMap,
  NATIONS,
  none,
  rangeOf,
  ROCKET,
  TANK,
  targets,
  TURNS,
  UNITS,
  VP,
  type FrontMap,
  type Units,
} from "./front-map.js";
import { slips } from "./ponder.js";
import type {
  FrontBattle,
  FrontDraft,
  FrontView,
  GameEvent,
} from "./protocol.js";
import { cleanLine } from "./talk.js";

interface Player {
  id: string;
  nation: number;
  industry: number;
  oil: number;
  ready: boolean;
  draft: FrontDraft;
  /** Sisa giliran dicap pengkhianat */
  traitor: number;
  taken: number;
  killed: number;
  lost: number;
}

const ORDER_MS = 240_000,
  FIRST_MS = 300_000,
  REPORT_MS = 90_000;
const PACTS_MAX = 2,
  BUILD_CAP = { ibukota: 8, kota: 4, benteng: 4 } as const,
  OIL_MAX = 30,
  WHISPERS = 80;
const draft = (): FrontDraft => ({
  builds: [],
  moves: [],
  strikes: [],
  rocket: null,
  rise: null,
});
/** Kekuatan kasar satu tumpukan, dipakai bot */
const power = (u: readonly number[]) =>
  u[INF] + u[ART] * 1.4 + u[TANK] * 1.7 + u[AIR] * 1.2;
const size = (u: Units) => `${count(u)} pasukan`;
const EVENTS = [
  { id: "panen", text: "Panen raya: semua negara mendapat 6 industri" },
  {
    id: "embargo",
    text: "Embargo: ladang minyak tidak menghasilkan giliran ini",
  },
  {
    id: "badai",
    text: "Badai: pesawat dan penyeberangan laut tidak bisa dipakai giliran ini",
  },
  {
    id: "milisi",
    text: "Milisi bangkit: wilayah netral mendapat tambahan penjaga",
  },
  { id: "sumur", text: "Sumur baru: semua negara mendapat 4 minyak" },
];

export class Front implements Game {
  seq = 0;
  readonly turn = "";
  /** Pertandingannya panjang: yang putus ditunggu sampai waktunya habis, dan meja kosong disimpan tiga hari */
  readonly patient = true;
  readonly keepMs = 7 * 24 * 60 * 60_000;
  lagMs = 0;
  winner: string | null = null;
  phase: FrontView["phase"] = "orders";
  round = 1;
  turns: number;
  map: FrontMap;
  owner: number[];
  units: Units[];
  players: Player[];
  pacts: [number, number][] = [];
  offers: [number, number][] = [];
  leaving: [number, number][] = [];
  whispers: { from: number; to: number; text: string; round: number }[] = [];
  battles: FrontBattle[] = [];
  event: (typeof EVENTS)[number]["id"] | null = null;
  history: number[][];
  private bots: string[] = [];
  private levels: Partial<Record<string, BotLevel>> = {};

  constructor(
    ids: string[],
    mode: string,
    private rng: Rng,
  ) {
    need(ids.length === 6, "Garis Depan dimainkan enam negara");
    this.turns = TURNS[mode] ?? TURNS["3jam"];
    this.map = makeMap(rng);
    const nations = shuffle([0, 1, 2, 3, 4, 5], rng),
      seats = shuffle([0, 1, 2, 3, 4, 5], rng);
    this.owner = CELLS.map(() => -1);
    this.units = CELLS.map((_, i) => {
      const t = this.map.land[i];
      return (
        t === "laut"
          ? [0, 0, 0, 0]
          : t === "benteng"
            ? [8, 2, 0, 0]
            : t === "kota"
              ? [3, 0, 0, 0]
              : t === "minyak"
                ? [2, 0, 0, 0]
                : [1, 0, 0, 0]
      ) as Units;
    });
    this.players = ids.map((id, i) => ({
      id,
      nation: nations[i],
      industry: 8,
      oil: 2,
      ready: false,
      draft: draft(),
      traitor: 0,
      taken: 0,
      killed: 0,
      lost: 0,
    }));
    seats.forEach((spot, p) => {
      const home = CAPITALS[spot];
      this.owner[home] = p;
      this.units[home] = [6, 1, 0, 0];
      for (const n of CELLS[home].near)
        if (this.map.land[n] !== "laut") {
          this.owner[n] = p;
          this.units[n] = [1, 0, 0, 0];
        }
    });
    this.history = this.players.map((_, p) => [this.vp(p)]);
  }

  get actors() {
    return this.winner
      ? []
      : this.players.filter((p) => !p.ready).map((p) => p.id);
  }
  get clockMs() {
    return this.phase === "report"
      ? REPORT_MS
      : this.round === 1
        ? FIRST_MS
        : ORDER_MS;
  }
  get era() {
    return actOf(this.round, this.turns);
  }
  crew(
    bots: string[],
    _away: string[],
    levels: Partial<Record<string, BotLevel>> = {},
  ) {
    this.bots = bots;
    this.levels = levels;
  }

  // ---------- hitungan ----------

  private regions(p: number) {
    return this.owner.filter((o) => o === p).length;
  }
  private vp(p: number) {
    return this.owner.reduce(
      (a, o, i) => a + (o === p ? VP[this.map.land[i]] : 0),
      0,
    );
  }
  private capitals(p: number) {
    return CAPITALS.filter((c) => this.owner[c] === p).length;
  }
  private allied(a: number, b: number) {
    return this.pacts.some(
      ([x, y]) => (x === a && y === b) || (x === b && y === a),
    );
  }

  /** Wilayah yang tersambung ke ibu kota (atau kota, kalau tidak punya ibu kota lagi) */
  private supplied(p: number): Set<number> {
    let roots = CAPITALS.filter((c) => this.owner[c] === p);
    if (!roots.length)
      roots = CELLS.map((_, i) => i).filter(
        (i) =>
          this.owner[i] === p &&
          (this.map.land[i] === "kota" || this.map.land[i] === "benteng"),
      );
    const got = new Set(roots);
    for (const a of got)
      for (const b of [...CELLS[a].near, ...ferries(this.map, a)])
        if (this.owner[b] === p) got.add(b);
    return got;
  }
  private income(p: number) {
    const got = this.supplied(p),
      me = this.players[p];
    let industry = 0,
      oil = 0;
    for (const i of got) {
      const t = this.map.land[i];
      industry +=
        t === "ibukota" ? 6 : t === "kota" || t === "benteng" ? 3 : 0.5;
      oil +=
        t === "ibukota"
          ? 1
          : t === "minyak" && this.event !== "embargo"
            ? me.nation === 3
              ? 3
              : 2
            : 0;
    }
    if (this.era === 3) industry *= 1.5;
    if (me.traitor) industry *= 0.75;
    return { industry: Math.floor(industry), oil };
  }
  private buildCap(i: number) {
    return BUILD_CAP[this.map.land[i] as keyof typeof BUILD_CAP] ?? 0;
  }
  /** Yang sudah dijanjikan perintah giliran ini */
  private spent(p: number, d = this.players[p].draft) {
    const me = this.players[p];
    let industry = 0,
      oil = 0;
    for (const b of d.builds) {
      industry += costOf(b.kind, me.nation);
      oil += UNITS[b.kind].oil;
    }
    for (const m of d.moves) oil += this.moveOil(p, m.from, m.to, m.n);
    for (const s of d.strikes) oil += s.n;
    if (d.rocket !== null) industry += ROCKET.cost;
    return { industry, oil };
  }
  moveOil(p: number, from: number, to: number, n: Units) {
    const sea = this.overSea(from, to);
    return (
      Math.ceil(n[TANK] / 2) +
      (sea && this.players[p].nation !== 1
        ? Math.ceil((n[INF] + n[ART] + n[TANK]) / 4)
        : 0)
    );
  }
  private overSea(from: number, to: number) {
    return (
      !CELLS[from].near.includes(to) &&
      ferries(this.map, from).includes(to) &&
      !this.byLand(from, to)
    );
  }
  private byLand(from: number, to: number) {
    return CELLS[from].near.some(
      (n) => this.map.land[n] !== "laut" && CELLS[n].near.includes(to),
    );
  }
  /** Pasukan di petak ini yang belum dapat perintah */
  private idle(p: number, i: number, d = this.players[p].draft): Units {
    const u = [...this.units[i]] as Units;
    for (const m of d.moves)
      if (m.from === i)
        m.n.forEach((n, k) => {
          u[k] -= n;
        });
    for (const s of d.strikes) if (s.from === i) u[AIR] -= s.n;
    return u;
  }

  // ---------- perintah ----------

  act(id: string, m: any): GameEvent[] {
    const p = this.players.findIndex((x) => x.id === id);
    need(p >= 0, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Perangnya sudah selesai");
    const me = this.players[p];
    if (m?.t === "pact") return this.pact(p, m.with);
    if (m?.t === "unpact") return this.unpact(p, m.with);
    if (m?.t === "say") return this.whisper(p, m.with, m.text);
    if (this.phase === "report") {
      need(m?.t === "next", "Perintah baru dibuka setelah laporan ditutup");
      need(!me.ready, "Kamu sudah siap");
      me.ready = true;
      return this.players.every((x) => x.ready) ? this.begin() : [];
    }
    if (m?.t === "unready") {
      need(me.ready, "Perintahmu belum dikirim");
      me.ready = false;
      return [];
    }
    if (m?.t === "ready") {
      need(!me.ready, "Perintahmu sudah dikirim");
      me.ready = true;
      return this.players.every((x) => x.ready) ? this.resolve() : [];
    }
    need(!me.ready, "Tarik dulu perintahmu kalau mau mengubah");
    this.order(p, m);
    return [];
  }

  private order(p: number, m: any) {
    const me = this.players[p],
      d = me.draft,
      have = () => this.spent(p);
    const cell = (x: unknown): number => {
      need(
        typeof x === "number" && CELLS[x] && this.map.land[x] !== "laut",
        "Pilih wilayahnya dulu",
      );
      return x;
    };
    if (m?.t === "cancel") {
      const list =
        m.what === "build"
          ? d.builds
          : m.what === "move"
            ? d.moves
            : m.what === "strike"
              ? d.strikes
              : null;
      if (list) {
        need(
          Number.isInteger(m.i) && list[m.i],
          "Perintah itu sudah tidak ada",
        );
        list.splice(m.i, 1);
      } else if (m.what === "rocket") d.rocket = null;
      else if (m.what === "rise") d.rise = null;
      return;
    }
    if (m?.t === "build") {
      const at = cell(m.at),
        kind = m.kind as number,
        u = UNITS[kind];
      need(Number.isInteger(kind) && u, "Jenis pasukan tidak dikenal");
      need(
        this.era >= u.act,
        `${u.name} baru bisa dibuat di babak ${ACT_NAME[u.act]}`,
      );
      need(
        this.owner[at] === p && this.buildCap(at),
        "Pasukan cuma dibuat di ibu kota atau kotamu",
      );
      need(this.supplied(p).has(at), "Wilayah ini terputus dari pasokan");
      need(
        d.builds.filter((b) => b.at === at).length < this.buildCap(at),
        `Di sini paling banyak ${this.buildCap(at)} pasukan baru per giliran`,
      );
      const s = have();
      need(
        s.industry + costOf(kind, me.nation) <= me.industry,
        "Industrimu tidak cukup",
      );
      need(s.oil + u.oil <= me.oil, "Minyakmu tidak cukup");
      d.builds.push({ at, kind });
      return;
    }
    if (m?.t === "move") {
      const from = cell(m.from),
        to = cell(m.to);
      need(this.owner[from] === p, "Itu bukan wilayahmu");
      need(
        Array.isArray(m.n) &&
          m.n.length === 4 &&
          m.n.every((x: unknown) => Number.isInteger(x) && (x as number) >= 0),
        "Jumlah pasukannya tidak sah",
      );
      const n = m.n as Units,
        idle = this.idle(p, from);
      need(
        count(n) > 0 && n.every((x, k) => x <= idle[k]),
        "Pasukannya tidak sebanyak itu",
      );
      let sea = false;
      n.forEach((x, k) => {
        if (!x) return;
        const t = targets(this.map, this.owner, p, from, k);
        need(t.has(to), `${UNITS[k].name} tidak bisa sampai ke sana`);
        sea ||= t.get(to)!;
      });
      need(
        !(sea && this.event === "badai"),
        "Sedang badai, laut tidak bisa diseberangi",
      );
      this.mayHit(p, this.owner[to], m.betray);
      need(
        have().oil + this.moveOil(p, from, to, n) <= me.oil,
        "Minyakmu tidak cukup",
      );
      const old = d.moves.find((x) => x.from === from && x.to === to);
      if (old) old.n = old.n.map((x, k) => x + n[k]) as Units;
      else d.moves.push({ from, to, n: [...n] as Units });
      return;
    }
    if (m?.t === "strike") {
      const from = cell(m.from),
        to = cell(m.to),
        n = m.n as number;
      need(
        this.owner[from] === p &&
          Number.isInteger(n) &&
          n > 0 &&
          n <= this.idle(p, from)[AIR],
        "Pesawatnya tidak sebanyak itu",
      );
      need(this.event !== "badai", "Sedang badai, pesawat tidak bisa terbang");
      need(dist(from, to) <= rangeOf(me.nation), "Terlalu jauh");
      need(
        this.owner[to] !== p && count(this.units[to]) > 0,
        "Tidak ada yang bisa dibom di sana",
      );
      this.mayHit(p, this.owner[to], m.betray);
      need(have().oil + n <= me.oil, "Minyakmu tidak cukup");
      d.strikes.push({ from, to, n });
      return;
    }
    if (m?.t === "rocket") {
      const to = cell(m.to);
      need(this.era === 3, "Roket baru ada di babak Perang total");
      need(
        this.owner[to] !== p && count(this.units[to]) > 0,
        "Tidak ada sasaran di sana",
      );
      need(
        CELLS.some(
          (_, i) =>
            this.owner[i] === p &&
            this.buildCap(i) &&
            dist(i, to) <= ROCKET.range,
        ),
        "Terlalu jauh dari kota dan ibu kotamu",
      );
      this.mayHit(p, this.owner[to], m.betray);
      need(
        have().industry - (d.rocket !== null ? ROCKET.cost : 0) + ROCKET.cost <=
          me.industry,
        "Industrimu tidak cukup",
      );
      d.rocket = to;
      return;
    }
    if (m?.t === "rise") {
      const to = cell(m.to);
      need(
        !this.regions(p),
        "Cuma negara yang sudah kehilangan semua wilayah yang bisa memberontak",
      );
      need(
        this.canRise(to),
        "Pemberontak cuma bisa muncul di wilayah tanpa penjaga, di luar ibu kota",
      );
      d.rise = to;
      return;
    }
    need(false, "Pesan tidak dikenal");
  }
  private canRise(i: number) {
    return (
      this.map.land[i] !== "laut" &&
      this.map.land[i] !== "ibukota" &&
      !count(this.units[i])
    );
  }
  private mayHit(p: number, o: number, betray: unknown) {
    need(
      o < 0 || o === p || !this.allied(p, o) || betray === true,
      'Itu wilayah sekutumu. Tekan "Khianati" kalau sungguh mau menyerang.',
    );
  }

  private other(p: number, x: unknown) {
    const q = this.players.findIndex((y) => y.id === x);
    need(q >= 0 && q !== p, "Pilih negara lain");
    return q;
  }
  private friends(p: number) {
    return this.pacts.filter((x) => x.includes(p)).length;
  }
  private pact(p: number, x: unknown): GameEvent[] {
    const q = this.other(p, x);
    need(!this.allied(p, q), "Kalian sudah bersekutu");
    need(
      !this.players[p].traitor,
      "Belum ada yang mau percaya pengkhianat. Tunggu beberapa giliran.",
    );
    need(
      !this.players[q].traitor,
      "Negara itu baru berkhianat, pakta belum bisa dibuat",
    );
    need(this.friends(p) < PACTS_MAX, `Paling banyak ${PACTS_MAX} sekutu`);
    if (this.offers.some(([a, b]) => a === q && b === p)) {
      need(
        this.friends(q) < PACTS_MAX,
        "Negara itu sudah punya terlalu banyak sekutu",
      );
      this.offers = this.offers.filter(
        ([a, b]) => !((a === q && b === p) || (a === p && b === q)),
      );
      this.pacts.push([p, q]);
      return [
        say(
          "{p} dan {q} sekarang bersekutu",
          this.players[p].id,
          this.players[q].id,
        ),
      ];
    }
    if (!this.offers.some(([a, b]) => a === p && b === q))
      this.offers.push([p, q]);
    return [];
  }
  private unpact(p: number, x: unknown): GameEvent[] {
    const q = this.other(p, x);
    if (!this.allied(p, q)) {
      this.offers = this.offers.filter(
        ([a, b]) => !((a === p && b === q) || (a === q && b === p)),
      );
      return [];
    }
    if (!this.leaving.some(([a, b]) => a === p && b === q))
      this.leaving.push([p, q]);
    return [
      say(
        "{p} mengakhiri pakta dengan {q} mulai giliran depan",
        this.players[p].id,
        this.players[q].id,
      ),
    ];
  }
  private whisper(p: number, x: unknown, text: unknown): GameEvent[] {
    const q = this.other(p, x),
      line = cleanLine(text, 160);
    need(line, "Pesannya kosong");
    this.whispers = [
      ...this.whispers,
      { from: p, to: q, text: line, round: this.round },
    ].slice(-WHISPERS);
    return [];
  }

  timeout(id: string): GameEvent[] {
    return this.act(id, { t: this.phase === "report" ? "next" : "ready" });
  }

  // ---------- dibuka serentak ----------

  private dice(n: number, need_: number) {
    let hits = 0;
    for (let i = 0; i < n; i++) if (Math.floor(this.rng() * 6) < need_) hits++;
    return hits;
  }
  /** Yang murah gugur duluan */
  private hurt(u: Units, hits: number) {
    for (let k = 0; k < 4 && hits > 0; k++) {
      const n = Math.min(u[k], hits);
      u[k] -= n;
      hits -= n;
    }
  }
  /** `a` menyerang `d`. Berhenti kalau salah satu habis, paling lama 4 putaran */
  private fight(a: Units, d: Units, penalty = 0, bonus = 0) {
    const ha = this.dice(a[ART], 2),
      hd = this.dice(d[ART], 2);
    this.hurt(d, ha);
    this.hurt(a, hd);
    for (let r = 0; r < 4 && count(a) && count(d); r++) {
      let x = 0,
        y = 0;
      for (let k = 0; k < 4; k++) {
        x += this.dice(a[k], Math.max(1, UNITS[k].atk - penalty));
        y += this.dice(d[k], Math.min(5, UNITS[k].def + bonus));
      }
      this.hurt(d, x);
      this.hurt(a, y);
    }
  }
  private bonus(i: number, o: number) {
    const t = this.map.land[i];
    return (
      (t === "ibukota"
        ? 2
        : t === "hutan" || t === "gunung" || t === "kota" || t === "benteng"
          ? 1
          : 0) +
      (o >= 0 &&
      this.players[o].nation === 2 &&
      (t === "hutan" || t === "gunung")
        ? 1
        : 0)
    );
  }
  /** Mencatat korban kedua pihak */
  private tally(p: number, q: number, lostP: number, lostQ: number) {
    if (p >= 0) {
      this.players[p].lost += lostP;
      this.players[p].killed += lostQ;
    }
    if (q >= 0) {
      this.players[q].lost += lostQ;
      this.players[q].killed += lostP;
    }
  }
  private retreat(p: number, from: number, u: Units) {
    if (!count(u)) return;
    const to =
      this.owner[from] === p
        ? from
        : CELLS[from].near.find((n) => this.owner[n] === p);
    if (to === undefined) {
      this.players[p].lost += count(u);
      return;
    }
    u.forEach((n, k) => {
      this.units[to][k] += n;
    });
  }

  private resolve(): GameEvent[] {
    const events: GameEvent[] = [],
      name = (p: number) => this.players[p].id;
    this.battles = [];
    const plans = this.players.map((x) => x.draft);
    // Pakta yang dilanggar. Diperiksa sebelum apa pun berubah
    const betrayed: [number, number][] = [];
    plans.forEach((d, p) => {
      for (const to of [
        ...d.moves.map((x) => x.to),
        ...d.strikes.map((x) => x.to),
        ...(d.rocket === null ? [] : [d.rocket]),
      ]) {
        const q = this.owner[to];
        if (
          q >= 0 &&
          q !== p &&
          this.allied(p, q) &&
          !betrayed.some(([a, b]) => a === p && b === q)
        )
          betrayed.push([p, q]);
      }
    });
    for (const [p, q] of betrayed) {
      this.pacts = this.pacts.filter((x) => !(x.includes(p) && x.includes(q)));
      this.players[p].traitor = 4;
      events.push(say("{p} mengkhianati {q}!", name(p), name(q)));
    }
    // Ongkos dan pasukan baru
    plans.forEach((d, p) => {
      const me = this.players[p],
        s = this.spent(p);
      me.industry = Math.max(0, me.industry - s.industry);
      me.oil = Math.max(0, me.oil - s.oil);
      for (const b of d.builds) this.units[b.at][b.kind]++;
      if (me.nation === 4) {
        const h = CAPITALS.find((c) => this.owner[c] === p);
        if (h !== undefined) this.units[h][INF]++;
      }
    });
    plans.forEach((d, p) => {
      if (d.rise === null || this.regions(p) || !this.canRise(d.rise)) return;
      this.owner[d.rise] = p;
      this.units[d.rise] = [3, 0, 0, 0];
      events.push(say(`{p} memberontak di ${hexCode(d.rise)}`, name(p)));
    });
    // Serangan udara
    plans.forEach((d, p) => {
      for (const s of d.strikes) {
        const q = this.owner[s.to],
          there = this.units[s.to],
          planes = Math.min(s.n, this.units[s.from][AIR]);
        if (this.owner[s.from] !== p || !planes || !count(there)) continue;
        const before = count(there),
          shot = Math.min(
            planes,
            this.dice(there[AIR], 3) + this.dice(there[ART], 1),
          );
        const moving = d.moves
          .filter((x) => x.from === s.from)
          .reduce((a, x) => a + x.n[AIR], 0);
        this.units[s.from][AIR] -= shot;
        this.hurt(there, this.dice(planes - shot, 3));
        this.tally(p, q, shot, before - count(there));
        if (moving)
          for (const x of d.moves)
            if (x.from === s.from)
              x.n[AIR] = Math.min(
                x.n[AIR],
                Math.max(0, this.units[s.from][AIR]),
              );
        this.battles.push({
          at: s.to,
          kind: "udara",
          by: p,
          def: q,
          lost: shot,
          killed: before - count(there),
          took: false,
        });
      }
    });
    plans.forEach((d, p) => {
      if (d.rocket === null) return;
      const there = this.units[d.rocket],
        before = count(there),
        q = this.owner[d.rocket];
      this.hurt(there, ROCKET.kills);
      this.tally(p, q, 0, before - count(there));
      this.battles.push({
        at: d.rocket,
        kind: "roket",
        by: p,
        def: q,
        lost: 0,
        killed: before - count(there),
        took: false,
      });
      events.push(
        say(`{p} menembakkan roket ke ${hexCode(d.rocket)}`, name(p)),
      );
    });
    // Semua yang bergerak berangkat dulu
    let going = plans.flatMap((d, p) =>
      d.moves.flatMap((x) => {
        if (this.owner[x.from] !== p) return [];
        const n = x.n.map((v, k) =>
          Math.max(0, Math.min(v, this.units[x.from][k])),
        ) as Units;
        n.forEach((v, k) => {
          this.units[x.from][k] -= v;
        });
        return count(n)
          ? [{ p, from: x.from, to: x.to, n, sea: this.overSea(x.from, x.to) }]
          : [];
      }),
    );
    // Pindah pangkalan pesawat
    for (const g of going)
      if (g.n[AIR]) {
        this.units[this.owner[g.to] === g.p ? g.to : g.from][AIR] += g.n[AIR];
        g.n[AIR] = 0;
      }
    // Dua pasukan yang saling berpapasan bertempur di jalan
    for (const a of going)
      for (const b of going) {
        if (
          a.p >= b.p ||
          a.from !== b.to ||
          a.to !== b.from ||
          this.allied(a.p, b.p) ||
          !count(a.n) ||
          !count(b.n)
        )
          continue;
        const na = count(a.n),
          nb = count(b.n);
        this.fight(a.n, b.n);
        // Sama-sama bertahan: yang lebih lemah mundur
        if (count(a.n) && count(b.n)) {
          const back = power(a.n) < power(b.n) ? a : b;
          this.retreat(back.p, back.from, back.n);
          back.n = none();
        }
        this.tally(a.p, b.p, na - count(a.n), nb - count(b.n));
      }
    going = going.filter((g) => count(g.n));
    for (const to of [...new Set(going.map((g) => g.to))]) {
      const here = going.filter((g) => g.to === to),
        def = this.owner[to];
      // Ke wilayah sendiri dulu, supaya ikut bertahan
      for (const g of here)
        if (g.p === def)
          g.n.forEach((v, k) => {
            this.units[to][k] += v;
          });
      let sides: (typeof here)[] = [];
      for (const g of here) {
        if (g.p === def) continue;
        if (def >= 0 && this.allied(g.p, def)) {
          this.retreat(g.p, g.from, g.n);
          continue;
        }
        const s = sides.find((x) =>
          x.every((y) => y.p === g.p || this.allied(y.p, g.p)),
        );
        if (s) s.push(g);
        else sides.push([g]);
      }
      if (!sides.length) continue;
      const total = (s: typeof here) =>
        s.reduce((a, g) => {
          g.n.forEach((v, k) => {
            a[k] += v;
          });
          return a;
        }, none());
      const spread = (s: typeof here, left: Units) => {
        // Korban dibagi: yang murah gugur duluan, dari rombongan yang datang belakangan
        for (let k = 0; k < 4; k++) {
          let keep = left[k];
          for (const g of s) {
            g.n[k] = Math.min(g.n[k], keep);
            keep -= g.n[k];
          }
        }
      };
      sides = shuffle(sides, this.rng).sort(
        (a, b) => power(total(b)) - power(total(a)),
      );
      let lead = sides[0];
      for (const next of sides.slice(1)) {
        const a = total(lead),
          b = total(next),
          na = count(a),
          nb = count(b);
        this.fight(a, b);
        spread(lead, a);
        spread(next, b);
        this.tally(lead[0].p, next[0].p, na - count(a), nb - count(b));
        if (count(a) && count(b)) {
          const weak = power(a) < power(b) ? lead : next;
          for (const g of weak) this.retreat(g.p, g.from, g.n);
          if (weak === lead) lead = next;
        } else if (!count(a)) lead = next;
      }
      const a = total(lead),
        d = this.units[to],
        na = count(a),
        nd = count(d);
      if (!na) continue;
      const penalty = lead.every((g) => g.sea && this.players[g.p].nation !== 1)
        ? 1
        : 0;
      if (nd) this.fight(a, d, penalty, this.bonus(to, def));
      spread(lead, a);
      const top = [...lead].sort((x, y) => count(y.n) - count(x.n))[0],
        took = !count(d) && count(a) > 0;
      this.tally(top.p, def, na - count(a), nd - count(d));
      if (nd || def >= 0)
        this.battles.push({
          at: to,
          kind: "darat",
          by: top.p,
          def,
          lost: na - count(a),
          killed: nd - count(d),
          took,
        });
      if (took) {
        this.owner[to] = top.p;
        this.players[top.p].taken++;
        for (const g of lead)
          if (g.p === top.p)
            g.n.forEach((v, k) => {
              this.units[to][k] += v;
            });
          else this.retreat(g.p, g.from, g.n);
        if (to === CENTER)
          events.push(say("{p} merebut Benteng Pusat", name(top.p)));
        else if (this.map.land[to] === "ibukota" && def >= 0)
          events.push(say("{p} merebut ibu kota {q}!", name(top.p), name(def)));
      } else for (const g of lead) this.retreat(g.p, g.from, g.n);
    }
    return [...events, ...this.close()];
  }

  /** Pasokan, hasil wilayah, lalu siapa yang menang */
  private close(): GameEvent[] {
    const events: GameEvent[] = [];
    this.players.forEach((me, p) => {
      const got = this.supplied(p);
      // Terkepung: tiap giliran kehilangan sepertiga pasukan
      CELLS.forEach((_, i) => {
        if (this.owner[i] !== p || got.has(i) || !count(this.units[i])) return;
        const n = Math.ceil(count(this.units[i]) / 3);
        this.hurt(this.units[i], n);
        me.lost += n;
      });
      const inc = this.income(p);
      me.industry += inc.industry;
      me.oil = Math.min(OIL_MAX, me.oil + inc.oil);
      if (me.traitor) me.traitor--;
    });
    for (const [p, q] of this.leaving)
      this.pacts = this.pacts.filter((x) => !(x.includes(p) && x.includes(q)));
    this.leaving = [];
    this.botsAnswer(events);
    this.offers = this.offers.filter(
      ([, to]) => !this.bots.includes(this.players[to].id),
    );
    const scores = this.players.map((_, p) => this.vp(p));
    scores.forEach((v, p) => this.history[p].push(v));
    const all = CELLS.reduce((a, _, i) => a + VP[this.map.land[i]], 0);
    const lead = this.players
      .map((_, p) => p)
      .sort(
        (a, b) =>
          scores[b] - scores[a] ||
          this.regions(b) - this.regions(a) ||
          this.players[b].killed - this.players[a].killed,
      )[0];
    if (
      this.round >= this.turns ||
      scores[lead] >= all * DOMINATE ||
      this.capitals(lead) >= 4
    ) {
      this.winner = this.players[lead].id;
      events.push(say("{p} memenangkan perang", this.winner), {
        t: "win",
        p: this.winner,
      });
    } else events.push(say(`Giliran ${this.round} selesai`));
    this.phase = "report";
    for (const x of this.players) {
      x.ready = false;
      x.draft = draft();
    }
    this.seq++;
    return events;
  }

  /** Laporan sudah dibaca: giliran berikutnya */
  private begin(): GameEvent[] {
    const events: GameEvent[] = [],
      act = this.era;
    this.round++;
    this.phase = "orders";
    for (const x of this.players) x.ready = false;
    this.seq++;
    if (this.era !== act)
      events.push(say(`Babak ${ACT_NAME[this.era]} dimulai`));
    this.event = null;
    if (this.round % 4 === 0) {
      const e = EVENTS[Math.floor(this.rng() * EVENTS.length)];
      this.event = e.id;
      for (const x of this.players) {
        if (e.id === "panen") x.industry += 6;
        if (e.id === "sumur") x.oil = Math.min(OIL_MAX, x.oil + 4);
      }
      if (e.id === "milisi")
        this.owner.forEach((o, i) => {
          if (o < 0 && this.map.land[i] !== "laut" && count(this.units[i]))
            this.units[i][INF] += 1;
        });
      events.push(say(e.text));
    }
    return events;
  }

  // ---------- bot ----------

  private level(id: string): BotLevel {
    return this.levels[id] ?? "sedang";
  }
  private botsAnswer(events: GameEvent[]) {
    const best = Math.max(...this.players.map((_, p) => this.vp(p)));
    const strong = (p: number) => this.vp(p) === best && this.vp(p) > 40;
    for (const [from, to] of this.offers) {
      const bot = this.players[to];
      if (
        !this.bots.includes(bot.id) ||
        this.allied(from, to) ||
        bot.traitor ||
        this.players[from].traitor ||
        strong(from)
      )
        continue;
      if (
        this.friends(to) >= 1 ||
        this.friends(from) >= PACTS_MAX ||
        this.rng() < 0.35
      )
        continue;
      this.pacts.push([from, to]);
      events.push(
        say(
          "{p} dan {q} sekarang bersekutu",
          this.players[to].id,
          this.players[from].id,
        ),
      );
    }
    // Sekutu yang terlalu kuat ditinggalkan
    for (const [a, b] of [...this.pacts])
      for (const [bot, other] of [
        [a, b],
        [b, a],
      ]) {
        if (
          this.bots.includes(this.players[bot].id) &&
          (strong(other) || this.round > this.turns * 0.75) &&
          this.rng() < 0.5
        )
          this.leaving.push([bot, other]);
      }
  }

  bot(id: string, level: BotLevel = this.level(id)): GameEvent[] {
    const p = this.players.findIndex((x) => x.id === id),
      me = this.players[p];
    if (this.phase === "report") return this.act(id, { t: "next" });
    const d = me.draft,
      events: GameEvent[] = [];
    if (
      this.round > 2 &&
      this.round < this.turns * 0.6 &&
      !me.traitor &&
      !this.friends(p) &&
      this.rng() < 0.05
    ) {
      const q = this.players.findIndex(
        (x, i) =>
          i !== p &&
          !x.traitor &&
          !this.bots.includes(x.id) &&
          this.friends(i) < PACTS_MAX &&
          !this.offers.some((o) => o.includes(p) && o.includes(i)),
      );
      if (q >= 0) events.push(...this.pact(p, this.players[q].id));
    }
    // Orang yang waktunya habis atau pergi: yang sudah disusunnya saja yang dikirim
    if (
      !d.builds.length &&
      !d.moves.length &&
      !d.strikes.length &&
      d.rocket === null &&
      d.rise === null
    )
      this.plan(p, level);
    return [...events, ...this.act(id, { t: "ready" })];
  }

  private plan(p: number, level: BotLevel) {
    const me = this.players[p],
      rng = this.rng;
    const tryOrder = (m: object) => {
      try {
        this.order(p, m);
        return true;
      } catch {
        return false;
      }
    };
    const land = CELLS.map((_, i) => i).filter(
      (i) => this.map.land[i] !== "laut",
    );
    if (!this.regions(p)) {
      const spots = land.filter((i) => this.canRise(i));
      if (spots.length)
        tryOrder({
          t: "rise",
          to: spots.sort(
            (a, b) =>
              VP[this.map.land[b]] - VP[this.map.land[a]] || rng() - 0.5,
          )[0],
        });
      return;
    }
    const foe = (i: number) =>
      this.owner[i] !== p &&
      !(this.owner[i] >= 0 && this.allied(p, this.owner[i]));
    const next = (i: number) =>
      [...CELLS[i].near, ...ferries(this.map, i)].filter(
        (n) => this.map.land[n] !== "laut",
      );
    const mine = land.filter((i) => this.owner[i] === p);
    // Jarak tiap wilayahku ke garis depan
    const far = new Map<number, number>();
    let edge = mine.filter((i) => next(i).some(foe));
    edge.forEach((i) => far.set(i, 0));
    for (let k = 1; edge.length; k++) {
      const out: number[] = [];
      for (const a of edge)
        for (const b of next(a))
          if (this.owner[b] === p && !far.has(b)) {
            far.set(b, k);
            out.push(b);
          }
      edge = out;
    }
    /** Ancaman dari negara lain di sekitar petak (penjaga netral tidak pernah menyerang) */
    const threat = (i: number) =>
      next(i).reduce(
        (a, n) => a + (this.owner[n] >= 0 && foe(n) ? power(this.units[n]) : 0),
        0,
      );
    const home = CAPITALS.filter((c) => this.owner[c] === p);
    const careful = level !== "mudah";
    // Serangan dulu, baru sisa industri dipakai
    const ratio = level === "sulit" ? 1.9 : level === "sedang" ? 1.75 : 2.4;
    const keep = (i: number) =>
      !careful
        ? 0
        : home.includes(i)
          ? Math.min(
              power(this.units[i]),
              3 + threat(i) * (level === "sulit" ? 0.7 : 0.4),
            )
          : threat(i) > 0 && this.map.land[i] !== "dataran"
            ? 1
            : 0;
    const used = new Map<number, number>();
    const worth = (t: number) => {
      const o = this.owner[t];
      let v = VP[this.map.land[t]] + (o >= 0 ? 1.5 : 1);
      if (level === "sulit") {
        v += next(t).filter((n) => this.owner[n] === p).length * 0.6;
        if (o >= 0) v += this.vp(o) > this.vp(p) ? 1.5 : 0;
      }
      return v;
    };
    const goals = [...new Set(mine.flatMap((i) => next(i).filter(foe)))]
      .map((t) => ({
        t,
        need: Math.max(
          2,
          power(this.units[t]) *
            ratio *
            (1 + this.bonus(t, this.owner[t]) * 0.3),
        ),
      }))
      .sort(
        (a, b) =>
          worth(b.t) / (b.need + 2) -
          worth(a.t) / (a.need + 2) +
          (level === "mudah" ? rng() - 0.5 : 0),
      );
    for (const { t, need: want } of goals) {
      if (slips(level, rng, 0.55, 0.08)) continue;
      const from = mine
        .map((i) => {
          const n = this.idle(p, i);
          n[AIR] = 0;
          n.forEach((v, k) => {
            if (v && !targets(this.map, this.owner, p, i, k).has(t)) n[k] = 0;
          });
          return {
            i,
            n,
            spare: power(n) - Math.max(0, keep(i) - (used.get(i) ?? 0)),
          };
        })
        .filter((x) => x.spare > 0.5 && count(x.n))
        .sort((a, b) => b.spare - a.spare);
      if (from.reduce((a, x) => a + x.spare, 0) < want) continue;
      let got = 0;
      for (const x of from) {
        if (got >= want) break;
        const send = none();
        let room = Math.min(x.spare, want - got + 1);
        // Tank dan meriam ikut dulu
        for (const k of [TANK, ART, INF])
          while (x.n[k] > send[k] && room > 0) {
            send[k]++;
            room -= k === TANK ? 1.7 : k === ART ? 1.4 : 1;
          }
        if (!count(send)) continue;
        // Kalau minyaknya kurang, tanknya ditinggal
        if (
          tryOrder({ t: "move", from: x.i, to: t, n: send }) ||
          (send[TANK] &&
            ((send[TANK] = 0), count(send)) &&
            tryOrder({ t: "move", from: x.i, to: t, n: send }))
        )
          got += power(send);
      }
    }
    // Yang di belakang maju ke garis depan; yang di garis depan berkumpul menghadap lawan
    for (const i of mine) {
      const n = this.idle(p, i);
      n[AIR] = 0;
      if (!count(n)) continue;
      const front = far.get(i) === 0;
      if (slips(level, rng, 0.6)) continue;
      const spare = front
        ? threat(i)
          ? 0
          : count(n) - 1
        : count(n) - (home.includes(i) ? 3 : 0);
      if (spare <= 0) continue;
      const send = none();
      let room = spare;
      for (const k of [TANK, ART, INF]) {
        send[k] = Math.min(n[k], room);
        room -= send[k];
      }
      const kinds = [INF, ART, TANK].filter((k) => send[k]);
      if (!kinds.length) continue;
      const can = [
        ...targets(this.map, this.owner, p, i, kinds[0]).keys(),
      ].filter(
        (t) =>
          this.owner[t] === p &&
          kinds.every((k) => targets(this.map, this.owner, p, i, k).has(t)),
      );
      const score = (t: number) =>
        -(far.get(t) ?? 99) * 10 +
        Math.min(20, threat(t)) +
        next(t).filter(foe).length;
      const to = can.sort((a, b) => score(b) - score(a))[0];
      if (to !== undefined && score(to) > score(i))
        tryOrder({ t: "move", from: i, to, n: send });
    }
    // Udara
    for (const i of mine) {
      const n = this.idle(p, i)[AIR];
      if (!n) continue;
      const t = land
        .filter(
          (t) =>
            this.owner[t] >= 0 &&
            foe(t) &&
            dist(i, t) <= rangeOf(me.nation) &&
            count(this.units[t]),
        )
        .sort(
          (a, b) =>
            power(this.units[b]) -
            this.units[b][AIR] -
            (power(this.units[a]) - this.units[a][AIR]),
        )[0];
      if (t !== undefined)
        tryOrder({
          t: "strike",
          from: i,
          to: t,
          n: Math.min(n, me.oil - this.spent(p).oil),
        });
      else if (far.get(i) !== 0) {
        const to = [...targets(this.map, this.owner, p, i, AIR).keys()].sort(
          (a, b) => (far.get(a) ?? 99) - (far.get(b) ?? 99),
        )[0];
        if (to !== undefined && (far.get(to) ?? 99) < (far.get(i) ?? 99))
          tryOrder({ t: "move", from: i, to, n: [0, 0, 0, n] });
      }
    }
    if (
      this.era === 3 &&
      me.industry - this.spent(p).industry >= ROCKET.cost &&
      level !== "mudah"
    ) {
      const t = land
        .filter((t) => this.owner[t] >= 0 && foe(t))
        .sort(
          (a, b) =>
            Math.min(4, count(this.units[b])) +
            VP[this.map.land[b]] / 10 -
            Math.min(4, count(this.units[a])) -
            VP[this.map.land[a]] / 10,
        );
      for (const x of t.slice(0, 12))
        if (count(this.units[x]) >= 4 && tryOrder({ t: "rocket", to: x }))
          break;
    }
    // Belanja: kota yang paling dekat ke lawan
    const sites = mine
      .filter((i) => this.buildCap(i) && far.has(i))
      .sort(
        (a, b) =>
          (home.includes(b) && threat(b) > power(this.units[b]) ? 1 : 0) -
            (home.includes(a) && threat(a) > power(this.units[a]) ? 1 : 0) ||
          far.get(a)! - far.get(b)!,
      );
    for (const at of sites) {
      for (let k = 0; k < this.buildCap(at); k++) {
        const x = rng();
        if (slips(level, rng, 0.3)) continue;
        const want =
          level === "mudah"
            ? x < 0.8
              ? INF
              : ART
            : x < 0.6
              ? INF
              : x < 0.82
                ? ART
                : x < 0.97
                  ? TANK
                  : AIR;
        if (
          !tryOrder({ t: "build", at, kind: want }) &&
          !tryOrder({ t: "build", at, kind: INF })
        )
          break;
      }
    }
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.players.findIndex((x) => x.id === id);
    return {
      cards: p < 0 ? 0 : this.regions(p),
      called: false,
      score: p < 0 ? "" : `${this.vp(p)} poin`,
    };
  }

  recap(ids: string[]) {
    const at = ids.map((id) => this.players.findIndex((x) => x.id === id));
    return {
      chart: {
        label: "Poin wilayah",
        x: "Giliran",
        lines: at.map((p) => this.history[p]),
      },
      rows: [
        { label: "Wilayah dikuasai", v: at.map((p) => this.regions(p)) },
        { label: "Wilayah direbut", v: at.map((p) => this.players[p].taken) },
        {
          label: "Pasukan dihancurkan",
          v: at.map((p) => this.players[p].killed),
        },
        { label: "Pasukan gugur", v: at.map((p) => this.players[p].lost) },
      ],
      facts: [
        { label: "Lama perang", text: `${this.round} giliran`, p: "", q: "" },
      ],
    };
  }

  view(id: string) {
    const p = this.players.findIndex((x) => x.id === id),
      me = this.players[p];
    const pid = (i: number) => this.players[i].id;
    const supplied = this.players.map((_, i) => this.supplied(i));
    return {
      kind: "front" as const,
      turn: !this.winner && me && !me.ready ? id : "",
      winner: this.winner,
      phase: this.phase,
      round: this.round,
      turns: this.turns,
      act: this.era,
      event: this.event,
      land: this.map.land,
      owner: this.owner,
      units: this.units,
      cut: CELLS.flatMap((_, i) =>
        this.owner[i] >= 0 && !supplied[this.owner[i]].has(i) ? [i] : [],
      ),
      players: this.players.map((x, i) => ({
        id: x.id,
        nation: x.nation,
        points: this.vp(i),
        regions: this.regions(i),
        capitals: this.capitals(i),
        army: this.owner.reduce(
          (a, o, c) => a + (o === i ? count(this.units[c]) : 0),
          0,
        ),
        ready: x.ready,
        traitor: x.traitor > 0,
      })),
      goal: Math.ceil(
        CELLS.reduce((a, _, i) => a + VP[this.map.land[i]], 0) * DOMINATE,
      ),
      me: me
        ? {
            industry: me.industry,
            oil: me.oil,
            income: this.income(p),
            spent: this.spent(p),
            draft: me.draft,
          }
        : null,
      pacts: this.pacts.map(([a, b]) => [pid(a), pid(b)]),
      offers: this.offers
        .filter((x) => x.includes(p))
        .map(([a, b]) => [pid(a), pid(b)]),
      leaving: this.leaving
        .filter((x) => x.includes(p))
        .map(([a, b]) => [pid(a), pid(b)]),
      whispers: this.whispers
        .filter((x) => x.from === p || x.to === p)
        .map((x) => ({
          from: pid(x.from),
          to: pid(x.to),
          text: x.text,
          round: x.round,
        })),
      battles: this.battles,
      waiting: this.winner
        ? []
        : this.players.filter((x) => !x.ready).map((x) => x.id),
    };
  }
}
