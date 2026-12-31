/** Ручки: каждая держится на полотне и двигается вместе с ним. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG } from "../../src/data/catalog.js";
import { OPTIONS } from "../../src/data/options.js";
import { newObject } from "../../src/services/editing.js";
import { furnish } from "../../src/services/furnish.js";
import { buildModel } from "../../src/components/render/models/index.js";

const HANDLES = OPTIONS.cabinet.find(([key]) => key === "handle")[2].map(([id]) => id);

/** Границы модели по высоте и вбок от середины, м. Считаются по вершинам закрытого предмета. */
function heights(type, handle) {
  const spec = furnish({ ...newObject(type), params: { handle } });
  const model = buildModel(spec.size, spec.model);
  let [low, high, side] = [Infinity, -Infinity, 0];
  const each = (parts, matrix) => {
    for (const geometry of [...parts.values()]) {
      const box = geometry.clone();
      if (matrix) box.applyMatrix4(matrix);
      box.computeBoundingBox();
      [low, high] = [Math.min(low, box.boundingBox.min.y), Math.max(high, box.boundingBox.max.y)];
      side = Math.max(side, box.boundingBox.max.x, -box.boundingBox.min.x);
    }
  };
  each(model.still);
  for (const part of model.moving) each(part.parts, part.matrix);
  return { low, high, side, size: spec.size };
}

test("ручка любого вида не выходит за габарит шкафа", () => {
  // Одного предмета на каждое устройство шкафа достаточно: отделка ручку не двигает.
  const kinds = new Map(CATALOG.map((c) => [c.type, furnish(newObject(c.type)).model]).filter(([, [name]]) => name === "cabinet").map(([type, [, p]]) => [p.auto ?? type, type]));
  const types = [...kinds.values()];
  const wrong = types.flatMap((type) => HANDLES.flatMap((handle) => {
    const { low, high, side, size } = heights(type, handle);
    return low < -0.006 || high > size.h + 0.006 || side > size.w / 2 + 0.006
      ? [`${type}/${handle}: ${low.toFixed(3)}…${high.toFixed(3)} при ${size.h}, вбок ${side.toFixed(3)} при ${size.w / 2}`] : [];
  }));
  assert.deepEqual(wrong, []);
});

test("у навесного шкафа ручка внизу двери, у напольного — вверху", () => {
  const middle = (type) => {
    const spec = furnish({ ...newObject(type), params: { handle: "bar" } });
    const { moving } = buildModel(spec.size, spec.model);
    const metal = moving.find((part) => part.motion.kind === "turn").parts.get("metal").clone();
    metal.computeBoundingBox();
    return (metal.boundingBox.min.y + metal.boundingBox.max.y) / 2;
  };
  assert.ok(middle("wallcabinet") < 0);
  assert.ok(middle("base_doors") > 0);
});
