/** Смета: количество, приоритет цен, упаковки, оплаты, единый расчёт и чужие данные. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { BUDGET_DEFAULTS, NORMS, SECTION_MAP, WORK_NAMES } from "../../src/data/budget-options.js";
import { CATALOG } from "../../src/data/catalog.js";
import { demoProject } from "../../src/data/demo-project.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { GUIDE, SOURCES, levels } from "../../src/data/prices.js";
import { COLLECTIONS } from "../../src/data/surfaces.js";
import { TEMPLATES } from "../../src/data/templates.js";
import { addExtra, budgetValid, changeExtra, removeExtra, renameArticle, setBudget, setLine, setRate, setStatus } from "../../src/services/budget-edit.js";
import { budgetCsv } from "../../src/services/budget-files.js";
import { compute, costOf, familyOf, guideOf, linesFor, purchases, quote } from "../../src/services/cost.js";
import { newObject } from "../../src/services/editing.js";
import { mergeProjects } from "../../src/services/merge.js";
import { groutRate, quantities } from "../../src/services/quantities.js";
import { shareable } from "../../src/services/share.js";
import { normalizeProject, projectValid } from "../../src/services/validation.js";

const demo = () => normalizeProject(demoProject(newObject));
/** Одна комната 4 × 3 м по осям без проёмов: всё считается на бумаге. */
const room = (fields = {}, rest = {}) => normalizeProject({
  ...structuredClone(INITIAL), rooms: [{ id: "r1", name: "Комната", x: 0, y: 0, w: 4, d: 3, color: "#ffffff", ...fields }], objects: [], openings: [], walls: [], points: [], annotations: [], ...rest,
});
const line = (cost, key) => cost.lines.find((l) => l.key === key || l.key.startsWith(key));
const near = (a, b, delta = 0.001) => assert.ok(Math.abs(a - b) <= delta, `${a} ≠ ${b}`);

