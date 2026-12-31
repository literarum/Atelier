/** Секции окон и балконных блоков. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { demoProject } from "../../src/data/demo-project.js";
import { newObject } from "../../src/services/editing.js";
import { openingCandidate, withId } from "../../src/services/openings.js";
import { arrange, BLOCK_TEMPLATES, blockSweeps, cutouts, GLAZING_TEMPLATES, passagesOf, runsOf, sectionsOf, sectionsValid } from "../../src/services/sections.js";
import { normalizeProject, projectValid } from "../../src/services/validation.js";
import { activeOpenings, allWalls, insideOf, wallBlocks } from "../../src/services/walls.js";

const near = (a, b, text) => assert.ok(Math.abs(a - b) < 1e-3, `${text ?? ""} ${a} ≠ ${b}`);
const block = (sections, width = 2.1) => ({ kind: "window", style: "block", axis: "h", coord: 0, at: 5, sill: 0, height: 2.2, width, sections });

test("секции всегда заполняют проём, двери сохраняют ширину", () => {
  for (const [, , make] of BLOCK_TEMPLATES)
    for (const width of [1.6, 2.1, 3.4]) {
      const list = sectionsOf(block(make(), width));
      near(list.at(0).from, -width / 2);
      near(list.at(-1).to, width / 2);
      const windows = list.some((s) => !s.door);
      const doors = make().filter((s) => s.door).reduce((s, q) => s + q.w, 0);
      if (windows && doors < width - 0.4) near(list.filter((s) => s.door).reduce((s, q) => s + q.w, 0), doors, "двери");
      assert.ok(sectionsValid(arrange(make(), width)));
    }
  for (const [, , make] of GLAZING_TEMPLATES) for (const n of [2, 3, 6]) assert.ok(sectionsValid(arrange(make(n), n * 0.8)));
});

test("под окном остаётся стена, у двери проход до пола", () => {
  const o = block(BLOCK_TEMPLATES.find(([key]) => key === "right")[2]());
  assert.equal(runsOf(o).length, 2);
  const holes = cutouts(o);
  assert.deepEqual(holes.map((q) => q.sill), [0.85, 0]);
  near(holes.reduce((s, q) => s + q.width, 0), 2.1);
  near(holes[0].sill + holes[0].height, 2.2);
  const [way] = passagesOf(o);
  const wall = { axis: "h", coord: 0, start: 0, end: 10, thickness: 0.1 };
  const solid = wallBlocks(wall, { openings: [o], settings: {} }, 1.75);
  near(solid.reduce((s, q) => s + q.w, 0), 10 - way.width, "непроходимая часть");
});

test("дверь блока открывается в комнату, наружу — если так настроено", () => {
  const o = block([{ w: 0.8, door: true, open: "left" }], 0.8);
  const side = (p) => Math.sign(p.at(-1)[1]);
  assert.equal(side(blockSweeps(o, 1)[0]), 1);
  assert.equal(side(blockSweeps(o, -1)[0]), -1);
  assert.equal(side(blockSweeps({ ...o, fit: { outward: true } }, 1)[0]), -1);
  // Петли слева из комнаты: по другую сторону стены это другой край проёма.
  assert.ok(blockSweeps(o, 1)[0][0][0] < o.at && blockSweeps(o, -1)[0][0][0] > o.at);
});

test("блок ставится на стену, сохраняется и даёт своё остекление балкона", () => {
  const data = normalizeProject(demoProject(newObject));
  const balcony = data.rooms.find((r) => r.kind === "balcony");
  const line = balcony.y + balcony.d;
  data.openings = data.openings.filter((o) => Math.abs(o.coord - line) > 0.02);
  const { opening, error } = openingCandidate("window", balcony.x + balcony.w / 2, line, data, (v) => v, "block");
  assert.equal(error, "");
  data.openings.push(withId(opening));
  balcony.shell = { glass: "warm" };
  const wall = allWalls(data).find((w) => w.glazed && Math.abs(w.coord - balcony.y) < 0.01);
  const { id: _, glazed: _g, exterior: _e, balconyExterior: _b, ...line2 } = wall;
  data.walls.push({ id: "g", ...line2, glass: { sections: arrange(GLAZING_TEMPLATES[0][2](4), 2.8), fit: { panes: 1 } } });
  projectValid(data);
  const glass = activeOpenings(data).find((o) => o.glazing && o.sections);
  assert.equal(glass.sections.length, 4);
  assert.equal(insideOf(glass, data), 1, "балкон внутри своего остекления");
  assert.throws(() => projectValid({ ...data, openings: data.openings.map((o) => (o.sections ? { ...o, sections: [{ w: 9 }] } : o)) }));
});
