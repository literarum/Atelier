/** Общие части сметы: суммы, количество, подписи источника цены и короткий список стоимости. */
import { html } from "../../core/html.js";
import { fmt, plural, round } from "../../core/utils.js";

export const money = (value) => `${fmt(value, 0)}\u00a0₽`;
export const quantity = (value, unit) => `${fmt(value, Number.isInteger(round(value, 2)) ? 0 : value >= 100 ? 1 : 2)}\u00a0${unit}`;
export const missingText = (count) => `${count} ${plural(count, ["строка", "строки", "строк"])} без цены`;
export const lineCount = (count) => `${count} ${plural(count, ["строка", "строки", "строк"])}`;

/** Откуда взялась цена. */
export const sourceName = ({ source, orphan }) => (orphan ? "оплачено ранее" : { line: "своя цена строки", article: "своя цена", family: "своя цена коллекции", guide: "ориентир" }[source] ?? "нет данных");
/** Сумма группы: если цен нет ни у одной строки, ноль ввёл бы в заблуждение. */
export const groupSum = ({ sum, missing, count }) => (missing && missing === count ? "нет цен" : money(sum));
export const sumText = (line) => (line.status === "have" ? "уже есть" : line.sum === null ? "нет цены" : money(line.sum));
export const perUnit = (line) => (line.total !== undefined ? "цена за всё" : line.price === null ? quantity(line.qty, line.unit) : `${quantity(line.qty, line.unit)} × ${money(line.price)}`);

/** Короткая таблица «что — сколько стоит» для панели свойств и мастерских. */
export const costStats = (rows, { sum, missing }) => html`<dl class="stats">${rows.map(([name, value]) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`)}
  <div class="stats__total"><dt>Итого${missing > 0 && html`<small>${missingText(missing)}</small>`}</dt><dd>${money(sum)}</dd></div></dl>`;
export const quoteSection = (title, { lines, ...total }) => html`<section><h3 class="label">${title}</h3>
  ${costStats(lines.map((l) => [html`${l.name}<small>${perUnit(l)}</small>`, sumText(l)]), total)}
  <p class="hint">Цены берутся из сметы проекта. Там их можно заменить своими.</p></section>`;
