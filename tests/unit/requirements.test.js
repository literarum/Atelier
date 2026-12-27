/** Двери, окна, бетонные элементы, диваны и краска: измеряется сама модель, а не её описание. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { buildDoor } from "../../src/components/render/models/doors.js";
import { buildModel } from "../../src/components/render/models/index.js";
import { buildWindow } from "../../src/components/render/models/windows.js";
import { poseMatrix, shownAt } from "../../src/components/render/pose.js";
import { paintShader } from "../../src/components/render/surface-shader.js";
import { CATALOG } from "../../src/data/catalog.js";
import { DOOR_DESIGNS } from "../../src/data/opening-options.js";
import { newObject } from "../../src/services/editing.js";
import { foldout } from "../../src/services/foldout.js";
import { furnish } from "../../src/services/furnish.js";
import { doorShape } from "../../src/services/openings.js";
import { Box3 } from "../../vendor/three.js";

const boxOf = (list) => list.reduce((box, [geometry, matrix]) => {
  const g = matrix ? geometry.clone().applyMatrix4(matrix) : geometry;
  g.computeBoundingBox();
  return box.union(g.boundingBox);
}, new Box3());
const leafBox = (part, share, slots = ["main", "glass"]) => boxOf(slots.filter((s) => part.parts.has(s)).map((s) => [part.parts.get(s), poseMatrix(part, share)]));
const door = (extra = {}) => ({ id: "d", kind: "door", axis: "h", coord: 0, at: 2, width: 0.9, height: 2.1, ...extra });
const leaves = (model) => model.moving.filter((m) => m.motion.group === "leaf");

test("закрытая дверь: зазор у коробки не больше 6 мм, и упор его перекрывает, на просвет щели нет", () => {
  // У лофт-двери обвязка из того же металла, что и ручка: её край считается вместе с ней.
  for (const style of ["swing", "double", "entry"]) for (const [design] of DOOR_DESIGNS) for (const hinge of ["start", "end"]) for (const flip of [false, true]) {
    const o = door({ style, design, hinge, flip, width: style === "double" ? 1.4 : 0.9 });
    const { c, top, fit } = doorShape(o);
    const model = buildDoor(o, 0.12);
    const box = leaves(model).reduce((b, m) => b.union(leafBox(m, 0, [...m.parts.keys()].filter((s) => s !== "handle" || design === "loft"))), new Box3());
    const name = `${style} ${design} ${hinge} ${flip}`;
    for (const gap of [box.min.x + c, c - box.max.x, top - box.max.y]) assert.ok(gap > -0.02 && gap <= 0.006, `${name}: зазор ${gap}`);
    assert.ok(fit.gap <= 0.006);
    // Внутренний край упора на стойке ближе к середине проёма, чем край полотна.
    const stop = model.still.get("frame").attributes.position.array;
    let inner = Infinity;
    for (let i = 0; i < stop.length; i += 3) if (stop[i + 1] < 1) inner = Math.min(inner, Math.abs(stop[i]));
    assert.ok(box.max.x - inner > 0.005 && -box.min.x - inner > 0.005, `${name}: упор не закрывает щель`);
  }
});

test("дверь открывается в четыре стороны: влево и вправо, внутрь и наружу", () => {
  const seen = new Set();
  for (const hinge of ["start", "end"]) for (const flip of [false, true]) {
    const [leaf] = leaves(buildDoor(door({ hinge, flip }), 0.12));
    const middle = leafBox(leaf, 1).getCenter(leafBox(leaf, 1).min.clone());
    seen.add([Math.sign(middle.x), Math.sign(middle.z)].join());
  }
  assert.equal(seen.size, 4);
});

test("створка окна открывается влево, вправо или откидывается", () => {
  const seen = ["left", "right", "tilt"].map((sash1) => {
    const o = { id: "w", kind: "window", axis: "h", coord: 0, at: 2, width: 0.9, height: 1.4, sill: 0.8, style: "casement1", fit: { n: 1, sash1 } };
    const model = buildWindow(o, 0.3, 1);
    assert.ok(model.moving.length, sash1);
    const all = model.moving.reduce((b, m) => b.union(leafBox(m, 1, [...m.parts.keys()])), new Box3());
    return [Math.sign(Math.round((all.min.x + all.max.x) * 20)), Math.round((all.max.z - all.min.z) * 10)].join();
  });
  assert.equal(new Set(seen).size, 3, seen.join(" "));
});

const structures = CATALOG.filter((x) => furnish(newObject(x.type)).model[0] === "structure");
test("бетонные элементы: балки, ригели, арки, колонны, пандусы, лестницы держат заданную ширину при любом размере", () => {
  const kinds = new Set(structures.map((x) => furnish(newObject(x.type)).model[1].kind));
  for (const kind of ["beam", "arch", "column", "ramp", "steps", "platform", "niches", "wall", "shaft"]) assert.ok(kinds.has(kind), kind);
  for (const { type } of structures) for (const [w, d, h] of [[1, 1, 1], [1.37, 1.2, 1.1]]) {
    const o = newObject(type);
    Object.assign(o, { w: o.w * w, d: o.d * d, h: o.h * h });
    const spec = furnish(o);
    const model = buildModel(spec.size, spec.model);
    const box = boxOf([...[...model.still.values()].map((g) => [g]), ...model.moving.flatMap((m) => [...m.parts.values()].map((g) => [g, poseMatrix(m, 0)]))]);
    // Поручни, полки и люки выступают, поэтому сверху допуск; но конструкция не меньше заданной.
    assert.ok(box.max.x - box.min.x > o.w * 0.95 && box.max.x - box.min.x < o.w + 0.15, `${type}: ширина ${box.max.x - box.min.x} вместо ${o.w}`);
  }
});

test("раскладные диваны: девять механизмов, и каждый в движении выдвигает спальное место", () => {
  const folds = new Map();
  const rows = [];
  for (const { type } of CATALOG) {
    const o = newObject(type);
    const spec = furnish(o);
    const fold = spec.model[1]?.fold;
    if (!fold || !["sofa", "cornersofa"].includes(spec.model[0])) continue;
    const model = buildModel(spec.size, spec.model);
    const at = (share) => boxOf(model.moving.filter((m) => shownAt(m, share)).flatMap((m) => [...m.parts.values()].map((g) => [g, poseMatrix(m, share)])));
    const [closed, open] = [at(0), at(1)];
    // Модель выходит вперёд и назад настолько, сколько места закладывает расчёт.
    const plan = foldout(o);
    const [front, back] = [Math.max(0, open.max.z - closed.max.z), Math.max(0, closed.min.z - open.min.z)];
    assert.ok(front + back > 0.15, `${type} ${fold}: вышел всего на ${front + back}`);
    if (spec.model[0] === "sofa") rows.push([type, fold, front, plan.front, back, plan.back]);
    folds.set(fold, (folds.get(fold) ?? 0) + 1);
  }
  for (const [type, , ...reach] of rows) for (const i of [0, 2]) assert.ok(Math.abs(reach[i] - reach[i + 1]) < 0.04, `${type}: модель ${reach[i]}, расчёт ${reach[i + 1]}`);
  assert.deepEqual([...folds.keys()].sort(), ["accordion", "book", "click", "cot", "dolphin", "euro", "panto", "puma", "telescope"]);
});

test("окрашенная стена ровная: рельеф краски меньше сотой доли миллиметра, цвет гуляет меньше чем на 1 %", () => {
  const [, tone] = paintShader({ recipe: "paint" }).match(/C = A \* \(\.996 \+ (\.\d+) \* fbm/);
  const [, relief] = paintShader({ recipe: "paint" }).match(/H = (\.\d+) \* fbm/);
  assert.ok(Number(tone) < 0.01 && Number(relief) < 1e-5);
});

test("стрелка импорта смотрит вниз, экспорта — вверх", async () => {
  const page = await readFile(new URL("../../index.html", import.meta.url), "utf8");
  const icons = (command) => [...page.matchAll(new RegExp(`data-command="${command}"[^>]*>\\s*<svg[^>]*><use href="[^"#]*#([a-z]+)`, "g"))].map(([, name]) => name);
  assert.ok(icons("import").length && icons("import").every((name) => name === "download"));
  assert.ok(icons("exportJson").length && icons("exportJson").every((name) => name === "upload"));
});
