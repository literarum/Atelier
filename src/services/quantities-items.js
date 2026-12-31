/** Строки сметы для предметов: готовое изделие, кухня по модулям, корпусная мебель по деталировке, столешницы и установка. */
import { round, sum } from "../core/utils.js";
import {
  FRONT_KIND, FRONT_NAMES, NO_GUIDE, PRICED_MODELS, PRICED_TYPES, SCALED, SECTION_OF, UNPRICED_MODELS, WORK_BY_MODEL, WORK_BY_SUB, WORK_BY_TYPE, WORK_NAMES,
} from "../data/budget-options.js";
import { CATALOG_MAP, itemName } from "../data/catalog.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { cutList } from "./cabinet.js";
import { furnish } from "./furnish.js";
import { kitchenWorktops, worktopReport } from "./worktop.js";

const idOf = (mat) => mat?.id ?? mat;
const collectionOf = (mat) => SURFACE_MAP.get(idOf(mat))?.collection ?? "";
const work = (key, article, fields) => ({ key: `${key}:${article}`, article, kind: "work", name: WORK_NAMES[article], waste: 0, ...fields });
const metres = (v) => String(round(v, 2)).replace(".", ",");

/** Свой предмет узнаётся по названию: одинаковые стоят одинаково. */
export const customArticle = (o) => `x:${itemName(o).trim().toLowerCase()}`;
/** Корпусную мебель можно посчитать двумя способами; собранная в мастерской по умолчанию считается по деталям. */
export const partsMode = (o, budget) => (budget?.lines?.[`object:${o.id}`]?.mode ?? (o.build ? "parts" : "whole")) === "parts";

export function objectLines(o, room, budget) {
  const item = CATALOG_MAP.get(o.type);
  const spec = furnish(o);
  const [model] = spec.model;
  const path = `${item.group}/${item.sub}`;
  const base = { section: SECTION_OF[path] ?? SECTION_OF[item.group] ?? "other", room, ref: { kind: "object", id: o.id }, place: itemName(o) };
  const key = `object:${o.id}`;
  if (model === "kitchenrun") return kitchenLines(o, spec, base, key);
  if (model === "worktop") return worktopLines([spec.size.worktop], topMaterial(spec), base, key);
  const tops = o.worktop ? worktopLines([spec.size.worktop], topMaterial(spec), base, key) : [];
  const install = installation(o, item, spec.model, path);
  const works = install ? [work(key, install, { ...base, net: install === "w:cornice" ? o.w : 1, unit: install === "w:cornice" ? "м" : "шт." })] : [];
  if (model === "cabinet" && partsMode(o, budget)) return [...cabinetLines(spec, base, key), ...tops, ...works];
  const size = NO_GUIDE.has(rootOf(item)) ? "" : SCALED[path];
  const scale = size && round([...size].reduce((v, side) => v * o[side], 1), 3);
  const custom = o.type === "custom";
  const goods = {
    ...base, key, kind: "goods", name: itemName(o), place: `${metres(o.w)} × ${metres(o.d)} × ${metres(o.h)} м`, net: 1, waste: 0, unit: "шт.",
    article: custom ? customArticle(o) : `g:${o.type}${scale ? `:${[...size].map((side) => round(o[side], 2)).join("x")}` : ""}`,
    guide: guideOf(item, spec.model, path), ...(scale && { scale }),
  };
  return [goods, ...tops, ...works];
}
/** Готовое исполнение ценится и монтируется как предмет, на котором оно основано. */
const rootOf = (item) => item.from ?? item.type;
function guideOf(item, [model, params], path) {
  if (item.type === "custom" || NO_GUIDE.has(rootOf(item)) || UNPRICED_MODELS.has(model)) return null;
  if (params.auto === "vanity") return "a:vanity";
  if (PRICED_TYPES.includes(rootOf(item))) return `g:${rootOf(item)}`;
  return PRICED_MODELS.includes(model) ? `a:${model}` : `g:${path}`;
}
function installation(o, item, [model, params], path) {
  if (Object.hasOwn(WORK_BY_TYPE, rootOf(item))) return WORK_BY_TYPE[rootOf(item)];
  if (params.auto === "vanity") return "w:basin";
  return WORK_BY_MODEL[model] ?? WORK_BY_SUB[path] ?? (model === "cabinet" ? "w:assembly" : null);
}
const topMaterial = ({ mats }) => idOf(mats.top ?? mats.main);

// --- столешницы -------------------------------------------------------------

