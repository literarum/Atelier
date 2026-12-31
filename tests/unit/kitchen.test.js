/** Мастерская кухни: модули, фасады, столешница, спецификация. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { warnings } from "../../src/components/workshop/kitchen-workshop.js";

const row = (...kinds) => ({ d: 0.6, modules: kinds.map((kind) => ({ kind, w: 0.6 })) });

test("мастерская кухни предупреждает о неудобной расстановке", () => {
  assert.equal(warnings(row("fridge", "sink", "drawers", "hob", "base")).length, 0);
  assert.match(warnings(row("base", "sink", "hob", "base")).join(), /доску/);
  assert.match(warnings(row("fridge", "hob", "base")).join(), /холодильник/);
  assert.match(warnings(row("dishwasher", "base", "base", "base", "sink")).join(), /Посудомоечная/);
  assert.match(warnings({ ...row("base", "hob", "base"), d: 0.5 }).join(), /560/);
});
