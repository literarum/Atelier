/** Предмет, которому сменили вид, получает размеры и отметку нового вида, а своё, заданное человеком, не теряет. */
import assert from "node:assert/strict";
import test from "node:test";
import { newObject } from "../../src/services/editing.js";
import { resetParams, setParam } from "../../src/services/finishing.js";

const change = (type, kind, own = {}) => {
  const o = Object.assign(newObject(type), own);
  setParam(o, "kind", kind);
  return o;
};

test("Навесное встаёт на пол, а напольное поднимается на стену", () => {
  assert.equal(change("basin_wall", "pedestal").z, undefined);
  assert.equal(change("basin_wall", "pedestal").h, 0.85);
  assert.equal(change("sink", "vessel").z, 0.85);
  assert.equal(change("boiler_floor", "wallgas").z, 1.2);
  assert.equal(change("hanger_tree", "wall").z, 1.5);
  assert.ok(change("aircon_floor", "split").z > 2);
  assert.equal(change("plant_hanging", "olive").z, undefined);
});
test("Возврат к каталогу возвращает и место предмета", () => {
  for (const [type, kind] of [["basin_wall", "pedestal"], ["boiler_floor", "wallgas"], ["aircon", "floor"], ["plant", "hanging"]]) {
    const o = change(type, kind);
    const before = newObject(type);
    resetParams(o);
    assert.equal(o.params, undefined);
    for (const key of ["w", "d", "h", "z"]) assert.equal(o[key], before[key], `${type}: ${key}`);
  }
});
test("Похожий вид не меняет размеров, шторы остаются по ширине окна, лампа — на своём столе", () => {
  const boiler = change("boiler_gas", "electric", { w: 0.5, z: 1.4 });
  assert.deepEqual([boiler.w, boiler.z], [0.5, 1.4]);
  assert.equal(change("curtain", "roman", { w: 3.1 }).w, 3.1);
  assert.equal(change("tablelamp", "globe", { z: 0.9 }).z, 0.9);
  assert.equal(change("chair_cross", "wood").h, 0.88);
  const lamp = newObject("ceil_disc");
  const top = lamp.z + lamp.h;
  setParam(lamp, "kind", "track");
  assert.ok(Math.abs(lamp.z + lamp.h - top) < 0.002);
});
test("Другая форма получает свои размеры, а похожая оставляет прежние", () => {
  const sample = newObject("cable_bundle");
  const wire = newObject("cable_coil");
  setParam(wire, "form", "bundle");
  for (const key of ["w", "d", "h"]) assert.equal(wire[key], sample[key]);
  const bed = newObject("pet_bed");
  setParam(bed, "form", "hang");
  assert.ok(bed.z > 0.3);
  resetParams(bed);
  const before = newObject("pet_bed");
  for (const key of ["w", "d", "h", "z"]) assert.equal(bed[key], before[key]);
});
