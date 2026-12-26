/**
 * Единый расчёт сметы: количество из модели × цена. Своя цена строки важнее цены статьи, та важнее цены коллекции,
 * и только потом — ориентир из открытых прайсов. Если нет ничего, строка остаётся без цены, а итог считается неполным.
 */
import { groupBy, sum } from "../core/utils.js";
import { BUDGET_DEFAULTS, LEVELS, SECTIONS } from "../data/budget-options.js";
import { GUIDE, levels } from "../data/prices.js";
import { quantities } from "./quantities.js";
import { zoneKey } from "./zones.js";

export const budgetOf = (data) => ({ ...BUDGET_DEFAULTS, ...data.budget });
/** Общая статья для всей коллекции: «m:board.oak» → «m:board». */
export const familyOf = (article) => (/^[mt]:[^.]+\.[^.]+$/.test(article ?? "") ? article.split(".")[0] : null);
/** Ориентир для строки. @returns {{key, values, sources, note} | null} */
export function guideOf({ article, guide, scale = 1 }) {
  const key = [article, familyOf(article), guide].find((k) => k && Object.hasOwn(GUIDE, k));
  if (!key) return null;
  const [, sources, note = ""] = GUIDE[key];
  return { key, values: levels(GUIDE[key]).map((v) => Math.round(v * scale)), sources: sources.split(" "), note };
}
const LEVEL_INDEX = Object.fromEntries(LEVELS.map(([key], i) => [key, i]));

function priceOf(line, entry, budget) {
  if (entry?.price !== undefined) return { price: entry.price, source: "line" };
  for (const [source, key] of [["article", line.article], ["family", familyOf(line.article)]]) {
    const own = key && budget.rates?.[key]?.price;
    if (own !== undefined && own !== null) return { price: own, source };
  }
  // Цена предмета на заказ в прайсе указана за метр или квадратный метр.
  const perSize = line.scale && budget.rates?.[line.article?.split(":").slice(0, 2).join(":")]?.price;
  if (perSize !== undefined && perSize !== null && line.scale) return { price: Math.round(perSize * line.scale), source: "article" };
  const guide = budget.guide && guideOf(line);
  if (!guide) return { price: null, source: null };
  return { price: Math.round(guide.values[LEVEL_INDEX[budget.level]] * (1 + budget.adjust / 100)), source: "guide" };
}

/** Назначает строкам цены и суммы. Упаковки округляются по всей закупке статьи, а не по каждой комнате. */
export function priceLines(raw, budget) {
  const settings = { ...BUDGET_DEFAULTS, ...budget };
  const hidden = new Set(settings.off);
  const lines = raw.map((line) => {
    const entry = settings.lines?.[line.key];
    const status = entry?.status ?? line.usual ?? "plan";
    const rate = settings.rates?.[line.article] ?? settings.rates?.[familyOf(line.article)];
    return {
      ...line, ...priceOf(line, entry, settings), status, entry, rate, pack: rate?.pack ?? line.pack, qty: entry?.qty ?? line.qty, computed: line.qty, total: entry?.total,
      off: hidden.has(line.section) || (!settings.works && line.kind === "work"), advance: status === "paid" ? 0 : entry?.paid ?? 0,
    };
  });
  const groups = groupBy(lines.filter((l) => l.pack && !l.off && shared(l)), (l) => l.article);
  for (const group of groups.values()) {
    const need = sum(group, (l) => l.qty);
    const packs = Math.ceil(need / group[0].pack - 1e-6);
    for (const line of group) line.share = (packs * line.pack) / need;
  }
  return lines.map((line) => ({ ...line, sum: sumOf(line) }));
}
/** Сколько строка стоила бы сейчас, если бы её не оплатили. */
export const unitCost = (line) => line.total ?? (line.price === null ? null : Math.round(line.price * line.qty * (line.share ?? 1)));
/** Строка покупается вместе с остальными той же статьи: у неё нет отдельной цены, количества или оплаты. */
const shared = (l) => ["plan", "ordered"].includes(l.status) && l.source !== "line" && l.total === undefined && l.entry?.qty === undefined;
function sumOf(line) {
  if (line.status === "have") return 0;
  if (line.status === "paid" && line.entry?.paid !== undefined) return line.entry.paid;
  return unitCost(line);
}
/** Стоимость набора строк, которых в проекте ещё нет: то, что собирают в мастерской. */
export function quote(data, raw) {
  const lines = priceLines(raw.filter((l) => l.net > 0).map((l) => ({ ...l, qty: l.net })), { ...data.budget, lines: {}, off: [] }).filter((l) => !l.off);
  return { lines, ...summary(lines) };
}
export const isMissing = (line) => !line.off && line.sum === null;
export const paidOf = (line) => (line.off || line.status === "have" ? 0 : line.status === "paid" ? line.sum ?? 0 : line.advance);
export const summary = (lines) => {
  const active = lines.filter((l) => !l.off);
  return { sum: sum(active, (l) => l.sum ?? 0), paid: sum(active, paidOf), missing: active.filter(isMissing).length, count: active.length };
};

