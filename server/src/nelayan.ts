// Desa Nelayan: kirim warga ke satu tempat, ambil hasilnya, bangun desa. Tempat yang sudah diisi tidak bisa dipakai lagi sampai besok.
// Tanpa dadu: satu-satunya yang acak adalah urutan tempat baru dibuka.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import {
  BASE,
  BUILD_IDS,
  BUILDINGS,
  canPay,
  capOf,
  COINS_PER_POINT,
  costAt,
  FEAST,
  FEAST_POINTS,
  FIRST_BONUS,
  GOOD_IDS,
  GOODS,
  haulText,
  HUNGER,
  LATER,
  meal,
  none,
  PILE_MAX,
  PLACES,
  roundsOf,
  START_COINS,
  WARGA,
  yieldFor,
  type BuildId,
  type Good,
  type Haul,
  type PlaceId,
  type Purse,
} from "./nelayan-data.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { GameEvent, NelayanView } from "./protocol.js";

interface Player extends Purse {
  id: string;
  /** Warga yang belum dikirim putaran ini, dan banyaknya warga */
  free: number;
  men: number;
  /** Bangunan yang dia bangun paling dulu di meja */
  first: BuildId[];
  feasts: number;
  hungry: number;
  got: number;
}
interface Spot {
  id: PlaceId;
  taken: string[];
  pile: Haul;
}
export type Move = { at: PlaceId; good?: Good; build?: BuildId };

export const pointsOf = (
  p: Pick<Player, "built" | "first" | "feasts" | "coin" | "hungry">,
) =>
  p.built.reduce((a, b) => a + BUILDINGS[b].points, 0) +
  p.first.length * FIRST_BONUS +
  p.feasts * FEAST_POINTS +
  Math.floor(p.coin / COINS_PER_POINT) -
  p.hungry * HUNGER;

export class Nelayan implements Game {
  seq = 0;
  winner: string | null = null;
  round = 1;
  lagMs = 0;
  readonly clockMs = 45_000;
  readonly rounds: number;
  players: Player[];
  spots: Spot[];
  /** Tempat yang belum dibuka, yang berikutnya di ujung */
  later: PlaceId[];
  cur: number;
  private first: number;
  night: NelayanView["night"] = null;

  constructor(
    ids: string[],
    mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 4, "Desa Nelayan untuk 2-4 pemain");
    this.rounds = roundsOf(mode);
    this.cur = this.first = first % ids.length;
    this.players = ids.map((id, i) => ({
      id,
      goods: [1, 1, 1],
      coin: START_COINS[ids.length][(i - this.cur + ids.length) % ids.length],
      built: [],
      first: [],
      free: WARGA,
      men: WARGA,
      feasts: 0,
      hungry: 0,
      got: 0,
    }));
    this.spots = BASE.map((id) => ({ id, taken: [], pile: none() }));
    this.later = shuffle([...LATER], rng).slice(0, this.rounds);
    this.open();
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

  private open() {
    const id = this.later.pop();
    if (id) this.spots.push({ id, taken: [], pile: none() });
    return id;
  }
  private spot(at: unknown) {
    return this.spots.find((s) => s.id === at);
  }
  private full(s: Spot) {
    return (
      s.id !== "pantai" && s.taken.length >= capOf(s.id, this.players.length)
    );
  }

  // ---------- langkah ----------

