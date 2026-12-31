/** Смета: ссылки, заметки и упаковки в строках. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { demoProject } from "../../src/data/demo-project.js";
import { budgetValid, linkTitle, parseLinks, writeLinks } from "../../src/services/budget-edit.js";
import { ceilingLamps, lineLength } from "../../src/services/ceiling.js";
import { newObject } from "../../src/services/editing.js";
import { quantities } from "../../src/services/quantities.js";
import { normalizeProject } from "../../src/services/validation.js";

test("ссылки строки сметы: разбор, запись обратно и проверка чужого файла", () => {
  const links = parseLinks("Магазин — https://a.example/x?id=1\n\nb.example/2");
  assert.deepEqual(links, [{ url: "https://a.example/x?id=1", name: "Магазин" }, { url: "https://b.example/2" }]);
  assert.deepEqual(parseLinks(writeLinks(links)), links);
  assert.equal(linkTitle(links[1]), "b.example");
  assert.equal(parseLinks("  \n"), undefined);
  assert.throws(() => parseLinks("просто слова"), /Не похоже/);
  assert.throws(() => parseLinks("Обман javascript:alert(1).x"), /Не похоже/);
  assert.ok(budgetValid({ lines: { a: { links, memo: "Заметка" } } }));
  assert.ok(!budgetValid({ lines: { a: { links: [{ url: "javascript:alert(1)" }] } } }));
});

test("настроенные двери, окна и плинтус попадают в смету со своими статьями", () => {
  const data = normalizeProject(demoProject(newObject));
  const door = data.openings.find((o) => o.kind === "door" && !o.style);
  const window = data.openings.find((o) => o.kind === "window");
  door.fit = { casing: "classic", casingW: 0.09, lever: "knob", hinges: "hidden", hingeN: 3, threshold: "flat", eye: true };
  window.fit = { net: true, board: 0.3, reveal: "panel" };
  const room = data.rooms.find((r) => r.kind !== "balcony");
  room.trim = { plinthForm: "classic", plinthH: 0.1 };
  const lines = quantities(data);
  const of = (o) => new Map(lines.filter((l) => l.key.startsWith(`opening:${o.id}:o:`)).map((l) => [l.article, l]));
  const parts = of(door);
  assert.ok(Math.abs(parts.get("o:casing:classic:90x12").net - 2 * (2 * door.height + door.width + 0.18)) < 1e-9);
  assert.equal(parts.get("o:hinges:hidden").net, 3);
  assert.deepEqual([...parts.keys()].sort(), ["o:casing:classic:90x12", "o:eye", "o:hinges:hidden", "o:lever:knob", "o:threshold:flat"]);
  assert.deepEqual([...of(window).keys()].sort(), ["o:board:300x26", "o:net", "o:reveal:panel"]);
  assert.ok(lines.some((l) => l.article === "s:plinth:high:classic:100x18" && l.name === "Плинтус, 100 × 18 мм, классический"));
  assert.equal(new Set(lines.map((l) => l.key)).size, lines.length);
});

test("световая линия: длина, свет и смета открытой и замкнутой линии", () => {
  const open = { points: [[0, 0], [3, 0], [3, 4]] };
  assert.equal(lineLength(open), 7);
  assert.equal(lineLength({ ...open, closed: true }), 12);
  const data = normalizeProject(demoProject(newObject));
  const hall = data.rooms.find((r) => r.id === "r-hall");
  const lamps = ceilingLamps(data, hall);
  assert.ok(Math.abs(lamps.reduce((s, l) => s + l.power, 0) - 2300 * 2.44) < 1);
  assert.ok(quantities(data).some((l) => l.article === "f:line:thin" && Math.abs(l.net - 2.44) < 0.01));
});
