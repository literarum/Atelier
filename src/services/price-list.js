/** Прайс: цены всех материалов, изделий и работ в одном списке — и тех, что есть в проекте, и остальных из базы. */
import { groupBy, round, sum } from "../core/utils.js";
import { LEVELS, SCALED, WORK_NAMES } from "../data/budget-options.js";
import { CATALOG } from "../data/catalog.js";
import { PRICE_GROUPS, PRICE_NAMES, WORK_UNITS } from "../data/price-names.js";
import { SURFACES } from "../data/surfaces.js";
import { POINT_KINDS } from "../data/utilities.js";
import { budgetOf, costOf, guideOf } from "./cost.js";
import { setBudget, setRate } from "./budget-edit.js";
import { materialUnit } from "./quantities.js";
import { csv } from "./schedule.js";

const groupId = (article) => ({ h: "b" }[article[0]] ?? article[0]);
const UNIT_OF_SCALE = { w: "м", wd: "м²", wh: "м²" };
const workUnit = new Map(Object.entries(WORK_UNITS).flatMap(([unit, keys]) => keys.map((key) => [`w:${key}`, unit])));

let base = null;
/** Всё, что вообще может попасть в смету. */
function everything() {
  base ??= [
    ...SURFACES.map((s) => ({ article: `m:${s.id}`, name: s.name, unit: materialUnit(s.id), sub: s.group })),
    ...SURFACES.filter((s) => s.use.includes("top")).map((s) => ({ article: `t:${s.id}`, name: `Столешница: ${s.name}`, unit: "м²", sub: "" })),
    ...Object.entries(WORK_NAMES).map(([article, name]) => ({ article, name, unit: workUnit.get(article) ?? "шт.", sub: "" })),
    ...CATALOG.filter((c) => c.group !== "Мастерская").map((c) => {
      const size = SCALED[`${c.group}/${c.sub}`];
      return { article: `g:${c.type}`, name: c.name, unit: size ? UNIT_OF_SCALE[size] : "шт.", sub: `${c.group} · ${c.sub}`, guide: `g:${c.group}/${c.sub}` };
    }),
    ...POINT_KINDS.map((k) => ({ article: `p:${k.id}`, name: k.name, unit: "шт.", sub: k.group })),
    ...PRICE_NAMES.map(([article, name, unit]) => ({ article, name, unit, sub: "" })),
  ];
  return base;
}

/** @returns {{article, name, unit, sub, group, price, rate, guide, qty, sum, used}[]} */
export function priceRows(data) {
  const { lines, budget } = costOf(data);
  const rows = new Map();
  const add = (row) => {
    if (rows.has(row.article)) return;
    const rate = budget.rates?.[row.article];
    const guide = guideOf({ article: row.article, guide: row.guide, scale: row.scale });
    rows.set(row.article, { qty: 0, sum: 0, used: false, sub: "", ...row, group: groupId(row.article), rate, price: rate?.price ?? null, guide: guide?.values ?? null });
  };
  for (const [article, group] of groupBy(lines.filter((l) => l.article && !l.extra), (l) => l.article)) {
    const [first] = group;
    add({ article, name: first.scale ? `${first.name}, ${first.place}` : first.name, unit: first.unit, guide: first.guide, scale: first.scale, qty: round(sum(group, (l) => l.qty), 2), sum: sum(group,
      (l) => l.sum ?? 0), used: true, now: first.price });
  }
  everything().forEach(add);
  // Цены из чужого прайса сохраняются, даже если предмета в этой версии нет.
  for (const article of Object.keys(budget.rates ?? {})) if (/^[a-z]:/.test(article)) add({ article, name: article.slice(2), unit: "" });
  const order = new Map(PRICE_GROUPS.map(([id], i) => [id, i]));
  return [...rows.values()].sort((a, b) => (order.get(a.group) ?? 99) - (order.get(b.group) ?? 99) || Number(b.used) - Number(a.used));
}

/** «1290/1,98» — цена за упаковку делится на её площадь; «100*1,2», «500+10%». @returns {number | null} */
export function parsePrice(raw) {
  const text = String(raw).replace(/[\s\u00a0₽]/g, "").replaceAll(",", ".");
  if (!text) return null;
  const match = /^(\d+(?:\.\d+)?)(?:([*/x×])(\d+(?:\.\d+)?)|([+-])(\d+(?:\.\d+)?)%)?$/.exec(text);
  if (!match) throw Error("Введите цену числом. Можно с действием: 1290/1,98, 100*1,2 или 500+10%");
  const [, a, sign, b, plus, share] = match;
  const value = sign ? (sign === "/" ? a / b : a * b) : plus ? a * (1 + (plus === "+" ? 1 : -1) * share / 100) : Number(a);
  if (!Number.isFinite(value) || value < 0 || value > 1e8) throw Error("Такой цены быть не может");
  return round(value, 2);
}

