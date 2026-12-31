/** Сканы RoomPlan и DXF превращаются в план. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { TEMPLATES } from "../../src/data/templates.js";
import { parseScan, projectFromScan, roomFromContour } from "../../src/services/scan.js";
import { projectValid } from "../../src/services/validation.js";

const blank = () => TEMPLATES.find((t) => t.id === "blank").create();
/** Поверхность RoomPlan: середина, направление, размеры; матрица — 16 чисел по столбцам. */
const surface = (x, z, turn, w, h, up, category, d = 0) => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return { transform: [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, x, up, z, 1], dimensions: [w, h, d], category: { [category]: {} } };
};
/** Комната w × d с углом (x, z), всё повёрнуто на angle вокруг нуля. */
const room = (x, z, w, d, angle, extra = {}) => {
  const at = (px, pz) => [px * Math.cos(angle) - pz * Math.sin(angle), px * Math.sin(angle) + pz * Math.cos(angle)];
  const put = (px, pz, turn, ...rest) => surface(...at(px, pz), turn + angle, ...rest);
  const walls = [[x + w / 2, z, 0, w], [x + w / 2, z + d, 0, w], [x, z + d / 2, Math.PI / 2, d], [x + w, z + d / 2, Math.PI / 2, d]].map(([a, b, t, l]) => put(a, b, t, l, 2.6, 0.1, "wall"));
  return { walls, doors: [], windows: [], openings: [], objects: [], ...Object.fromEntries(Object.entries(extra).map(([k, list]) => [k, list.map((a) => put(...a))])) };
};

test("скан RoomPlan становится проектом: общая стена, проёмы, высота, предметы", () => {
  // Пол на высоте −1,2 м: начало координат скана — там, где стоял телефон.
  const structure = {
    rooms: [
      room(0, 0, 4, 3, 0.4, { doors: [[4, 1.5, Math.PI / 2, 0.8, 2.05, -1.2 + 1.025, "door"]], windows: [[2, 0, 0, 1.4, 1.4, -1.2 + 1.55, "window"]], objects: [[2, 2, 0, 2, 0.8, -0.8, "sofa", 0.9]] }),
      room(4.12, 0, 2, 3, 0.4, { doors: [[4.12, 1.5, Math.PI / 2, 0.8, 2.05, -1.2 + 1.025, "door"]], objects: [[5.5, 2.4, 0, 0.4, 0.8, -0.8, "toilet", 0.65]] }),
    ],
  };
  const scan = parseScan(JSON.stringify(structure), "a.json");
  const { project, report } = projectFromScan(blank(), scan);
  projectValid(project);
  assert.deepEqual([report.rooms, report.openings, report.objects, report.lostOpenings], [2, 2, 2, 0]);
  assert.equal(project.settings.wallHeight, 2.6);
  assert.ok(Math.abs(project.settings.wallThickness - 0.12) < 0.01, String(project.settings.wallThickness));
  const [a, b] = project.rooms.toSorted((p, q) => q.w - p.w);
  // По осям: чистовой размер плюс половины стен.
  assert.ok(Math.abs(a.w - 4.13) < 0.03 && Math.abs(a.d - 3.14) < 0.03, `${a.w} × ${a.d}`);
  assert.ok(Math.abs(a.x + a.w - b.x) < 0.002, "стена между комнатами общая");
  assert.deepEqual([a.name, b.name], ["Гостиная", "Санузел"]);
  const window = project.openings.find((o) => o.kind === "window");
  assert.ok(Math.abs(window.sill - 0.85) < 0.01 && Math.abs(window.width - 1.4) < 0.01);
  assert.equal(project.objects.find((o) => o.type === "sofa").rotation % 180, 0);
});

test("чертёж DXF: миллиметры, двойные линии стен и двери-разрывы", () => {
  const line = (layer, ...p) => ["0", "LINE", "8", layer, "10", p[0], "20", p[1], "11", p[2], "21", p[3]];
  // Две комнаты 4 × 3 и 2 × 3 м, между ними стена 120 мм с проёмом 900 мм.
  const outer = [[-120, -120, 6240, -120], [6240, -120, 6240, 3120], [6240, 3120, -120, 3120], [-120, 3120, -120, -120]];
  const inner = [[0, 0, 4000, 0], [0, 3000, 4000, 3000], [0, 0, 0, 3000], [4120, 0, 6120, 0], [4120, 3000, 6120, 3000], [6120, 0, 6120, 3000]];
  const split = [4000, 4120].flatMap((x) => [[x, 0, x, 1000], [x, 1900, x, 3000]]);
  const jambs = [[4000, 1000, 4120, 1000], [4000, 1900, 4120, 1900]];
  const text = ["0", "SECTION", "2", "HEADER", "9", "$INSUNITS", "70", "4", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES", ...[...outer, ...inner, ...split, ...jambs].flatMap((l) => line("Walls", ...l)),
    ...line("Dimensions", 0, 1500, 6000, 1500), "0", "ENDSEC", "0", "EOF"].join("\n");
  const scan = parseScan(text, "plan.dxf");
  const { project, report } = projectFromScan(blank(), scan);
  projectValid(project);
  assert.equal(report.rooms, 2);
  assert.ok(Math.abs(report.area - 18) < 0.2, String(report.area));
  assert.equal(project.openings.length, 1);
  assert.ok(Math.abs(project.openings[0].width - 0.9) < 0.01);
});

