/** Настройки предмета: что показано как «обычное» и какие скрыты. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { newObject } from "../../src/services/editing.js";
import { setParam } from "../../src/services/finishing.js";
import { usualOptions } from "../../src/services/usual.js";

const made = (type, more) => ({ ...newObject(type), ...more });

test("обычное значение берётся из модели, а не из подписи", () => {
  const { values } = usualOptions(made("sofa"));
  assert.equal(values.loose, true);
  assert.equal(values.armW, 0.16);
});

test("размер, который зависит от габаритов, для другого габарита не показан", () => {
  const sofa = made("sofa");
  assert.equal(usualOptions({ ...sofa, w: sofa.w + 0.4 }).values.armW, undefined);
});

test("настройка без действия скрыта, пока не тронута та, от которой она зависит", () => {
  const sofa = made("sofa");
  const calm = { ...sofa, params: undefined };
  assert.ok(usualOptions(calm).idle.has("pillowStyle") || usualOptions(calm).values.pillowStyle);
  const book = made("sofa_book");
  assert.ok(usualOptions(book).idle.has("tufted"));
  assert.ok(!usualOptions({ ...book, params: { fold: "none" } }).idle.has("tufted"));
});

test("выключенная обычная настройка сохраняется, а возврат к обычной — нет", () => {
  const sofa = made("sofa");
  setParam(sofa, "loose", false);
  assert.equal(sofa.params.loose, false);
  setParam(sofa, "loose", true);
  assert.equal(sofa.params, undefined);
});

test("обычное значение известно и у предметов, которые модель сама ставит на опору", () => {
  for (const [type, key, value] of [["vase", "form", "tall"], ["dumbbells_hex", "n", 2], ["workbench", "drawers", 3], ["sofa_book", "leg", 0.12]]) assert.equal(usualOptions(made(type)).values[key], value, `${type}: ${key}`);
});
