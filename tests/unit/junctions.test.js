/** Углы стен: при любом наклоне и толщине между стенами не остаётся срезов и щелей. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { corners } from "../../src/services/geometry.js";
import { wallJunctions } from "../../src/services/junctions.js";
import { pointInside } from "../../src/services/polygon.js";
import { generateWalls, wallBox, wallThickness } from "../../src/services/walls.js";

const SETTINGS = { wallThickness: 0.14 };
const SHAPES = {
  прямоугольник: [[0, 0], [4, 0], [4, 3], [0, 3]],
  скошенный: [[0, 0], [4, 0.15], [4.1, 3], [-0.1, 3.1]],
  треугольник: [[0, 0], [4, 0], [1, 3]],
  уголок: [[0, 0], [4, 0], [4, 1.5], [2, 1.6], [2.05, 3], [0, 3]],
  шестиугольник: [[1, 0], [3, 0], [4, 1.7], [3, 3.4], [1, 3.4], [0, 1.7]],
};
const STEP = 1 / 100;
/** Со знаком: слева от направленного отрезка плюс. */
const across = ([a, b], [x, y]) => ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);

for (const [name, points] of Object.entries(SHAPES)) test(`углы закрыты целиком: ${name}`, () => {
  const walls = generateWalls([{ id: "r", points, x: 0, y: 0, w: 9, d: 9 }]);
  const half = wallThickness(walls[0], SETTINGS) / 2;
  const solid = [...walls.map((w) => corners(wallBox(w, w.start, w.end, 2 * half))), ...wallJunctions(walls, SETTINGS).flatMap((j) => j.fills.map((f) => f.points))];
  let checked = 0;
  for (const [i, corner] of points.entries()) {
    const sides = [[points.at(i - 1), corner], [corner, points[(i + 1) % points.length]]];
    const convex = across(sides[0], points[(i + 1) % points.length]) > 0;
    for (let x = corner[0] - 0.2; x <= corner[0] + 0.2; x += STEP) for (let y = corner[1] - 0.2; y <= corner[1] + 0.2; y += STEP) {
      const away = (convex ? Math.min : Math.max)(...sides.map((side) => across(side, [x, y])));
      // Точка между продолженными наружной и внутренней гранями принадлежит стенам.
      if (Math.abs(away) > half - 0.003) continue;
      checked++;
      assert.ok(solid.some((shape) => pointInside(shape, x, y)), `${name}: не закрыта точка ${x.toFixed(2)}, ${y.toFixed(2)}`);
    }
  }
  assert.ok(checked > 500);
});

test("стены разной толщины и примыкание посередине тоже сходятся", () => {
  const rooms = [{ id: "a", x: 0, y: 0, w: 4, d: 3 }, { id: "b", x: 4, y: 0, w: 3, d: 3 }, { id: "c", kind: "balcony", x: 0, y: -1, w: 7, d: 1 }];
  const walls = generateWalls(rooms);
  const solid = [...walls.map((w) => corners(wallBox(w, w.start, w.end, wallThickness(w, SETTINGS)))), ...wallJunctions(walls, SETTINGS).flatMap((j) => j.fills.map((f) => f.points))];
  for (const [x, y] of [[-0.09, 3.09], [7.09, 3.09], [4, 3.09], [4, -0.06], [-0.09, -0.06], [7.09, -0.06]]) assert.ok(solid.some((shape) => pointInside(shape, x, y)), `${x}, ${y}`);
  assert.ok(walls.some((w) => w.facade), "стена между комнатой и балконом — наружная");
});
