/** Правки сметы и проверка её данных: раздел проекта budget может прийти из чужого файла. */
import { finite } from "../core/utils.js";
import { BUDGET_LIMITS, KINDS, LEVELS, LINE_STATUSES, NORMS, PREPARATION, SECTION_MAP, UNITS } from "../data/budget-options.js";

const isRecord = (v) => Boolean(v && typeof v === "object" && !Array.isArray(v));
const optional = (value, check) => value === undefined || check(value);
const money = (v) => finite(v) && v >= 0 && v <= BUDGET_LIMITS.price;
const quantity = (v) => finite(v) && v > 0 && v <= BUDGET_LIMITS.qty;
const within = (min, max) => (v) => finite(v) && v >= min && v <= max;
const short = (max = BUDGET_LIMITS.text) => (v) => typeof v === "string" && v.length <= max;
const listed = (list) => (v) => list.some(([key]) => key === v);
const flag = (v) => typeof v === "boolean";
const subset = (list) => (v) => Array.isArray(v) && v.length <= list.length && v.every(listed(list));
/** Ссылка на товар открывается из сметы, поэтому допускаются только обычные адреса сайтов. */
export const linkValid = (v) => {
  if (!short(BUDGET_LIMITS.link)(v)) return false;
  try {
    return ["http:", "https:"].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};
const shape = (value, rules) => isRecord(value) && Object.keys(value).every((key) => Object.hasOwn(rules, key)) && Object.entries(rules).every(([key, check]) => optional(value[key], check));
const SECTION_LIST = [...SECTION_MAP.keys()].map((key) => [key]);

/** Ссылки только к этой строке: карточки в разных магазинах, мастер, доставка. */
const linksValid = (v) => Array.isArray(v) && v.length <= BUDGET_LIMITS.links && v.every((l) => shape(l, { url: linkValid, name: short() }) && l.url !== undefined);
/** Разбирает список «Название https://…», по одной ссылке в строке. @returns {{url, name?}[] | undefined} */
export function parseLinks(text) {
  const list = text.split("\n").map((row) => row.trim()).filter(Boolean).map((row) => {
    const [, name, raw] = row.match(/^(.*?)[\s—–-]*(\S+)$/);
    const url = /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`;
    if (!/\.\S/.test(raw) || !linkValid(url)) throw Error(`Не похоже на ссылку: «${row.slice(0, 60)}»`);
    return { url, ...(name.trim() && { name: name.trim().slice(0, BUDGET_LIMITS.text) }) };
  });
  if (list.length > BUDGET_LIMITS.links) throw Error(`К одной строке можно добавить до ${BUDGET_LIMITS.links} ссылок`);
  return list.length ? list : undefined;
}
export const writeLinks = (links = []) => links.map(({ name, url }) => [name, url].filter(Boolean).join(" ")).join("\n");
export const linkTitle = ({ name, url }) => name ?? new URL(url).hostname.replace(/^www\./, "");

const COMMON = { price: money, link: linkValid, note: short() };
const RATE = { ...COMMON, pack: quantity };
const LINE = {
  ...COMMON, memo: short(BUDGET_LIMITS.memo), links: linksValid, total: money, qty: quantity, paid: money, status: listed(LINE_STATUSES), name: short(), section: listed(SECTION_LIST),
    kind: listed(Object.entries(KINDS)), mode: listed([["parts"], ["whole"]]),
};
const EXTRA = {
  id: (v) => short(64)(v) && /^[\w-]+$/.test(v), name: (v) => short()(v) && Boolean(v.trim()),
  section: listed(SECTION_LIST), room: short(100), kind: listed(Object.entries(KINDS)), qty: quantity, unit: (v) => UNITS.includes(v),
};
const REQUIRED = ["id", "name", "section", "qty", "unit"];
const BUDGET = {
  limit: money, level: listed(LEVELS), reserve: within(0, 100), adjust: within(-90, 500), works: flag, guide: flag, off: subset(SECTION_LIST), prepare: subset(PREPARATION),
  norms: (v) => shape(v, Object.fromEntries(Object.entries(NORMS).map(([key, [, , , min, max]]) => [key, within(min, max)]))),
  rates: (v) => table(v, BUDGET_LIMITS.rates, RATE), lines: (v) => table(v, BUDGET_LIMITS.lines, LINE),
  extra: (v) => Array.isArray(v) && v.length <= BUDGET_LIMITS.extra && v.every((e) => shape(e, EXTRA) && REQUIRED.every((key) => e[key] !== undefined))
    && new Set(v.map((e) => e.id)).size === v.length,
};
const table = (v, limit, rules) => isRecord(v) && Object.keys(v).length <= limit && Object.entries(v).every(([key, row]) => key.length <= 300 && shape(row, rules));
export const budgetValid = (budget) => budget === undefined || shape(budget, BUDGET);

// --- правки -------------------------------------------------------------------

/** Записывает поля; пустое значение удаляет поле, а опустевшая запись исчезает целиком. */
function patchRow(rows, key, patch) {
  const next = { ...rows?.[key], ...patch };
  for (const [name, value] of Object.entries(next)) if (value === undefined || value === null || value === "") delete next[name];
  const result = { ...rows, [key]: next };
  if (!Object.keys(next).length) delete result[key];
  return result;
}
const store = (project, key, value) => {
  const empty = value === undefined || value === null || (typeof value === "object" && !Object.keys(value).length);
  project.budget = { ...project.budget, [key]: value };
  if (empty) delete project.budget[key];
  if (!Object.keys(project.budget).length) delete project.budget;
};
export const setBudget = (project, patch) => {
  for (const [key, value] of Object.entries(patch)) store(project, key, value);
};
export const setRate = (project, article, patch) => store(project, "rates", patchRow(project.budget?.rates, article, patch));
/** Вместе с оплатой запоминаются название и раздел: они понадобятся, если элемент удалят. */
export function setLine(project, line, patch) {
  const money = patch.paid > 0 ? { name: line.name.slice(0, BUDGET_LIMITS.text), section: line.section, kind: line.kind } : {};
  store(project, "lines", patchRow(project.budget?.lines, line.key, { ...money, ...patch }));
}
/** Статус «Оплачено» закрепляет нынешнюю сумму строки, остальные её освобождают. */
export function setStatus(project, line, status) {
  if (status === "paid") setLine(project, line, { status, paid: line.sum });
  else setLine(project, line, { status: status === (line.usual ?? "plan") ? undefined : status, ...(line.status === "paid" && { paid: undefined, name: undefined, section: undefined, kind: undefined }) });
}
export function dropLine(project, key) {
  const { [key]: dropped, ...lines } = project.budget?.lines ?? {};
  if (dropped) store(project, "lines", lines);
}
export const addExtra = (project, extra, price) => {
  store(project, "extra", [...(project.budget?.extra ?? []), extra]);
  if (price !== undefined) setLine(project, { key: `extra:${extra.id}` }, { price });
};
export function removeExtra(project, id) {
  store(project, "extra", (project.budget?.extra ?? []).filter((e) => e.id !== id));
  dropLine(project, `extra:${id}`);
}
export const changeExtra = (project, id, patch) => store(project, "extra", project.budget.extra.map((e) => (e.id === id ? { ...e, ...patch } : e)));
/** Свой предмет узнаётся по названию: переименование не должно терять его цену. */
export function renameArticle(project, from, to) {
  const rates = project.budget?.rates;
  if (rates?.[from] && !rates[to]) store(project, "rates", { ...rates, [to]: rates[from] });
}
