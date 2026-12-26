import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetValid, linkTitle, parseLinks, writeLinks } from "../../src/services/budget-edit.js";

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
