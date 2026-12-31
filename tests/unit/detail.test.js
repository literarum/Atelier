/** Уровни детализации: издали предмет стоит дешевле, но собран из тех же частей и не меняет очертаний. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildModel } from "../../src/components/render/models/index.js";
import { freeSpot } from "../../src/components/render/room-light.js";
import { cornerReach, shutEnds, wallGeometry } from "../../src/components/render/shell.js";
import { FULL_DETAIL, coarsely, detail, facets, straighten } from "../../src/components/render/tessellation.js";
import { CATALOG } from "../../src/data/catalog.js";
import { newObject } from "../../src/services/editing.js";
import { furnish } from "../../src/services/furnish.js";
import { distanceToBox } from "../../src/services/geometry.js";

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

test("торцы стен не строятся там, где их закрывает продолжение стены или угол", () => {
  const settings = { wallThickness: 0.14, wallHeight: 2.5 };
  const wall = (id, axis, coord, start, end) => ({ id, axis, coord, start, end });
  const [left, right, side] = [wall("a", "h", 0, 0, 2), wall("b", "h", 0, 2, 4), wall("c", "v", 4, 0, 3)];
  const reach = cornerReach([left, right, side], settings);
  const full = new Map([[left, 2.5], [right, 2.5], [side, 2.5]]);
  const ends = (heights, w) => shutEnds(heights, w, settings, reach.get(w));
  assert.deepEqual(ends(full, left), { "-1": false, 1: true });
  assert.deepEqual(ends(full, right), { "-1": true, 1: true });
  // Соседний участок срезан: торец высокого участка виден, низкого — нет.
  const cut = new Map([[left, 0.13], [right, 2.5], [side, 2.5]]);
  assert.equal(ends(cut, right)[-1], false);
  assert.equal(ends(cut, left)[1], true);
  const quads = (shut) => wallGeometry(right, [], settings, 2.5, { shut }).body.index.count;
  assert.equal(quads() - quads(ends(full, right)), 12);
});

test("проём соседней стены на той же прямой не оставляет откосов за краем этой", () => {
  const settings = { wallThickness: 0.2 };
  const wall = { id: "w", axis: "v", coord: 9, start: 0, end: 2 };
  const door = (at) => ({ id: "d", kind: "door", axis: "v", coord: 9, at, width: 0.9, height: 2, sill: 0 });
  const span = (at) => {
    const { body } = wallGeometry(wall, [door(at)], settings, 2.5);
    body.computeBoundingBox();
    return [body.index.count, body.boundingBox.max.z];
  };
  const [plain] = [wallGeometry(wall, [], settings, 2.5).body.index.count];
  assert.deepEqual(span(4)[0], plain);
  assert.ok(span(4)[1] < 2.01);
  assert.ok(span(1)[0] > plain);
});

test("отражения снимаются со свободного места, а не изнутри шкафа", () => {
  const room = { id: "r", x: 0, y: 0, w: 4, d: 3 };
  const wardrobe = { x: 2, y: 1.5, w: 1.8, d: 0.6, h: 2.3, z: 0, rotation: 90 };
  const gap = ([x, z]) => distanceToBox(wardrobe, x, z);
  assert.deepEqual(freeSpot([room], [], 1.35), [2, 1.5]);
  assert.deepEqual(freeSpot([room], [{ ...wardrobe, h: 0.5 }], 1.35), [2, 1.5]);
  const spot = freeSpot([room], [wardrobe], 1.35);
  assert.ok(gap(spot) > 0.5 && spot[0] > 0.15 && spot[0] < 3.85, String(spot));
});