test("незамкнутый скан и посторонний файл не портят проект", () => {
  assert.equal(parseScan('{"version":3,"rooms":[]}', "p.json"), null);
  assert.equal(parseScan("просто текст", "a.txt"), null);
  assert.throws(() => projectFromScan(blank(), { source: "RoomPlan", height: 2.5, segments: [[[0, 0], [4, 0]], [[4, 0], [4, 3]]], openings: [], objects: [] }), /замкнутых/);
});

test("обмер камерой: неровный обход углов становится прямоугольником рядом с планом", () => {
  const project = blank();
  const turn = 0.7;
  const points = [[0, 0], [4.02, 0.03], [3.99, 3.01], [-0.02, 2.98]].map(([x, y]) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]);
  const room = roomFromContour(points, project);
  project.rooms.push(room);
  projectValid(project);
  assert.equal(room.points?.length ?? 4, 4);
  assert.ok(Math.abs(room.w * room.d - 4.15 * 3.13) < 0.2, `${room.w} × ${room.d}`);
});

/** Пол RoomPlan: многоугольник в своей плоскости, лежащей на уровне y. */
const floorOf = (points, level = -1.2) => ({ transform: [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, level, 0, 1], dimensions: [1, 1, 0], polygonCorners: points.map(([x, z]) => [x, z, 0]), category: { floor: {} } });

test("настоящий обход: стена к соседней комнате не снята — её место берётся из контура пола", () => {
  const scan = room(0, 0, 5, 3, 0);
  scan.walls.pop();
  scan.floors = [floorOf([[0, 0], [5, 0], [5, 3], [0, 3]])];
  // Проём во всю стену, косой угол и предметы, которым RoomPlan даёт общее имя «хранение».
  scan.doors = [surface(0, 1.5, Math.PI / 2, 2.95, 2.1, -1.2 + 1.05, "door")];
  scan.objects = [surface(1, 0.3, 0, 0.8, 0.7, 0.55, "storage", 0.35), surface(2, 0.3, 0, 0.8, 0.9, -0.75, "storage", 0.6), surface(3, 0.3, 0, 0.6, 0.9, -0.75, "sink", 0.5), surface(4, 0.3, 0, 0.6, 0.9, -0.75, "stove", 0.6)];
  const { project, report } = projectFromScan(blank(), parseScan(JSON.stringify(scan), "a.json"));
  assert.deepEqual([report.rooms, report.openSides, report.lostOpenings, report.openings], [1, 1, 0, 1]);
  assert.ok(Math.abs(report.area - 15) < 0.01, String(report.area));
  assert.deepEqual(project.objects.map((o) => o.type), ["wallcabinet", "base_doors", "sink", "stove"]);
  assert.ok(project.objects.every((o) => o.rotation >= 0 && o.rotation < 360));
});

test("стена, не дошедшая до другой, остаётся перегородкой, а дверь в косой стене — на месте", () => {
  const scan = room(0, 0, 5, 4, 0.3);
  const at = (x, z) => [x * Math.cos(0.3) - z * Math.sin(0.3), x * Math.sin(0.3) + z * Math.cos(0.3)];
  const wall = ([x1, z1], [x2, z2], ...rest) => surface((x1 + x2) / 2, (z1 + z2) / 2, Math.atan2(z2 - z1, x2 - x1), Math.hypot(x2 - x1, z2 - z1), ...rest);
  // Угол комнаты срезан, посередине стоит короткая перегородка.
  const outline = [[0, 0], [4, 0], [5, 1], [5, 4], [0, 4]].map(([x, z]) => at(x, z));
  scan.walls = outline.map((p, i) => wall(p, outline[(i + 1) % outline.length], 2.6, 0.1, "wall"));
  scan.walls.push(wall(at(2, 1.5), at(2, 3), 2.6, 0.1, "wall"));
  scan.doors = [wall(at(4.2, 0.2), at(4.8, 0.8), 2, -0.2, "door")];
  const { project, report } = projectFromScan(blank(), parseScan(JSON.stringify(scan), "a.json"));
  assert.deepEqual([report.rooms, report.walls, report.openings, report.lostOpenings], [1, 1, 1, 0]);
  assert.equal(project.openings[0].axis, "s");
  assert.equal(project.walls[0].axis, "v");
});

test("каждому виду предмета RoomPlan соответствует предмет каталога", () => {
  for (const kind of ["storage", "refrigerator", "stove", "oven", "bed", "sink", "washerDryer", "toilet", "bathtub", "dishwasher", "table", "sofa", "chair", "television", "fireplace", "stairs"]) {
    const scan = room(0, 0, 4, 4, 0, { objects: [[2, 2, 0, 0.6, 0.9, -0.75, kind, 0.6]] });
    assert.equal(projectFromScan(blank(), parseScan(JSON.stringify(scan), "a.json")).project.objects.length, 1, kind);
  }
});
