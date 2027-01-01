/** Виды дверей, окон и балконных блоков: место в стене, смена вида, материал рамы, строки сметы. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { demoProject } from "../../src/data/demo-project.js";
import { STRUCTURES } from "../../src/data/structures.js";
import { WINDOW_MAKES } from "../../src/data/window-makes.js";
import { SURFACE_MAP } from "../../src/data/surfaces.js";
import { newObject } from "../../src/services/editing.js";
import { fitOf, setFit } from "../../src/services/fit.js";
import { kindKey, OPENING_KINDS, TOOL_KINDS } from "../../src/services/opening-kinds.js";
import { changeStyle, freeSpans, joinedBlock, openingName, openingOnWall, withId } from "../../src/services/openings.js";
import { costOf } from "../../src/services/cost.js";
import { quantities } from "../../src/services/quantities.js";
import { setRate } from "../../src/services/budget-edit.js";
import { openingMats, openingSlots } from "../../src/services/slots.js";
import { normalizeProject, projectValid } from "../../src/services/validation.js";
import { allWalls, insideOf, onWall, roomsBeside } from "../../src/services/walls.js";

const keys = OPENING_KINDS.flatMap(([, list]) => list.map(([key]) => key));
/** Квартира, где стена между комнатой и балконом пустая. */
function bare() {
  const data = normalizeProject(demoProject(newObject));
  const wall = allWalls(data).find((w) => {
    const { a, b } = roomsBeside(w, data);
    return a && b && (a.kind === "balcony") !== (b.kind === "balcony");
  });
  data.openings = data.openings.filter((o) => !onWall(o, wall));
  return { data, wall };
}
const put = (data, wall, style) => {
  const { opening, error } = openingOnWall(wall, style, data);
  assert.equal(error, "", style);
  const o = withId(opening);
  data.openings.push(o);
  return o;
};

test("любой вид встаёт в стену балкона и меняется на любой другой", () => {
  const { data, wall } = bare();
  for (const style of keys) {
    const one = structuredClone(data);
    const o = put(one, wall, style);
    projectValid(one);
    assert.equal(kindKey(o), style);
    for (const next of keys) {
      const other = structuredClone(one);
      const changed = other.openings.at(-1);
      changeStyle(changed, next, other);
      projectValid(other);
      assert.equal(kindKey(changed), next, `${style} → ${next}`);
      assert.equal(changed.id, o.id);
    }
  }
});

test("«дверь справа» стоит справа, если смотреть из комнаты, с какой бы стороны ни был балкон", () => {
  const { data, wall } = bare();
  const flipped = structuredClone(data);
  const top = Math.max(...flipped.rooms.map((r) => r.y + r.d));
  for (const r of flipped.rooms) r.y = top - r.y - r.d;
  flipped.objects = [];
  flipped.openings = [];
  for (const project of [data, flipped]) {
    const own = project === data ? wall : allWalls(project).find((w) => w.facade);
    const o = put(project, own, "block:right");
    assert.equal(o.sections.at(insideOf(o, project, own) > 0 ? -1 : 0).door, true);
  }
  assert.notEqual(data.openings.at(-1).sections[0].door, flipped.openings.at(-1).sections[0].door);
});

test("второй проём занимает свободное место, а без места приходит понятный отказ", () => {
  const { data, wall } = bare();
  put(data, wall, "block:door");
  const spans = freeSpans(wall, data);
  assert.equal(spans.length, 2);
  put(data, wall, "single");
  projectValid(data);
  assert.match(openingOnWall(wall, "block:right", data).error, /нет места/);
  const short = { ...wall, start: wall.start, end: wall.start + 0.5 };
  assert.ok(openingOnWall(short, "double", { ...data, openings: [] }).error);
});

test("в инструментах плана есть все балконные блоки, начальный вид настоящий", () => {
  const blocks = OPENING_KINDS[0][1].map(([key]) => key);
  for (const list of Object.values(TOOL_KINDS)) {
    const shown = new Set(list.flatMap(([, items]) => items.map(([key]) => key)));
    assert.ok(blocks.every((key) => shown.has(key)));
  }
  assert.ok(blocks.includes(STRUCTURES.balcony.variants[0][0]));
  assert.equal(new Set(keys).size, keys.length);
});

test("материал рамы меняет обычный профиль и цвет, своё сохраняет", () => {
  const { data, wall } = bare();
  const o = put(data, wall, "block:left");
  for (const [make, , fit, mats] of WINDOW_MAKES) {
    setFit("window", o, "fit", "make", make);
    const now = fitOf("window", o.fit);
    for (const [key, value] of Object.entries(fit)) assert.equal(now[key], value, `${make}: ${key}`);
    const shown = openingMats(o);
    for (const [slot, id] of Object.entries(mats)) {
      assert.equal(shown[slot], id);
      assert.ok(SURFACE_MAP.has(id), id);
    }
    assert.ok(openingSlots(o).every((row) => row.name));
    projectValid(data);
  }
  setFit("window", o, "fit", "make", "wood");
  setFit("window", o, "fit", "panes", 3);
  o.mats = { main: "solid.ash" };
  setFit("window", o, "fit", "make", "aluwarm");
  assert.equal(fitOf("window", o.fit).panes, 3);
  assert.equal(openingMats(o).main, "solid.ash");
  // Обычное значение не записывается: смена материала потом сможет его поменять.
  setFit("window", o, "fit", "depth", 0.072);
  assert.equal(o.fit.depth, undefined);
});

test("смета: блок по цене блока, портал по площади, дерево без придуманной цены", () => {
  const { data, wall } = bare();
  const o = put(data, wall, "block:right");
  data.budget = { guide: true };
  // Расчёт запоминается по объекту проекта, поэтому каждый раз берётся копия.
  const line = () => costOf(structuredClone(data)).lines.find((l) => l.key === `opening:${o.id}`);
  const goods = () => quantities(structuredClone(data)).find((l) => l.key === `opening:${o.id}`);
  assert.equal(goods().guide, "o:balcony");
  assert.equal(line().price, 22160);
  changeStyle(o, "block:portal", data);
  assert.equal(goods().guide, "o:window");
  assert.equal(openingName(o), "Сдвижной портал");
  changeStyle(o, "block:right", data);
  // Под окном простенок: он не остеклён и в площадь не входит.
  o.fit = { make: "oak" };
  assert.ok(goods().scale < o.width * o.height - 1);
  assert.equal(line().price, null);
  assert.match(line().name, /дуб/);
  setRate(data, "o:window-oak", { price: 1000 });
  assert.equal(line().price, Math.round(1000 * goods().scale));
});

test("дверь и окно на стене балкона собираются в один блок на том же месте", () => {
  const { data, wall } = bare();
  put(data, wall, "swing");
  const before = data.openings.at(-1);
  put(data, wall, "single");
  const { opening, rest, error } = joinedBlock(wall, data);
  assert.equal(error, "");
  const joined = { ...data, openings: [...rest, opening] };
  projectValid(joined);
  assert.equal(joined.openings.length, data.openings.length - 1);
  const ends = data.openings.filter((o) => onWall(o, wall)).flatMap((o) => [o.at - o.width / 2, o.at + o.width / 2]);
  assert.ok(Math.abs(opening.width - (Math.max(...ends) - Math.min(...ends))) < 0.002);
  assert.ok(Math.abs(opening.sections.find((s) => s.door).w - before.width) < 0.002);
  assert.equal(opening.sections.find((s) => !s.door).foot, 0.9);
  assert.match(joinedBlock(wall, joined).error, /дверь и окно/);
});
