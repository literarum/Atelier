/** Совместная работа без браузера: слияние по свойствам, журнал правок, замечания. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { INITIAL } from "../../src/data/initial-project.js";
import { describeChanges } from "../../src/services/changes.js";
import { editComment, newComment } from "../../src/services/comments.js";
import { mergeProjects } from "../../src/services/merge.js";
import { normalizeProject, projectValid } from "../../src/services/validation.js";

const start = () => normalizeProject(structuredClone(INITIAL));
const edit = (base, change) => {
  const next = structuredClone(base);
  change(next);
  return next;
};

test("один передвинул, другой перекрасил: сохраняется и то и другое", () => {
  const base = start();
  const mine = edit(base, (p) => void (p.objects[0].x += 0.1));
  const theirs = edit(base, (p) => void (p.objects[0].color = "#123456"));
  const { project, conflicts } = mergeProjects(base, mine, theirs);
  assert.equal(conflicts, 0);
  assert.equal(project.objects[0].x, mine.objects[0].x);
  assert.equal(project.objects[0].color, "#123456");
});
test("место и размер берутся от одного человека целиком", () => {
  const base = start();
  const mine = edit(base, (p) => void (p.objects[0].x += 0.1));
  const theirs = edit(base, (p) => void (p.objects[0].y += 0.2));
  const { project, conflicts } = mergeProjects(base, mine, theirs);
  assert.equal(conflicts, 1);
  assert.deepEqual([project.objects[0].x, project.objects[0].y], [mine.objects[0].x, base.objects[0].y]);
});
test("замечание: ответы двоих складываются, испорченное не принимается", () => {
  const base = start();
  base.comments.push({ ...newComment([1, 2], "Аня"), text: "Высота?" });
  const [{ id }] = base.comments;
  const mine = edit(base, (p) => editComment(p, id, "reply", "90 см", "Аня"));
  const theirs = edit(base, (p) => editComment(p, id, "reply", "85 см", "Борис"));
  const { project } = mergeProjects(base, mine, theirs);
  assert.deepEqual(project.comments[0].replies.map((r) => r.text).sort(), ["85 см", "90 см"]);
  assert.throws(() => projectValid(edit(base, (p) => void (p.comments[0].x = "1"))), /Замечание/);
  assert.throws(() => projectValid(edit(base, (p) => void (p.comments[0].text = 5))), /Замечание/);
});
test("журнал называет предмет и то, что с ним сделали", () => {
  const base = start();
  const next = edit(base, (p) => {
    p.objects[0].x += 0.1;
    p.rooms[0].name = "Кабинет";
    p.objects.pop();
  });
  const lines = describeChanges(base, next, 10);
  assert.ok(lines.some((l) => /^Изменено: предмет «.+» \(место\)$/.test(l)));
  assert.ok(lines.some((l) => l === "Изменено: помещение «Кабинет»"));
  assert.ok(lines.some((l) => /^Удалено: предмет/.test(l)));
  assert.equal(describeChanges(base, next, 1).at(-1), "И ещё правок: 2");
});
