/** Уровни детализации: издали предмет стоит дешевле, но собран из тех же частей и не меняет очертаний. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildModel } from "../../src/components/render/models/index.js";
import { FULL_DETAIL, coarsely, detail, facets, straighten } from "../../src/components/render/tessellation.js";
import { CATALOG } from "../../src/data/catalog.js";
import { newObject } from "../../src/services/editing.js";
import { furnish } from "../../src/services/furnish.js";

/** Наибольший сдвиг края мягкой детали. Чем он больше, тем дальше отодвигается подмена, поэтому на экране его не видно. */
const EDGE = 0.014;
const parts = (model) => [model.still, ...model.moving.map((m) => m.parts)];
const box = (geometry) => {
  geometry.computeBoundingBox();
  return [...geometry.boundingBox.min.toArray(), ...geometry.boundingBox.max.toArray()];
};
const triangles = (model) => parts(model).flatMap((p) => [...p.values()]).reduce((n, g) => n + (g.index ?? g.attributes.position).count / 3, 0);

test("вид издалека: те же части и материалы, те же размеры, меньше треугольников", () => {
  let [full, far] = [0, 0];
  const wrong = [];
  for (const { type } of CATALOG) {
    const { size, model } = furnish(newObject(type));
    const [a, b] = [buildModel(size, model), coarsely(() => buildModel(size, model))];
    full += triangles(a);
    far += triangles(b);
    if (triangles(b) > triangles(a)) wrong.push(`${type}: издали сложнее`);
    parts(a).forEach((slots, i) => {
      const other = parts(b)[i];
      if (!other || [...slots.keys()].join() !== [...other.keys()].join()) return wrong.push(`${type}: другой набор частей`);
      for (const [slot, geometry] of slots) {
        const [p, q] = [box(geometry), box(other.get(slot))];
        const shift = Math.max(...p.map((v, k) => Math.abs(v - q[k])));
        if (!(shift <= EDGE)) wrong.push(`${type}, ${slot}: край сдвинут на ${(shift * 1000).toFixed(1)} мм`);
      }
    });
  }
  assert.deepEqual(wrong, []);
  assert.ok(far < full * 0.5, `${far} из ${full}`);
});

test("точность возвращается после упрощения даже при ошибке, лишние точки прямой убираются", () => {
  assert.throws(() => coarsely(() => {
    throw Error("сбой");
  }));
  assert.equal(detail(), FULL_DETAIL);
  assert.ok(facets(0.5, 96) > facets(0.01, 96));
  assert.equal(facets(0.5, 12), 12);
  assert.deepEqual(straighten([[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]), [[0, 0], [2, 0], [2, 2]]);
});
