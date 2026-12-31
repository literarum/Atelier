/** Как предмет проекта превращается в модель: генератор, размеры и материалы частей. */
import { finite, isHexColor } from "../core/utils.js";
import { CATALOG_MAP, shapeOf } from "../data/catalog.js";
import { CABINET_MATS } from "../data/cabinet-options.js";
import { kindOf, optionsOf } from "../data/options.js";
import { POINT_MODELS } from "../data/point-models.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { autoCabinet } from "./cabinet-auto.js";
import { worktopOf } from "./worktop.js";

/** Модели для условных форм — ими пользуются «свои предметы» и старые типы. */
const BY_SHAPE = {
  sofa: ["sofa", {}],
  cornersofa: ["cornersofa", {}],
  armchair: ["armchair", {}],
  pouf: ["pouf", { round: true }],
  bed: ["bed", {}],
  singlebed: ["bed", {}],
  crib: ["crib", {}],
  table: ["table", {}],
  roundtable: ["table", { shape: "round", legs: "pedestal" }],
  chair: ["chair", {}],
  barstool: ["stool", {}],
  desk: ["table", { drawers: 1 }],
  wardrobe: ["cabinet", { auto: "wardrobe" }],
  shelf: ["cabinet", { auto: "bookcase" }],
  cabinet: ["cabinet", { auto: "chest" }],
  kitchen: ["kitchenrun", {}],
  kitchenrun: ["kitchenrun", {}],
  fridge: ["fridge", {}],
  stove: ["stove", {}],
  hood: ["hood", {}],
  washer: ["washer", {}],
  sink: ["basin", { kind: "pedestal" }],
  bathtub: ["bathtub", {}],
  cornerbath: ["cornerbath", {}],
  shower: ["shower", {}],
  toilet: ["toilet", {}],
  bidet: ["bidet", {}],
  boiler: ["boiler", {}],
  lamp: ["floorlamp", {}],
  pendant: ["pendant", {}],
  sconce: ["sconce", {}],
  tv: ["tv", {}],
  radiator: ["radiator", {}],
  aircon: ["conditioner", {}],
  piano: ["household", { kind: "piano" }],
  treadmill: ["treadmill", {}],
  rug: ["rug", {}],
  plant: ["plant", { kind: "ficus" }],
  mirror: ["mirror", {}],
  hanger: ["coatrack", {}],
  worktop: ["worktop", {}],
};

/** Из чего обычно сделана вещь: сантехника керамическая, техника эмалированная, мебель деревянная. */
const same = (names, mats) => names.map((name) => [name, mats]);
const USUAL = new Map([
  ...same(["fridge", "washer", "dishwasher", "stove", "hood", "microwave", "conditioner", "radiator", "boiler", "breezer", "appliancebox", "device", "oven"], { main: "enamelmatt.white" }),
  ...same(["toilet", "bidet", "basin", "bathtub", "cornerbath", "shower"], { main: "porcelain.white" }),
  ...same(["faucet", "showerset", "drainlinear", "towelrail", "bathware", "sink"], { main: "metal.chrome" }),
  ...same(["kettle", "coffeemaker", "toaster", "mixer", "multicooker", "airfryer", "tv", "monitor", "laptop", "pc", "speaker", "projector"], { main: "plastic.black" }),
  ...same(["table", "nesting", "cornerdesk", "vanity", "crib", "bunk", "changing", "chair", "stool", "coatrack", "hangers", "shoerack", "console_"], { main: "solid.oak" }),
  ...same(["pendant", "ceilinglamp", "floorlamp", "tablelamp", "sconce", "garland"], { main: "coated.black" }),
  ...same(["rug"], { main: "loop.oat", accent: "loop.graphite" }),
  ...same(["curtain"], { main: "linen.ecru" }),
  ...same(["mirror"], { metal: "metal.steel" }),
  ...same(["picture"], { frame: "solid.oak" }),
  ...same(["plant"], { main: "porcelainmatt.white" }),
  // Цветные детали мелких вещей и техники — пластик, а не ткань.
  ...same(["smallware", "gadget", "cleaner", "digital"], { accent: "plastic.terracotta", accent2: "plastic.sage" }),
]);