  act(id: string, m: any): GameEvent[] {
    const p = this.players.find((x) => x.id === id);
    need(p, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Rondenya sudah selesai");
    need(p === this.me, "Belum giliran kamu");
    need(m?.t === "go", "Pesan tidak dikenal");
    const spot = this.spot(m.at);
    need(spot, "Tempat itu belum dibuka");
    need(!this.full(spot), "Tempatnya sudah diisi");
    const place = PLACES[spot.id];
    let gain = none(),
      text = "";
    if (place.kind === "gain" || place.kind === "pick") {
      let base = place.gain;
      if (place.kind === "pick") {
        need(GOOD_IDS.includes(m.good), "Pilih ikan, kayu, atau padi");
        base = none();
        base[m.good as Good] = 1;
      }
      gain = yieldFor(p, base!);
      for (let i = 0; i < 4; i++) gain[i] += spot.pile[i];
      spot.pile = none();
      text = `{p} ke ${place.name}, dapat ${haulText(gain)}`;
    } else if (place.kind === "sell") {
      need(GOOD_IDS.includes(m.good), "Pilih barang yang dijual");
      const g = m.good as Good,
        n = Math.min(place.most!, p.goods[g]);
      need(n > 0, `Kamu tidak punya ${GOODS[g].toLowerCase()}`);
      gain[g] = -n;
      gain[3] = n * place.price!;
      text = `{p} menjual ${n} ${GOODS[g].toLowerCase()} di ${place.name}, dapat ${gain[3]} koin`;
    } else if (place.kind === "feast") {
      need(canPay(p, FEAST), "Pesta butuh 2 ikan dan 2 padi");
      gain = FEAST.map((n) => -n) as Haul;
      p.feasts++;
      text = `{p} mengadakan pesta desa, +${FEAST_POINTS} poin`;
    } else {
      const b = m.build as BuildId;
      need(BUILD_IDS.includes(b), "Pilih bangunannya");
      need(!p.built.includes(b), "Kamu sudah punya bangunan itu");
      const cost = costAt(b, spot.id);
      need(canPay(p, cost), "Bahannya kurang");
      gain = cost.map((n) => -n) as Haul;
      const early = !this.players.some((x) => x.built.includes(b));
      p.built.push(b);
      if (early) p.first.push(b);
      text = `{p} membangun ${BUILDINGS[b].name}${early ? `, yang pertama di desa: +${FIRST_BONUS} poin` : ""}`;
    }
    for (const g of GOOD_IDS) p.goods[g] += gain[g];
    p.coin += gain[3];
    p.got += Math.max(0, gain[0]) + Math.max(0, gain[1]) + Math.max(0, gain[2]);
    spot.taken.push(p.id);
    p.free--;
    this.seq++;
    this.lagMs = 700;
    const ev: GameEvent[] = [
      {
        t: "desa",
        do: place.kind === "build" ? "build" : "go",
        p: p.id,
        at: spot.id,
        gain,
      },
      say(text, p.id),
    ];
    return [...ev, ...this.next()];
  }

  private next(): GameEvent[] {
    for (let k = 1; k <= this.players.length; k++) {
      const i = (this.cur + k) % this.players.length;
      if (this.players[i].free > 0) {
        this.cur = i;
        return [];
      }
    }
    return this.evening();
  }
  /** Warga pulang dan makan, Warung membayar, tempat yang dibiarkan menumpuk, lalu putaran baru */
  private evening(): GameEvent[] {
    const list = this.players.map((p) => {
      const ate = meal(p.goods, p.men),
        coin = p.built.includes("warung") ? 1 : 0;
      p.goods[0] -= ate.ikan;
      p.goods[2] -= ate.padi;
      p.hungry += ate.short;
      p.coin += coin;
      return { p: p.id, ...ate, coin };
    });
    this.night = { round: this.round, list };
    const ev: GameEvent[] = [
      { t: "desa", do: "night", p: "", at: null, gain: none() },
    ];
    for (const x of list)
      if (x.short)
        ev.push(
          say(
            `Warga {p} kelaparan, kurang ${x.short} makanan: -${x.short * HUNGER} poin`,
            x.p,
          ),
        );
    this.lagMs = 2200;
    if (this.round >= this.rounds) {
      const top = this.ranked()[0];
      this.winner = top.id;
      return [...ev, { t: "win", p: top.id }];
    }
    for (const s of this.spots) {
      const gain = PLACES[s.id].gain;
      if (gain && !s.taken.length) {
        const extra = s.pile.reduce((a, n) => a + n, 0),
          kinds = [0, 1, 2, 3].filter((i) => gain[i]);
        if (extra < PILE_MAX) s.pile[kinds[extra % kinds.length]]++;
      }
      s.taken = [];
    }
    for (const p of this.players) {
      p.men = WARGA + Number(p.built.includes("rumah"));
      p.free = p.men;
    }
    this.round++;
    // Yang jalan pertama bergeser satu kursi tiap putaran
    this.cur = (this.first + this.round - 1) % this.players.length;
    const id = this.open();
    if (id)
      ev.push(
        { t: "desa", do: "open", p: "", at: id, gain: none() },
        say(`Putaran ${this.round}: ${PLACES[id].name} dibuka`),
      );
    return ev;
  }
  /** Poin terbanyak; kalau sama, bangunannya paling banyak, lalu barang dan koinnya paling banyak */
  private ranked() {
    const left = (p: Player) => p.goods[0] + p.goods[1] + p.goods[2] + p.coin;
    return [...this.players].sort(
      (a, b) =>
        pointsOf(b) - pointsOf(a) ||
        b.built.length - a.built.length ||
        left(b) - left(a),
    );
  }

  // ---------- otomatis ----------

  /** Semua langkah yang sah untuk pemain yang sedang jalan */
  moves(): Move[] {
    const p = this.me,
      all: Move[] = [];
    for (const s of this.spots) {
      if (this.full(s)) continue;
      const place = PLACES[s.id];
      if (place.kind === "gain") all.push({ at: s.id });
      else if (place.kind === "pick")
        all.push(...GOOD_IDS.map((good) => ({ at: s.id, good })));
      else if (place.kind === "sell")
        all.push(
          ...GOOD_IDS.filter((g) => p.goods[g]).map((good) => ({
            at: s.id,
            good,
          })),
        );
      else if (place.kind === "feast") {
        if (canPay(p, FEAST)) all.push({ at: s.id });
      } else
        all.push(
          ...BUILD_IDS.filter(
            (b) => !p.built.includes(b) && canPay(p, costAt(b, s.id)),
          ).map((build) => ({ at: s.id, build })),
        );
    }
    return all;
  }
  /** Perkiraan kekuatan: poin, bangunan yang masih akan berguna, barang menuju bangunan berikutnya, dan cukup tidaknya makanan */
  private worth(p: Player): number {
    const left = this.winner ? 0 : this.rounds - this.round;
    let v = pointsOf(p) + (p.coin % COINS_PER_POINT) * 0.12;
    const use: Partial<Record<BuildId, number>> = {
      rumah: 1.5,
      dermaga: 0.8,
      lumbung: 0.7,
      bengkel: 0.8,
      warung: 0.35,
    };
    for (const b of p.built) v += (use[b] ?? 0) * left;
    if (this.winner) return v;
    // Makan malam ini dibayar dulu, sisanya baru modal
    const ate = meal(p.goods, p.men),
      have = [p.goods[0] - ate.ikan, p.goods[1], p.goods[2] - ate.padi, p.coin];
    v -= ate.short * HUNGER * (p.free > 1 ? 1.1 : 1);
    v += have[0] * 0.22 + have[1] * 0.3 + have[2] * 0.22 + have[3] * 0.1;
    let a = 0,
      b = 0;
    for (const id of BUILD_IDS) {
      if (p.built.includes(id)) continue;
      const c = BUILDINGS[id].cost,
        all = c.reduce((x, n) => x + n, 0),
        got = c.reduce((x, n, i) => x + Math.min(n, have[i]), 0);
      const value =
        BUILDINGS[id].points +
        (this.players.some((x) => x.built.includes(id)) ? 0 : FIRST_BONUS) +
        (use[id] ?? 0) * Math.max(0, left - 1);
      // Di putaran terakhir bangunan yang tidak terkejar tidak ada harganya
      const n =
        value *
        (got / all) ** 2 *
        (left ? 0.55 : got === all && p.free ? 0.8 : 0);
      if (n > a) {
        b = a;
        a = n;
      } else if (n > b) b = n;
    }
    if (this.spots.some((s) => s.id === "pesta"))
      v +=
        Math.min(1, left) *
        (Math.min(2, have[0]) + Math.min(2, have[2])) *
        0.25;
    return v + a + b * 0.35;
  }
  /** Langkah dari yang paling menjanjikan */
  private plan(): Move[] {
    const p = this.me;
    return this.moves()
      .map((m) => {
        const spot = this.spot(m.at)!,
          place = PLACES[m.at];
        const x: Player = {
          ...p,
          goods: [...p.goods],
          built: [...p.built],
          first: [...p.first],
          free: p.free - 1,
        };
        if (place.kind === "gain" || place.kind === "pick") {
          const base =
              place.gain ??
              (none().map((_, i) => Number(i === m.good)) as Haul),
            h = yieldFor(p, base);
          for (const g of GOOD_IDS) x.goods[g] += h[g] + spot.pile[g];
          x.coin += h[3] + spot.pile[3];
        } else if (place.kind === "sell") {
          const n = Math.min(place.most!, x.goods[m.good!]);
          x.goods[m.good!] -= n;
          x.coin += n * place.price!;
        } else if (place.kind === "feast") {
          x.goods[0] -= 2;
          x.goods[2] -= 2;
          x.feasts++;
        } else {
          const c = costAt(m.build!, m.at);
          for (const g of GOOD_IDS) x.goods[g] -= c[g];
          x.coin -= c[3];
          x.built.push(m.build!);
          if (!this.players.some((y) => y.built.includes(m.build!)))
            x.first.push(m.build!);
        }
        return { m, v: this.worth(x) };
      })
      .sort((a, b) => b.v - a.v)
      .map((x) => x.m);
  }
  timeout(id: string): GameEvent[] {
    // Habis waktu: ke Pantai, ambil yang paling sedikit dipunya
    const g = GOOD_IDS.reduce((a, b) =>
      this.me.goods[b] < this.me.goods[a] ? b : a,
    );
    return this.act(id, { t: "go", at: "pantai", good: g });
  }
  blur(_id: string, rng: Rng) {
    shuffle(this.later, rng);
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    const all = this.plan();
    if (slips(level, this.rng, 0.35, 0.08))
      return this.act(id, { t: "go", ...pickAny(all, this.rng) });
    if (level !== "sulit") return this.act(id, { t: "go", ...all[0] });
    const share = (g: Nelayan) => {
      if (g.winner) return Number(g.winner === id);
      const v = g.players.map((p) => Math.exp(g.worth(p) / 4)),
        i = g.players.findIndex((p) => p.id === id);
      return v[i] / v.reduce((a, b) => a + b, 0);
    };
    const tries = all.slice(0, 6).map((m) => ({ t: "go", ...m }));
    return this.act(
      id,
      ponder<Nelayan, unknown>(this, id, tries, this.rng, {
        steps: 700,
        depth: this.players.length * 5,
        habit: true,
        score: share,
      }),
    );
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: p?.built.length ?? 0,
      called: false,
      score: `${p ? pointsOf(p) : 0} poin`,
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.players.find((x) => x.id === id)!,
      busy = this.players.reduce((a, b) => (b.got > a.got ? b : a)),
      feast = this.players.reduce((a, b) => (b.feasts > a.feasts ? b : a));
    return {
      rows: [
        { label: "Bangunan", v: ids.map((id) => of(id).built.length) },
        { label: "Barang dikumpulkan", v: ids.map((id) => of(id).got) },
        { label: "Pesta", v: ids.map((id) => of(id).feasts) },
        { label: "Kelaparan", v: ids.map((id) => of(id).hungry) },
      ],
      facts: [
        { label: "Lamanya", text: `${this.round} putaran`, p: "", q: "" },
        {
          label: "Paling rajin",
          text: `{p}, ${busy.got} barang`,
          p: busy.id,
          q: "",
        },
        ...(feast.feasts > 1
          ? [
              {
                label: "Tukang pesta",
                text: `{p}, ${feast.feasts} pesta`,
                p: feast.id,
                q: "",
              },
            ]
          : []),
      ],
    };
  }
  view(_id: string): Omit<NelayanView, "remainingMs" | "totalMs"> {
    return {
      kind: "nelayan",
      turn: this.turn,
      winner: this.winner,
      round: this.round,
      rounds: this.rounds,
      night: this.night,
      closed: this.later.length,
      spots: this.spots.map((s) => ({
        id: s.id,
        taken: s.taken,
        pile: s.pile,
      })),
      players: this.players.map((p) => ({
        id: p.id,
        goods: p.goods,
        coin: p.coin,
        built: p.built,
        first: p.first,
        free: p.free,
        men: p.men,
        feasts: p.feasts,
        hungry: p.hungry,
        points: pointsOf(p),
      })),
    };
  }
}
