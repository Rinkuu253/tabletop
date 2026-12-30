// Latihan Jagat Rempah: main sendirian di semua peta, dan semua cheat-nya.
import { describe, expect, it } from "vitest";
import { JAGAT_GOALS, STUCK } from "../../server/src/jagat-data";
import { WORLDS } from "../../server/src/rempah-map";
import { KEJADIAN, Latihan, YOU } from "../src/latihan/meja";
import { seeded } from "../src/quest/run";

const mulai = (size: (typeof WORLDS)[number] = "segara", seed = 5) => {
  const m = new Latihan(size, 120, seeded(seed));
  while (m.awal) m.g.bot(YOU);
  return m;
};
/** Satu langkah: yang dipilih bot, atau lempar dan selesai */
const putaran = (m: Latihan) => {
  const at = m.g.round;
  for (let k = 0; k < 60 && m.g.round === at && !m.g.winner; k++)
    try {
      m.g.bot(YOU);
    } catch {
      // Bot kadang mau barter, padahal tidak ada lawannya
      if (m.g.phase === "trade") m.g.phase = "main";
      m.act({ t: "end" });
    }
};

describe("latihan sendirian", () => {
  for (const size of WORLDS)
    it(`${size}: 25 putaran jalan tanpa lawan`, () => {
      const m = mulai(size);
      for (let k = 0; k < 25; k++) {
        const at = m.g.round;
        putaran(m);
        if (m.g.winner) break;
        expect(m.g.round).toBe(at + 1);
        expect(() => m.g.view(YOU)).not.toThrow();
      }
      expect(m.g.open(0)).toBeGreaterThanOrEqual(2);
    });
});

describe("cheat", () => {
  it("mati: barang, kejadian, dan urungkan ditolak, dadunya acak", () => {
    const m = mulai();
    expect(() => m.beri(0)).toThrow("Cheat sedang mati");
    expect(() => m.munculkan("hujan")).toThrow("Cheat sedang mati");
    expect(() => m.urung()).toThrow("Cheat sedang mati");
    // Melempar berulang dari keadaan yang sama
    const jumlah = new Set<number>();
    m.dadu = 12;
    for (let k = 0; k < 12; k++) {
      m.act({ t: "roll" });
      jumlah.add(m.g.dice[0] + m.g.dice[1]);
      m.cheat = true;
      m.urung();
      m.cheat = false;
    }
    expect(jumlah.size).toBeGreaterThan(3);
  });
  it("angka dadu yang dipilih selalu keluar", () => {
    const m = mulai();
    m.cheat = true;
    for (let n = 2; n <= 12; n++) {
      m.dadu = n;
      m.act({ t: "roll" });
      expect(m.g.dice[0] + m.g.dice[1]).toBe(n);
      m.urung();
    }
  });
  it("barang bertambah, dan bisa diurungkan", () => {
    const m = mulai();
    m.cheat = true;
    const punya = () => JSON.stringify([m.g.players[0], m.g.kits[0]]),
      dulu = punya();
    for (let g = 0; g < 7; g++) m.beri(g);
    m.beri(7);
    m.beri(11);
    m.beri("koin", 5);
    expect(m.g.kits[0].metals[0]).toBe(1);
    expect(m.g.kits[0].wares[0]).toBe(1);
    m.penuh();
    expect(m.g.players[0].goods.every((n: number) => n >= 10)).toBe(true);
    while (m.bisaUrung) m.urung();
    expect(punya()).toBe(dulu);
  });
  for (const size of WORLDS)
    it(`${size}: tiap kejadian muncul, atau disebut alasannya`, () => {
      const m = mulai(size);
      m.cheat = true;
      putaran(m);
      const angka = [...m.g.map.num];
      for (const id of KEJADIAN) {
        if (m.halang(id)) {
          expect(() => m.munculkan(id)).toThrow(m.halang(id)!);
          continue;
        }
        const musim = m.g.musim?.id;
        m.munculkan(id);
        if (id === "hujan" || id === "badai") expect(m.g.sky.kind).toBe(id);
        if (id === "gempa" || id === "pancaroba")
          expect(m.g.shift.kind).toBe(id);
        if (id === "armada") expect(m.g.fleet).toBeTruthy();
        if (id === "musim") expect(m.g.musim.id).not.toBe(musim);
        if (id === "kabut") expect(m.g.fog.size).toBe(0);
        expect(() => m.g.view(YOU)).not.toThrow();
        putaran(m);
      }
      // Angka petaknya kembali setelah gempa dan pancarobanya reda
      m.munculkan("hujan");
      const tetap = angka.filter((n, c) => n === m.g.map.num[c]).length;
      expect(tetap).toBeGreaterThan(angka.length * 0.95);
    });
  it("aksi yang ditolak tidak mengubah meja dan tidak masuk urungan", () => {
    const m = mulai();
    m.cheat = true;
    const dulu = m.bisaUrung;
    expect(() => m.act({ t: "end" })).toThrow();
    expect(m.bisaUrung).toBe(dulu);
  });
  it("tersimpan dan dilanjutkan persis sama", () => {
    const m = mulai("bajak");
    for (let k = 0; k < 4; k++) putaran(m);
    const x = Latihan.lanjut(structuredClone(m.simpan()));
    expect(x.g.view(YOU)).toEqual(m.g.view(YOU));
    expect(x.size).toBe("bajak");
    putaran(x);
    expect(x.g.round).toBe(m.g.round + 1);
  });
  it("targetnya mengikuti bawaan peta", () => {
    for (const size of WORLDS)
      expect(new Latihan(size).g.goal).toBe(JAGAT_GOALS[size][0]);
  });
  it("tidak ditutup walau lama tidak ada poin yang naik, juga setelah dilanjutkan", () => {
    const diam = (m: Latihan) => {
      for (let k = 0; k < STUCK + 3; k++) {
        m.g.roseAt = 0;
        m.g.phase = "main";
        m.act({ t: "end" });
        expect(m.g.winner).toBeNull();
        expect(m.g.view(YOU).idle).toBe(0);
      }
    };
    const m = mulai();
    diam(m);
    diam(Latihan.lanjut(structuredClone(m.simpan())));
  });
  it("setelah menang bisa diteruskan", () => {
    const m = mulai();
    m.g.winner = YOU;
    m.terus();
    expect(m.g.winner).toBeNull();
    expect(m.g.goal).toBeGreaterThan(120);
    putaran(m);
  });
});
