// Game engine murni: tidak tahu soal socket, timer, atau room.
import { RuleError, shuffle, type Rng } from "./game.js";
import type { BotLevel } from "./bots.js";
import { pickAny, quickRng, slips } from "./ponder.js";
import { LIMIT, rulesOf, type Rules } from "./uno-rules.js";
import type {
  Action,
  Card,
  Color,
  GameEvent,
  Mode,
  Side,
  Value,
} from "./protocol.js";

export const COLORS: Color[] = ["cabai", "kunyit", "pandan", "telang"];
export const DARK: Color[] = ["mawar", "toska", "jingga", "lembayung"];
export const palette = (s: Pick<State, "dark">) => (s.dark ? DARK : COLORS);
/** Berapa kartu yang diambil korbannya. "hunt" tidak punya jumlah: ambil sampai dapat warnanya. */
export const PENALTY: Partial<Record<Value, number>> = {
  draw1: 1,
  draw2: 2,
  wild2: 2,
  wild4: 4,
  draw5: 5,
  hunt: 1,
  wild6: 6,
  wild10: 10,
};
export const HAND_SIZE = 7;

/** Isi mesin mode attack; satu nilai diambil acak. */
export const MACHINE = [0, 0, 0, 1, 1, 1, 2, 2, 3, 5];

export interface Player {
  id: string;
  hand: Card[];
  called: boolean;
  /** Tanpa Ampun: tersingkir saat memegang sekian kartu; 0 = masih main */ out: number;
}

export interface State {
  mode: Mode;
  players: Player[];
  deck: Card[];
  discard: Card[];
  color: Color;
  dir: 1 | -1;
  turn: number;
  /** Akumulasi hukuman yang menunggu dijawab pemain di giliran ini */
  pending: number;
  /** Kartu yang baru ditarik; hanya kartu ini yang boleh dimainkan */
  drawnId: string | null;
  /** Hukuman yang menunggu = ambil sampai dapat warna aktif, bukan sejumlah pending */
  hunt: boolean;
  /** Sikat Flip: sedang di sisi gelap */
  dark: boolean;
  /** +4 yang baru dilempar dan masih bisa ditantang korbannya. guilty = pelemparnya waktu itu masih punya warnanya */
  bluff: { by: number; guilty: boolean } | null;
  /** Pemain yang lupa bilang "SIKAT!" */
  catchable: number | null;
  winner: number | null;
  /** Naik tiap ada langkah giliran; dipakai room untuk mengatur timer */
  seq: number;
}

const top = (s: State) => s.discard[s.discard.length - 1];
export const topCard = top;

/** Satu sisi dari seluruh dek Sikat Flip; terang dan gelap jumlahnya sama supaya bisa dipasangkan */
function flipSide(rules: Rules, dark: boolean): Side[] {
  const out: Side[] = [],
    add = (color: Color | null, value: Value, n: number) => {
      for (let i = 0; i < n; i++)
        out.push(dark ? { color, value, dark } : { color, value });
    };
  for (const c of dark ? DARK : COLORS) {
    for (let v = 1; v <= 9; v++) add(c, String(v) as Value, 2);
    add(c, dark ? "draw5" : "draw1", 2);
    add(c, dark ? "skipall" : "skip", 2);
    add(c, "flip", 2);
    add(c, "reverse", rules.bounce ? 4 : 2);
  }
  add(null, "wild", 4);
  add(null, dark ? "hunt" : "wild2", 4);
  return out;
}
export function buildDeck(rules: Rules, rng: Rng = Math.random): Card[] {
  if (rules.flip) {
    const back = shuffle(flipSide(rules, true), rng);
    return flipSide(rules, false).map((c, i) => ({
      id: `k${i}`,
      ...c,
      back: back[i],
    }));
  }
  const cards: Omit<Card, "id">[] = [];
  const add = (color: Color | null, value: Value, n: number) => {
    for (let i = 0; i < n; i++) cards.push({ color, value });
  };
  for (const c of COLORS) {
    add(c, "0", 1);
    for (let v = 1; v <= 9; v++) add(c, String(v) as Value, 2);
    add(c, "skip", 2);
    add(c, "reverse", rules.bounce ? 4 : 2);
    add(c, "draw2", 2);
  }
  add(null, "wild", 4);
  add(null, "wild4", 4);
  if (rules.mercy) {
    for (const c of COLORS) add(c, "purge", 3);
    add(null, "wild6", 4);
    add(null, "wild10", 4);
  }
  return cards.map((c, i) => ({ id: `k${i}`, ...c }));
}

