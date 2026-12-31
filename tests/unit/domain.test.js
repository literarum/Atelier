/** Доменная логика: обмер, стены, перепланировка, сметы, кухня, удобство, слияние, ссылка, чертежи. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG, CATALOG_MAP, CUSTOM_ITEM } from "../../src/data/catalog.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { kindOf, optionsOf } from "../../src/data/options.js";
import { TEMPLATES } from "../../src/data/templates.js";
import { alignObjects, distributeObjects, pasteObjects, rotateObjects } from "../../src/services/arrange.js";
import { diagnose } from "../../src/services/diagnostics.js";
import { svgSheet } from "../../src/components/plan/print-sheet.js";
import { dxfFile, planDrawing } from "../../src/services/drawing.js";
import { applyOpeningStyle, createPolygonRoom, createWall, mergeRooms, newObject, placeFromCatalog, removeItem, setKitchenModules, setWallProp, splitZone } from "../../src/services/editing.js";
import { checkComfort, checkPassages, useZones } from "../../src/services/ergonomics.js";
import { estimate } from "../../src/services/estimate.js";
import { mergeProjects } from "../../src/services/merge.js";
import { doorSweeps, openingCandidate, withId } from "../../src/services/openings.js";
import { imagePdf } from "../../src/services/pdf.js";
import { renovationReport } from "../../src/services/renovation.js";
import { insertVertex, moveVertex, moveWall } from "../../src/services/reshape.js";
import { packText, projectLink, readSharedProject, unpackText } from "../../src/services/share.js";
import { clearances, snapBox } from "../../src/services/snapping.js";
import { applySurvey, clearOutline, clearSize, contourByDiagonals, contourByTurns, surveyConflicts } from "../../src/services/survey.js";
import { sunPosition } from "../../src/services/sun.js";
import { calibrateUnderlay, underlayCorners } from "../../src/services/underlay.js";
import { newPoint, pointCandidate, pointSchedule } from "../../src/services/utilities.js";
import { parseProject, projectValid } from "../../src/services/validation.js";
import { outdated } from "../../src/services/versions.js";
import { activeWalls, allWalls, clearFloor } from "../../src/services/walls.js";
import { roomArea } from "../../src/services/zones.js";

const near = (actual, expected, tolerance = 0.002) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
const flat = () => parseProject(JSON.stringify(INITIAL));
const byName = (data, name) => data.rooms.find((r) => r.name === name);
const wallBetween = (data, axis, coord) => allWalls(data).find((w) => w.axis === axis && Math.abs(w.coord - coord) < 0.001);
/** Две комнаты 4 × 3 м бок о бок: достаточно, чтобы посчитать всё вручную. */
const pair = () => parseProject(JSON.stringify({
  ...INITIAL, meta: {}, objects: [], annotations: [],
  rooms: [{ id: "a", name: "А", x: 0, y: 0, w: 4, d: 3, color: "#ffffff" }, { id: "b", name: "Б", x: 4, y: 0, w: 4, d: 3, color: "#ffffff" }],
  openings: [{ id: "d", kind: "door", axis: "v", coord: 4, at: 1.5, width: 0.9, leafWidth: 0.8, hinge: "start", height: 2, sill: 0, flip: false }],
}));

test("заготовки проходят проверку и не содержат замечаний", () => {
  for (const template of TEMPLATES) {
    const data = parseProject(JSON.stringify(template.create(newObject)));
    const expected = data.rooms.length ? 0 : 1;
    assert.equal(diagnose(data).length, expected, `${template.name}: ${JSON.stringify(diagnose(data))}`);
    if (expected) continue;
    assert.deepEqual(checkPassages(data), [], template.name);
    const area = data.rooms.filter((r) => r.kind !== "balcony").reduce((total, r) => total + r.w * r.d, 0);
    near(area, Number(template.note.match(/\d+/)[0]), 1.5);
  }
});

