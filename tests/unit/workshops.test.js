/** Мастерские, материалы и плитка: расчёты сверены с ручными, правки обратимы, каталог полон. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CABINET_PRESETS } from "../../src/data/cabinet-options.js";
import { CATALOG } from "../../src/data/catalog.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { SURFACES, SURFACE_MAP } from "../../src/data/surfaces.js";
import { SHEETS } from "../../src/data/thumbs.js";
import { CUT_KINDS, WORKTOP_SHAPES, newCut } from "../../src/data/worktop-options.js";
import { AUTO_KINDS, autoCabinet } from "../../src/services/cabinet-auto.js";
import { cabinetParts, cabinetValid, cabinetWarnings, cutList, hingeCount } from "../../src/services/cabinet.js";
import { newObject } from "../../src/services/editing.js";
import { layValid } from "../../src/services/finish.js";
import { freeWorktop, materialAt, setCabinet, setMaterial, setParam, setWorktop } from "../../src/services/finishing.js";
import { furnish } from "../../src/services/furnish.js";
import { objectsOverlap } from "../../src/services/occupancy.js";
import { matcher } from "../../src/services/search.js";
import { objectSlots } from "../../src/services/slots.js";
import { centredShift, countTiles, tilesOver } from "../../src/services/tiles.js";
import { itemValid, parseProject, projectValid } from "../../src/services/validation.js";
import { cabinetCsv, worktopCsv, worktopDxf, worktopSvg } from "../../src/services/workshop-files.js";
import {
  contour, cutRing, dropPoint, freeSpot, mirrored, onPlan, presetWorktop, rectWorktop, scaled, setSideLength, splitSide, worktopBox, worktopOf, worktopReport, worktopValid, worktopWarnings,
} from "../../src/services/worktop.js";
import { pointInside } from "../../src/services/polygon.js";
import { Shelf } from "../../src/state/shelf.js";

const near = (actual, expected, tolerance = 0.002) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
const flat = () => parseProject(JSON.stringify(INITIAL));
const BOARD = "topwood.oak";
const rectangle = (w, d) => [[[0, 0], [w, 0], [w, d], [0, d]]];

test("столешница: каждая готовая форма и каждый вырез проходят проверку", () => {
  for (const { name, spec } of WORKTOP_SHAPES) assert.ok(worktopValid(spec), name);
  const base = rectWorktop(3, 0.9);
  for (const { id, name } of CUT_KINDS) {
    const cut = newCut(id, 0, 0);
    if (id === "free") cut.points = [[-0.1, -0.1], [0.1, -0.1], [0, 0.1]];
    const spec = { ...base, cuts: [cut] };
    assert.ok(worktopValid(spec), name);
    assert.ok(cutRing(cut).length >= 3, name);
  }
});

test("столешница: площадь, периметр и вес совпадают с ручным счётом", () => {
  const spec = { ...rectWorktop(2, 0.6), t: 0.04, points: rectWorktop(2, 0.6).points.map((q) => ({ ...q, r: 0 })) };
  const plain = worktopReport(spec, BOARD);
  near(plain.area, 1.2, 1e-9);
  near(plain.perimeter, 5.2, 1e-9);
  near(plain.lengths.wall, 2, 1e-9);
  near(plain.lengths.open, 3.2, 1e-9);
  near(plain.weight, 1.2 * 0.04 * plain.sheet.density, 1e-6);
  const holed = worktopReport({ ...spec, cuts: [{ ...newCut("rect", 0, 0), w: 0.5, d: 0.4, r: 0 }] }, BOARD);
  near(holed.area, 1, 1e-6);
  near(holed.holesLength, 1.8, 1e-6);
});

test("столешница: круг и скругления близки к точным формулам", () => {
  const round = worktopReport(presetWorktop("round"), BOARD);
  near(round.area, Math.PI * 0.25, 0.004);
  near(round.perimeter, Math.PI, 0.01);
  const r = 0.2;
  const soft = { ...rectWorktop(1, 1), points: rectWorktop(1, 1).points.map((q) => ({ ...q, r })) };
  near(worktopReport(soft, BOARD).area, 1 - (4 - Math.PI) * r * r, 0.001);
});

test("столешница: правки контура точны и обратимы", () => {
  const spec = presetWorktop("cornerRight");
  const area = worktopReport(spec, BOARD).area;
  const split = splitSide(spec, 0);
  assert.equal(split.points.length, spec.points.length + 1);
  near(worktopReport(split, BOARD).area, area, 1e-6);
  near(worktopReport(dropPoint(split, 1), BOARD).area, area, 1e-6);
  const flip = mirrored(spec);
  assert.ok(worktopValid(flip));
  near(worktopReport(flip, BOARD).area, area, 1e-6);
  near(worktopReport(mirrored(flip), BOARD).lengths.wall, worktopReport(spec, BOARD).lengths.wall, 1e-6);
  const longer = setSideLength(rectWorktop(2, 0.6), 0, 2.5);
  near(worktopBox(longer).w, 2.5);
  near(worktopBox(longer).d, 0.6);
  const big = scaled(spec, 3, 2);
  near(worktopBox(big).w, 3);
  near(worktopBox(big).d, 2);
});

test("столешница: растянутый предмет тянет контур, вырезы сохраняют размер", () => {
  const o = newObject("top_straight", 2, 2);
  setWorktop(o, { ...rectWorktop(2, 0.6), cuts: [newCut("sink", 0.5, 0)] });
  near(o.w, 2);
  o.w = 3;
  const now = worktopOf(o);
  near(worktopBox(now).w, 3);
  near(now.cuts[0].x, 0.75);
  assert.equal(now.cuts[0].w, newCut("sink", 0, 0).w);
});

test("столешница: сдвинутый контур остаётся на своём месте плана", () => {
  const o = { ...newObject("top_straight", 3, 2), rotation: 90 };
  const spec = rectWorktop(2, 0.6);
  setWorktop(o, spec);
  const before = onPlan(o, [spec.points[0].x, spec.points[0].y]);
  const longer = setSideLength(worktopOf(o), 0, 2.6);
  setWorktop(o, longer);
  const kept = worktopOf(o).points.map((q) => onPlan(o, [q.x, q.y]));
  assert.ok(kept.some(([x, y]) => Math.hypot(x - before[0], y - before[1]) < 0.002));
});

test("столешница: предупреждения о краю, пересечении, остром угле и длине листа", () => {
  const cuts = (...list) => ({ ...rectWorktop(2, 0.6), cuts: list });
  const has = (spec, pattern, material = "marbleslab.carrara") => assert.ok(worktopWarnings(spec, material).some((n) => pattern.test(n)), `${pattern}: ${worktopWarnings(spec, material)}`);
  has(cuts(newCut("sink", 0.95, 0)), /выходит за край/);
  has(cuts(newCut("sink", 0, 0), newCut("hob", 0.2, 0)), /пересекаются/);
  has(cuts({ ...newCut("rect", 0, 0), r: 0.002 }), /Внутренний угол выреза/);
  has(rectWorktop(4.2, 0.6), /понадобится стык/);
  assert.deepEqual(worktopWarnings(rectWorktop(2, 0.6), "marbleslab.carrara"), []);
});

test("столешница: новый вырез находит место внутри буквы «Г»", () => {
  const spec = presetWorktop("cornerRight");
  const cut = newCut("sink", 0, 0);
  const [x, y] = freeSpot(spec, cut, [0, 0.5]);
  const { ring } = contour(spec.points);
  assert.ok(cutRing({ ...cut, x, y }).every(([a, b]) => pointInside(ring, a, b)));
});

test("столешница: испорченные данные отклоняются", () => {
  const good = rectWorktop(2, 0.6);
  const bad = [
    null, {}, { ...good, t: 1 }, { ...good, edge: "x" }, { ...good, points: good.points.slice(0, 1) }, { ...good, cuts: [{ ...newCut("sink", 0, 0), kind: "bomb" }] },
    { ...good, points: good.points.map((q) => ({ ...q, x: Number.NaN })) }, { ...good, points: [good.points[0], good.points[2], good.points[1], good.points[3]] }, { ...good, fit: [0, 1] },
  ];
  bad.forEach((spec, i) => assert.ok(!worktopValid(spec), `вариант ${i}`));
});

test("столешницы буквой «Г» не занимают пустой угол", () => {
  const o = newObject("top_right", 0, 0);
  const chair = newObject("chair", -0.6, 0.4);
  assert.ok(!objectsOverlap(o, { ...chair, z: 0.862 }));
  assert.ok(objectsOverlap(o, { ...chair, x: 0.9, z: 0.862 }));
});

test("шкаф: все заготовки и автоматические виды собираются без ошибок", () => {
  for (const preset of CABINET_PRESETS) {
    assert.ok(cabinetValid(preset.build), preset.name);
    assert.ok(cutList(preset.build, preset).rows.length > 3, preset.name);
  }
  for (const auto of AUTO_KINDS) for (const [w, d, h] of [[0.4, 0.3, 0.4], [1.6, 0.6, 2.4], [3, 0.6, 2.6], [8, 0.6, 3.5]]) {
    const build = autoCabinet({ auto }, { w, d, h });
    assert.ok(cabinetValid(build), `${auto} ${w}`);
    for (const { name, size, at } of cabinetParts(build, { w, d, h }).panels) {
      assert.ok(size.every((v) => v > 0), `${auto} ${w}: ${name} ${size}`);
      if (at) assert.ok(Math.abs(at[0]) <= w / 2 + 0.05, `${auto} ${w}: ${name}`);
    }
  }
});

test("шкаф: деталировка сходится с ручным счётом", () => {
  const size = { w: 0.8, d: 0.6, h: 2 };
  const build = autoCabinet({ auto: "wardrobe" }, size);
  const list = cutList(build, size);
  const sides = list.rows.filter((r) => /Боковина/.test(r.name));
  assert.equal(sides.reduce((n, r) => n + r.count, 0), 2);
  assert.equal(list.parts, list.rows.reduce((n, r) => n + r.count, 0));
  near(list.area.chip, list.rows.filter((r) => r.material === "chip").reduce((s, r) => s + (r.length * r.width * r.count) / 1e6, 0), 1e-9);
  const rails = cutList({ ...build, rails: true }, size).rows;
  assert.equal(rails.find((r) => r.name === "Царга").count, 2);
  assert.ok(!rails.some((r) => r.name === "Крышка корпуса"));
  assert.deepEqual([0.7, 1.4, 1.9, 2.3].map(hingeCount), [2, 3, 4, 5]);
  assert.ok(cabinetWarnings(build, { ...size, d: 0.4 }).some((n) => /Глубина меньше 52/.test(n)));
});

test("файлы мастерских содержат контур, вырезы и детали", () => {
  const spec = presetWorktop("sinkhob");
  assert.match(worktopSvg(spec, "Кухня"), /^<svg|<\?xml/);
  const dxf = worktopDxf(spec);
  assert.match(dxf, /SECTION[\s\S]*ENTITIES[\s\S]*EOF/);
  assert.ok(!/NaN|undefined|Infinity/.test(dxf + worktopSvg(spec, "x") + worktopCsv(spec, BOARD, "x")));
  const size = { w: 1, d: 0.6, h: 2 };
  assert.match(cabinetCsv(autoCabinet({ auto: "wardrobe" }, size), size, "Шкаф"), /Боковина/);
});

test("плитка: целые и подрезанные считаются как вручную", () => {
  const s = { lay: "grid", tile: [0.6, 0.6], angle: 0, shift: [0, 0] };
  const exact = countTiles(s, rectangle(3, 2.4));
  assert.deepEqual([exact.whole, exact.cut], [20, 0]);
  const loose = countTiles(s, rectangle(3.3, 2.4));
  assert.deepEqual([loose.whole, loose.cut], [20, 4]);
  near(loose.narrow, 0.5, 1e-6);
  near(loose.area, 3.3 * 2.4, 1e-6);
  const hole = countTiles(s, rectangle(3, 2.4), [[[0, 0], [0.6, 0], [0.6, 0.6], [0, 0.6]]]);
  assert.equal(hole.whole, 19);
});

test("плитка: любая раскладка под любым углом покрывает пол без щелей и нахлёстов", () => {
  const floor = rectangle(2.7, 1.9);
  for (const lay of ["grid", "brick2", "brick3", "plank", "herring", "chevron", "basket", "hex"]) for (const angle of [0, 30, 45, 90]) {
    const result = countTiles({ lay, tile: lay === "hex" ? [0.2, 0.2309] : [0.6, 0.1], angle, shift: [0.07, 0.03] }, floor);
    near(result.area, 2.7 * 1.9, 0.02);
  }
  assert.equal(tilesOver({ lay: "penny", tile: [0.02, 0.02] }, floor), null);
  const [sx] = centredShift({ tile: [0.6, 0.6], lay: "grid" }, { w: 3.3, d: 2.4 });
  const first = countTiles({ lay: "grid", tile: [0.6, 0.6], shift: [sx, 0] }, rectangle(3.3, 2.4));
  assert.ok(first.narrow >= 0.499);
});

test("материал части меняется и возвращается к исходному", () => {
  const project = flat();
  project.objects.push(newObject("sofa_slim", 4, 2));
  const o = project.objects.at(-1);
  const pick = { kind: "object", id: o.id };
  const before = JSON.stringify(o);
  for (const { slot } of objectSlots(o, furnish(o))) {
    setMaterial(project, pick, "slot", slot, { id: "velvet.emerald", color: "#114433" });
    assert.equal(materialAt(project, pick, o, "slot", slot).id, "velvet.emerald");
    assert.ok(projectValid(project));
    setMaterial(project, pick, "slot", slot, null);
  }
  assert.equal(JSON.stringify(o), before);
  const [key] = Object.keys(furnish(o).model[1]);
  setParam(o, key, furnish(o).model[1][key]);
  assert.equal(o.params, undefined);
});

test("отделка комнаты применяется ко всей составной зоне", () => {
  const project = flat();
  const pick = { kind: "room", id: "r-kitchen" };
  const lay = { layout: "brick2", angle: 45, joint: 0.002 };
  assert.ok(layValid(lay));
  setMaterial(project, pick, "floor", "", { id: "beton60.warm", lay });
  setMaterial(project, pick, "ceiling", "", { id: "stretchmatt.white" });
  for (const id of ["r-kitchen", "r-kitchen-alcove"]) {
    const room = project.rooms.find((r) => r.id === id);
    assert.equal(room.floor, "beton60.warm");
    assert.equal(room.ceiling.type, "stretchmatt.white");
  }
  assert.ok(projectValid(project));
  assert.ok(!layValid({ layout: "nope" }));
});

test("шкаф и столешница из мастерских сохраняются в проекте и в «Моих предметах»", () => {
  const project = flat();
  const size = { w: 1.2, d: 0.45, h: 2.2 };
  const o = newObject("wardrobe", 1.5, 1);
  const back = o.y - o.d / 2;
  setCabinet(o, { build: autoCabinet({ auto: "wardrobe" }, size), size, mats: { front: "enamelmatt.sage" } });
  near(o.y - o.d / 2, back);
  project.objects.push(o);
  const { shift, ...top } = freeWorktop(presetWorktop("organic"));
  assert.equal(shift.length, 2);
  project.objects.push({ ...newObject("top_straight", 4, 2), ...top });
  const again = parseProject(JSON.stringify(project));
  assert.deepEqual(again.objects.at(-1).worktop, top.worktop);
  assert.deepEqual(again.objects.at(-2).build, o.build);
  assert.ok(!itemValid({ name: "<b>", w: -1 }));
});

test("поиск: окончания, «ё», обиходные слова", () => {
  const find = (q) => CATALOG.filter((i) => matcher(q)(`${i.name} ${i.group} ${i.sub}`)).length;
  for (const q of ["холодильники", "тв", "стиралка", "Кровать", "люстры", "кресло", "унитаз", "столешница", "ковёр", "ковер"]) assert.ok(find(q) > 0, q);
  assert.equal(find("ковёр"), find("ковер"));
  assert.equal(matcher("  "), null);
  assert.equal(find("бегемот"), 0);
});

test("избранное и недавнее: без повторов, с пределом, чужие записи отброшены", () => {
  let saved;
  const shelf = new Shelf({ favourites: ["a", 5, "x"], recent: "мусор" }, (id) => id !== "x", (v) => (saved = v));
  assert.deepEqual(shelf.favourites, ["a"]);
  for (let i = 0; i < 20; i++) shelf.touch(`t${i % 15}`);
  assert.equal(shelf.recent.length, 12);
  assert.equal(new Set(shelf.recent).size, 12);
  shelf.toggle("a");
  assert.deepEqual(saved.favourites, []);
});

test("у каждого предмета и материала есть картинка, у материала — описание", () => {
  const has = (kind) => new Set(Object.values(SHEETS).filter((s) => s.kind === kind).flatMap((s) => s.ids));
  const [items, surfaces] = [has("item"), has("surface")];
  assert.deepEqual(CATALOG.filter((i) => !items.has(i.type)).map((i) => i.type), []);
  assert.deepEqual(SURFACES.filter((s) => !surfaces.has(s.id)).map((s) => s.id), []);
  assert.equal(SURFACE_MAP.size, SURFACES.length);
  for (const s of SURFACES) assert.ok(s.name && s.group && s.use.length && /^#[0-9a-f]{6}$/i.test(s.color), s.id);
});