/** Membalik semua kartu di meja. Tumpukannya ikut terbalik, jadi kartu terbawahnya sekarang di atas. */
function turnOver(s: State, rng: Rng) {
  const over = ({ id, back, ...face }: Card): Card => ({
    id,
    ...back!,
    back: face,
  });
  s.dark = !s.dark;
  for (const p of s.players) p.hand = p.hand.map(over);
  s.deck = s.deck.map(over).reverse();
  s.discard = s.discard.map(over).reverse();
  // Kartu teratas harus berwarna supaya permainan bisa lanjut
  let i = s.discard.findLastIndex((c) => c.color);
  if (i < 0) {
    const k = s.deck.findLastIndex((c) => c.color);
    if (k >= 0) {
      s.discard.push(...s.deck.splice(k, 1));
      i = s.discard.length - 1;
    }
  }
  if (i >= 0) {
    s.discard.push(...s.discard.splice(i, 1));
    s.color = top(s).color!;
  } else s.color = palette(s)[Math.floor(rng() * 4)];
}

export function newGame(ids: string[], mode: Mode, rng: Rng, first = 0): State {
  if (ids.length < 2) throw new RuleError("Minimal 2 pemain");
  const deck = shuffle(buildDeck(rulesOf(mode), rng), rng);
  const players = ids.map((id) => ({
    id,
    hand: deck.splice(0, HAND_SIZE),
    called: false,
    out: 0,
  }));
  const i = deck.findIndex((c) => /^\d$/.test(c.value));
  const [start] = deck.splice(i, 1);
  return {
    mode,
    players,
    deck,
    discard: [start],
    color: start.color!,
    dir: 1,
    turn: first % ids.length,
    pending: 0,
    hunt: false,
    dark: false,
    bluff: null,
    drawnId: null,
    catchable: null,
    winner: null,
    seq: 0,
  };
}

/** Kursi sekian langkah dari giliran sekarang; yang tersingkir tidak dihitung */
const at = (s: State, steps: number) => {
  const n = s.players.length;
  let i = s.turn;
  while (steps > 0) {
    i = (i + s.dir + n) % n;
    if (!s.players[i].out) steps--;
  }
  return i;
};
const alive = (s: State) => s.players.filter((x) => !x.out);
/** Sisa kartu di tangan p kalau kartu ini dimainkan */
export const leaves = (s: State, p: number, card: Card) =>
  s.players[p].hand.filter(
    (c) =>
      c.id !== card.id && !(card.value === "purge" && c.color === card.color),
  ).length;

export function canPlay(s: State, p: number, card: Card): boolean {
  if (s.winner !== null || s.turn !== p) return false;
  if (s.drawnId && s.drawnId !== card.id) return false;
  const rules = rulesOf(s.mode);
  const t = top(s);
  if (s.pending > 0) {
    if (s.hunt) return false;
    if (rules.stacking && PENALTY[card.value] && card.value !== "hunt") {
      // Kartu + bebas menimpa yang sama besar atau lebih kecil
      if (card.color === null)
        return (
          PENALTY[card.value]! >=
          (PENALTY[s.discard.findLast((c) => PENALTY[c.value])?.value ?? "0"] ??
            0)
        );
      return t.value === card.value;
    }
    if (rules.bounce && card.value === "reverse") {
      return card.color === s.color || t.value === "reverse";
    }
    return false;
  }
  return (
    card.color === null || card.color === s.color || card.value === t.value
  );
}