test("каждый предмет каталога проходит проверку формата и находит место", () => {
  const data = parseProject(JSON.stringify(TEMPLATES.find((t) => t.id === "two").create()));
  data.rooms.forEach((r) => Object.assign(r, { x: r.x * 2, y: r.y * 2, w: r.w * 2, d: r.d * 2 }));
  data.openings = [];
  for (const item of [...CATALOG, CUSTOM_ITEM]) {
    const placed = placeFromCatalog(data, item.type === "custom" ? item : item.type);
    assert.ok(placed, item.type);
    projectValid({ ...data, objects: [placed.object] });
  }
});

test("обход: прямоугольник, буква «Г», невязка и ошибки", () => {
  const right = (...lengths) => lengths.map((length) => ({ length, turn: "right" }));
  assert.deepEqual(contourByTurns(right(3, 2, 3, 2)).points, [[0, 0], [3, 0], [3, 2], [0, 2]]);
  const corner = contourByTurns([...right(4, 1.5), ...right(2).map((s) => ({ ...s, turn: "left" })), ...right(1.5, 2, 3)]);
  assert.equal(corner.points.length, 6);
  const loose = contourByTurns(right(3.02, 2, 3, 2));
  near(loose.gap, 0.02, 1e-9);
  near(loose.points[1][0], 3.01, 1e-4);
  assert.throws(() => contourByTurns(right(3, 2, 3)), /четырёх/);
  assert.throws(() => contourByTurns(right(3, 2, 5, 2)), /не сходится/);
  assert.throws(() => contourByTurns(right(3, 2, 3, 2, 1)), /Повороты/);
});

test("диагонали восстанавливают косоугольную комнату", () => {
  const points = [[0, 0], [4, 0.3], [4.2, 3], [0.2, 3.3]];
  const distance = (i, j) => Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
  const result = contourByDiagonals([distance(0, 1), distance(1, 2), distance(2, 3), distance(3, 0)], [distance(0, 2)]).points;
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]]) {
    near(Math.hypot(result[i][0] - result[j][0], result[i][1] - result[j][1]), distance(i, j), 1e-9);
  }
  assert.throws(() => contourByDiagonals([1, 1, 1, 1], [5]), /треугольник/);
});

test("обмер ставит чистые размеры, соседи остаются примкнутыми", () => {
  const data = flat();
  const bedroom = byName(data, "Спальня");
  const next = applySurvey(data, bedroom.id, contourByTurns([3.1, 3.3, 3.1, 3.3].map((length) => ({ length, turn: "right" }))));
  const size = clearSize(byName(next, "Спальня"), next);
  near(size.w, 3.1);
  near(size.d, 3.3);
  near(byName(next, "Гостиная").x, byName(next, "Спальня").w, 1e-6);
  assert.deepEqual(surveyConflicts(next), []);
  projectValid(next);
  const conflict = applySurvey(next, byName(next, "Кладовая").id, contourByTurns([2.5, 1.3, 2.5, 1.3].map((length) => ({ length, turn: "right" }))));
  assert.ok(surveyConflicts(conflict).some((c) => c.room.name === "Спальня"), "общая стена разошлась с прежним обмером");
});

test("обмер произвольной формы: площадь в чистоте совпадает с измеренной", () => {
  const data = pair();
  data.rooms = data.rooms.slice(0, 1);
  data.openings = [];
  const contour = contourByDiagonals([4, 3, 4.2, 3.1], [5.05]);
  const next = applySurvey(data, "a", contour);
  const shoelace = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
  near(shoelace(clearOutline(next.rooms[0], next)), shoelace(contour.points), 0.01);
  near(clearFloor(next), shoelace(contour.points), 0.03);
});

test("стена двигается вместе с соседями и проёмами, пределы соблюдаются", () => {
  const data = pair();
  const next = moveWall(data, wallBetween(data, "v", 4), -0.5);
  assert.deepEqual([next.rooms[0].w, next.rooms[1].x, next.rooms[1].w], [4.5, 4.5, 3.5]);
  assert.equal(next.openings[0].coord, 4.5);
  assert.throws(() => moveWall(data, wallBetween(data, "v", 4), -3.9), /узким/);
  assert.equal(data.rooms[0].w, 4, "исходный проект не меняется");
});

