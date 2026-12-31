/** Точные размеры: предмет, стена, комната, квартира. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG } from "../../src/data/catalog.js";
import { demoProject } from "../../src/data/demo-project.js";
import { newObject } from "../../src/services/editing.js";
import { corners } from "../../src/services/geometry.js";
import { mapping, proportional, resized, resizeFlat, resizeGroup, resizeRoomIn, resizeWallIn } from "../../src/services/scaling.js";
import { normalizeProject, projectValid } from "../../src/services/validation.js";
import { allWalls } from "../../src/services/walls.js";

const demo = () => normalizeProject(demoProject(newObject));
const close = (a, b, tolerance = 0.0011) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`);

test("пропорции сохраняются при вводе любой стороны", () => {
  assert.deepEqual(proportional({ w: 2, d: 1, h: 0.8 }, "w", 3), { w: 3, d: 1.5, h: 1.2 });
  assert.deepEqual(proportional({ w: 2, d: 1, h: 0.8 }, "h", 0.4), { w: 1, d: 0.5, h: 0.4 });
});

test("угол, выбранный неподвижным, остаётся на месте при любом повороте", () => {
  for (const rotation of [0, 37, 90, 215]) {
    const o = { ...newObject("sofa", 3, 2), rotation };
    for (const [anchor, index] of [[[-1, -1], 0], [[1, -1], 1], [[1, 1], 2], [[-1, 1], 3]]) {
      const next = { ...o, ...resized(o, { w: o.w * 1.7, d: o.d * 0.6 }, anchor) };
      const [a, b] = [corners(o)[index], corners(next)[index]];
      close(a[0], b[0]);
      close(a[1], b[1]);
    }
  }
});

test("каждый предмет каталога меняет размер и остаётся годным", () => {
  const base = demo();
  for (const factor of [0.6, 1.37]) {
    for (const { type } of CATALOG) {
      const o = newObject(type, 3, 3);
      const next = { ...o, ...resized(o, { w: Math.min(15, Math.max(0.005, o.w * factor)), d: Math.min(15, Math.max(0.005, o.d * factor)), h: Math.min(15, Math.max(0.01, o.h * factor)) }) };
      if (next.modules) close(next.modules.reduce((t, m) => t + m.w, 0), next.w, 1e-9);
      projectValid({ ...base, objects: [next] });
    }
  }
});

test("группа растёт как единое целое", () => {
  const items = [{ ...newObject("sofa", 1, 1) }, { ...newObject("armchair", 4, 2), rotation: 90 }];
  const [a, b] = items.map((o) => ({ ...o }));
  resizeGroup(items, 1.5);
  close(items[1].x - items[0].x, (b.x - a.x) * 1.5);
  close(items[0].w, a.w * 1.5);
});

test("отображение границ отказывается от перестановки стен", () => {
  assert.equal(mapping([[0, 0], [2, 3]])(1), 1.5);
  assert.equal(mapping([[0, 0], [2, 3]])(5), 6);
  assert.throws(() => mapping([[0, 0], [2, 5], [4, 4]]), /Граница/);
});

test("помещение растёт: соседи сохраняют размер или отдают место", () => {
  const data = demo();
  for (const room of data.rooms.filter((r) => !r.points && r.kind !== "balcony")) {
    const w = room.w + 0.4;
    const pushed = resizeRoomIn(data, room.id, { w, d: room.d });
    assert.equal(pushed.rooms.find((r) => r.id === room.id).w, Math.round(w * 1e6) / 1e6);
    assert.equal(pushed.openings.length, data.openings.length);
    for (const r of pushed.rooms) {
      const was = data.rooms.find((q) => q.id === r.id);
      const beside = was.x >= room.x + room.w - 1e-6 || was.x + was.w <= room.x + 1e-6;
      if (beside) close(r.w, was.w, 1e-5);
    }
  }
  const [room] = data.rooms;
  const total = (p) => Math.max(...p.rooms.map((r) => r.x + r.w)) - Math.min(...p.rooms.map((r) => r.x));
  const shared = resizeRoomIn(data, room.id, { w: room.w + 0.2, d: room.d }, { mode: "share" });
  close(total(shared), total(data), 1e-5);
});

test("туда и обратно — тот же проект", () => {
  const data = demo();
  const back = resizeFlat(resizeFlat(data, { x: 1.25, y: 1.6 }), { x: 0.8, y: 0.625 });
  for (const [i, r] of back.rooms.entries()) for (const k of ["x", "y", "w", "d"]) close(r[k], data.rooms[i][k], 1e-5);
  for (const [i, o] of back.openings.entries()) close(o.at, data.openings[i].at, 1e-4);
  for (const [i, o] of back.objects.entries()) {
    close(o.x, data.objects[i].x, 0.004);
    close(o.y, data.objects[i].y, 0.004);
    close(o.w, data.objects[i].w, 1e-9);
  }
});

test("квартира вместе с мебелью растёт пропорционально", () => {
  const data = demo();
  const next = resizeFlat(data, { x: 1.2, y: 1.2, z: 1.1 }, "scale");
  close(next.settings.wallHeight, data.settings.wallHeight * 1.1);
  for (const [i, r] of next.rooms.entries()) close(r.w / r.d, data.rooms[i].w / data.rooms[i].d, 1e-4);
});

test("длина стены задаётся числом", () => {
  const data = demo();
  for (const wall of allWalls(data).filter((w) => w.axis !== "s" && !w.balconyExterior)) {
    const next = resizeWallIn(data, wall, wall.end - wall.start + 0.3);
    projectValid(next);
  }
});
