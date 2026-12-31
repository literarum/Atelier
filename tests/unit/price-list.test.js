/** Прайс: свои цены, ориентиры, выгрузка и загрузка таблицы. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG } from "../../src/data/catalog.js";
import { demoProject } from "../../src/data/demo-project.js";
import { PRICE_GROUPS } from "../../src/data/price-names.js";
import { GUIDE } from "../../src/data/prices.js";
import { setRate } from "../../src/services/budget-edit.js";
import { compute } from "../../src/services/cost.js";
import { newObject } from "../../src/services/editing.js";
import { fillFromGuide, importPrices, parsePrice, priceCsv, priceRows, scalePrices, startFromZero } from "../../src/services/price-list.js";
import { projectValid } from "../../src/services/validation.js";

const demo = () => demoProject(newObject);

test("в прайсе есть каждый предмет, материал и работа, статьи не повторяются", () => {
  const rows = priceRows(demo());
  assert.equal(new Set(rows.map((r) => r.article)).size, rows.length);
  const known = new Set(rows.map((r) => r.article));
  for (const item of CATALOG.filter((c) => c.group !== "Мастерская")) assert.ok(known.has(`g:${item.type}`), item.name);
  const groups = new Set(PRICE_GROUPS.map(([id]) => id));
  for (const r of rows) {
    assert.ok(groups.has(r.group), r.article);
    assert.ok(r.name && r.unit, r.article);
  }
  // Ориентиры целых разделов каталога показаны у самих предметов.
  for (const key of Object.keys(GUIDE)) if (!/^[mt]:[^.]+$|^g:|^a:|^s:|^o:window|^w:(build|demolish)/.test(key)) assert.ok(known.has(key), `нет в прайсе: ${key}`);
});

test("начало с нуля убирает все цены, своя цена действует, заполнение из ориентиров закрепляет их", () => {
  const p = demo();
  setRate(p, "w:paint", { price: 500, link: "https://example.com/" });
  startFromZero(p);
  projectValid(p);
  assert.equal(compute(p).sum, 0);
  assert.equal(p.budget.rates["w:paint"].link, "https://example.com/");
  const rows = priceRows(structuredClone(p)).filter((r) => r.used);
  assert.ok(fillFromGuide(p, rows) > 20);
  assert.ok(compute(p).sum > 100000);
  const before = compute(p).sum;
  scalePrices(p, priceRows(structuredClone(p)), 10);
  assert.ok(Math.abs(compute(p).sum / before - 1.1) < 0.01);
  projectValid(p);
});

test("цена предмета на заказ из прайса умножается на его размер", () => {
  const p = demo();
  const line = compute(p).lines.find((l) => l.scale && l.article.startsWith("g:"));
  setRate(p, line.article.split(":").slice(0, 2).join(":"), { price: 1000 });
  assert.equal(compute(p).lines.find((l) => l.key === line.key).price, Math.round(1000 * line.scale));
});

test("прайс выгружается и загружается обратно, цена понимает действия", () => {
  assert.equal(parsePrice("1290/1,98"), 651.52);
  assert.equal(parsePrice("1 200 ₽"), 1200);
  assert.equal(parsePrice("500+10%"), 550);
  assert.equal(parsePrice(""), null);
  for (const bad of ["abc", "1/0", "=1+1", "-5"]) assert.throws(() => parsePrice(bad), undefined, bad);
  const p = demo();
  setRate(p, "w:paint", { price: 432.5, note: 'мастер "Иван"; звонить', pack: 2 });
  const text = priceCsv(priceRows(p));
  const q = demo();
  const { count, unknown } = importPrices(q, text, priceRows(q));
  assert.equal(count, 1);
  assert.deepEqual(unknown, []);
  assert.deepEqual(q.budget.rates["w:paint"], p.budget.rates["w:paint"]);
  const own = importPrices(q, "Название,Цена\nПокраска потолка,99\nНет такого,5", priceRows(q));
  assert.deepEqual([own.count, own.unknown, q.budget.rates["w:paintceiling"].price], [1, ["Нет такого"], 99]);
  assert.throws(() => importPrices(q, "а;б\n1;2", []));
});