test("произвольная форма: вершина добавляется и двигается, дверь едет со стеной", () => {
  const data = pair();
  insertVertex(data.rooms[1], 1, [8, 1.5]);
  const next = moveVertex(data, "b", 2, [9, 1.5]);
  near(roomArea(next.rooms[1]), 12 + 1.5);
  assert.ok(allWalls(next).some((w) => w.axis === "s"));
  const slanted = allWalls(next).find((w) => w.axis === "s");
  const { opening } = openingCandidate("window", 8.5, 0.75, next, undefined, "single");
  assert.equal(opening.axis, "s");
  near(opening.angle, slanted.angle, 0.01);
  next.openings.push(withId(opening));
  const moved = moveVertex(next, "b", 2, [9.5, 1.5]);
  assert.notEqual(moved.openings.at(-1).angle, opening.angle);
  projectValid(moved);
  assert.throws(() => createPolygonRoom([[0, 0], [1, 1], [1, 0], [0, 1]]) && projectValid({ ...data, rooms: [createPolygonRoom([[0, 0], [1, 1], [1, 0], [0, 1]])] }), /пересекает/);
});

test("свойства стены живут отдельно, перепланировка считает объёмы", () => {
  const data = pair();
  setWallProp(data, wallBetween(data, "v", 4), "status", "demolish");
  data.walls.push(createWall([5, 0], [5, 3], { status: "new" }));
  projectValid(data);
  const report = renovationReport(data);
  assert.equal(report.demolish.length, 1);
  near(report.demolish[0].area, 3 * 2.5 - 0.9 * 2);
  near(report.demolish[0].volume, report.demolish[0].area * 0.14);
  near(report.build[0].area, 7.5);
  assert.ok(report.warnings.some((w) => /не указано/.test(w)));
  const phase = (name) => activeWalls({ ...data, settings: { ...data.settings, phase: name } });
  assert.ok(phase("before").some((w) => w.coord === 4 && w.axis === "v") && !phase("before").some((w) => w.free));
  assert.ok(!phase("after").some((w) => w.coord === 4 && w.axis === "v") && phase("after").some((w) => w.free));
  setWallProp(data, wallBetween(data, "v", 4), "status", "existing");
  assert.equal(data.walls.length, 1, "пустая запись не остаётся");
  setWallProp(data, wallBetween(data, "v", 4), "bearing", "yes");
  setWallProp(data, wallBetween(data, "v", 4), "status", "demolish");
  assert.match(renovationReport(data).warnings[0], /несущей/);
});

test("объединение убирает стену и дверь в ней, разделение возвращает стену", () => {
  const data = pair();
  mergeRooms(data, data.rooms[0], data.rooms[1]);
  assert.ok(!wallBetween(data, "v", 4));
  assert.equal(data.openings.length, 0);
  projectValid(data);
  splitZone(data, data.rooms[0]);
  assert.ok(wallBetween(data, "v", 4));
});

test("расчёт материалов совпадает с ручным", () => {
  const data = pair();
  data.rooms[0].floor = "laminate";
  data.rooms[0].finish = { type: "wallpaper", color: "#ffffff" };
  const { rooms, totals } = estimate(data);
  const outer = (0.14 * 1.45) / 2;
  const [w, d] = [4 - outer - 0.07, 3 - 2 * outer];
  near(rooms[0].floorArea, w * d + 0.07 * 0.9, 0.01);
  near(rooms[0].perimeter, 2 * (w + d), 0.01);
  near(rooms[0].plinth, 2 * (w + d) - 0.9, 0.01);
  near(rooms[0].wallArea, 2 * (w + d) * 2.5 - 1.8, 0.02);
  const laminate = totals.find((t) => t.name === "Ламинат, пол");
  near(laminate.gross, laminate.net * 1.07, 1e-9);
  assert.match(totals.find((t) => /Обои/.test(t.name)).pieces, /^4 рул/);
});

