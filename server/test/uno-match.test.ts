// Tanpa Ampun, skor, dan rebutan tombol SIKAT.
import { describe, expect, it } from "vitest";
import { GAMES } from "../src/games.js";
import type { Game } from "../src/game.js";
import {
  apply,
  buildDeck,
  canCall,
  canPlay,
  cardPoints,
  newGame,
  OUT_POINTS,
  spoils,
  topCard,
  type State,
} from "../src/satu.js";
import {
  GOALS,
  goalOf,
  LIMIT,
  modeName,
  modeOf,
  PRESETS,
  presetOf,
  rulesOf,
  UNO_MODES,
} from "../src/uno-rules.js";
import type { Card, Color, Mode, SatuView, Value } from "../src/protocol.js";
import { seeded } from "./rng.js";

let n = 0;
const card = (color: Color | null, value: Value): Card => ({
  id: `m${n++}`,
  color,
  value,
});
const many = (k: number, color: Color = "telang", value: Value = "9") =>
  Array.from({ length: k }, () => card(color, value));
const pad = () => many(2, "telang", "1");
const setup = (
  mode: Mode,
  hands: Card[][],
  top: Card,
  extra: Partial<State> = {},
): State => ({
  mode,
  players: hands.map((hand, i) => ({
    id: `p${i}`,
    hand,
    called: false,
    out: 0,
  })),
  deck: many(60),
  discard: [top],
  color: top.color ?? "cabai",
  dir: 1,
  turn: 0,
  pending: 0,
  hunt: false,
  dark: false,
  bluff: null,
  drawnId: null,
  catchable: null,
  winner: null,
  seq: 0,
  ...extra,
});
const red5 = () => card("cabai", "5");
const play = (
  s: State,
  p: number,
  c: Card,
  more: { color?: Color; target?: string } = {},
) => apply(s, p, { t: "play", cardId: c.id, ...more }, () => 0);

describe("kartu Tanpa Ampun", () => {
  it("dek 128 kartu: 4 kartu +6, 4 kartu +10, 12 kartu buang sewarna; dek lain tidak berubah", () => {
    const d = buildDeck(rulesOf("uno-a")),
      count = (v: Value) => d.filter((c) => c.value === v).length;
    expect([
      d.length,
      new Set(d.map((c) => c.id)).size,
      count("wild6"),
      count("wild10"),
      count("purge"),
    ]).toEqual([128, 128, 4, 4, 12]);
    expect(buildDeck(rulesOf("uno-"))).toHaveLength(108);
  });
  it.each([
    ["wild6", 6],
    ["wild10", 10],
  ] as const)("%s memberi %i kartu dan melewati korbannya", (v, k) => {
    const w = card(null, v),
      s = play(setup("uno-a", [[w, ...pad()], pad(), pad()], red5()), 0, w, {
        color: "pandan",
      }).state;
    expect([s.players[1].hand.length, s.turn, s.color]).toEqual([
      2 + k,
      2,
      "pandan",
    ]);
  });
  it("tumpukan: kartu + bebas hanya menimpa yang sama besar atau lebih kecil, juga setelah dipantulkan", () => {
    const [w4, w6, w10, d2] = [
        card(null, "wild4"),
        card(null, "wild6"),
        card(null, "wild10"),
        card("pandan", "draw2"),
      ],
      back = card("pandan", "reverse");
    const s = play(
      setup(
        "uno-abt",
        [
          [w6, w4, ...pad()],
          [w4, w10, d2, back, card(null, "wild6")],
        ],
        red5(),
      ),
      0,
      w6,
      { color: "pandan" },
    ).state;
    expect(s.players[1].hand.map((c) => canPlay(s, 1, c))).toEqual([
      false,
      true,
      false,
      true,
      true,
    ]);
    expect(play(s, 1, w10, { color: "telang" }).state.pending).toBe(16);
    const b = play(s, 1, back).state;
    expect([b.turn, b.pending, canPlay(b, 0, w4)]).toEqual([0, 6, false]);
  });
  it("+10 bisa ditantang: salah tuduh ambil 12", () => {
    const w = card(null, "wild10"),
      s = play(setup("uno-ad", [[w, ...pad()], pad(), pad()], red5()), 0, w, {
        color: "telang",
      }).state;
    const t = apply(s, 1, { t: "dare" }, () => 0).state;
    expect([t.players[1].hand.length, t.turn]).toEqual([14, 2]);
  });
  it("buang sewarna membuang semua kartu warnanya tanpa efek, dan kartunya sendiri tetap teratas", () => {
    const p = card("cabai", "purge"),
      s = setup(
        "uno-a",
        [
          [p, card("cabai", "skip"), card("cabai", "draw2"), ...pad()],
          pad(),
          pad(),
        ],
        red5(),
      );
    const { state, events } = play(s, 0, p);
    expect([
      state.players[0].hand.length,
      state.players[1].hand.length,
      state.turn,
      topCard(state).id,
      state.discard.length,
    ]).toEqual([2, 2, 1, p.id, 4]);
    expect(events[1]).toEqual({ t: "purge", p: "p0", n: 2, color: "cabai" });
  });
  it("buang sewarna bisa langsung menang, dan Sikat boleh dibilang duluan kalau akan sisa satu", () => {
    const p = card("cabai", "purge"),
      reds = [card("cabai", "1"), card("cabai", "2"), card("cabai", "3")];
    expect(
      play(setup("uno-a", [[p, ...reds], pad()], red5()), 0, p).state.winner,
    ).toBe(0);
    const s = setup(
      "uno-a",
      [[p, ...reds, card("telang", "1")], pad()],
      red5(),
    );
    expect(canCall(s, 0)).toBe(true);
    expect(play(s, 0, p).state.catchable).toBe(0);
    expect(
      play(apply(s, 0, { t: "call" }, () => 0).state, 0, p).state.catchable,
    ).toBeNull();
  });
});

