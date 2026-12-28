import { afterEach, describe, expect, test } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GOODS, WORLDS } from "../../server/src/rempah-map";
import { khasOf } from "../src/petakkhas";
import { goodName, kata, KHAS, pakai, rasa } from "../src/rasa";

afterEach(() => pakai(null));

describe("barang khas tiap peta", () => {
  test("tiap peta khas punya tujuh nama yang tidak kembar, lengkap dengan gambarnya", () => {
    expect(WORLDS.filter((w) => !KHAS[w])).toEqual(["segara", "raya"]);
    for (const [size, names] of Object.entries(KHAS)) {
      expect(names).toHaveLength(GOODS.length);
      expect(new Set(names).size).toBe(GOODS.length);
      pakai(size as keyof typeof KHAS);
      names!.forEach((n, g) => { expect(goodName(g)).toBe(n); if (n !== GOODS[g]) expect(khasOf(g)?.icon, n).toBeTruthy(); });
    }
  });
  test("tanpa peta khas semuanya tetap nama biasa", () => {
    for (const size of [null, "segara", "raya", "kecil"] as const) { pakai(size); expect(goodName(0)).toBe("Kayu"); expect(kata("Kurang 1 batu")).toBe("Kurang 1 batu"); expect(khasOf(0)).toBeUndefined(); }
  });
  test("tulisan diterjemahkan sekali jalan, huruf besarnya ikut", () => {
    pakai("beku");
    expect(kata("Kurang 2 kayu, 1 batu. Domba dan padi.")).toBe("Kurang 2 pinus, 1 granit. Rusa dan gandum.");
    expect(kata("runtuh jadi petak rempah")).toBe("runtuh jadi petak kristal atau ambar");
    expect(kata("berbatu, kayuh, 1 perak")).toBe("berbatu, kayuh, 1 perak");
    pakai("gersang");
    expect(kata(kata("1 garam dan 2 cengkih"))).toBe("1 garam dan 2 kemenyan");
  });
  test("potongan layar ikut diterjemahkan sampai ke dalam", () => {
    pakai("pulau");
    expect(renderToStaticMarkup(rasa(h("p", { className: "kayu" }, "Bayar 1 ", h("b", { title: "padi" }, "padi"), [h("i", { key: 1 }, "Batu")])))).toBe('<p class="kayu">Bayar 1 <b title="sagu">sagu</b><i>Koral</i></p>');
  });
});