/** Serobot: kembar persis dengan kartu teratas, dan tidak ada hukuman yang sedang ditunggu */
export function canJump(s: State, p: number, card: Card): boolean {
  if (
    s.winner !== null ||
    s.turn === p ||
    s.pending > 0 ||
    !rulesOf(s.mode).jump ||
    !card.color
  )
    return false;
  const t = top(s);
  return card.color === t.color && card.value === t.value;
}
export const canDare = (s: State, p: number) =>
  s.winner === null && s.turn === p && !!s.bluff;
export const nextTurn = (s: State) => at(s, 1);

export const canDraw = (s: State, p: number) =>
  s.winner === null && s.turn === p && !s.drawnId;
export const canPass = (s: State, p: number) =>
  s.winner === null && s.turn === p && !!s.drawnId;
export const canCall = (s: State, p: number) => {
  if (s.winner !== null || s.players[p].called) return false;
  return (
    s.catchable === p ||
    (s.turn === p &&
      s.players[p].hand.some((c) => leaves(s, p, c) === 1 && canPlay(s, p, c)))
  );
};
export const canCatch = (s: State, p: number) =>
  s.winner === null &&
  s.catchable !== null &&
  s.catchable !== p &&
  !s.players[p].out;

function give(s: State, p: number, n: number, rng: Rng): Card[] {
  const got: Card[] = [];
  while (got.length < n) {
    if (!s.deck.length) {
      if (s.discard.length <= 1) break; // semua kartu ada di tangan pemain
      const keep = s.discard.pop()!;
      s.deck = shuffle(s.discard, rng);
      s.discard = [keep];
    }
    got.push(s.deck.pop()!);
  }
  if (got.length) {
    s.players[p].hand.push(...got);
    s.players[p].called = false;
    if (s.catchable === p) s.catchable = null;
  }
  return got;
}

/** Hukuman yang sedang menunggu dijatuhkan ke v, plus `extra` kartu. Mengembalikan jumlah kartunya. */
function punish(s: State, v: number, extra: number, rng: Rng): number {
  let n = 0;
  if (s.hunt)
    for (;;) {
      const [c] = give(s, v, 1, rng);
      if (!c) break;
      n++;
      if (c.color === s.color) break;
    }
  else n = give(s, v, s.pending, rng).length;
  s.pending = 0;
  s.hunt = false;
  return n + give(s, v, extra, rng).length;
}

/** Tanpa Ampun: yang kartunya sudah LIMIT tersingkir, dan kartunya masuk ke bawah tumpukan buang */
function settle(s: State, events: GameEvent[]) {
  if (!rulesOf(s.mode).mercy || s.winner !== null) return;
  s.players.forEach((x, i) => {
    if (x.out || x.hand.length < LIMIT || alive(s).length === 1) return;
    x.out = x.hand.length;
    s.discard.unshift(...x.hand);
    x.hand = [];
    x.called = false;
    if (s.catchable === i) s.catchable = null;
    events.push({ t: "out", p: x.id, n: x.out });
  });
  const left = alive(s);
  if (left.length === 1) {
    s.winner = s.players.indexOf(left[0]);
    s.pending = 0;
    s.drawnId = null;
    s.catchable = null;
    events.push({ t: "win", p: left[0].id });
  } else if (s.players[s.turn].out) {
    s.turn = at(s, 1);
    s.drawnId = null;
  }
}

