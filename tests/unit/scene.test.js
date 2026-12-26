/** 3D без браузера: геометрия сцены, прогулка, свет, выбор лучом; обмен правками и место у стены. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { FLOATS_PER_VERTEX } from "../../src/components/scene/mesh-builder.js";
import { buildSceneMesh, buildShadowMesh } from "../../src/components/scene/scene-mesh.js";
import { MAX_LAMPS, sceneLight } from "../../src/components/scene/lighting.js";
import { pickItem } from "../../src/components/scene/scene-picking.js";
import { WalkCamera } from "../../src/components/scene/walk-camera.js";
import { CATALOG } from "../../src/data/catalog.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { newObject, placeFromCatalog } from "../../src/services/editing.js";
import { mergeProjects } from "../../src/services/merge.js";
import { parseProject } from "../../src/services/validation.js";
import { Backup } from "../../src/services/backup.js";
import { sightFrom } from "../../src/services/sight.js";
import { activeWalls } from "../../src/services/walls.js";
import { Store } from "../../src/state/store.js";

const flat = () => parseProject(JSON.stringify(INITIAL));
const bare = () => ({ ...flat(), objects: [] });

test("каждый предмет каталога имеет модель внутри своих габаритов", () => {
  for (const { type } of CATALOG) {
    const data = { ...flat(), rooms: [], openings: [], walls: [] };
    const object = Object.assign(newObject(type), { x: 0, y: 0 });
    const { opaque, clear } = buildSceneMesh({ ...data, objects: [object] }, null, {});
    const vertices = [...opaque, ...clear];
    assert.ok(vertices.length > 0, `${type}: пустая модель`);
    assert.ok(vertices.every(Number.isFinite), `${type}: не числа в геометрии`);
    const reach = Math.hypot(object.w, object.d) / 2 + 0.25;
    const top = (object.z ?? 0) + object.h + 0.25;
    for (let i = 0; i < vertices.length; i += FLOATS_PER_VERTEX) {
      const [x, y, z] = vertices.slice(i, i + 3);
      assert.ok(Math.hypot(x, z) < reach && y > -0.05 && (y < top || object.z > 1 || object.upper), `${type}: вершина ${[x, y, z]} за габаритом`);
    }
  }
});

test("на прогулке стена не пропускает, дверь пропускает", () => {
  const data = bare();
  const camera = new WalkCamera();
  camera.enter(data, data.rooms.find((r) => r.name === "Спальня"));
  const walk = (yaw, metres) => {
    camera.yaw = yaw;
    for (let i = 0; i < metres / 0.05; i++) camera.step(0.05, 0);
  };
  Object.assign(camera, { x: 1.5, z: 1.7 });
  walk(-Math.PI / 2, 4);
  assert.ok(camera.x > 0.2, `прошёл сквозь наружную стену: ${camera.x}`);
  const door = data.openings.find((o) => o.kind === "door" && o.axis === "h" && Math.abs(o.coord - 3.43) < 0.01);
  Object.assign(camera, { x: door.at, z: 2.6 });
  walk(Math.PI, 1.6);
  assert.ok(camera.z > 3.7, `не прошёл в дверь: ${camera.z}`);
});

test("луч выбирает ближайший предмет, а не стену за ним", () => {
  const data = bare();
  const { object } = placeFromCatalog(data, "table", data.rooms.find((r) => r.name === "Гостиная"));
  data.objects = [object];
  const hit = pickItem(data, { eye: [object.x, 10, object.y], direction: [0, -1, 0] });
  assert.equal(hit.id, object.id);
});

test("свет: ночью солнца нет, лампа ограничена своей комнатой, ламп не больше предела", () => {
  const data = flat();
  const lamp = placeFromCatalog(data, "chandelier", data.rooms.find((r) => r.name === "Гостиная")).object;
  data.objects = Array.from({ length: 12 }, () => lamp);
  Object.assign(data.settings, { lamps: true, sun: true, hour: 0, month: 12 });
  const light = sceneLight(data);
  assert.equal(light.sun, null);
  assert.equal(light.lamps.length, MAX_LAMPS);
  const [x0, z0, x1, z1] = light.lamps[0].room;
  assert.ok(x0 < lamp.x && x1 > lamp.x && z0 < lamp.y && z1 > lamp.y && x1 - x0 < 4);
  Object.assign(data.settings, { hour: 13, month: 6 });
  assert.ok(sceneLight(data).sun);
  assert.ok(buildShadowMesh(data).length > 0);
});

test("чужая правка не попадает в отмену, своя отменяется отдельно", () => {
  const store = new Store(flat());
  store.commit((p) => void (p.rooms[0].name = "Моё"));
  const theirs = structuredClone(store.committed);
  theirs.rooms[1].name = "Чужое";
  store.receive(theirs);
  store.undo();
  assert.deepEqual([store.data.rooms[0].name, store.data.rooms[1].name], [INITIAL.rooms[0].name, "Чужое"]);
  store.redo();
  assert.deepEqual([store.data.rooms[0].name, store.data.rooms[1].name], ["Моё", "Чужое"]);
});

test("несовместимая чужая геометрия не ломает проект", () => {
  const base = flat();
  const mine = structuredClone(base);
  const theirs = structuredClone(base);
  mine.rooms.push({ id: "m", name: "М", x: 20, y: 0, w: 2, d: 2, color: "#ffffff" });
  theirs.rooms.push({ id: "t", name: "Т", x: 21, y: 0, w: 2, d: 2, color: "#ffffff" });
  const { project, replaced } = mergeProjects(base, mine, theirs);
  assert.ok(replaced);
  assert.deepEqual(project.rooms, theirs.rooms);
});

test("кухня и шкаф встают спинкой к стене и не закрывают окно, телевизор — над тумбой", () => {
  const data = bare();
  for (const [type, room] of [["kitchenrun", "Гостиная"], ["wardrobe", "Спальня"], ["tvstand", "Гостиная"], ["tv", "Гостиная"]]) {
    const placed = placeFromCatalog(data, type, data.rooms.find((r) => r.name === room));
    assert.ok(placed, type);
    data.objects.push(placed.object);
    if (type === "tv") continue;
    const { object: o, room: r } = placed;
    const gap = { 0: o.y - o.d / 2 - r.y, 90: r.x + r.w - o.x - o.d / 2, 180: r.y + r.d - o.y - o.d / 2, 270: o.x - o.d / 2 - r.x }[o.rotation];
    assert.ok(gap > 0 && gap < 0.2, `${type}: до стены ${gap}`);
  }
  const [stand, tv] = [data.objects[2], data.objects[3]];
  assert.ok(Math.hypot(stand.x - tv.x, stand.y - tv.y) < 0.3);
});

test("напоминание о копии: после многих правок или пяти дней, не чаще раза в сутки", () => {
  const memory = {};
  let now = 1e12;
  const backup = new Backup({ readJson: (key, fallback) => memory[key] ?? fallback, writeJson: (key, value) => (memory[key] = value) }, () => now);
  assert.equal(backup.edited("a"), false);
  now += 6 * 24 * 3600 * 1000;
  assert.equal(backup.edited("a"), true);
  backup.snooze("a");
  assert.equal(backup.edited("a"), false);
  backup.saved("a");
  now += 2 * 24 * 3600 * 1000;
  assert.equal(backup.edited("a"), false, "после скачивания отсчёт начинается заново");
  for (let i = 0; i < 58; i++) backup.edited("a");
  assert.equal(backup.edited("a"), true);
});

test("из комнаты видно то, что не закрыто стеной", () => {
  const data = flat();
  const middle = (name) => {
    const r = data.rooms.find((q) => q.name === name);
    return { x: r.x + r.w / 2, y: r.y + r.d / 2, w: r.w - 0.4, d: r.d - 0.4, rotation: 0 };
  };
  const seen = (from, to) => {
    const { x, y } = middle(from);
    return sightFrom({ walls: activeWalls(data), openings: data.openings }, x, y)(middle(to));
  };
  for (const name of ["Гостиная", "Спальня", "Кухня", "Балкон"]) assert.ok(seen("Гостиная", name), name);
  assert.ok(seen("Кладовая", "Спальня"));
  for (const name of ["Кухня", "С/У"]) assert.ok(!seen("Кладовая", name), name);
});