export function worktopLines(specs, material, base, key) {
  const surface = SURFACE_MAP.get(material);
  return specs.filter(Boolean).flatMap((spec, i) => {
    const report = worktopReport(spec, material);
    const own = `${key}:top${i || ""}`;
    const edge = report.lengths.open + report.lengths.fall;
    return [
      {
        ...base, key: `${own}:${material}`, article: `t:${material}`, kind: "material", waste: 0, unit: "м²", surface: material,
        name: `Столешница: ${surface.name}`, net: report.outer + report.extra,
      },
      work(own, "w:topcut", { ...base, net: report.cuts, unit: "шт." }), work(own, "w:topedge", { ...base, net: edge, unit: "м" }), work(own, "w:topfit", { ...base, net: 1, unit: "шт." }),
    ];
  });
}

// --- кухня по модулям --------------------------------------------------------

/** Модуль → [вид техники, название, работа]. */
const DEVICES = {
  sink: [["sink", "Мойка", "w:sink"], ["faucet", "Смеситель для кухни", "w:tap"]],
  hob: [["hob", "Варочная панель", "w:hob"], ["oven", "Духовой шкаф", "w:oven"]],
  dishwasher: [["dishwasher", "Посудомоечная машина", "w:dishwasher"]], washer: [["washer", "Стиральная машина", "w:washer"]], fridge: [["fridge", "Холодильник", null]],
};
function kitchenLines(o, spec, base, key) {
  const length = sum(o.modules.filter((m) => !["fridge", "washer"].includes(m.kind)), (m) => m.w);
  const front = FRONT_KIND.get(collectionOf(spec.mats.front)) ?? "other";
  const devices = o.modules.flatMap((m, i) => (DEVICES[m.kind] ?? []).flatMap(([kind, name, install]) => {
    const own = { ...base, section: kind === "sink" || kind === "faucet" ? "kitchen" : "tech", net: 1, unit: "шт." };
    const id = `${key}:${kind}${o.modules.slice(0, i).filter((q) => q.kind === m.kind).length || ""}`;
    return [{ ...own, key: id, article: `a:${kind}`, kind: "goods", name, waste: 0 }, ...(install ? [work(id, install, own)] : [])];
  }));
  const tops = spec.size.worktop ? [spec.size.worktop] : kitchenWorktops(o.modules, o.d);
  return [
    {
      ...base, key, article: `k:${front}`, kind: "goods", name: `${itemName(o)}: шкафы, ${FRONT_NAMES[front]}`, net: length, waste: 0, unit: "м",
      place: `${metres(length)} м, ${o.upper ? "с верхними шкафами" : "только нижние шкафы"}`,
    },
    work(key, "w:kitchen", { ...base, net: length, unit: "м" }), ...worktopLines(tops, topMaterial(spec), base, key), ...devices,
  ];
}

// --- корпусная мебель по деталям ----------------------------------------------

const hardwareArticle = (name) => (/^Петля/.test(name) ? "h:hinge" : /^Направляющая \d/.test(name) ? "h:slide" : `h:${name.toLowerCase()}`);
/** Те же детали, что в деталировке мастерской: плита, фасады, задняя стенка, кромка, фурнитура. */
export function cabinetLines(spec, base, key) {
  const { rows, hardware, edge } = cutList(spec.size.build, spec.size);
  const area = (match) => sum(rows.filter(match), (r) => (r.length * r.width * r.count) / 1e6);
  const front = FRONT_KIND.get(collectionOf(spec.mats.front)) ?? "other";
  const part = (id, article, name, net, unit, kind = "material") => ({ ...base, key: `${key}:${id}`, article, kind, name, net, waste: 0, unit });
  const facade = (r) => r.material === "mdf";
  return [
    part("chip", "b:chip", "ЛДСП с распилом", area((r) => r.material === "chip"), "м²"),
    // Фасад из ЛДСП пилят из той же плиты, что и корпус.
    front === "chip" ? part("front", "b:chip", "Фасады из ЛДСП", area(facade), "м²") : part("front", `b:front:${front}`, `Фасады: ${FRONT_NAMES[front]}`, area(facade), "м²"),
    part("hdf", "b:hdf", "Задняя стенка и дно ящиков, ХДФ", area((r) => r.material === "hdf"), "м²"), part("edge", "b:edge", "Кромка с нанесением", edge, "м"),
    ...hardware.map(({ name, unit, count }) => part(`h:${name}`, hardwareArticle(name), name, count, unit)),
  ];
}