/** Mengembalikan state baru; state lama tidak diubah. Langkah ilegal melempar RuleError. */
export function apply(
  prev: State,
  p: number,
  a: Action,
  rng: Rng,
): { state: State; events: GameEvent[] } {
  const next = move(clone(prev), p, a, rng);
  settle(next.state, next.events);
  return next;
}
/** Kartunya sendiri tidak pernah diubah, jadi cukup daftarnya yang disalin */
const clone = (s: State): State => ({
  ...s,
  players: s.players.map((x) => ({ ...x, hand: [...x.hand] })),
  deck: [...s.deck],
  discard: [...s.discard],
});
/** Mengubah s langsung */
function move(
  s: State,
  p: number,
  a: Action,
  rng: Rng,
): { state: State; events: GameEvent[] } {
  if (s.winner !== null) throw new RuleError("Ronde sudah selesai");
  const me = s.players[p];
  const events: GameEvent[] = [];
  const rules = rulesOf(s.mode);

  if (a.t === "call") {
    if (!canCall(s, p)) throw new RuleError("Belum bisa bilang SIKAT!");
    me.called = true;
    // Rebutan selesai: penantiannya diulang supaya pemain berikutnya tidak ikut menunggu
    if (s.catchable === p) {
      s.catchable = null;
      s.seq++;
    }
    return { state: s, events: [{ t: "call", p: me.id }] };
  }
  if (a.t === "catch") {
    if (!canCatch(s, p)) throw new RuleError("Tidak ada yang bisa ditangkap");
    const v = s.catchable!;
    s.catchable = null;
    s.seq++;
    const n = give(s, v, 2, rng).length;
    const victim = s.players[v].id;
    return {
      state: s,
      events: [
        { t: "catch", p: me.id, victim },
        { t: "draw", p: victim, n, why: "hukuman" },
      ],
    };
  }

  const jumped =
    a.t === "play" &&
    s.turn !== p &&
    me.hand.some((c) => c.id === a.cardId && canJump(s, p, c));
  if (s.turn !== p && !jumped) throw new RuleError("Belum giliran kamu");
  s.seq++;
  if (jumped) {
    s.turn = p;
    s.drawnId = null;
    events.push({ t: "jump", p: me.id });
  }

  if (a.t === "dare") {
    if (!s.bluff) throw new RuleError("Tidak ada +4 yang bisa ditantang");
    const { by, guilty } = s.bluff;
    s.bluff = null;
    s.catchable = null;
    events.push({ t: "dare", p: me.id, q: s.players[by].id, ok: guilty });
    // Terbukti: pelemparnya yang menanggung, dan giliranmu tetap jalan. Salah tuduh: tanggung semuanya plus 2.
    const v = guilty ? by : p,
      got = punish(s, v, guilty ? 0 : 2, rng);
    events.push({ t: "draw", p: s.players[v].id, n: got, why: "hukuman" });
    if (!guilty) s.turn = at(s, 1);
    return { state: s, events };
  }

  if (a.t === "pass") {
    if (!s.drawnId) throw new RuleError("Ambil kartu dulu");
    s.catchable = null;
    s.drawnId = null;
    s.turn = at(s, 1);
    return { state: s, events: [{ t: "pass", p: me.id }] };
  }

  if (a.t === "draw") {
    if (s.drawnId) throw new RuleError("Sudah ambil kartu");
    s.catchable = null;
    if (s.pending > 0) {
      const n = punish(s, p, 0, rng);
      s.bluff = null;
      s.turn = at(s, 1);
      return { state: s, events: [{ t: "draw", p: me.id, n, why: "hukuman" }] };
    }
    if (rules.machine) {
      const n = give(
        s,
        p,
        MACHINE[Math.floor(rng() * MACHINE.length)],
        rng,
      ).length;
      s.turn = at(s, 1);
      return { state: s, events: [{ t: "draw", p: me.id, n, why: "mesin" }] };
    }
    let [card] = give(s, p, 1, rng),
      n = card ? 1 : 0;
    while (
      rules.dig &&
      card &&
      !canPlay(s, p, card) &&
      !(rules.mercy && me.hand.length >= LIMIT)
    ) {
      [card] = give(s, p, 1, rng);
      if (card) n++;
    }
    events.push({ t: "draw", p: me.id, n, why: "ambil" });
    if (card && canPlay(s, p, card)) s.drawnId = card.id;
    else s.turn = at(s, 1);
    return { state: s, events };
  }

  // play
  const i = me.hand.findIndex((c) => c.id === a.cardId);
  if (i < 0) throw new RuleError("Kartu itu tidak ada di tanganmu");
  const card = me.hand[i];
  if (!canPlay(s, p, card))
    throw new RuleError("Kartu itu belum bisa dimainkan");
  if (card.color === null && !palette(s).includes(a.color as Color))
    throw new RuleError("Pilih warna dulu");

  const seven = rules.swap && card.value === "7" && me.hand.length > 1;
  const target = seven
    ? s.players.findIndex((x, i) =>
        alive(s).length === 2 ? i !== p && !x.out : x.id === a.target,
      )
    : -1;
  if (seven && (target < 0 || target === p || s.players[target].out))
    throw new RuleError("Pilih lawan tukar tangan");

  // Yang dihitung warna sebelum +4 ini, dan hanya kalau +4 itu bukan balasan tumpukan
  const guilty = me.hand.some((c) => c.id !== card.id && c.color === s.color),
    fresh = s.pending === 0;
  s.catchable = null;
  s.drawnId = null;
  s.bluff = null;
  me.hand.splice(i, 1);
  s.discard.push(card);
  s.color = card.color ?? a.color!;
  events.push({ t: "play", p: me.id, card, color: s.color });
  if (card.value === "purge") {
    const same = me.hand.filter((c) => c.color === card.color);
    me.hand = me.hand.filter((c) => c.color !== card.color);
    // Di bawah kartu yang baru dimainkan, jadi tidak ada efeknya
    s.discard.splice(-1, 0, ...same);
    if (same.length)
      events.push({ t: "purge", p: me.id, n: same.length, color: card.color! });
  }

  if (!me.hand.length) {
    s.winner = p;
    s.pending = 0;
    events.push({ t: "win", p: me.id });
    return { state: s, events };
  }
  if (me.hand.length === 1 && !me.called) s.catchable = p;
  if (me.hand.length > 1) me.called = false;

  if (rules.swap && (seven || card.value === "0")) {
    if (seven) {
      [me.hand, s.players[target].hand] = [s.players[target].hand, me.hand];
      events.push({ t: "swap", p: me.id, q: s.players[target].id });
    } else {
      const ring = alive(s),
        hands = ring.map((x) => x.hand),
        len = ring.length;
      const from = (k: number) => (((k - s.dir) % len) + len) % len;
      ring.forEach((x, k) => {
        x.hand = hands[from(k)];
      });
      events.push({
        t: "shift",
        p: me.id,
        moves: ring.map((x, k) => [ring[from(k)].id, x.id]),
      });
    }
    // Dapat satu kartu karena tukar tangan bukan kelalaian, jadi tidak bisa ditangkap
    s.catchable = null;
    for (const x of s.players) x.called = x.hand.length === 1;
  }

  switch (card.value) {
    case "skip":
      events.push({ t: "skip", p: s.players[at(s, 1)].id });
      s.turn = at(s, 2);
      break;
    case "reverse":
      s.dir = s.dir === 1 ? -1 : 1;
      if (s.pending > 0) {
        events.push({ t: "bounce", p: me.id, n: s.pending });
        s.turn = at(s, 1);
      } else {
        s.turn = alive(s).length === 2 ? p : at(s, 1);
      }
      break;
    case "skipall":
      s.players.forEach((x, k) => {
        if (k !== p && !x.out) events.push({ t: "skip", p: x.id });
      });
      s.turn = p;
      break;
    case "flip":
      turnOver(s, rng);
      events.push({ t: "flip", p: me.id, dark: s.dark });
      s.turn = at(s, 1);
      break;
    case "draw1":
    case "draw2":
    case "wild2":
    case "draw5":
    case "hunt":
    case "wild4":
    case "wild6":
    case "wild10": {
      const dare = card.color === null && rules.dare && fresh;
      s.hunt = card.value === "hunt";
      s.pending += PENALTY[card.value]!;
      if ((!s.hunt && (rules.stacking || rules.bounce)) || dare) {
        if (dare) s.bluff = { by: p, guilty };
        s.turn = at(s, 1);
      } else {
        const v = at(s, 1);
        const got = punish(s, v, 0, rng);
        events.push({ t: "draw", p: s.players[v].id, n: got, why: "hukuman" });
        s.turn = at(s, 2);
      }
      break;
    }
    default:
      s.turn = at(s, 1);
  }
  return { state: s, events };
}

