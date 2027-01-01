/** Настройка — это устройство вещи, а не только свет от неё. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildModel } from "../../src/components/render/models/index.js";
import { CATALOG } from "../../src/data/catalog.js";
import { kindOf, optionsOf } from "../../src/data/options.js";
import { newObject } from "../../src/services/editing.js";
import { furnish, modelOf } from "../../src/services/furnish.js";

const builtFrom = ([name, params]) => optionsOf(name, kindOf(params)).filter(([, , spec]) => !spec?.light);
const shape = (size, model) => {
  const { still, moving } = buildModel(size, model);
  return [still, ...moving.map((m) => m.parts)].flatMap((parts) => [...parts].map(([slot, g]) => {
    const { array } = g.attributes.position;
    return `${slot}:${array.length}:${array.reduce((sum, v, i) => sum + v * ((i % 13) + 1), 0).toFixed(3)}`;
  })).join("|");
};

test("у каждого предмета настраивается устройство, а не только яркость и оттенок света", () => {
  const poor = CATALOG.map((item) => [item.name, newObject(item.type)]).filter(([, o]) => !o.worktop && modelOf(o)[0] !== "worktop" && builtFrom(modelOf(o)).length < 2);
  assert.deepEqual(poor.map(([name]) => name), []);
});

test("каждая настройка необычного светильника меняет модель", () => {
  const idle = [];
  for (const item of CATALOG.filter((c) => modelOf(newObject(c.type))[0] === "glowlamp")) {
    const { size, model: [name, params] } = furnish(newObject(item.type));
    for (const [key, , spec] of builtFrom([name, params])) {
      const values = Array.isArray(spec) ? spec.map(([v]) => v) : spec ? [spec.min, spec.max] : [true, false];
      const looks = new Set(values.map((v) => shape(size, [name, { ...params, [key]: v }])));
      if (looks.size !== values.length) idle.push(`${item.name}: ${key}`);
    }
  }
  assert.deepEqual(idle, []);
});
