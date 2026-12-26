/** Как предмет проекта превращается в модель: генератор, размеры и материалы частей. */
import { CATALOG_MAP, shapeOf } from "../../data/catalog.js";
import { CABINET_MATS } from "../../data/cabinet-options.js";
import { POINT_MODELS } from "../../data/point-models.js";
import { autoCabinet } from "../../services/cabinet-auto.js";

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
};

/** Из чего обычно сделана вещь: сантехника керамическая, техника эмалированная, мебель деревянная. */
const same = (names, mats) => names.map((name) => [name, mats]);
const USUAL = new Map([
  ...same(["fridge", "washer", "dishwasher", "stove", "hood", "microwave", "conditioner", "radiator", "boiler", "breezer", "appliancebox", "device", "oven"], { main: "enamelmatt.white" }),
  ...same(["toilet", "bidet", "basin", "bathtub", "cornerbath", "shower"], { main: "porcelain.white" }),
  ...same(["faucet", "showerset", "drainlinear", "towelrail", "bathextra", "sink"], { main: "metal.chrome" }),
  ...same(["kettle", "coffeemaker", "toaster", "mixer", "multicooker", "airfryer", "tv", "monitor", "laptop", "pc", "speaker", "projector"], { main: "plastic.black" }),
  ...same(["table", "nesting", "cornerdesk", "vanity", "crib", "bunk", "changing", "chair", "stool", "coatrack", "hangers", "shoerack", "console_"], { main: "solid.oak" }),
  ...same(["pendant", "ceilinglamp", "floorlamp", "tablelamp", "sconce", "garland"], { main: "coated.black" }),
  ...same(["rug"], { main: "loop.oat", accent: "loop.graphite" }),
  ...same(["curtain"], { main: "linen.ecru" }),
  ...same(["mirror"], { frame: "metal.steel" }),
  ...same(["picture"], { frame: "solid.oak" }),
  ...same(["plant"], { main: "porcelainmatt.white" }),
]);

/** @returns {{model: [string, object], mats: object, size: {w, d, h, build, modules, upper}}} */
export function furnish(o) {
  const item = CATALOG_MAP.get(o.type);
  const model = (o.build ? ["cabinet", {}] : null) ?? (o.shape ? BY_SHAPE[o.shape] : item.model) ?? BY_SHAPE[shapeOf(o)] ?? ["box", {}];
  const cabinet = model[0] === "cabinet" || model[0] === "kitchenrun";
  const mats = { ...(cabinet ? CABINET_MATS : USUAL.get(model[0])), ...item.mats };
  for (const [slot, value] of Object.entries(o.mats ?? {})) mats[slot] = value;
  const main = item.tint ?? (cabinet ? "front" : "main");
  // Цвет предмета красит основную часть, если для неё не выбран собственный материал.
  if (o.color && !o.mats?.[main] && (o.color !== item.color || !item.model)) mats[main] = { id: mats[main]?.id ?? mats[main], color: o.color };
  return { model, mats, size: { w: o.w, d: o.d, h: o.h, build: buildOf(o, model), modules: o.modules, upper: o.upper } };
}
/** Состав шкафа: собранный пользователем либо подобранный по размерам. */
export const buildOf = (o, model = furnish(o).model) => o.build ?? (model[0] === "cabinet" ? autoCabinet(model[1], o) : undefined);
export const pointModel = (kind) => POINT_MODELS[kind];
