/** Смета настроенных дверей, окон и погонажа: каждое отличие от обычного изделия — отдельная строка со своей ценой. */
import { round } from "../core/utils.js";
import { DOOR_FIT, WINDOW_FIT } from "../data/fit-options.js";
import { CORNICES, PLINTHS } from "../data/materials.js";
import { trimOf, trimUsual } from "./finish.js";

const lists = (sections) => new Map(sections.flatMap(([, fields]) => fields).filter(([, , list]) => Array.isArray(list)).map(([key, , list]) => [key, new Map(list)]));
const DOOR = lists(DOOR_FIT);
const WINDOW = lists(WINDOW_FIT);
const mm = (v) => Math.round(v * 1000);
const low = (text) => text.toLowerCase();

/** Вид, ширина и толщина наличника меняют цену: у каждого сочетания своя статья. */
function casing({ width, height, fit }) {
  if (!["casing", "casingW", "casingT", "casingAt"].some((key) => fit[key] !== undefined) || fit.casing === "none") return [];
  const form = fit.casing ?? "flat";
  const size = [mm(fit.casingW ?? 0.07), mm(fit.casingT ?? 0.012)];
  const sides = (fit.casingAt ?? "both") === "both" ? 2 : 1;
  return [[`casing:${form}:${size.join("x")}`, `Наличник: ${low(DOOR.get("casing").get(form))}, ${size.join(" × ")} мм`, sides * (2 * height + width + 2 * (fit.casingW ?? 0.07)), "м", 10]];
}
/** [ключ настройки, что купить] — штучная фурнитура, которой нет у обычной двери. */
const HARDWARE = [["lever", "Дверная ручка"], ["lock", "Запирание"], ["hinges", "Петли"], ["threshold", "Порог"], ["stopper", "Ограничитель"]];
function doorParts(o, leaves) {
  const { fit } = o;
  const parts = casing(o);
  for (const [key, title] of HARDWARE) {
    const value = fit[key];
    if (value === undefined || value === "none") continue;
    const count = key === "hinges" ? (fit.hingeN ?? 2) * leaves : key === "threshold" ? 1 : leaves;
    parts.push([`${key}:${value}`, `${title}: ${low(DOOR.get(key).get(value))}`, count, "шт.", 0]);
  }
  if (fit.eye) parts.push(["eye", "Дверной глазок", 1, "шт.", 0]);
  if (fit.transom > 0) parts.push(["transom", `Фрамуга над дверью, ${mm(fit.transom)} мм`, round(o.width * fit.transom, 3), "м²", 0]);
  return parts;
}
function windowParts(o) {
  const { fit } = o;
  const parts = [];
  if (fit.net) parts.push(["net", "Москитная сетка", 1, "шт.", 0]);
  if (fit.valve) parts.push(["valve", "Приточный клапан", 1, "шт.", 0]);
  if (fit.bars && fit.bars !== "none") parts.push([`bars:${fit.bars}`, `Раскладка на окне: ${low(WINDOW.get("bars").get(fit.bars))}`, round(o.width * o.height, 3), "м²", 0]);
  if (fit.reveal && fit.reveal !== "paint") parts.push([`reveal:${fit.reveal}`, `Откосы: ${WINDOW.get("reveal").get(fit.reveal)}`, 2 * o.height + o.width, "м", 5]);
  if (["board", "boardT", "boardW"].some((key) => fit[key] !== undefined) && fit.board !== 0) {
    const size = [mm(fit.board ?? 0.05), mm(fit.boardT ?? 0.026)];
    parts.push([`board:${size.join("x")}`, `Подоконник: вылет ${size[0]} мм, толщина ${size[1]} мм`, o.width + 2 * (fit.boardW ?? 0.05), "м", 0]);
  }
  if (fit.lever && fit.lever !== "usual") parts.push([`winlever:${fit.lever}`, `Оконная ручка: ${low(WINDOW.get("lever").get(fit.lever))}`, 1, "шт.", 0]);
  return parts;
}
/** Ориентир цены один на все размеры и рисунки детали, кроме откосов: там важен материал. */
const guideFor = (id) => `o:${id.startsWith("reveal:") ? id : id.split(":")[0]}`;
/** @param base общие поля строки проёма @param leaves сколько полотен у двери */
export function fitLines(o, base, leaves) {
  if (!o.fit) return [];
  return (o.kind === "window" ? windowParts(o) : doorParts(o, leaves)).map(([id, name, net, unit, waste]) => ({
    ...base, usual: "plan", key: `opening:${o.id}:o:${id}`, article: `o:${id}`, guide: guideFor(id), kind: "goods", name, net, unit, waste,
  }));
}

/** Размер и профиль попадают в название и статью, только если отличаются от обычных. */
function trimTitle(name, own, usual, form) {
  const changed = own.h !== usual[0] || own.d !== usual[1];
  const size = `${mm(own.h)}x${mm(own.d)}`;
  // «80 мм» в обычном названии спорило бы с настроенным размером.
  const title = changed ? name.replace(/ \d+ мм/, "") : name;
  return { name: `${title}${changed ? `, ${mm(own.h)} × ${mm(own.d)} мм` : ""}${form ? `, ${form}` : ""}`, suffix: changed ? `:${size}` : "" };
}
const PLINTH_FORMS = { round: "скруглённый", classic: "классический", step: "ступенчатый", cable: "с кабель-каналом", flush: "вровень со стеной", shadow: "теневой" };
/** Плинтус и карниз помещения для сметы. @returns {{plinth, cornice}} статья и название каждого или null */
export function trimGoods(room) {
  const { plinth, cornice } = trimOf(room);
  const usual = trimUsual(room);
  const title = (list, kind) => list.find(([key]) => key === kind)?.[1] ?? "";
  const result = { plinth: null, cornice: null };
  if (plinth) {
    const kind = room.plinth ?? "mid";
    const { name, suffix } = trimTitle(`Плинтус ${title(PLINTHS, kind)}`, plinth, [usual.plinthH, usual.plinthD], PLINTH_FORMS[plinth.form]);
    result.plinth = { article: `s:plinth:${kind}${PLINTH_FORMS[plinth.form] ? `:${plinth.form}` : ""}${suffix}`, name, lit: plinth.lit };
  }
  if (cornice) {
    const { name, suffix } = trimTitle(`Карниз: ${low(title(CORNICES, cornice.form))}`, cornice, [usual.corniceH, usual.corniceD]);
    result.cornice = { form: cornice.form, article: `s:cornice:${cornice.form}${suffix}`, name };
  }
  return result;
}