test("кухня: ширина равна сумме модулей, левый край на месте", () => {
  const o = newObject("kitchenrun", 5, 1);
  const left = o.x - o.w / 2;
  setKitchenModules(o, [...o.modules, { kind: "tall", w: 0.6 }]);
  near(o.w, 3);
  near(o.x - o.w / 2, left);
  assert.throws(() => setKitchenModules(o, []), /хотя бы один/);
});

test("удобство: тесный унитаз, кровать в углу, перекрытый проход", () => {
  const data = flat();
  assert.ok(!checkComfort(data).some((f) => /прохода шириной/.test(f.text)), JSON.stringify(checkComfort(data)));
  const room = pair();
  room.objects = [{ ...newObject("toilet", 0.45, 0.6) }, { ...newObject("sink", 0.45, 1.3) }];
  assert.ok(checkComfort(room).some((f) => /Унитаз: перед предметом/.test(f.text)));
  room.objects = [{ ...newObject("wardrobe", 3.5, 1.5), rotation: 90, w: 2.6 }];
  assert.ok(checkPassages({ ...room, openings: [...room.openings, { ...room.openings[0], id: "e", coord: 8, width: 1 }] }).some((f) => /«А»/.test(f.text)));
  assert.equal(useZones(newObject("bed")).length, 2);
});

test("виды проёмов: раздвижная дверь без сектора, у двустворчатой два", () => {
  const data = pair();
  const [door] = data.openings;
  applyOpeningStyle(data, door, "double", { width: 1.31, leafWidth: 1.2 });
  assert.equal(doorSweeps(door).length, 2);
  applyOpeningStyle(data, door, "sliding", { width: 0.91, leafWidth: 0.8 });
  assert.equal(doorSweeps(door).length, 0);
  projectValid(data);
});

test("группа: выравнивание, промежутки, поворот, вставка", () => {
  const objects = [0, 1, 3].map((x) => ({ ...newObject("chair", x, x / 2) }));
  alignObjects(objects, "top");
  assert.equal(new Set(objects.map((o) => o.y)).size, 1);
  distributeObjects(objects, "x");
  near(objects[1].x, 1.5);
  rotateObjects(objects, 90);
  near(objects[0].x, objects[2].x);
  const data = pair();
  const pasted = pasteObjects(data, [newObject("chair", 1, 1), newObject("chair", 2, 1)]);
  near(pasted[1].x - pasted[0].x, 1);
});

test("привязка ставит предмет вплотную к стене, расстояния честные", () => {
  const data = pair();
  const outer = (0.14 * 1.45) / 2;
  const box = { x: outer + 0.05, y: 1, w: 1, d: 1 };
  near(box.x + snapBox(box, data, new Set(), 0.1).dx, outer);
  const right = clearances(box, data, new Set()).find((d) => d.x2 > d.x1);
  near(right.distance, 4 - 0.07 - box.x - 1);
});

test("точки сетей: розетка на грани стены, ведомость знает помещение", () => {
  const data = pair();
  const { point } = pointCandidate("socket", 0.3, 1.5, data);
  near(point.x, (0.14 * 1.45) / 2);
  data.points.push(newPoint(point));
  assert.equal(pointSchedule(data).rows[0].room, "А");
  assert.ok(pointCandidate("socket", 2, 1.5, data).error);
  assert.ok(pointCandidate("socket", -0.3, 1.5, data).error);
  projectValid(data);
  removeItem(data, { kind: "point", id: data.points[0].id });
  assert.equal(data.points.length, 0);
});

test("слияние объединяет разные правки и считает конфликты", () => {
  const base = pair();
  const mine = structuredClone(base);
  const theirs = structuredClone(base);
  mine.rooms[0].name = "Моя";
  theirs.rooms[1].name = "Чужая";
  theirs.objects.push(newObject("chair", 1, 1));
  const merged = mergeProjects(base, mine, theirs);
  assert.deepEqual(merged.project.rooms.map((r) => r.name), ["Моя", "Чужая"]);
  assert.equal(merged.project.objects.length, 1);
  assert.equal(merged.conflicts, 0);
  theirs.rooms[0].name = "Спор";
  assert.equal(mergeProjects(base, mine, theirs).conflicts, 1);
  theirs.objects = [];
  mine.objects = [];
  mine.openings = [];
  assert.equal(mergeProjects(base, mine, theirs).project.openings.length, 0, "удаление переносится");
});