describe("tersingkir", () => {
  const w = card(null, "wild10");
  it(`${LIMIT} kartu tersingkir, ${LIMIT - 1} belum`, () => {
    const at = (k: number) =>
      play(setup("uno-a", [[w, ...pad()], many(k), pad()], red5()), 0, w, {
        color: "telang",
      });
    expect(at(LIMIT - 11).state.players[1]).toMatchObject({ out: 0 });
    const { state, events } = at(LIMIT - 10);
    expect(state.players[1]).toMatchObject({ out: LIMIT, hand: [] });
    expect(events).toContainEqual({ t: "out", p: "p1", n: LIMIT });
    // Kartunya kembali ke permainan, di bawah tumpukan buang
    expect([
      state.turn,
      state.winner,
      topCard(state).id,
      state.discard.length,
    ]).toEqual([2, null, w.id, LIMIT + 2]);
  });
  it("tanpa aturan ini 25 kartu tidak apa-apa", () => {
    const d = card("cabai", "draw2");
    expect(
      play(setup("uno-", [[d, ...pad()], many(30), pad()], red5()), 0, d).state
        .players[1].hand,
    ).toHaveLength(32);
  });
  it("tinggal satu pemain: dia menang", () => {
    const { state, events } = play(
      setup("uno-a", [[w, ...pad()], many(20)], red5()),
      0,
      w,
      { color: "telang" },
    );
    expect(state.winner).toBe(0);
    expect(events.at(-1)).toEqual({ t: "win", p: "p0" });
  });
  it("menghabiskan giliran sendiri: tersingkir waktu mengambil, giliran pindah", () => {
    const s = setup("uno-ac", [many(LIMIT - 3), pad(), pad()], red5()),
      { state } = apply(s, 0, { t: "draw" }, () => 0);
    // Mengambil berhenti tepat di batasnya, tidak menghabiskan tumpukan
    expect([
      state.players[0].out,
      state.turn,
      state.drawnId,
      state.deck.length,
    ]).toEqual([LIMIT, 1, null, 57]);
  });
  it("yang tersingkir dilewati: giliran, balik berdua, 0, dan 7", () => {
    const gone = (
      hands: Card[][],
      top = red5(),
      extra: Partial<State> = {},
    ) => {
      const s = setup("uno-aj", hands, top, extra);
      s.players[1].out = 25;
      return s;
    };
    const one = card("cabai", "1"),
      rev = card("cabai", "reverse"),
      zero = card("cabai", "0"),
      seven = card("cabai", "7"),
      skip = card("cabai", "skip");
    expect(play(gone([[one, ...pad()], [], pad()]), 0, one).state.turn).toBe(2);
    expect(play(gone([[rev, ...pad()], [], pad()]), 0, rev).state.turn).toBe(0);
    expect(play(gone([[skip, ...pad()], [], pad()]), 0, skip).state.turn).toBe(
      0,
    );
    const a = many(3, "pandan"),
      b = many(4, "kunyit");
    const z = play(gone([[zero, ...a], [], b]), 0, zero).state;
    expect(z.players.map((p) => p.hand.length)).toEqual([4, 0, 3]);
    expect(
      play(gone([[seven, ...a], [], b]), 0, seven).state.players.map(
        (p) => p.hand.length,
      ),
    ).toEqual([4, 0, 3]);
    expect(() =>
      play(gone([[seven, ...a], [], b, pad()]), 0, seven, { target: "p1" }),
    ).toThrow("Pilih lawan");
    const caught = gone([[one, card("telang", "4")], [], pad(), pad()]);
    expect(() =>
      apply(play(caught, 0, one).state, 1, { t: "catch" }, () => 0),
    ).toThrow("Tidak ada");
  });
});

