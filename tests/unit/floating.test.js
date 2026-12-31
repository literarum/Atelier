/** Ни одна деталь ни у одного предмета каталога не висит в воздухе — ни в закрытом виде, ни в открытом. */
import assert from "node:assert/strict";
import test from "node:test";
import { poseMatrix, shownAt } from "../../src/components/render/pose.js";
import { Kit } from "../../src/components/render/kit.js";
import { buildModel } from "../../src/components/render/models/index.js";
import { CATALOG } from "../../src/data/catalog.js";
import { newObject } from "../../src/services/editing.js";
import { furnish } from "../../src/services/furnish.js";
import { close } from "./triangles.js";

/** Просвет, который глаз ещё не видит, и касание пола, стены или потолка, м. */
const GAP = 0.004;
const REST = 0.006;

/** Что держится не на соседней детали: у открытого предмета — столько снятых крышек и баков, а пламя, пар, воск в лампе и клавиша смыва — всегда. */
const LIFTED = { butterdish: 1, thermos: 1, thermos_handle: 1, humidifier: 1, breezer: 1, storagebox: 1, aircon_floor: 1, crate: 1, crates: 1, teaset: 1, vac_washer: 1, blender: 1, juicer: 1, steamer: 4, vacuum: 1, toilet: 1, trap: 1, pet_litter: 1,
  cuttingboards: 4, knifeblock: 6, toiletbrush: 2, toiletbrush_wall: 2, hatch_paint: 1, boiler_chimney: 1, boiler_cond: 1, boiler_cond_glass: 1, boiler_gas: 1, boiler_retro: 1, geyser: 1, geyser_glass: 1, geyser_soft: 1, geyser_turbo: 1 };
/** Рыбы и пузыри в воде, снежинки в шаре: им положено парить. */
const AFLOAT = /^aquarium|^snowglobe/;
const ALWAYS = { toilet_wall: "plate", toilet_black: "plate", fireplace: "flame", humidifier: "smoke", table_lava: "glow" };

const HANGING = new Set(["pendant", "ceilinglamp"]);
const HOOKED = new Set(["gym_bag", "swing", "ceilingdryer", "lift_dryer", "fan_ceiling", "aircon_cassette", "plant_hanging", "curtain_hidden"]);
/** Стоят на полу, но верхние шкафы и душевая стойка закреплены на стене. */
const WALLED = new Set(["kitchenrun", "shower"]);
const supportOf = (type, spec) => (HANGING.has(spec.model[0]) || HOOKED.has(type) ? "ceiling" : spec.size.z > 0 || WALLED.has(spec.model[0]) ? "wall" : "floor");

const near = (a, b) => [0, 1, 2].every((d) => a[d] - GAP <= b[d + 3] && b[d] - GAP <= a[d + 3]);
const grow = (box, other) => [0, 1, 2].forEach((d) => {
  box[d] = Math.min(box[d], other[d]);
  box[d + 3] = Math.max(box[d + 3], other[d + 3]);
});
function forest(size) {
  const up = Array.from({ length: size }, (_, i) => i);
  const root = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  return { root, join: (a, b) => (up[root(a)] = root(b)) };
}