test("ссылка: проект возвращается целиком, адрес в неё не попадает", async () => {
  const data = flat();
  data.meta.address = "Секретная, 1";
  data.meta.title = "Моя квартира";
  const link = await projectLink(data, "https://example.org/Atelier/#старое");
  assert.match(link, /^https:\/\/example\.org\/Atelier\/#p=[\w-]+$/);
  const shared = await readSharedProject(new URL(link).hash);
  assert.deepEqual(shared.rooms, data.rooms);
  assert.equal(shared.meta.title, "Моя квартира");
  assert.equal(shared.meta.address, undefined);
  assert.ok(!JSON.stringify(shared).includes("Секретная"));
  assert.notEqual(shared.meta.id, data.meta.id);
  await assert.rejects(unpackText(await packText("0".repeat(5 * 1024 * 1024))), /большой/);
});

test("SVG и DXF содержат все стены, проёмы и экранируют текст", () => {
  const data = flat();
  data.rooms[0].name = "<script>";
  const drawing = planDrawing(data);
  assert.ok(drawing.length > 60 && drawing.every((i) => i.layer && (i.points ?? [[i.x, i.y]]).flat().every(Number.isFinite)));
  const svg = svgSheet(data, { page: "plan", sheet: [420, 297], scale: 50, number: 1, count: 1 }, (text) => text.length * 32);
  assert.ok(!svg.includes("<script>") && svg.includes("&lt;script&gt;"));
  assert.ok(!/NaN|undefined|Infinity/.test(svg) && svg.startsWith("<?xml") && svg.includes('width="420mm"'));
  assert.equal(svg.match(/<g /g).length, svg.match(/<\/g>/g).length);
  const dxf = dxfFile(data).split("\r\n");
  assert.equal(dxf.at(-2), "EOF");
  assert.equal((dxf.length - 1) % 2, 0, "группы DXF идут парами");
  assert.ok(dxf.every((line) => /^[\x20-\x7e]*$/.test(line)), "R12 допускает только ASCII");
});

test("PDF: размер листа, таблица ссылок и кириллица в названии", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const text = Buffer.from(imagePdf([{ jpeg, pixels: [1, 1], sheet: [297, 210] }], "План")).toString("latin1");
  assert.match(text, /MediaBox \[0 0 841\.890 595\.276\]/);
  assert.match(text, /\/Title <FEFF041F043B0430043D>/);
  const start = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.equal(text.slice(start, start + 4), "xref");
  for (const [i, line] of text.slice(start).split("\n").slice(3, 9).entries()) assert.ok(text.slice(Number(line.slice(0, 10))).startsWith(`${i + 1} 0 obj`));
});

test("подложка: масштаб по двум точкам и выравнивание", () => {
  const underlay = { image: "i", name: "n", width: 1000, height: 500, x: 0, y: 0, scale: 0.01, rotation: 0, opacity: 0.5 };
  const scaled = calibrateUnderlay(underlay, [2, 1], [4, 1], 3);
  near(scaled.scale, 0.015, 1e-9);
  near(scaled.x, -1);
  near(scaled.y, -0.5);
  const turned = calibrateUnderlay(underlay, [0, 0], [1, 0.1], Math.hypot(1, 0.1), "h");
  const [, right] = underlayCorners(turned);
  near(Math.atan2(right[1], right[0]), -Math.atan2(0.1, 1), 1e-4);
  assert.throws(() => calibrateUnderlay(underlay, [0, 0], [0, 0], 1), /близко/);
});