describe("poin", () => {
  it("nilai kartu", () => {
    expect(
      (
        [
          "0",
          "7",
          "skip",
          "reverse",
          "draw2",
          "purge",
          "wild",
          "wild4",
          "wild6",
          "wild10",
        ] as Value[]
      ).map((v) => cardPoints(card("cabai", v))),
    ).toEqual([0, 7, 20, 20, 20, 20, 50, 50, 50, 50]);
    const flip = (value: Value, dark = false): Card => ({
      id: "x",
      color: null,
      value,
      dark,
      back: { color: "cabai", value: "1" },
    });
    expect(
      [
        flip("wild"),
        flip("wild2"),
        flip("draw1"),
        flip("wild", true),
        flip("hunt", true),
        flip("draw5", true),
        flip("skipall", true),
      ].map(cardPoints),
    ).toEqual([40, 50, 10, 50, 60, 20, 30]);
  });
  it("semua kartu di semua dek punya nilai", () => {
    for (const m of ["uno-", "uno-a", "uno-f"])
      for (const c of buildDeck(rulesOf(m))) {
        expect(cardPoints(c)).toBeGreaterThanOrEqual(0);
        if (c.back)
          expect(
            cardPoints({ ...c, ...c.back, back: c }),
          ).toBeGreaterThanOrEqual(0);
      }
  });
  it("pemenang dapat isi tangan lawan, dan patokan untuk yang tersingkir", () => {
    const last = card("cabai", "1"),
      s = setup(
        "uno-a",
        [[last], [card("telang", "8"), card(null, "wild4")], []],
        red5(),
      );
    s.players[2].out = 27;
    expect(spoils(play(s, 0, last).state)).toEqual([
      { id: "p1", cards: 2, points: 58, out: false },
      { id: "p2", cards: 27, points: OUT_POINTS, out: true },
    ]);
  });
});

const make = (mode: Mode, ids: string[], seed: number) =>
  GAMES.satu.create(ids, mode, 0, seeded(seed));
