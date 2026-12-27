/** Сечение кабеля и автоматы: по нагрузке, способу прокладки и ручным правкам. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { AMPACITY, AREAS, BREAKERS, CABLES, LAYS, NEARBY } from "../../src/data/electric-options.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { capacity, sizeLine } from "../../src/services/cable-size.js";
import { newObject } from "../../src/services/editing.js";
import { mountOf, proofLoad } from "../../src/services/mounting.js";
import { parseProject, projectValid } from "../../src/services/validation.js";
import { WIRING_USUAL, missingPoints, wiringPlan } from "../../src/services/wiring.js";
import { newPoint } from "../../src/services/utilities.js";

const usual = (patch = {}) => ({ ...WIRING_USUAL, ...patch });
/** Квартира с варочной панелью и всеми точками, которых не хватало. */
function flat(wiring) {
  const data = parseProject(JSON.stringify(INITIAL));
  const kitchen = data.rooms.find((r) => r.name === "Кухня");
  data.objects.push({ ...newObject("hob"), id: "hob", x: kitchen.x + 1, y: kitchen.y + 0.4 });
  if (wiring) data.wiring = wiring;
  data.points.push(...missingPoints(data).map(newPoint));
  return data;
}
const hobOf = (data) => wiringPlan(data).lines.find((l) => l.name === "Варочная панель");

test("подобранный кабель всегда выдерживает ток автомата, а автомат — ток нагрузки", () => {
  let checked = 0;
  for (const kind of ["light", "socket", "power"]) for (const [lay] of LAYS) for (const near of Object.keys(NEARBY)) {
    for (let amps = 0; amps <= CABLES[kind].top; amps += 0.5) {
      const l = sizeLine(kind, amps, usual({ lay, near: Number(near) }));
      const strongest = capacity(AREAS.at(-1), usual({ lay, near: Number(near) }));
      assert.ok(l.breaker >= amps, `${kind} ${amps} А`);
      assert.ok(l.holds >= l.breaker || strongest < l.breaker, `${kind} ${lay} ${near} ${amps} А: ${l.area} мм² держит ${l.holds} А`);
      checked++;
    }
  }
  assert.ok(checked > 1000);
  for (const row of Object.values(AMPACITY)) assert.ok(row.length === AREAS.length && row.every((v, i) => !i || v > row[i - 1]));
});

test("для панели 7 кВт сечение зависит от прокладки: 6 мм² в гофре, 4 мм² под штукатуркой, 10 мм² в пучке", () => {
  const area = (wiring) => sizeLine("power", (7000 / 230), usual(wiring)).area;
  assert.equal(area({ lay: "pipe" }), 6);
  assert.equal(area({ lay: "plaster" }), 4);
  assert.equal(area({ lay: "hollow" }), 6);
  assert.equal(area({ lay: "pipe", near: 3 }), 10);
});

test("мощность по шильдику и ручное сечение меняют линию, слабый кабель вызывает замечание", () => {
  const data = flat();
  const usualHob = hobOf(data);
  assert.deepEqual([usualHob.breaker, usualHob.area, usualHob.faults], [32, 6, []]);
  data.wiring = { lines: { [usualHob.key]: { kw: 8.3 } } };
  assert.ok(projectValid(data));
  assert.deepEqual([hobOf(data).breaker, hobOf(data).area], [40, 10]);
  assert.match(hobOf(data).faults.join(), /клеммы/);
  data.wiring = { lines: { [usualHob.key]: { area: 2.5 } } };
  assert.match(hobOf(data).faults.join(), /перегреется/);
  assert.ok(wiringPlan(data).warnings.some((w) => /Варочная панель: кабель 2,5 мм²/.test(w.text)));
});

test("испорченные настройки линий не проходят проверку проекта", () => {
  const data = flat();
  for (const wiring of [{ lay: "air" }, { near: 9 }, { near: "constructor" }, { lines: [] }, { lines: { a: { area: 3 } } }, { lines: { a: { breaker: BREAKERS.at(-1) + 1 } } }, { lines: { a: { kw: -1 } } },
    { lines: { a: { other: 1 } } }]) {
    assert.throws(() => projectValid({ ...data, wiring }), /проводки/, JSON.stringify(wiring));
  }
});

