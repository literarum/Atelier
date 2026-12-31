/** Предмет, который стоит или лежит, не уходит ни одной деталью в пол или столешницу — в том числе на колёсах, включённых в настройках. */
import assert from "node:assert/strict";
import test from "node:test";
import { buildModel } from "../../src/components/render/models/index.js";
import { CATALOG } from "../../src/data/catalog.js";
import { kindOf, optionsOf } from "../../src/data/options.js";
import { newObject } from "../../src/services/editing.js";
import { furnish } from "../../src/services/furnish.js";

const GAP = 0.0065;
/** Трубы радиатора и отопления нарочно выходят из пола. */
const FROM_FLOOR = new Set(["radiator", "pipework"]);
const LAID = new Set(["fitness", "gym", "pet", "workshop", "digital", "cleaning", "ornament"]);

function lowest({ size, model: [name, params] }, extra) {
  let low = 0;
  for (const geometry of buildModel(size, [name, { ...params, ...extra }]).still.values()) {
    geometry.computeBoundingBox();
    low = Math.min(low, geometry.boundingBox.min.y);
  }
  return low;
}

test("Ни один стоящий предмет каталога не проваливается сквозь опору", () => {
  const sunk = CATALOG.map(({ type }) => [type, furnish(newObject(type))])
    .filter(([, { size, model: [name] }]) => (!size.z && !FROM_FLOOR.has(name)) || LAID.has(name))
    .map(([type, spec]) => [type, lowest(spec)])
    .filter(([, low]) => low < -GAP);
  assert.deepEqual(sunk, []);
});
test("Колёса из настроек поднимают предмет, а не тонут в полу", () => {
  const seen = new Set();
  const sunk = [];
  let checked = 0;
  for (const { type } of CATALOG) {
    const spec = furnish(newObject(type));
    const [name, params] = spec.model;
    const kind = kindOf(params);
    if (seen.has(`${name}:${kind}:${params.form}`) || !optionsOf(name, kind).some(([key]) => key === "wheels")) continue;
    seen.add(`${name}:${kind}:${params.form}`);
    checked += 1;
    const low = lowest(spec, { wheels: true });
    if (low < -GAP) sunk.push([type, low]);
  }
  assert.ok(checked > 8);
  assert.deepEqual(sunk, []);
});
