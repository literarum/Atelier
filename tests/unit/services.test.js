/** Расчёты и хранение: разные службы. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { escapeHtml, html } from "../../src/core/html.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { diagnose } from "../../src/services/diagnostics.js";
import { applyField, clearProject, placeFromCatalog, removeItem } from "../../src/services/editing.js";
import { scheduleCsv } from "../../src/services/schedule.js";
import { parseProject } from "../../src/services/validation.js";
import { letterCode } from "../../src/pages/shortcuts.js";
import { Store } from "../../src/state/store.js";

const project = () => parseProject(JSON.stringify(INITIAL));

test("html`` экранирует данные, но не вложенные шаблоны", () => {
  const evil = `<img onerror='x' title="y">&`;
  assert.equal(String(html`<b>${evil}</b>`), `<b>${escapeHtml(evil)}</b>`);
  assert.doesNotMatch(String(html`${[evil, evil]}`), /<img/);
  assert.equal(String(html`<i>${html`<b>1</b>`}${null}${false}${0}</i>`), "<i><b>1</b>0</i>");
});

test("исходный проект проходит собственную проверку без замечаний", () => {
  assert.deepEqual(diagnose(project()), []);
});

test("каталог ставит каждый предмет в подходящее помещение", () => {
  assert.equal(placeFromCatalog(project(), "rug").room.name, "Гостиная");
  assert.equal(placeFromCatalog(project(), "bed").room.name, "Спальня");
  assert.equal(placeFromCatalog({ ...project(), rooms: [] }, "rug"), null);
});

test("CSV: формулы обезврежены, кавычки удвоены, запятая в числах", () => {
  const data = project();
  data.rooms[0].name = `=HYPERLINK("x")`;
  const csv = scheduleCsv(data);
  assert.ok(csv.startsWith("\ufeff"));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")";"внутренняя";"10,36"`));
});

test("отмена и повтор возвращают точное состояние, ошибка ничего не меняет", () => {
  const store = new Store(project());
  const start = store.committed;
  assert.ok(store.commit((p) => void (p.rooms[0].name = "Кабинет")).changed);
  assert.equal(start.rooms[0].name, "Спальня", "прежний снимок не мутирует");
  assert.ok(store.commit((p) => void (p.rooms[0].w = 50)).error);
  assert.equal(store.committed.rooms[0].name, "Кабинет");
  store.undo();
  assert.deepEqual(store.committed, start);
  store.redo();
  assert.equal(store.committed.rooms[0].name, "Кабинет");
  assert.ok(!store.commit(() => {}).changed, "пустая правка не попадает в историю");
});

test("правки с одним mergeKey отменяются вместе", () => {
  const store = new Store(project());
  const { x } = store.committed.objects[0];
  for (let i = 0; i < 4; i++) store.commit((p) => void (p.objects[0].x -= 0.05), { mergeKey: "nudge" });
  store.undo();
  assert.equal(store.committed.objects[0].x, x);
});

test("удаление помещения убирает его части, мебель и осиротевшие проёмы", () => {
  const data = project();
  const kitchen = data.rooms.find((r) => r.name === "Кухня");
  removeItem(data, { kind: "room", id: kitchen.id });
  assert.ok(!data.rooms.some((r) => r.name === "Кухня"));
  assert.ok(!data.objects.some((o) => o.type === "stove"));
  assert.doesNotThrow(() => parseProject(JSON.stringify(data)));
});

test("очистка убирает название и адрес прежней квартиры", () => {
  const data = project();
  data.meta.address = "Адрес из прежнего проекта";
  const result = clearProject(data) ?? data;
  assert.equal(result.rooms.length, 0);
  assert.notEqual(result.meta?.title, INITIAL.meta.title);
  assert.ok(!result.meta?.address);
});

test("текстовое поле ограничивается, число проверяется", () => {
  const data = project();
  const selection = { kind: "room", id: data.rooms[0].id };
  applyField(data, selection, "name", "я".repeat(500));
  assert.ok(data.rooms[0].name.length <= 80);
  const store = new Store(project());
  assert.ok(store.commit((p) => applyField(p, selection, "w", "не число")).error);
});

test("буква клавиши определяется в любой раскладке", () => {
  assert.equal(letterCode({ key: "я", code: "KeyZ" }), "KeyZ");
  assert.equal(letterCode({ key: "z", code: "KeyY" }), "KeyZ");
});
