/** Скан для проверки на Mac. make <файл> — комната в записи RoomPlan; read <файл> — то, что вернул сам RoomPlan, открывается редактором. */
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { parseScan, projectFromScan } from "../../src/services/scan.js";
import { projectValid } from "../../src/services/validation.js";
import { TEMPLATES } from "../../src/data/templates.js";

/** Матрица simd_float4x4 записывается четырьмя столбцами. */
const surface = (x, z, turn, w, h, up, category, d = 0, form = {}) => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return { transform: [[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [x, up, z, 1]].flat(), dimensions: [w, h, d], category: { [category]: form } };
};
const room = {
  walls: [[2, 0, 0, 4], [2, 3, 0, 4], [0, 1.5, Math.PI / 2, 3], [4, 1.5, Math.PI / 2, 3]].map(([x, z, t, w]) => surface(x, z, t, w, 2.7, 0.15, "wall")),
  doors: [surface(1, 0, 0, 0.9, 2.05, -0.175, "door", 0, { isOpen: false })],
  windows: [surface(2, 3, 0, 1.4, 1.4, 0.4, "window")],
  openings: [],
  objects: [surface(3.2, 1.6, 0, 1.6, 0.5, -0.95, "bed", 2)],
};
const [, , mode, file] = process.argv;
if (mode === "make") await writeFile(file, JSON.stringify(room));
else {
  const text = await readFile(file, "utf8");
  console.log("Запись RoomPlan:", JSON.stringify(JSON.parse(text).walls[0]).slice(0, 700));
  const { project } = projectFromScan(TEMPLATES.find((t) => t.id === "blank").create(), parseScan(text));
  assert.ok(projectValid(project));
  const [r] = project.rooms;
  console.log("Комната в редакторе:", r.w, "×", r.d, "м, высота", project.settings.wallHeight, "проёмы:", project.openings.map((o) => `${o.kind} ${o.width}`).join(", "), "предметы:", project.objects.map((o) => o.type).join(", "));
  assert.equal(project.openings.length, 2);
  assert.equal(project.objects.length, 1);
}
