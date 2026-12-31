/** Ремонт: снос, постройка, кисть отделки, этапы. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { INITIAL } from "../../src/data/initial-project.js";
import { PARTITIONS, STAGES, STYLES } from "../../src/data/repair-options.js";
import { SURFACE_MAP } from "../../src/data/surfaces.js";
import { costOf } from "../../src/services/cost.js";
import { renovationReport } from "../../src/services/renovation.js";
import { applyStyle, demolish, paint, partition } from "../../src/services/repair.js";
import { stageRows, toggleStage } from "../../src/services/stages.js";
import { projectValid } from "../../src/services/validation.js";
import { allWalls, roomsBeside } from "../../src/services/walls.js";

const copy = () => structuredClone(INITIAL);
const inner = (p) => allWalls(p).find((w) => { const { a, b } = roomsBeside(w, p); return a && b && !w.balconyExterior && a.balcony !== true; });

test("снос помечает стену, повтор возвращает, новая стена исчезает совсем", () => {
  const p = copy();
  const hit = { kind: "wall", id: inner(p).id };
  assert.match(demolish(p, hit), /снос/);
  assert.equal(renovationReport(p).demolish.length, 1);
  assert.match(demolish(p, hit), /остаётся/);
  assert.ok(renovationReport(p).empty);
  p.walls.push(partition([1, 1], [2, 1], "brick"));
  projectValid(p);
  const count = p.walls.length;
  assert.equal(renovationReport(p).build[0].material, "Кирпич");
  demolish(p, { kind: "wall", id: p.walls.at(-1).id });
  assert.equal(p.walls.length, count - 1);
});

test("готовый стиль отделывает все комнаты, санузел — плиткой, проект остаётся верным", () => {
  for (const s of STYLES) for (const id of [s.floor, s.wall, s.ceiling, s.wet.floor, s.wet.wall]) assert.ok(SURFACE_MAP.has(id), `${s.id}: ${id}`);
  const p = copy();
  const style = STYLES.find((s) => s.id === "nordic");
  applyStyle(p, style);
  projectValid(p);
  const bath = p.rooms.find((r) => /С\/У/.test(r.name));
  assert.equal(bath.floor, style.wet.floor);
  assert.equal(p.rooms.find((r) => r.name === "Гостиная").floor, style.floor);
});

test("кисть красит одну сторону стены или всё помещение", () => {
  const p = copy();
  const w = inner(p);
  const choice = { id: "paintmatt.sage", color: "" };
  const at = [p.rooms[0].x + 0.5, p.rooms[0].y + 0.5];
  assert.ok(paint(p, { kind: "wall", id: w.id }, at, "wall", choice));
  const painted = allWalls(p).find((x) => x.id === w.id);
  assert.equal(["finishA", "finishB"].filter((k) => painted[k]?.type === choice.id).length, 1);
  assert.ok(!paint(p, null, at, "floor", choice));
  assert.ok(paint(p, { kind: "room", id: p.rooms[0].id }, at, "walls", choice));
  projectValid(p);
});

test("этапы собирают всю смету без потерь, готовность хранится в проекте", () => {
  assert.equal(new Set(PARTITIONS.map(([id]) => id)).size, PARTITIONS.length);
  const p = copy();
  const lines = costOf(p).lines.filter((l) => !l.off && l.article);
  const rows = stageRows(p, lines);
  assert.equal(rows.reduce((n, r) => n + r.count, 0), lines.length, lines.filter((l) => !rows.some((r) => r.lines.includes(l))).map((l) => l.article).join());
  toggleStage(p, STAGES[0][0]);
  projectValid(p);
  assert.ok(stageRows(p, lines)[0].done);
  toggleStage(p, STAGES[0][0]);
  assert.equal(p.stages, undefined);
  assert.throws(() => projectValid({ ...p, stages: ["no"] }));
});
