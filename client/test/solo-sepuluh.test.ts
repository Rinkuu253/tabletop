import { expect, test } from "vitest";
import * as banjir from "../src/sendiri/games/banjir/rules";
import * as gedung from "../src/sendiri/games/gedung/rules";
import * as kepak from "../src/sendiri/games/kepak/rules";
import * as lampu from "../src/sendiri/games/lampu/rules";
import * as lari from "../src/sendiri/games/lari/rules";
import * as pasangan from "../src/sendiri/games/pasangan/rules";
import * as peti from "../src/sendiri/games/peti/rules";
import * as sandi from "../src/sendiri/games/sandi/rules";
import * as ubin from "../src/sendiri/games/ubin/rules";
import * as ulang from "../src/sendiri/games/ulang/rules";
import { rng } from "../src/sendiri/save";

test("Kepak Lebah: jatuh kalau dibiarkan, angka bertambah setelah lewat batang", () => {
  const r = kepak.fresh();
  expect(kepak.step(r, 0.02)).toBeNull();
  kepak.flap(r);
  for (let i = 0; i < 200 && !r.dead; i++) kepak.step(r, 0.02);
  expect(r.dead).toBe(true);
  // Terbang otomatis menuju tengah celah berikutnya
  const a = kepak.fresh(),
    rnd = rng(3);
  kepak.flap(a);
  for (let i = 0; i < 2000 && !a.dead; i++) {
    const p = a.pipes.find((x) => x.x + kepak.PW >= kepak.X - kepak.R);
    if (a.y > (p ? p.y + kepak.gapAt(a.score) - 12 : kepak.H / 2) && a.vy > 0)
      kepak.flap(a);
    kepak.step(a, 0.016, rnd);
  }
  expect(a.score).toBeGreaterThan(5);
});

test("Lari Kancil: rintangan bisa dilewati, diam saja kesandung", () => {
  const still = lari.fresh(),
    rnd = rng(1);
  lari.jump(still);
  for (let i = 0; i < 1000 && !still.dead; i++) lari.step(still, 0.016, rnd);
  expect(still.dead).toBe(true);
  const r = lari.fresh(),
    rnd2 = rng(5);
  lari.jump(r);
  for (let i = 0; i < 4000 && !r.dead; i++) {
    const t = r.things.find((x) => x.x + x.w > lari.X);
    r.duck = !!t && t.up > 0 && t.x < lari.X + 40;
    if (t && !t.up && t.x - (lari.X + lari.BW) < lari.speed(r.far) * 0.14)
      lari.jump(r);
    lari.step(r, 0.016, rnd2);
  }
  expect(lari.score(r)).toBeGreaterThan(300);
});

test("Susun Gedung: meleset memotong lantai, meleset jauh mengakhiri", () => {
  const r = gedung.fresh(),
    base = gedung.top(r);
  r.x = base.x + 10;
  expect(gedung.drop(r)).toBe("potong");
  expect(gedung.top(r).w).toBeCloseTo(base.w - 10);
  r.x = gedung.top(r).x + 1;
  expect(gedung.drop(r)).toBe("pas");
  r.x = gedung.top(r).x + gedung.top(r).w + 1;
  expect(gedung.drop(r)).toBe("jatuh");
  expect(gedung.score(r)).toBe(2);
});

test("Geser Ubin: acakan selalu bisa diselesaikan (paritas genap)", () => {
  for (const n of ubin.SIZES)
    for (let seed = 1; seed < 20; seed++) {
      const { cells } = ubin.fresh(n, rng(seed));
      const xs = cells.filter(Boolean);
      let inv = 0;
      for (let i = 0; i < xs.length; i++)
        for (let j = i + 1; j < xs.length; j++) if (xs[i] > xs[j]) inv++;
      const fromBottom = n - Math.floor(cells.indexOf(0) / n);
      expect((n % 2 ? inv : inv + fromBottom - 1) % 2).toBe(0);
      expect(ubin.solved(cells)).toBe(false);
    }
  expect(ubin.slide(3, [1, 2, 3, 4, 5, 6, 7, 8, 0], 6)).toEqual([
    1, 2, 3, 4, 5, 6, 0, 7, 8,
  ]);
  expect(ubin.slide(3, [1, 2, 3, 4, 5, 6, 7, 8, 0], 0)).toBeNull();
});