/** Генератор модели и его настройки: из каталога, поверх них — выбранные пользователем. */
export function modelOf(o) {
  const [name, params] = (o.build ? ["cabinet", {}] : null) ?? (o.shape ? BY_SHAPE[o.shape] : CATALOG_MAP.get(o.type).model) ?? BY_SHAPE[shapeOf(o)] ?? ["box", {}];
  return [name, o.params ? { ...params, ...o.params } : params];
}
/** Столешница предмета: своя либо из каталога; null — обычная, которую строит сама модель. */
export const topOf = (o, model = modelOf(o)) => worktopOf(o, model[0] === "worktop" ? (model[1].preset ?? "straight") : null);
/** Где у предмета можно заменить столешницу на свою. */
export const takesWorktop = (o, [name, params] = modelOf(o)) => name === "worktop" || name === "kitchenrun" || name === "table" || (name === "cabinet" && (buildOf(o, [name, params])?.top ?? 0) > 0);

const KNOWN = (value, [, , spec]) => (spec === undefined ? typeof value === "boolean" : Array.isArray(spec) ? spec.some(([v]) => v === value) : finite(value) && value >= spec.min && value <= spec.max);
/** Настройки исполнения подходят этому виду предмета. */
export function paramsValid(o) {
  if (o.params === undefined) return true;
  if (!o.params || typeof o.params !== "object" || Array.isArray(o.params)) return false;
  const [name, usual] = modelOf({ ...o, params: undefined });
  const list = optionsOf(name, o.params.kind ?? kindOf(usual));
  return Object.entries(o.params).every(([key, value]) => {
    const option = list.find(([k]) => k === key);
    return option && KNOWN(value, option);
  });
}
/** Материалы частей: { часть: код } либо { часть: { id, color } }. */
export const matValid = (m) => (typeof m === "string" ? SURFACE_MAP.has(m) : Boolean(m && typeof m === "object" && SURFACE_MAP.has(m.id) && (m.color === undefined || isHexColor(m.color))));
export const matsValid = (mats) => mats === undefined || Boolean(mats && typeof mats === "object" && !Array.isArray(mats) &&
  Object.entries(mats).length <= 40 && Object.entries(mats).every(([slot, value]) => /^[a-z]{2,16}\d?$/i.test(slot) && matValid(value)));

/** У открытой мебели корпус виден целиком: он одного материала с фасадами, пока не назначен свой. */
const OPEN_FRONT = new Set(["bookcase", "bookdoors", "vitrine", "wallopen", "openwardrobe", "wine", "bench"]);

/** @returns {{model: [string, object], mats: object, size: {w, d, h, build, modules, upper}}} */
export function furnish(o) {
  const item = CATALOG_MAP.get(o.type);
  const model = modelOf(o);
  const cabinet = model[0] === "cabinet" || model[0] === "kitchenrun";
  const mats = { ...(cabinet ? CABINET_MATS : USUAL.get(model[0])), ...item.mats };
  if (OPEN_FRONT.has(model[1].auto) && !item.mats?.main) mats.main = mats.front;
  for (const [slot, value] of Object.entries(o.mats ?? {})) mats[slot] = value;
  const main = item.tint ?? (cabinet ? "front" : "main");
  // Цвет предмета красит основную часть, если для неё не выбран собственный материал.
  if (o.color && !o.mats?.[main] && (o.color !== item.color || !item.model)) mats[main] = { id: mats[main]?.id ?? mats[main], color: o.color };
  return { model, mats, size: { w: o.w, d: o.d, h: o.h, z: o.z, build: buildOf(o, model), modules: o.modules, upper: o.upper, worktop: topOf(o, model) ?? undefined, mirror: o.mirror || undefined } };
}
/** Состав шкафа: собранный пользователем либо подобранный по размерам. */
export const buildOf = (o, model = modelOf(o)) => o.build ?? (model[0] === "cabinet" ? autoCabinet(model[1], o) : undefined);
export const pointModel = (kind) => POINT_MODELS[kind];