/** Semua langkah yang sah untuk p; kartu yang sama persis cukup sekali */
function choices(s: State, p: number): Action[] {
  const me = s.players[p],
    out: Action[] = [],
    seen = new Set<string>(),
    foes = s.players.filter((x, i) => i !== p && !x.out);
  if (canDare(s, p)) out.push({ t: "dare" });
  for (const c of me.hand) {
    const face = `${c.color}${c.value}`;
    if (!canPlay(s, p, c) || seen.has(face)) continue;
    seen.add(face);
    if (!c.color) {
      const own = palette(s).filter((x) => me.hand.some((h) => h.color === x));
      for (const color of own.length ? own : palette(s).slice(0, 1))
        out.push({ t: "play", cardId: c.id, color });
    } else if (rulesOf(s.mode).swap && c.value === "7")
      for (const f of foes) out.push({ t: "play", cardId: c.id, target: f.id });
    else out.push({ t: "play", cardId: c.id });
  }
  out.push(s.drawnId ? { t: "pass" } : { t: "draw" });
  return out;
}
/** Tangan lawan dan tumpukan ambil dikocok ulang: pemain ini tidak tahu isinya, cuma jumlahnya */
function blur(s: State, p: number, rng: Rng) {
  const foes = s.players.filter((_, i) => i !== p),
    pool = shuffle([...s.deck, ...foes.flatMap((x) => x.hand)], rng);
  for (const x of foes) x.hand = pool.splice(0, x.hand.length);
  s.deck = pool;
  if (s.bluff && s.bluff.by !== p)
    s.bluff = {
      by: s.bluff.by,
      guilty: rng() < (s.players[s.bluff.by].hand.length >= 5 ? 0.25 : 0.1),
    };
}
/** Banyaknya tebakan tangan lawan, dan berapa langkah ke depan tiap tebakan dimainkan */
const WORLDS = 90,
  AHEAD = 14,
  STEPS = 7000;
