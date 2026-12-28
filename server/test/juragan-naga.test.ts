import { describe, expect, it } from "vitest";
import {
  bitten,
  damage,
  dragonHp,
  forecast,
  newHero,
} from "../src/juragan-naga.js";
import { Juragan } from "../src/juragan.js";
import { seeded } from "./rng.js";

const dice =
  (...ds: number[]) =>
  () =>
    ((ds.length ? ds.shift()! : 1) - 0.5) / 6;
const game = (n = 2) =>
  new Juragan(["a", "b", "c", "d"].slice(0, n), "dungeon", 0, seeded(1)) as any;
const at = (g: any, kind: number) =>
  g.B.findIndex((t: any) => t.t === "boss" && t.kind === kind);
const step = (g: any, to: number, ...more: number[]) => {
  g.players[g.cur].pos = (to + 37) % 40;
  g.rng = dice(1, 2, ...more);
  return g.act(g.turn, { t: "roll" });
};

describe("Dungeon: melawan naga", () => {
  it("nyawanya 2000 untuk 4 pemain, dan ikut jumlah pemain serta panjang permainan", () => {
    expect([
      dragonHp(4, 30),
      dragonHp(2, 30),
      dragonHp(4, 10) < 700,
      dragonHp(4, null) > 2000,
    ]).toEqual([2000, 1000, true, true]);
    expect(game(4).view("a").live.boss).toEqual({ hp: 2000, max: 2000 });
  });
  it("pedang, enchant, buff, debuff, dan zirah mengubah luka dan balasannya", () => {
    const h = newHero(),
      boss = { hp: 900, max: 1000 };
    expect(damage(h, 2, "biasa", 7)).toBe(56);
    expect(damage({ ...h, weapon: 1, charm: "api" }, 0, "biasa", 7)).toBe(
      56 + 40 + 40 + 50,
    );
    expect([
      damage({ ...h, kuat: true }, 2, "biasa", 10),
      damage({ ...h, beku: true }, 2, "biasa", 10),
      damage(h, 2, "nekat", 10),
    ]).toEqual([120, 40, 120]);
    expect([
      bitten(h, 0, "biasa", boss),
      bitten(h, 2, "biasa", boss),
      bitten({ ...h, armor: 2 }, 0, "nekat", boss),
      bitten({ ...h, perisai: true }, 0, "nekat", boss),
      bitten(h, 0, "biasa", { hp: 400, max: 1000 }),
    ]).toEqual([60, 30, 55, 0, 90]);
    expect(forecast(h, 2, "biasa", { hp: 96, max: 1000 }).kill).toBeCloseTo(
      1 / 36,
    );
  });
  it("menyerang cuma lewat petak serangan: luka dibayar setengahnya, naganya membalas", () => {
    const g = game(),
      was = g.live.boss.hp;
    step(g, at(g, 0));
    expect([g.phase, g.turn, g.live.boss.hp]).toEqual(["fight", "a", was]);
    expect(g.view("b").khas.naga.fight.moves[0].id).toBe("biasa");
    expect(() => g.act("a", { t: "roll" })).toThrow("gerakan");
    g.rng = dice(3, 4, 6);
    g.act("a", { t: "fight", move: "biasa" });
    expect([
      was - g.live.boss.hp,
      g.players[0].cash,
      g.turn,
      g.heroes[0].dealt,
    ]).toEqual([106, 1500 + 55 - 60, "b", 106]);
  });
  it("siaga memberi Kuat dan Perisai, dan Perisai menahan satu balasan beserta debuffnya", () => {
    const g = game();
    step(g, at(g, 2));
    g.act("a", { t: "fight", move: "siaga" });
    expect([g.heroes[0].kuat, g.heroes[0].perisai, g.live.boss.hp]).toEqual([
      true,
      true,
      g.live.boss.max,
    ]);
    g.cur = 0;
    step(g, at(g, 2));
    g.rng = () => 0;
    const cash = g.players[0].cash;
    g.act("a", { t: "fight", move: "nekat" });
    expect([
      g.heroes[0].perisai,
      g.heroes[0].kuat,
      g.heroes[0].bakar,
      g.players[0].cash >= cash,
    ]).toEqual([false, false, 0, true]);
  });
  it("pukulan terakhir langsung menang walau lawannya jauh lebih kaya", () => {
    const g = game();
    g.players[1].cash = 99999;
    g.live.boss.hp = 10;
    step(g, at(g, 0));
    g.act("a", { t: "fight", move: "biasa" });
    expect([g.live.boss.hp, g.actors]).toEqual([0, []]);
    g.step();
    expect([
      g.winner,
      g.view("b").khas.naga.slayer,
      g.recap(["a", "b"]).facts[0].label,
    ]).toEqual(["a", "a", "Penakluk naga"]);
  });
  it("kupon dipakai sebelum lempar dadu, dan Pandai Besi lebih murah", () => {
    const g = game();
    g.act("a", { t: "gear", item: "weapon" });
    expect([
      g.heroes[0].weapon,
      g.heroes[0].coupon,
      g.players[0].cash,
      g.turn,
    ]).toEqual([1, 0, 1350, "a"]);
    expect(() => g.act("a", { t: "gear", item: "armor" })).toThrow();
    step(
      g,
      g.B.findIndex((t: any) => t.t === "shop"),
    );
    expect(
      g.view("a").khas.naga.shop.find((x: any) => x.item === "armor").price,
    ).toBe(90);
    expect(g.view("b").khas.naga.shop).toBeNull();
    g.act("a", { t: "gear", item: "armor" });
    expect([g.heroes[0].armor, g.players[0].cash, g.turn]).toEqual([
      1,
      1260,
      "b",
    ]);
  });
  it("altar memberi enchant sekali, setelah itu Kuat", () => {
    const g = game();
    step(g, at(g, 1));
    expect(g.heroes[0].charm).not.toBeNull();
    g.act("a", { t: "fight", move: "siaga" });
    g.heroes[0].kuat = false;
    g.cur = 0;
    step(g, at(g, 1));
    expect(g.heroes[0].kuat).toBe(true);
  });
  it("kutuk memotong sewa, bakar menagih tiap giliran, suci kebal", () => {
    const g = game();
    g.own[1] = { p: 0, level: 3 };
    const rent = g.rent(1);
    g.hex(0, "kutuk");
    expect(g.rent(1)).toBe(Math.round(rent / 10) * 5);
    g.hex(0, "bakar");
    const cash = g.players[0].cash;
    step(g, 10);
    expect([
      cash - g.players[0].cash,
      g.heroes[0].bakar,
      g.heroes[0].kutuk,
    ]).toEqual([20, 2, 2]);
    g.heroes[1].charm = "suci";
    expect(g.hex(1, "beku")).toBeNull();
  });
  it("semburan mengenai semua, dikurangi zirah, dan yang paling melukai kena debuff", () => {
    const g = game(3);
    g.heroes[0].armor = 3;
    g.heroes[1].dealt = 50;
    g.heroes[2].perisai = true;
    g.rng = () => 0;
    g.breath();
    expect(g.players.map((p: any) => p.cash)).toEqual([1490, 1450, 1500]);
    expect([g.heroes[1].bakar, g.heroes[0].bakar, g.heroes[2].perisai]).toEqual(
      [3, 0, false],
    );
  });
  it("ronde lama dengan naga 20 nyawa disetarakan ke nyawa baru", () => {
    const g = game(4);
    delete g.K.heroes;
    g.live.boss = { hp: 10, max: 20 };
    expect(g.view("a").live.boss).toEqual({ hp: 1000, max: 2000 });
  });
});