const cache = new WeakMap();
/** Полная смета проекта. Проект неизменяем, поэтому результат запоминается. */
export function costOf(data) {
  if (!cache.has(data)) cache.set(data, compute(data));
  return cache.get(data);
}
/** Расчёт без запоминания: для копии проекта, которую ещё правят. */
export function compute(data) {
  const budget = budgetOf(data);
  const raw = [...quantities(data), ...extraLines(budget)];
  const known = new Set(raw.map((l) => l.key));
  const lines = [...priceLines(raw, budget), ...leftovers(budget, known)];
  const all = summary(lines);
  // Резерв нужен на то, что ещё не оплачено.
  const reserve = Math.round((Math.max(0, all.sum - all.paid) * budget.reserve) / 100);
  const total = all.sum + reserve;
  const kinds = Object.fromEntries(["material", "goods", "work"].map((kind) => [kind, summary(lines.filter((l) => l.kind === kind)).sum]));
  return { budget, lines, ...all, kinds, reserve, total, left: total - all.paid, rest: budget.limit === undefined ? null : budget.limit - total, sections: sectionRows(lines, budget), rooms: roomRows(lines, data) };
}

/** Строки, которых нет в модели: доставка, проект, инструменты. */
const extraLines = (budget) => (budget.extra ?? []).map((e) => ({
  key: `extra:${e.id}`, article: `e:${e.id}`, kind: e.kind ?? "goods", section: e.section, room: e.room ?? "", ref: null, extra: e.id, name: e.name, place: "своя строка", net: e.qty, qty: e.qty, waste: 0, unit: e.unit,
}));
/** Оплаченное не исчезает, когда элемент удалили или заменили: деньги уже потрачены. */
function leftovers(budget, known) {
  return Object.entries(budget.lines ?? {}).filter(([key, e]) => !known.has(key) && e.paid > 0).map(([key, entry]) => ({
    key, entry, article: null, kind: entry.kind ?? "goods", section: entry.section ?? "other", room: "", ref: null, orphan: true, name: entry.name ?? "Без названия", place: "убрано с плана",
    net: 1, qty: 1, computed: 1, waste: 0, unit: "усл.", price: entry.paid, source: "line", status: "paid", advance: 0, sum: entry.paid, off: (budget.off ?? []).includes(entry.section ?? "other"),
  }));
}

const sectionRows = (lines, budget) => SECTIONS.map(([id, name, icon]) => {
  const own = lines.filter((l) => l.section === id);
  return { id, name, icon, off: Boolean(budget.off?.includes(id)), total: own.length, ...summary(own) };
}).filter((row) => row.total);

function roomRows(lines, data) {
  const names = new Map(data.rooms.filter((r) => r.label !== false).map((r) => [zoneKey(r), r.name]));
  for (const room of data.rooms) if (!names.has(zoneKey(room))) names.set(zoneKey(room), room.name);
  return [...names, ["", "Вся квартира"]].map(([id, name]) => ({ id, name, ...summary(lines.filter((l) => (names.has(l.room) ? l.room : "") === id)) })).filter((row) => row.count);
}

/** Закупка: одинаковые статьи из всех комнат одной строкой, с запасом и целыми упаковками. */
export function purchases(cost) {
  const active = cost.lines.filter((l) => !l.off && l.status !== "have" && !l.orphan);
  return [...groupBy(active, (l) => l.article).values()].map((group) => {
    const [first] = group;
    const packed = group.filter((l) => l.share);
    const packs = packed.length ? Math.round(sum(packed, (l) => l.qty * l.share) / first.pack) : 0;
    const prices = new Set(group.map((l) => l.price));
    return {
      ...first, key: `article:${first.article}`, group, net: sum(group, (l) => l.net), qty: sum(group, (l) => l.qty), buy: sum(group, (l) => l.qty * (l.share ?? 1)), packs, ...summary(group),
      sum: group.every((l) => l.sum === null) ? null : sum(group, (l) => l.sum ?? 0), mixed: prices.size > 1,
    };
  });
}

/** Строки, относящиеся к выделенному. У помещения — всё, что в нём есть. */
export function linesFor(data, { kind, id, ids }) {
  const { lines } = costOf(data);
  if (kind === "group") return lines.filter((l) => l.ref?.kind === "object" && ids.includes(l.ref.id));
  if (kind !== "room") return lines.filter((l) => l.ref?.kind === kind && l.ref.id === id);
  const room = data.rooms.find((r) => r.id === id);
  return room ? lines.filter((l) => l.room === zoneKey(room)) : [];
}
