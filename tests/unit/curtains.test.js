/** Шторы: доля закрытого окна и ход механизма. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG } from "../../src/data/catalog.js";
import { curtainOf, setCover } from "../../src/services/curtains.js";

const cloths = CATALOG.filter((c) => c.shape === "curtain" || c.icon === "curtain").map((c) => ({ id: "o", type: c.type, x: 0, y: 0, w: c.w, d: c.d, h: c.h })).filter(curtainOf);
test("любая штора открывается и закрывается, а доля окна совпадает с заданной", () => {
  assert.ok(cloths.length > 25);
  for (const o of cloths) {
    const { least, most } = curtainOf(o);
    assert.ok(most - least > 0.1, `${o.type} не двигается`);
    for (const share of [least, (least + most) / 2, most]) {
      setCover(o, share);
      assert.ok(Math.abs(curtainOf(o).covers - share) < 0.002, o.type);
      assert.ok(o.open === undefined || (o.open > 0 && o.open <= 1), o.type);
    }
    setCover(o, 5);
    assert.equal(curtainOf(o).covers.toFixed(3), most.toFixed(3));
  }
});