/** Keadaan p setelah percobaan, -1 sampai 1: sisa kartunya dibanding lawan yang paling sedikit */
function outlook(s: State, p: number) {
  if (s.winner !== null) return s.winner === p ? 1 : -1;
  if (s.players[p].out) return -1;
  const size = (x: Player) =>
    x.hand.length + (x.hand.some((c) => !c.color) ? -0.5 : 0);
  const foes = s.players.filter((x, i) => i !== p && !x.out).map(size),
    low = Math.min(...foes),
    mean = foes.reduce((a, b) => a + b, 0) / foes.length;
  return Math.tanh((low * 0.6 + mean * 0.4 - size(s.players[p])) / 6) * 0.8;
}
/** Tingkat Sulit: tiap pilihan dicoba beberapa putaran di banyak kemungkinan tangan lawan. Kebiasaan bot biasa baru ditinggalkan kalau ada yang jelas lebih baik */
function deepAction(s: State, p: number, rng: Rng): Action {
  const fast = quickRng(rng),
    habit = botAction(s, p, rng),
    same = (a: Action) =>
      JSON.stringify([
        a.t,
        "cardId" in a &&
          s.players[p].hand
            .filter((c) => c.id === a.cardId)
            .map((c) => [c.color, c.value]),
        "color" in a ? a.color : 0,
      ]);
  const key = same(habit),
    all = [habit, ...choices(s, p).filter((a) => same(a) !== key)],
    n = s.players.length;
  const sum = all.map(() => 0),
    sq = all.map(() => 0);
  if (all.length < 2) return habit;
  let used = 0,
    w = 0;
  for (; w < WORLDS && used < STEPS; w++) {
    const world = clone(s);
    blur(world, p, fast);
    let base = 0;
    all.forEach((first, i) => {
      const g = clone(world);
      let a = first,
        who = p;
      for (let k = 0; k < AHEAD + n; k++, used++) {
        // Sikat selalu sempat disebut di percobaan, jadi rebutannya tidak ikut dihitung
        move(g, who, a, fast);
        settle(g, []);
        g.catchable = null;
        if (g.winner !== null) break;
        who = g.turn;
        a = botAction(g, who, fast);
      }
      const v = outlook(g, p);
      if (!i) base = v;
      sum[i] += v - base;
      sq[i] += (v - base) ** 2;
    });
  }
  const sure = all.map((_, i) => {
    const mean = sum[i] / w;
    return i
      ? mean - Math.sqrt(Math.max(1e-6, sq[i] / w - mean * mean) / w) * 1.2
      : 0;
  });
  return all[sure.indexOf(Math.max(...sure))];
}