test("справочник цен: источники существуют, числа растут, статьи знакомы расчёту", () => {
  const collections = new Set(COLLECTIONS.map((c) => c.id));
  const paths = new Set(CATALOG.map((c) => `${c.group}/${c.sub}`));
  for (const [key, entry] of Object.entries(GUIDE)) {
    const [low, mid, high] = levels(entry);
    assert.ok(low > 0 && low <= mid && mid <= high, key);
    for (const id of entry[1].split(" ")) assert.match(SOURCES[id][1], /^https?:\/\//, `${key}: ${id}`);
    const [kind, ...rest] = key.split(":");
    if (kind === "m" || kind === "t") assert.ok(collections.has(rest[0]), key);
    if (kind === "g" && rest[0].includes("/")) assert.ok(paths.has(rest[0]), key);
    if (kind === "w" && !/^(demolish|build)/.test(rest[0])) assert.ok(WORK_NAMES[key], key);
  }
});

test("комната 4 × 3 м: количества совпадают с расчётом на бумаге", () => {
  const data = room({ floor: "laminateboard.oak", plinth: "mid" });
  const { wallThickness: t, wallHeight: h } = data.settings;
  const cost = costOf(data);
  const floor = line(cost, "floor:r1:laminateboard");
  const walls = line(cost, "wall:r1:paintmatt");
  const plinth = line(cost, "plinth:r1");
  // Чистый размер комнаты восстанавливается из площади и периметра: они обязаны быть согласованы.
  const half = plinth.net / 2;
  const [a, b] = [half + Math.sqrt(half * half - 4 * floor.net), half - Math.sqrt(half * half - 4 * floor.net)].map((v) => v / 2);
  assert.ok(a < 4 && a > 3.4 && b < 3 && b > 2.4, `${a} × ${b}, стены ${t}`);
  near(4 - a, 3 - b);
  near(walls.net, plinth.net * h * NORMS.paintLayers[0] * NORMS.paintRate[0]);
  assert.equal(walls.unit, "л");
  near(line(cost, "ceiling:r1:paintmatt").net, floor.net * 2 * 0.12);
  near(line(cost, "floor:r1:laminateboard.oak:underlay").net, floor.net);
  near(line(cost, "floor:r1:w:laminate").qty, floor.net);
  assert.equal(line(cost, "floor:r1:w:laminate").waste, 0, "у работы нет запаса на подрезку");
  near(floor.qty, floor.net * (1 + floor.waste / 100));
});

test("затирка по формуле изготовителя, клей, рулоны и упаковки", () => {
  // Плитка 600 × 600 × 9 мм, шов 2 мм: (1200 / 360000) × 9 × 2 × 1,6 = 0,096 кг/м².
  near(groutRate({ tile: [0.6, 0.6], joint: 0.002 }, 9), 0.096, 1e-9);
  assert.equal(groutRate({ tile: null, joint: 0.002 }, 9), 0);
  const cost = costOf(room({ floor: "beton60.warm" }));
  const area = line(cost, "floor:r1:w:tilefloor").net;
  const glue = purchases(cost).find((p) => p.article === "c:glue");
  near(glue.net, area * 5);
  assert.equal(glue.packs, Math.ceil((area * 5) / 25));
  near(glue.buy, glue.packs * 25);
  assert.equal(glue.sum, Math.round(glue.buy * glue.price));
});

test("упаковки округляются по всей закупке, а не по каждой комнате", () => {
  const cost = costOf(demo());
  for (const p of purchases(cost).filter((q) => q.packs)) {
    assert.ok(p.packs * p.pack >= p.qty - 1e-6 && (p.packs - 1) * p.pack < p.qty, `${p.name}: ${p.packs} × ${p.pack} на ${p.qty}`);
    near(p.sum ?? 0, (p.price ?? 0) * p.packs * p.pack, p.group.length);
  }
});

test("единый итог: разделы, помещения, виды и закупка дают одну сумму", () => {
  for (const data of [demo(), ...TEMPLATES.map((t) => normalizeProject(t.create(newObject)))]) {
    for (const budget of [{}, { level: "high", works: false }, { off: ["finish"], reserve: 0 }]) {
      const cost = costOf({ ...data, budget });
      const total = (rows) => rows.reduce((s, r) => s + (r.sum ?? 0), 0);
      assert.equal(total(cost.sections), cost.sum);
      assert.equal(total(cost.rooms), cost.sum);
      assert.equal(cost.kinds.material + cost.kinds.goods + cost.kinds.work, cost.sum);
      assert.equal(total(purchases(cost)), cost.sum);
      assert.equal(cost.total, cost.sum + cost.reserve);
      assert.equal(new Set(cost.lines.map((l) => l.key)).size, cost.lines.length, "ключи строк не повторяются");
    }
  }
});

test("каждый предмет каталога попадает в смету, и у него понятный раздел", () => {
  const base = room();
  for (const { type } of CATALOG) {
    const object = { ...newObject(type, 2, 1.5), id: "o1" };
    const lines = quantities({ ...base, objects: [object] }).filter((l) => l.ref?.kind === "object");
    assert.ok(lines.length, type);
    for (const l of lines) {
      assert.ok(SECTION_MAP.has(l.section) && l.name && l.unit && l.qty > 0, `${type}: ${JSON.stringify(l)}`);
      assert.ok(!GUIDE[l.article] || guideOf(l), type);
    }
  }
});

test("приоритет цен: строка, позиция, коллекция, ориентир, ничего", () => {
  const project = room({ floor: "laminateboard.oak" });
  const floor = () => line(compute(project), "floor:r1:laminateboard.oak");
  assert.equal(floor().source, "guide");
  setRate(project, "m:laminateboard", { price: 700 });
  assert.deepEqual([floor().price, floor().source], [700, "family"]);
  setRate(project, "m:laminateboard.oak", { price: 900 });
  assert.deepEqual([floor().price, floor().source], [900, "article"]);
  setLine(project, floor(), { price: 1000 });
  assert.deepEqual([floor().price, floor().source], [1000, "line"]);
  setLine(project, floor(), { price: undefined, total: 12345 });
  assert.equal(floor().sum, 12345);
  setLine(project, floor(), { total: undefined });
  setRate(project, "m:laminateboard.oak", { price: undefined });
  setRate(project, "m:laminateboard", { price: undefined });
  setBudget(project, { guide: false });
  assert.deepEqual([floor().price, floor().sum], [null, null]);
  assert.ok(compute(project).missing > 0);
  setBudget(project, { guide: undefined });
  assert.equal(project.budget, undefined, "пустая смета не остаётся в проекте");
  assert.equal(familyOf("m:board.oak"), "m:board");
  assert.equal(familyOf("w:paint"), null);
});

test("нулевая цена — это цена, а не её отсутствие", () => {
  const project = room({ floor: "laminateboard.oak" });
  setRate(project, "m:laminateboard.oak", { price: 0 });
  const floor = line(compute(project), "floor:r1:laminateboard.oak");
  assert.deepEqual([floor.sum, floor.source], [0, "article"]);
});

test("оплаченное закрепляется, переживает удаление и не попадает в резерв", () => {
  const project = demo();
  const sofa = project.objects.find((o) => o.type === "sofa_slim");
  const get = () => compute(project).lines.find((l) => l.key === `object:${sofa.id}`);
  const before = compute(project);
  setStatus(project, get(), "paid");
  const paid = get().sum;
  assert.equal(compute(project).paid, paid);
  setRate(project, "g:sofa_slim", { price: 999_999 });
  assert.equal(get().sum, paid, "новая цена не меняет оплаченное");
  assert.equal(compute(project).reserve, Math.round(((before.sum - paid) * 10) / 100));
  project.objects = project.objects.filter((o) => o.id !== sofa.id);
  const orphan = get();
  assert.deepEqual([orphan.orphan, orphan.sum, orphan.section], [true, paid, "furniture"]);
  assert.equal(orphan.name, "Диван на высоких ножках");
  projectValid(project);
});

test("аванс, «уже есть» и возврат к плану", () => {
  const project = demo();
  const key = `object:${project.objects.find((o) => o.type === "bed_panel").id}`;
  const get = () => compute(project).lines.find((l) => l.key === key);
  setLine(project, get(), { paid: 5000, status: "ordered" });
  assert.deepEqual([get().status, compute(project).paid], ["ordered", 5000]);
  setLine(project, get(), { paid: undefined });
  setStatus(project, get(), "have");
  assert.equal(get().sum, 0);
  setStatus(project, get(), "plan");
  assert.equal(get().status, "plan");
  // Окна в доме уже стоят, но их замену можно включить.
  const window = compute(project).lines.find((l) => l.guide === "o:window");
  assert.deepEqual([window.status, window.sum], ["have", 0]);
  setStatus(project, window, "plan");
  assert.ok(compute(project).lines.find((l) => l.key === window.key).sum > 0);
});

test("материал в комнате поменяли: сумма новая, оплаченный прежний остался отдельной строкой", () => {
  const project = room({ floor: "laminateboard.oak" });
  const old = line(compute(project), "floor:r1:laminateboard.oak");
  setStatus(project, old, "paid");
  project.rooms[0].floor = "board.oak";
  const cost = compute(project);
  assert.equal(cost.lines.find((l) => l.key === old.key).orphan, true);
  assert.equal(line(cost, "floor:r1:board.oak").status, "plan");
});

test("перепланировка: снос считается, снесённая дверь — нет, новая стена требует материала и работы", () => {
  const data = room({}, { walls: [{ id: "f1", free: true, axis: "h", coord: 1.5, start: 0.2, end: 2.2, status: "new", material: "block" }] });
  const lines = compute(data).lines.filter((l) => l.section === "rebuild");
  assert.deepEqual(lines.map((l) => l.article).sort(), ["r:block", "w:build:block"]);
  near(lines[0].net, 2 * data.settings.wallHeight, 0.4);
  data.walls[0].status = "demolish";
  const after = compute(data).lines.filter((l) => l.section === "rebuild").map((l) => l.article);
  assert.deepEqual(after, ["w:demolish:block", "w:rubbish"]);
});

test("корпусная мебель: изделие целиком или по деталям, предпросмотр мастерской даёт те же цены", () => {
  const project = demo();
  const object = project.objects.find((o) => o.type === "tv_flute");
  const own = () => compute(project).lines.filter((l) => l.ref?.id === object.id && l.kind !== "work");
  assert.equal(own().length, 1);
  setLine(project, { key: `object:${object.id}` }, { mode: "parts" });
  const parts = own();
  assert.ok(parts.length > 3 && parts.some((l) => l.article === "b:chip"));
  const total = quote(project, parts.map(({ key, article, kind, name, net, waste, unit, section, place }) => ({ key, article, kind, name, net, waste, unit, section, place, room: "" })));
  assert.equal(total.sum, parts.reduce((s, l) => s + (l.sum ?? 0), 0));
});

test("свои строки и переименование своего предмета", () => {
  const project = room();
  addExtra(project, { id: "e1", name: "Доставка", section: "other", room: "", kind: "work", qty: 2, unit: "шт." }, 1500);
  assert.equal(line(compute(project), "extra:e1").sum, 3000);
  changeExtra(project, "e1", { qty: 3 });
  assert.equal(line(compute(project), "extra:e1").sum, 4500);
  projectValid(project);
  removeExtra(project, "e1");
  assert.equal(project.budget, undefined);
  setRate(project, "x:полка", { price: 700 });
  renameArticle(project, "x:полка", "x:полка в нише");
  assert.equal(project.budget.rates["x:полка в нише"].price, 700);
});

test("пустой проект и выключенные работы", () => {
  const empty = costOf({ ...room(), rooms: [] });
  assert.deepEqual([empty.sum, empty.total, empty.missing], [0, 0, 0]);
  const data = { ...demo(), budget: { works: false } };
  assert.equal(costOf(data).kinds.work, 0);
  assert.ok(linesFor(data, { kind: "room", id: data.rooms[0].id }).length > 3);
});

test("чужие данные сметы: опасное и бессмысленное отклоняется", () => {
  const bad = [
    [], { limit: -1 }, { limit: "5" }, { level: "x" }, { reserve: 101 }, { adjust: Infinity }, { works: 1 }, { off: ["нет"] }, { off: "finish" }, { prepare: ["x"] }, { norms: { paintLayers: 0 } }, { norms: { zzz: 1 } },
    { rates: { a: { price: NaN } } }, { rates: { a: { link: "javascript:alert(1)" } } }, { rates: { a: { link: "data:text/html,x" } } }, { rates: { a: { extra: 1 } } }, { rates: { ["k".repeat(301)]: { price: 1 } } },
    { lines: { a: { status: "x" } } }, { lines: { a: { qty: 0 } } }, { lines: { a: null } }, { extra: [{ id: "a" }] }, { unknown: 1 },
    { extra: [1, 2].map(() => ({ id: "a", name: "x", section: "other", qty: 1, unit: "шт." })) }, { extra: [{ id: "a", name: "x", section: "other", qty: 1, unit: "<b>" }] },
  ];
  for (const budget of bad) {
    assert.equal(budgetValid(budget), false, JSON.stringify(budget));
    assert.throws(() => projectValid({ ...room(), budget }), /сметы/);
  }
  assert.ok(budgetValid({ ...BUDGET_DEFAULTS, limit: 1e6, rates: { "m:board": { price: 1, link: "https://example.com/a", note: "x", pack: 2 } } }));
  // Имена, совпадающие со служебными полями объекта, не ломают расчёт.
  const tricky = JSON.parse('{"rates":{"__proto__":{"price":1},"constructor":{"price":2}},"lines":{"toString":{"price":3}}}');
  assert.ok(Number.isFinite(costOf({ ...demo(), budget: tricky }).total));
});

test("ссылка по умолчанию не содержит сметы, слияние сохраняет цены обоих", () => {
  const base = demo();
  const mine = structuredClone(base);
  const theirs = structuredClone(base);
  setRate(mine, "m:board", { price: 100 });
  setRate(theirs, "w:paint", { price: 200 });
  setBudget(theirs, { limit: 5000 });
  assert.equal(shareable(mine).budget, undefined);
  assert.equal(shareable(mine, { budget: true }).budget.rates["m:board"].price, 100);
  const { project, conflicts } = mergeProjects(base, mine, theirs);
  assert.deepEqual(project.budget, { limit: 5000, rates: { "m:board": { price: 100 }, "w:paint": { price: 200 } } });
  assert.equal(conflicts, 0);
  assert.equal("budget" in mergeProjects(base, structuredClone(base), structuredClone(base)).project, false);
  setRate(theirs, "m:board", { price: 300 });
  assert.equal(mergeProjects(base, mine, theirs).conflicts, 1);
});

test("CSV: все строки, итог, формулы обезврежены", () => {
  const project = demo();
  addExtra(project, { id: "e1", name: "=HYPERLINK(1)", section: "other", kind: "work", qty: 1, unit: "шт." }, 10);
  const cost = compute(project);
  const text = budgetCsv(cost, new Map());
  assert.equal(text.split("\r\n").filter((row) => /ориентир: http|нет данных|"своя"/.test(row)).length, cost.lines.length);
  assert.match(text, /"'=HYPERLINK\(1\)"/);
  assert.match(text, new RegExp(`"Итого";"${cost.total}"`));
});

test("у каждого ориентира есть источник, а детали проёмов находят цену по виду", async () => {
  const { GUIDE, SOURCES } = await import("../../src/data/prices.js");
  const { guideOf } = await import("../../src/services/cost.js");
  const { fitLines } = await import("../../src/services/quantities-fit.js");
  for (const [key, [values, sources]] of Object.entries(GUIDE)) {
    assert.ok(values.every((v, i) => v > 0 && (i === 0 || v >= values[i - 1])), `${key}: цены по возрастанию`);
    assert.ok(sources.split(" ").every((id) => SOURCES[id]?.[1].startsWith("http")), `${key}: источник`);
  }
  const lines = fitLines({ id: "a", kind: "door", width: 0.8, height: 2, fit: { casing: "flat", casingW: 0.09, lever: "knob" } }, {}, 1);
  assert.deepEqual(lines.map((l) => guideOf(l)?.key), ["o:casing", "o:lever"]);
});