test("нормы СП 256: программа видит нехватку розеток и сама доводит квартиру до нормы", () => {
  const data = parseProject(JSON.stringify(INITIAL));
  data.points.push(newPoint({ kind: "socket2", x: 0.102, y: 1.7, rotation: 270, height: 0.3 }));
  const texts = () => wiringPlan(data).warnings.map((w) => w.text);
  assert.ok(texts().some((t) => /^Спальня: розеток 1, а по СП 256 нужно 5/.test(t)), texts().join("\n"));
  assert.ok(texts().some((t) => /^Кухня: розеток 0, а по СП 256 нужно 4/.test(t)));
  data.points.push(...missingPoints(data).map(newPoint));
  assert.deepEqual(texts(), []);
  assert.deepEqual(missingPoints(data), []);
  // Санузел включают снаружи, а у прихожей есть свой выключатель.
  const outside = data.points.find((p) => p.kind === "switch" && p.note === "С/У");
  const bath = data.rooms.find((r) => r.id === "r-bath");
  assert.ok(outside.x < bath.x || outside.y > bath.y + bath.d);
  assert.equal(data.points.filter((p) => p.kind === "switch").length, 7);
});

test("розетка над мойкой, обычная розетка в санузле и выключатель у ванны — замечания", () => {
  const data = parseProject(JSON.stringify(INITIAL));
  const bath = data.rooms.find((r) => r.id === "r-bath");
  data.objects = [{ ...newObject("basin_wall"), id: "s", x: bath.x + 0.6, y: bath.y + 0.3, rotation: 0 }, { ...newObject("bathtub"), id: "b", x: bath.x + 1.8, y: bath.y + 0.87, rotation: 90 }];
  data.points = [newPoint({ kind: "socket", x: bath.x + 0.6, y: bath.y + 0.07, rotation: 0, height: 1.1 }), newPoint({ kind: "switch", x: bath.x + 1.8, y: bath.y + 0.07, rotation: 0, height: 0.9 })];
  const texts = wiringPlan(data).warnings.map((w) => w.text).join("\n");
  assert.match(texts, /Розетка: стоит над мойкой/);
  assert.match(texts, /С\/У: нужна влагозащищённая розетка/);
  assert.match(texts, /Выключатель[^\n]*до ванны или душа меньше 60 см/);
});

test("крюк люстры проверяют пятью массами, а тяжёлой — двумя массами и ещё 80 кг", () => {
  assert.deepEqual([proofLoad(4), proofLoad(24), proofLoad(25), proofLoad(40)], [20, 120, 130, 160]);
});

test("розетка духового шкафа стоит за соседним модулем, а за самим шкафом — замечание", () => {
  const data = parseProject(JSON.stringify(INITIAL));
  const run = { ...newObject("kitchenrun"), id: "k", x: 7.24, y: 0.4, rotation: 0 };
  data.objects = [run];
  data.points.push(...missingPoints(data).map(newPoint));
  const spot = data.points.find((p) => p.note === "Духовой шкаф");
  const oven = wiringPlan(data).missing.length;
  assert.equal(oven, 0);
  assert.ok(Math.abs(spot.x - run.x) < run.w / 2 && Math.abs(spot.x - (run.x + 0.9)) > 0.3, `розетка на ${spot.x}`);
  spot.x = run.x + 0.9;
  assert.ok(wiringPlan(data).warnings.some((w) => /за встроенным прибором/.test(w.text)));
});

test("крепёж люстры зависит от плиты: в пустотной клиновой анкер не предлагается", () => {
  const data = parseProject(JSON.stringify(INITIAL));
  data.objects = [{ ...newObject("pendant"), id: "l", x: 4, y: 2, mass: 20 }];
  const fastener = (slab) => {
    data.settings.slab = slab;
    return mountOf(parseProject(JSON.stringify(data)).objects[0], data);
  };
  assert.match(fastener(undefined).about, /с пустотами/);
  assert.match(fastener("solid").fastener, /Клиновой анкер/);
  assert.match(fastener("hollow").fastener, /^Анкер для пустотных плит М8/);
  assert.throws(() => fastener("wood"), /вид плиты/);
});

test("газ: розетка ближе полуметра — замечание, а новые точки программа ставит дальше", () => {
  const data = parseProject(JSON.stringify(INITIAL));
  const room = data.rooms.find((r) => r.name === "Кухня");
  const wall = { y: room.y + 0.07, rotation: 0 };
  data.points = [newPoint({ kind: "gas", x: room.x + 1, height: 0.8, ...wall }), newPoint({ kind: "socket", x: room.x + 1.4, height: 1.1, ...wall }), newPoint({ kind: "socket", x: room.x + 1.55, height: 1.1, ...wall })];
  const gas = () => wiringPlan(data).warnings.filter((w) => /до газовой трубы/.test(w.text)).map((w) => w.id);
  assert.deepEqual(gas(), [data.points[1].id]);
  data.points.splice(1);
  data.points.push(...missingPoints(data).map(newPoint));
  assert.ok(data.points.length > 5);
  assert.deepEqual(gas(), []);
});