/** Hanya melihat tangannya sendiri dan info publik. */
export function botAction(
  s: State,
  p: number,
  rng: Rng,
  level: BotLevel = "sedang",
): Action {
  if (level === "sulit") return deepAction(s, p, rng);
  if (slips(level, rng, 0.75, 0.2)) {
    const all = choices(s, p),
      play = all.filter((a) => a.t === "play");
    return pickAny(play.length ? play : all.filter((a) => a.t !== "dare"), rng);
  }
  const me = s.players[p];
  const options = me.hand.filter((c) => canPlay(s, p, c));
  // Makin banyak kartu di tangannya, makin mungkin dia masih punya warnanya
  if (
    canDare(s, p) &&
    rng() < (s.players[s.bluff!.by].hand.length >= 5 ? 0.4 : 0.15)
  )
    return { t: "dare" };
  if (!options.length) return s.drawnId ? { t: "pass" } : { t: "draw" };

  const count = (c: Color) => me.hand.filter((x) => x.color === c).length;
  const best = [...palette(s)].sort((a, b) => count(b) - count(a))[0];
  const danger = s.players[at(s, 1)].hand.length <= 2;
  const score = (c: Card) => {
    const action = !/^\d$/.test(c.value);
    let v = c.color ? 10 + count(c.color) : c.value === "wild" ? 2 : 0;
    if (action && c.color) v += danger ? 20 : 2;
    if (!c.color && PENALTY[c.value] && danger) v += 30;
    if (c.value === "purge") v += (count(c.color!) - 1) * 6;
    // Kartu 7 berharga kalau ada lawan yang tangannya lebih sedikit, dan merugikan kalau tangan kita sudah paling sedikit
    if (rulesOf(s.mode).swap && c.value === "7")
      v += (me.hand.length - 1 - fewest(s, p).hand.length) * 6;
    return v + rng();
  };
  const card = options
    .map((c) => ({ c, v: score(c) }))
    .sort((a, b) => b.v - a.v)[0].c;
  return {
    t: "play",
    cardId: card.id,
    color: card.color ? undefined : best,
    target: fewest(s, p).id,
  };
}
export const fewest = (s: State, p: number) =>
  s.players
    .filter((x, i) => i !== p && !x.out)
    .reduce((a, b) => (b.hand.length < a.hand.length ? b : a));

// ---------- poin ----------

const POINTS: Partial<Record<Value, number>> = {
  skip: 20,
  reverse: 20,
  draw2: 20,
  purge: 20,
  wild: 50,
  wild4: 50,
  wild6: 50,
  wild10: 50,
  draw1: 10,
  flip: 20,
  draw5: 20,
  skipall: 30,
  wild2: 50,
  hunt: 60,
};
/** Tangan pemain yang tersingkir sudah kembali ke tumpukan, jadi nilainya dipatok */
export const OUT_POINTS = 100;
/** Kartu angka senilai angkanya. Di Sikat Flip yang dihitung sisi yang sedang dimainkan; bebas di sisi terang 40 */
export const cardPoints = (c: Card) =>
  c.value === "wild" && c.back && !c.dark
    ? 40
    : (POINTS[c.value] ?? Number(c.value));
/** Isi tangan tiap lawan saat ronde selesai; jumlahnya jadi poin pemenang */
export const spoils = (s: State) =>
  s.players
    .filter((_, i) => i !== s.winner)
    .map((x) => ({
      id: x.id,
      cards: x.out || x.hand.length,
      out: x.out > 0,
      points: x.out
        ? OUT_POINTS
        : x.hand.reduce((n, c) => n + cardPoints(c), 0),
    }));
