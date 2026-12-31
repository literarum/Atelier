/** Материалы частей: у каждого предмета есть что перекрасить, и выбранное действительно попадает в модель. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG } from "../../src/data/catalog.js";
import { TYPE_SLOTS } from "../../src/data/model-slots.js";
import { DETAILS, SLOTS } from "../../src/data/options.js";
import { SURFACE_MAP } from "../../src/data/surfaces.js";
import { newObject } from "../../src/services/editing.js";
import { setMaterial } from "../../src/services/finishing.js";
import { furnish } from "../../src/services/furnish.js";
import { objectSlots } from "../../src/services/slots.js";

test("у каждого предмета каталога есть хотя бы одна часть с выбором материала", () => {
  assert.deepEqual(CATALOG.filter((item) => !TYPE_SLOTS[item.type]).map((item) => item.type), []);
});

test("у мелких деталей есть подпись, назначение и существующий образец", () => {
  for (const [slot, [label, purpose, sample]] of Object.entries(DETAILS)) {
    assert.ok(label && purpose, slot);
    assert.ok(SURFACE_MAP.has(sample), `${slot}: ${sample}`);
    assert.equal(SLOTS[slot], undefined, `${slot} описан дважды`);
  }
});

test("основной материал каталога виден у зеркал, ширм, кроватей и душевых", () => {
  for (const type of ["mirror_arch_gold", "mirror_floor", "partition", "bed_iron", "bed_storage", "shower_bronze", "globe_big", "pipe_copper", "table_tripod"]) {
    const item = CATALOG.find((one) => one.type === type);
    const slots = TYPE_SLOTS[type].split(" ");
    assert.ok(slots.includes(item.tint), `${type}: части «${item.tint}» у модели нет`);
    assert.equal(furnish(newObject(type)).mats[item.tint], item.material, type);
  }
});

test("пока деталь не меняли, показан обычный вид, а выбор попадает в модель", () => {
  const glass = { ...newObject("glass_wine"), id: "g" };
  const find = () => objectSlots(glass, furnish(glass)).find((row) => row.slot === "clearware");
  assert.equal(find().name, "Обычный вид");
  setMaterial({ objects: [glass], openings: [], points: [], rooms: [] }, { kind: "object", id: glass.id }, "slot", "clearware", { id: "glass.green" });
  assert.equal(furnish(glass).mats.clearware.id ?? furnish(glass).mats.clearware, "glass.green");
  assert.notEqual(find().name, "Обычный вид");
});
