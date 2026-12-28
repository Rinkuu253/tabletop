import { afterEach, describe, expect, test } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  BATU,
  DOMBA,
  GOODS,
  WARE,
  WARE_NAMES,
  WORLDS,
} from "../../server/src/rempah-map";
import { HamaPic } from "../src/hama";
import { khasOf } from "../src/petakkhas";
import {
  deret,
  goodName,
  kata,
  HAMA,
  KHAS,
  KHAS_JADI,
  pakai,
  rasa,
  rupa,
} from "../src/rasa";

afterEach(() => pakai(null));

describe("barang khas tiap peta", () => {
  test("tiap peta khas punya tujuh nama yang tidak kembar, lengkap dengan gambarnya", () => {
    expect(WORLDS.filter((w) => !KHAS[w])).toEqual(["segara"]);
    for (const [size, names] of Object.entries(KHAS)) {
      expect(names).toHaveLength(GOODS.length);
      expect(new Set(names).size).toBe(GOODS.length);
      pakai(size as keyof typeof KHAS);
      names!.forEach((n, g) => {
        expect(goodName(g)).toBe(n);
        if (n !== GOODS[g]) expect(khasOf(g)?.icon, n).toBeTruthy();
      });
    }
  });
  test("barang jadinya juga khas, dan tidak kembar dengan barang mentah mana pun", () => {
    expect(Object.keys(KHAS_JADI)).toEqual(Object.keys(KHAS));
    for (const [size, names] of Object.entries(KHAS_JADI)) {
      expect(names).toHaveLength(WARE_NAMES.length);
      pakai(size as keyof typeof KHAS);
      names!.forEach((n, w) => {
        expect(goodName(WARE + w)).toBe(n);
        expect(khasOf(WARE + w)?.icon, n).toBeTruthy();
      });
      expect(goodName(WARE - 1)).toBe("Emas");
    }
    const all = [...Object.values(KHAS), ...Object.values(KHAS_JADI)]
      .flat()
      .filter((n) => !GOODS.includes(n!));
    expect(new Set(all).size).toBe(all.length);
    pakai("beku");
    expect(kata("minta 1 cincin perak dan 2 kain, bayar 1 perak")).toBe(
      "minta 1 cincin kristal dan 2 mantel, bayar 1 perak",
    );
  });
  test("tanpa peta khas semuanya tetap nama biasa", () => {
    for (const size of [null, "segara", "kecil"] as const) {
      pakai(size);
      expect(goodName(0)).toBe("Kayu");
      expect(kata("Kurang 1 batu")).toBe("Kurang 1 batu");
      expect(khasOf(0)).toBeUndefined();
    }
  });
  test("hama punya nama dan gambar sendiri di tiap peta", () => {
    expect(Object.keys(HAMA).sort()).toEqual([...WORLDS].sort());
    const pics = WORLDS.map((w) => {
      pakai(w);
      expect(kata("Hama mendekat! Usir tikusnya")).toBe(
        `${HAMA[w]} mendekat! Usir ${HAMA[w]!.toLowerCase()}nya`,
      );
      return renderToStaticMarkup(h(HamaPic));
    });
    expect(new Set(pics).size).toBe(WORLDS.length);
    pakai(null);
    expect(kata("Tikus datang")).toBe("Tikus datang");
  });
  test("tulisan diterjemahkan sekali jalan, huruf besarnya ikut", () => {
    pakai("beku");
    expect(kata("Kurang 2 kayu, 1 batu. Domba dan padi.")).toBe(
      "Kurang 2 pinus, 1 granit. Rusa dan gandum.",
    );
    expect(kata("runtuh jadi petak rempah")).toBe(
      "runtuh jadi petak kristal atau ambar",
    );
    expect(kata("berbatu, kayuh, 1 perak")).toBe("berbatu, kayuh, 1 perak");
    pakai("gersang");
    expect(kata(kata("1 garam dan 2 cengkih"))).toBe("1 garam dan 2 kemenyan");
  });
  test("potongan layar ikut diterjemahkan sampai ke dalam", () => {
    pakai("pulau");
    expect(
      renderToStaticMarkup(
        rasa(
          h(
            "p",
            { className: "kayu" },
            "Bayar 1 ",
            h("b", { title: "padi" }, "padi"),
            [h("i", { key: 1 }, "Batu")],
          ),
        ),
      ),
    ).toBe('<p class="kayu">Bayar 1 <b title="sagu">sagu</b><i>Koral</i></p>');
  });

  test("Jalur Rempah: batu, domba, dan tanah liat, masing-masing dengan gambarnya", () => {
    pakai("sedang");
    expect([0, 1, 2, 3, 4].map(goodName)).toEqual([
      "Kayu",
      "Batu",
      "Padi",
      "Domba",
      "Tanah Liat",
    ]);
    expect([0, 1, 2, 3, 4].map(rupa)).toEqual([0, BATU, 2, DOMBA, 4]);
    expect(khasOf(4)?.scene).toBeTruthy();
    expect(kata(kata("1 garam, 2 Cengkih, dan 1 pala"))).toBe(
      "1 batu, 2 Domba, dan 1 tanah liat",
    );
    expect(deret(5)).toEqual([0, 1, 2, 3, 4]);
    pakai(null);
  });
});
