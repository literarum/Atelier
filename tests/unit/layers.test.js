/** Слои: видимость, прозрачность, наборы и замок. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { hitTest } from "../../src/components/plan/hit-test.js";
import { demoProject } from "../../src/data/demo-project.js";
import { newObject } from "../../src/services/editing.js";
import { applyLayers, furnitureLayers, layerOf, layersValid, LAYER_SETS, layerSnapshot, seenLayer, setLayer, shownObjects, soloLayer, toggleLayer } from "../../src/services/layers.js";
import { normalizeProject, projectValid } from "../../src/services/validation.js";

const demo = () => normalizeProject(demoProject(newObject));

test("раздел мебели скрывается на плане и в 3D независимо", () => {
  const data = demo();
  const [o] = data.objects;
  const id = layerOf("object", o);
  setLayer(data.settings, id, { plan: 0 });
  assert.ok(!shownObjects(data, "plan").includes(o));
  assert.ok(shownObjects(data, "scene").includes(o));
  setLayer(data.settings, id, { plan: 1 });
  assert.equal(data.settings.layers, undefined, "слой без отличий не хранится");
});

test("закрытый или скрытый слой нельзя взять на плане", () => {
  const data = demo();
  const o = data.objects.find((q) => hitTest(data, q.x, q.y, 0.01)?.id === q.id);
  for (const patch of [{ lock: true }, { lock: false, plan: 0 }]) {
    setLayer(data.settings, layerOf("object", o), patch);
    assert.notEqual(hitTest(data, o.x, o.y, 0.01)?.id, o.id);
  }
});

test("один раздел и обратно", () => {
  const { settings, objects } = demo();
  const layers = furnitureLayers(objects);
  soloLayer(settings, layers[0].id, layers);
  assert.ok(layers.slice(1).every((l) => settings.layers[l.id].plan === 0));
  soloLayer(settings, layers[0].id, layers);
  assert.equal(settings.layers, undefined);
});

test("готовый и свой набор применяются целиком", () => {
  for (const [, , set] of LAYER_SETS) {
    const data = demo();
    const before = layerSnapshot(data.settings);
    applyLayers(data.settings, set);
    projectValid(data);
    applyLayers(data.settings, before);
    assert.deepEqual(layerSnapshot(data.settings), before);
  }
});

test("выключенный целиком слой возвращается только в одном виде", () => {
  const { settings } = demo();
  settings.walls = false;
  toggleLayer(settings, "walls", "scene");
  assert.ok(seenLayer(settings, "walls", "scene") && !seenLayer(settings, "walls", "plan"));
});

test("испорченные настройки слоёв отвергаются", () => {
  for (const bad of [[], "x", { a: { plan: 2 } }, { a: { lock: 1 } }, { a: null }]) assert.equal(layersValid(bad), false);
});