/** Своя цена на каждую показанную статью: из ориентира, с поправкой или пусто. */
export function fillFromGuide(project, rows) {
  const { level, adjust } = budgetOf(project);
  const at = LEVELS.findIndex(([id]) => id === level);
  let count = 0;
  for (const row of rows) {
    if (row.price !== null || !row.guide) continue;
    setRate(project, row.article, { price: Math.round(row.guide[at] * (1 + adjust / 100)) });
    count += 1;
  }
  return count;
}
export function scalePrices(project, rows, percent) {
  const own = rows.filter((r) => r.price !== null);
  for (const row of own) setRate(project, row.article, { price: round(row.price * (1 + percent / 100), 2) });
  return own.length;
}
export const clearPrices = (project, rows) => rows.forEach((row) => row.rate?.price !== undefined && setRate(project, row.article, { price: undefined }));
/** Всё с нуля: ни ориентиров, ни прежних цен. Ссылки, заметки, количества и оплаты остаются. */
export function startFromZero(project) {
  const drop = (rows, keys) => Object.fromEntries(Object.entries(rows ?? {}).map(([key, row]) => [key, Object.fromEntries(Object.entries(row).filter(([k]) => !keys.includes(k)))]).filter(([,
    row]) => Object.keys(row).length));
  setBudget(project, { guide: false, rates: drop(project.budget?.rates, ["price"]), lines: drop(project.budget?.lines, ["price", "total"]) });
}

// --- обмен -------------------------------------------------------------------

const HEAD = ["Статья", "Название", "Единица", "Цена", "Упаковка", "Ссылка", "Заметка", "Ориентир от", "Ориентир до", "Нужно в проекте"];
const number = (v) => (v === null || v === undefined ? "" : String(v).replace(".", ","));
export const priceCsv = (rows) => csv([HEAD, ...rows.map((r) => [
  r.article, r.name, r.unit, number(r.price), number(r.rate?.pack), r.rate?.link ?? "", r.rate?.note ?? "", number(r.guide?.[0]), number(r.guide?.[2]), r.used ? number(r.qty) : ""])]);

/** Разбор CSV с кавычками; разделитель — точка с запятой, запятая или табуляция. */
export function parseCsv(text) {
  const [head] = text.replace(/^\ufeff/, "").split("\n", 1);
  const mark = [";", "\t", ","].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = [[""]];
  let quoted = false;
  const source = text.replace(/^\ufeff/, "");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    const row = rows.at(-1);
    if (quoted) {
      if (c === '"' && source[i + 1] === '"') row[row.length - 1] += source[++i];
      else if (c === '"') quoted = false;
      else row[row.length - 1] += c;
    } else if (c === '"') quoted = true;
    else if (c === mark) row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.filter((r) => r.some(Boolean));
}
/** Читает прайс: по статье, а если её нет — по точному названию. @returns {{count, unknown: string[]}} */
export function importPrices(project, text, rows) {
  const [head, ...body] = parseCsv(text);
  const at = (names) => head.findIndex((h) => names.includes(h.trim().toLowerCase()));
  const [article, name, price, pack, link, note] = [["статья", "код"], ["название", "наименование", "товар", "позиция"], ["цена", "стоимость", "цена, ₽"], ["упаковка"], ["ссылка"], ["заметка", "примечание"]].map(at);
  if (price < 0 || (article < 0 && name < 0)) throw Error("В первой строке нужны столбцы «Статья» или «Название» и «Цена»");
  const byArticle = new Set(rows.map((r) => r.article));
  const byName = new Map(rows.map((r) => [r.name.toLowerCase(), r.article]));
  const unknown = [];
  let count = 0;
  for (const row of body) {
    const cell = (i) => (i >= 0 ? (row[i] ?? "").trim() : "");
    const key = byArticle.has(cell(article)) ? cell(article) : byName.get(cell(name).toLowerCase());
    if (!key) {
      unknown.push(cell(name) || cell(article));
      continue;
    }
    // Прайс наш, но ячейки мог править кто угодно: формулы и лишние знаки не проходят.
    const value = parsePrice(cell(price));
    const patch = { ...(value !== null && { price: value }), ...(cell(pack) && { pack: parsePrice(cell(pack)) }), ...(cell(link) && { link: cell(link).slice(0, 500) }), ...(cell(note) && {
      note: cell(note).slice(0, 200) }) };
    if (!Object.keys(patch).length) continue;
    setRate(project, key, patch);
    count += 1;
  }
  return { count, unknown };
}
