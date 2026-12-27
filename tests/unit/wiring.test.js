/** Сечение кабеля и автоматы: по нагрузке, способу прокладки и ручным правкам. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { AMPACITY, AREAS, BREAKERS, CABLES, LAYS, NEARBY } from "../../src/data/electric-options.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { capacity, sizeLine } from "../../src/services/cable-size.js";
import { newObject } from "../../src/services/editing.js";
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