/** Связные куски одной сетки: у каждого коробка целиком и коробки треугольников. */
function pieces(source, matrix) {
  const geometry = matrix ? source.clone().applyMatrix4(matrix) : source;
  const { array } = geometry.attributes.position;
  const index = geometry.index?.array;
  const corner = (i) => (index ? index[i] : i);
  const count = index ? index.length : array.length / 3;
  const ids = new Map();
  const id = Array.from({ length: count }, (_, i) => {
    const at = corner(i) * 3;
    const key = [0, 1, 2].map((d) => Math.round(array[at + d] * 20000)).join();
    if (!ids.has(key)) ids.set(key, ids.size);
    return ids.get(key);
  });
  const { root, join } = forest(ids.size);
  for (let i = 0; i < count; i += 3) {
    join(id[i], id[i + 1]);
    join(id[i + 1], id[i + 2]);
  }
  const found = new Map();
  for (let i = 0; i < count; i += 3) {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let v = i; v < i + 3; v++) {
      const at = corner(v) * 3;
      const p = [array[at], array[at + 1], array[at + 2]];
      grow(box, [...p, ...p]);
    }
    const key = root(id[i]);
    box.corners = [0, 1, 2].flatMap((v) => [...array.subarray(corner(i + v) * 3, corner(i + v) * 3 + 3)]);
    if (found.has(key)) {
      found.get(key).faces.push(box);
      grow(found.get(key).box, box);
    } else found.set(key, { box: [...box], faces: [box] });
  }
  return [...found.values()];
}
function touch(a, b) {
  if (!near(a.box, b.box)) return false;
  const others = b.faces.filter((face) => near(face, a.box));
  return a.faces.some((face) => near(face, b.box) && others.some((other) => near(face, other) && close(face.corners, other.corners, GAP)));
}
/** Группы деталей, которые не касаются ни остального предмета, ни пола, ни стены, ни потолка. */
function floating(model, share, support = "floor") {
  const list = [...model.still].flatMap(([slot, geometry]) => pieces(geometry).map((piece) => ({ ...piece, slot })));
  for (const part of model.moving) {
    if (!shownAt(part, share)) continue;
    for (const [slot, geometry] of part.parts) list.push(...pieces(geometry, poseMatrix(part, share)).map((piece) => ({ ...piece, slot })));
  }
  const { root, join } = forest(list.length);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (root(i) !== root(j) && touch(list[i], list[j])) join(i, j);
  const groups = new Map();
  list.forEach((piece, i) => {
    const group = groups.get(root(i)) ?? { n: 0, box: [...piece.box], slots: new Set() };
    group.n += 1;
    grow(group.box, piece.box);
    group.slots.add(piece.slot);
    groups.set(root(i), group);
  });
  const all = [...groups.values()];
  const [low, back, high] = [Math.min(...all.map((g) => g.box[1])), Math.min(...all.map((g) => g.box[2])), Math.max(...all.map((g) => g.box[4]))];
  // Стоящий предмет опирается только на пол, подвешенный — только на потолок, а настенный и настольный — на стену либо на столешницу.
  const held = { floor: (g) => g.box[1] < low + REST, ceiling: (g) => g.box[4] > high - REST, wall: (g) => g.box[1] < low + REST || g.box[2] < back + REST }[support];
  const main = all.some(held) ? null : all.reduce((best, group) => (group.n > best.n ? group : best));
  return all.filter((g) => g !== main && !held(g));
}

test("У каждого предмета каталога все детали держатся друг за друга, за пол, стену или потолок", { timeout: 600000 }, () => {
  const wrong = [];
  for (const { type, from = type } of CATALOG.filter((item) => !AFLOAT.test(item.type))) {
    const spec = furnish(newObject(type));
    const model = buildModel(spec.size, spec.model);
    for (const share of [0, 1]) {
      const loose = floating(model, share, supportOf(type, spec)).filter(({ slots }) => !slots.has(ALWAYS[from]));
      if (loose.length > (share ? (LIFTED[from] ?? 0) : 0))
        for (const { box, slots } of loose) wrong.push(`${type}, ${share ? "открыт" : "закрыт"}: ${[...slots].join("+")} ${box.map((v) => v.toFixed(3)).join(" ")}`);
    }
  }
  assert.deepEqual(wrong, []);
});
test("Проверка замечает деталь, поднятую на сантиметр, и не ругается на лежащую", () => {
  const cup = (y) => {
    const kit = new Kit();
    kit.box("main", [0, 0, 0], [1, 0.5, 1], 0.004);
    kit.at([0, 0.5 + y, 0], () => kit.cyl("ceramic", [0, 0, 0], 0.04, 0.1));
    return floating(kit.finish(), 0).length;
  };
  assert.equal(cup(0), 0);
  assert.equal(cup(0.01), 1);
});
