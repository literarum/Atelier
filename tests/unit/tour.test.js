/** Маршрут автообзора. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { WalkCamera } from "../../src/components/scene/walk-camera.js";
import { demoProject } from "../../src/data/demo-project.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { TOUR_PRESETS } from "../../src/data/tour-options.js";
import { newObject } from "../../src/services/editing.js";
import { planTour, presetOf, tourOptions } from "../../src/services/tour.js";
import { zoneKey } from "../../src/services/zones.js";

const plan = (data, options, selected) => {
  const camera = new WalkCamera();
  camera.setProject(data);
  return { camera, ...planTour(data, tourOptions(options), { selected, free: (x, z, r) => camera.isFree(x, z, r), parts: () => ({ fronts: 2, run: true }) }) };
};

test("автообзор обходит все помещения, стоит на свободных местах, а дорога не идёт сквозь мебель", () => {
  const demo = demoProject(newObject);
  for (const data of [INITIAL, demo]) {
    const { stops, grid, camera, missed } = plan(data, TOUR_PRESETS[3][3]);
    assert.deepEqual(missed, []);
    assert.deepEqual(new Set(stops.map((s) => s.room)), new Set(data.rooms.map(zoneKey)));
    let from = stops[0].eye;
    for (const s of stops) {
      assert.ok(camera.isFree(...s.eye, 0.19), s.title);
      const path = grid.path(from, s.eye);
      assert.ok(path.length, `не дойти: ${s.title}`);
      from = s.eye;
    }
  }
});

test("чем подробнее уровень, тем больше остановок и времени", () => {
  const demo = demoProject(newObject);
  const all = TOUR_PRESETS.map(([id, , , options]) => ({ id, ...plan(demo, options) }));
  for (let i = 1; i < all.length; i++) {
    assert.ok(all[i].stops.length > all[i - 1].stops.length, all[i].id);
    assert.ok(all[i].seconds > all[i - 1].seconds, all[i].id);
  }
  for (const [id, , , options] of TOUR_PRESETS) assert.equal(presetOf(tourOptions(options)), id);
  assert.equal(presetOf(tourOptions({ pace: 1.3 })), "own");
  assert.equal(tourOptions({ pace: 99, items: "x", skip: [1, "a"] }).pace, 3);
});

test("помещения можно пропустить, а начать — с выбранного", () => {
  const { stops } = plan(INITIAL, { skip: ["kitchen"], start: "here" }, INITIAL.rooms[0]);
  assert.equal(stops[0].room, INITIAL.rooms[0].id);
  assert.ok(stops.every((s) => s.room !== "kitchen"));
});