test("солнце: в полдень на юге, летом выше, утром на востоке", () => {
  const noon = sunPosition({ latitude: 54, month: 6, hour: 12 });
  near(noon.altitude, 90 - 54 + 23.44, 0.5);
  near(noon.azimuth, 180, 0.01);
  near(sunPosition({ latitude: 54, month: 12, hour: 12 }).altitude, 90 - 54 - 23.44, 0.5);
  const morning = sunPosition({ latitude: 54, month: 3, hour: 7 });
  assert.ok(morning.azimuth > 90 && morning.azimuth < 120);
  assert.ok(morning.direction[0] > 0, "восток справа, когда север сверху");
});

test("версии: последние двадцать и по одной за день", () => {
  const hour = 3600e3;
  const now = 100 * 24 * hour;
  const times = Array.from({ length: 24 * 40 }, (_, i) => now - i * hour);
  const kept = times.filter((t) => !outdated(times, now).includes(t));
  assert.ok(kept.length >= 45 && kept.length <= 52, `${kept.length}`);
  assert.deepEqual(outdated(times.slice(0, 20), now), []);
});

test("вывод канализации встаёт на высоту прибора рядом, а техника проверяется на зазоры", () => {
  const data = structuredClone(INITIAL);
  const room = data.rooms.find((r) => r.kind !== "balcony" && r.w > 1.5 && r.d > 1.5);
  data.objects = [];
  data.openings = [];
  const top = room.y + data.settings.wallThickness / 2;
  const put = (type, more) => data.objects.push({ ...newObject(type), x: room.x + 1, y: top + 0.25, rotation: 0, ...more });
  const drain = () => pointCandidate("drain", room.x + 1, room.y + 0.1, data).point.height;
  const usual = drain();
  put("basin_wall", {});
  assert.equal(drain(), 0.5);
  data.objects = [];
  put("washer", {});
  assert.equal(drain(), 0.6);
  data.objects = [];
  assert.equal(drain(), usual);
  const air = () => checkComfort(data).filter((f) => /до потолка|бак не обслужить/.test(f.text)).length;
  put("aircon", { z: data.settings.wallHeight - 0.45 });
  assert.equal(air(), 0);
  data.objects[0].z = data.settings.wallHeight - 0.32;
  assert.equal(air(), 1);
  data.objects = [];
  put("boiler", { z: 1.2 });
  assert.equal(air(), 0);
  put("washer", {});
  assert.equal(air(), 1);
  // Кондиционер: над проёмом, вплотную к проёму, у боковой стены, на свободном месте.
  data.rooms = [{ ...room, id: "one", x: 0, y: 0, w: 5, d: 4 }];
  data.objects = [];
  data.openings = [{ id: "w1", kind: "window", axis: "h", coord: 0, at: 1.5, width: 1, height: 1.4, sill: 0.8 }];
  put("aircon", { y: data.settings.wallThickness / 2 + 0.1, z: 2 });
  const advice = (x) => {
    data.objects[0].x = x;
    return checkComfort(data).map((f) => f.text).filter((t) => /Кондиционер/.test(t)).join();
  };
  assert.match(advice(1.8), /над проёмом/);
  assert.match(advice(2.6), /до проёма меньше 30 см/);
  assert.match(advice(4.45), /сбоку меньше 12 см/);
  assert.equal(advice(3.4), "");
});

test("готовые варианты отличаются от основы и меняют только существующие настройки", () => {
  const seen = new Set(CATALOG.map((c) => c.type));
  assert.equal(seen.size, CATALOG.length);
  const made = CATALOG.filter((c) => c.from);
  assert.ok(made.length > 100);
  for (const c of made) {
    const base = CATALOG_MAP.get(c.from);
    assert.ok(base && !base.from, c.type);
    const print = (x) => JSON.stringify([x.w, x.d, x.h, x.material, x.model, x.mats]);
    assert.notEqual(print(c), print(base), c.type);
    const known = new Map(optionsOf(c.model[0], kindOf(c.model[1])).map(([key, , values]) => [key, values]));
    for (const [key, value] of Object.entries(c.model[1])) {
      if (base.model[1][key] === value) continue;
      const values = known.get(key);
      assert.ok(known.has(key) && (!Array.isArray(values) || values.some(([v]) => v === value)), `${c.type}: ${key}=${value}`);
    }
  }
});
