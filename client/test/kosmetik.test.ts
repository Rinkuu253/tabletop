import { expect, it } from "vitest";
import { ITEMS } from "../../server/src/kosmetik-data";
import { ART } from "../src/kosmetikart";

it("tiap item punya gambar, dan tidak ada gambar tanpa item", () => {
  expect(Object.keys(ART).sort()).toEqual(ITEMS.map((x) => x.id).sort());
});