test("Matikan Lampu: tiap level ada jawabannya", () => {
  for (let level = 1; level <= 30; level++) {
    const r = lampu.puzzle(level),
      n = lampu.sizeOf(level);
    expect(lampu.dark(r.cells)).toBe(false);
    // Kejar ke bawah: coba semua pilihan baris pertama
    let found = false;
    for (let top = 0; top < 1 << n && !found; top++) {
      let c = r.cells;
      for (let x = 0; x < n; x++) if (top & (1 << x)) c = lampu.press(n, c, x);
      for (let i = n; i < n * n; i++) if (c[i - n]) c = lampu.press(n, c, i);
      found = lampu.dark(c);
    }
    expect(found).toBe(true);
  }
});

/** Cari jawaban Dorong Peti dengan menelusuri semua dorongan */
function solve(l: peti.Level) {
  const start = {
    ...peti.fresh(1),
    boxes: l.boxes,
    at: l.at,
    past: [] as [number[], number][],
  };
  const key = (r: peti.Run) => `${[...r.boxes].sort((a, b) => a - b)}|${r.at}`;
  const seen = new Set([key(start)]),
    todo = [start];
  for (let i = 0; i < todo.length && i < 2_000_000; i++) {
    if (peti.solved(l, todo[i])) return true;
    for (const way of Object.keys(peti.DIRS) as peti.Way[]) {
      const got = peti.move(l, todo[i], way);
      if (got && !seen.has(key(got.run))) {
        seen.add(key(got.run));
        todo.push({ ...got.run, past: [] });
      }
    }
  }
  return false;
}
test("Dorong Peti: level bisa diselesaikan, belum selesai di awal, dan tetap sama tiap dibuka", () => {
  for (const level of [1, 2, 3, 5, 9, 14]) {
    const l = peti.build(level);
    expect(l.boxes.filter((b) => !l.goals.includes(b)).length).toBeGreaterThan(
      0,
    );
    expect(l.boxes).not.toContain(l.at);
    expect(solve(l)).toBe(true);
  }
}, 60_000);
test("Dorong Peti: batal mengembalikan posisi", () => {
  const l = peti.build(1),
    r = peti.fresh(1);
  const got = (Object.keys(peti.DIRS) as peti.Way[])
    .map((w) => peti.move(l, r, w))
    .find(Boolean)!;
  expect(peti.undo(got.run)).toMatchObject({
    boxes: r.boxes,
    at: r.at,
    moves: 0,
  });
});

test("Cari Pasangan: yang sama tetap terbuka", () => {
  let r = pasangan.fresh(0, rng(2));
  expect(r.cards).toHaveLength(12);
  const a = 0,
    b = r.cards.indexOf(r.cards[0], 1);
  r = pasangan.flip(pasangan.flip(r, a), b);
  expect(r.found).toEqual([a, b]);
  expect(r.tries).toBe(1);
  expect(pasangan.flip(r, a)).toBe(r);
});

test("Banjir Warna: wilayah membesar sampai satu warna", () => {
  let r: banjir.Run = { n: 2, cells: [0, 1, 2, 1], moves: 0 };
  r = banjir.pour(r, 1);
  expect(banjir.blob(2, r.cells).sort()).toEqual([0, 1, 3]);
  r = banjir.pour(r, 2);
  expect(banjir.won(r)).toBe(true);
  expect(r.moves).toBe(2);
});

test("Ingat Urutan: ronde bertambah, salah mengakhiri", () => {
  const r = ulang.grow(
    ulang.grow(ulang.fresh(), () => 0),
    () => 0.5,
  );
  expect(r.seq).toEqual([0, 2]);
  const a = ulang.press(r, 0);
  expect(a.got).toBe("lanjut");
  expect(ulang.press(a.run, 2).got).toBe("ronde");
  expect(ulang.press(a.run, 1).got).toBe("salah");
});

test("Bongkar Sandi: petunjuk menghitung warna kembar dengan benar", () => {
  expect(sandi.judge([0, 0, 1, 2], [0, 1, 0, 0])).toEqual({ hit: 1, near: 2 });
  expect(sandi.judge([3, 3, 3, 3], [3, 3, 3, 3])).toEqual({ hit: 4, near: 0 });
  const r = sandi.submit({ code: [1, 2, 3], rows: [], draft: [1, 2, 3] });
  expect(sandi.won(r)).toBe(true);
});