const view = (g: Game, id = "p0") => g.view(id) as SatuView;
describe("main sampai sekian poin", () => {
  const run = (
    g: Game,
    seen: (events: ReturnType<Game["step"] & {}>) => void,
  ) => {
    for (let i = 0; !g.winner; i++) {
      if (i > 60000) throw new Error("macet");
      seen(g.actors.length ? g.bot(g.actors[0]) : g.step!());
    }
  };
  it("ronde berlanjut sampai target, skor dijumlahkan, dan pemulainya bergeser", () => {
    const ids = ["p0", "p1", "p2"],
      g = make("uno-d-200", ids, 5),
      sum: Record<string, number> = { p0: 0, p1: 0, p2: 0 };
    let rounds = 0,
      seq = g.seq;
    run(g, (events) => {
      expect(g.seq).toBeGreaterThanOrEqual(seq);
      seq = g.seq;
      for (const e of events) {
        if (e.t === "points") {
          rounds++;
          sum[e.p] += e.n;
          expect(view(g).match).toMatchObject({
            round: rounds,
            scores: sum,
            last: { p: e.p, n: e.n },
          });
          if (!g.winner) {
            expect([g.actors, g.turn]).toEqual([[], ""]);
            expect(() => g.act("p0", { t: "draw" })).toThrow("selesai");
          }
        }
        if (e.t === "start") {
          expect(g.turn).toBe(ids[rounds % 3]);
          expect(view(g).hand).toHaveLength(7);
          expect(view(g).match!.last).toBeNull();
        }
      }
    });
    expect(rounds).toBeGreaterThan(1);
    expect(sum[g.winner!]).toBeGreaterThanOrEqual(200);
    expect(
      Math.max(...ids.filter((x) => x !== g.winner).map((x) => sum[x])),
    ).toBeLessThan(200);
    expect(g.seat(g.winner!).score).toBe(`${sum[g.winner!]} poin`);
    expect(g.recap!(ids).facts![0].text).toBe(`${rounds} ronde`);
  });
  it("satu ronde tetap langsung selesai tanpa skor", () => {
    const g = make("uno-d", ["p0", "p1"], 3);
    let wins = 0;
    run(g, (events) => {
      for (const e of events) {
        if (e.t === "win") wins++;
        expect(e.t).not.toBe("points");
      }
    });
    expect([wins, view(g).match]).toEqual([1, null]);
  });
});

describe("rebutan tombol SIKAT", () => {
  const late = () => {
    // Cari ronde bot yang pemainnya lupa bilang SIKAT
    for (let seed = 1; ; seed++) {
      const g = make("uno-", ["p0", "p1", "p2"], seed);
      while (!g.winner) {
        g.bot(g.actors[0]);
        if (view(g).race) return g;
      }
    }
  };
  it("semua orang melihat siapa yang telat, dan bot menunggu dulu", () => {
    const g = late(),
      who = view(g).race!,
      foe = ["p0", "p1", "p2"].find((x) => x !== who)!;
    expect([
      view(g, who).canCall,
      view(g, who).canCatch,
      view(g, foe).canCatch,
    ]).toEqual([true, false, true]);
    expect(g.lagMs).toBeGreaterThan(g.reactMs!);
    const seq = g.seq;
    g.act(foe, { t: "catch" });
    expect([view(g).race, g.seat(who).cards, g.seq]).toEqual([
      null,
      3,
      seq + 1,
    ]);
  });
  it("yang cepat bilang SIKAT selamat, dan bot tidak menunggu lagi", () => {
    const g = late(),
      who = view(g).race!;
    g.act(who, { t: "call" });
    expect([view(g).race, g.seat(who).cards, g.lagMs]).toEqual([null, 1, 0]);
  });
});

describe("mode", () => {
  it("Flip dan Tanpa Ampun tidak bisa bareng, dan tiap aturan punya tiga lama main", () => {
    const on = UNO_MODES.map(rulesOf);
    expect(on.some((r) => (r.flip && r.mercy) || (r.dig && r.machine))).toBe(
      false,
    );
    expect(UNO_MODES).toHaveLength(288 * GOALS.length);
    expect(new Set(UNO_MODES).size).toBe(UNO_MODES.length);
    for (const m of UNO_MODES) expect(modeOf(rulesOf(m), goalOf(m))).toBe(m);
  });
  it("target poin tidak mengubah nama paketnya", () => {
    for (const p of PRESETS) expect(presetOf(`${p.id}-500`)).toBe(p);
    expect([
      modeName("uno-d-200"),
      modeName("uno-d"),
      modeName("uno-"),
    ]).toEqual(["Klasik · 200 poin", "Klasik", "Polos"]);
  });
  it("newGame menerima mode bertarget", () => {
    expect(newGame(["a", "b"], "uno-a-500", seeded(1)).deck).toHaveLength(
      128 - 15,
    );
  });
});
