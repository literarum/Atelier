/** Каталог предметов: раскладывает краткие записи разделов в полные карточки. Габариты в метрах. */
import { BATH } from "./catalog/bath.js";
import { BEDROOM } from "./catalog/bedroom.js";
import { BUILD } from "./catalog/build.js";
import { DRESSING } from "./catalog/dressing.js";
import { EVERYDAY } from "./catalog/everyday.js";
import { FINISHING } from "./catalog/finishing.js";
import { DAILY } from "./catalog/daily.js";
import { DECOR } from "./catalog/decor.js";
import { ENGINEERING } from "./catalog/engineering.js";
import { MOBILITY } from "./catalog/mobility.js";
import { UPKEEP } from "./catalog/upkeep.js";
import { ORNAMENTS } from "./catalog/ornaments.js";
import { LEISURE } from "./catalog/leisure.js";
import { KITCHEN } from "./catalog/kitchen.js";
import { LIGHTS } from "./catalog/lights.js";
import { LIVING } from "./catalog/living.js";
import { MORE } from "./catalog/more.js";
import { SMALL } from "./catalog/small.js";
import { STORAGE } from "./catalog/storage.js";
import { TECH } from "./catalog/tech.js";
import { GLOWLAMPS, TERRACE } from "./catalog/terrace.js";
import { VARIANTS } from "./catalog/variants.js";
import { SURFACE_MAP } from "./surfaces.js";

/** Какую часть модели красит основной материал; для остальных моделей — main, у корпусной мебели — front. */
const TINT = {
  cabinet: "front", kitchenrun: "front", faucet: "metal", showerset: "metal", towelrail: "metal", drainlinear: "metal", bathware: "metal", mirror: "metal", picture: "frame", glowlamp: "metal",
  crib: "legs", bunk: "legs", oven: "metal", laptop: "metal", monitor: "metal",
};
const LAMP_TINT = {
  pendant: { globe: "metal", ring: "metal", rings: "metal", bar: "metal", cluster: "metal", sputnik: "metal", candles: "metal", drum: "shade", paper: "shade" },
  ceilinglamp: { wood: "legs" }, floorlamp: { undefined: "shade", tripod: "shade", arc: "metal", reading: "metal", column: "metal", globe: "metal" },
  tablelamp: { undefined: "shade", globe: "metal" }, sconce: { undefined: "shade", swing: "shade", globe: "metal", bar: "metal" },
};
const tintOf = (gen, { kind }) => LAMP_TINT[gen]?.[kind] ?? (kind === "hamper" ? "main" : TINT[gen]) ?? "main";

/** Предметы, у которых основной материал каталога — это опоры, металл или другая часть: тела main у их модели нет. */
const LEAD = {
  legs: "bed_panel bed_slats bed_cane bed_podium bed_storage bed_canopy bed_lift_oak single_panel kidbed bed_boho bed_minimal bed_box bed_80 toy_easel hanger_tree " +
    "partition partition_dark partition_white fan_ceiling fan_ceiling_wood gym_bars globe globe_lit globe_big chess railway table_moon table_salt table_turned " +
    "table_tripod table_candle floor_shelf playpen_wood",
  metal: "bed_metal bed_black single_metal bed_iron hob_gas radiator_floor shoe_open clotheshorse ceilingdryer lift_dryer wall_dryer bike_hook greenhouse bin_mesh " +
    "airer_tower airer_tower_black airer_wall clock_sun gym_dumbbells pet_crate table_bottle table_cage sconce_reading sconce_candles birdcage meter_cold meter_hot",
  tray: "shower shower_quarter shower_walkin shower_black shower_bronze",
  pipe: "pipe_pp pipe_pair pipe_valve pipe_vert pipe_elbow riser water_node water_node_long",
  copper: "pipe_copper",
  pipegrey: "pipe_sewer",
  plate: "siphon meter_power hatch_plastic",
  steel: "siphon_pipe hammer screwdriver pliers wrench saw level tapemeasure cutter duct_flex filter_steel grater",
  black: "grill tires",
};
const LEADS = new Map(Object.entries(LEAD).flatMap(([slot, types]) => types.split(" ").map((type) => [type, slot])));

/** Растения на плане зелёные, хотя красится у них горшок. */
const PLAN_COLOR = { plant: "#5b8c76" };
/** Куда ставятся мелочи: формы предметов, на которых им место. */
const COUNTER = ["kitchen", "kitchenrun", "cabinet"];
const PLACES = {
  "На столешницу": COUNTER, "Мойки": COUNTER, "Настольные": ["cabinet", "desk", "table", "shelf"], "Компьютеры": ["desk"], "Мелочи": ["table", "cabinet", "roundtable", "desk", "shelf"],
  "Телевизоры и проекторы": ["cabinet"], "Звук": ["cabinet"], "Смесители": ["sink", "cabinet"],
};

const expand = ({ items, group, sub, gen: usual, mats, ...common }) => items.map(([type, name, w, d, h, material, params = {}, own = {}]) => {
  const { gen = usual, mats: extra, ...rest } = own;
  const tint = own.tint ?? LEADS.get(type) ?? common.tint ?? tintOf(gen, params);
  const shape = own.shape ?? common.shape;
  return Object.freeze({
    type, name, group, sub, ...common, w, d, h, model: Object.freeze([gen, params]), tint, material,
    mats: { ...(gen === usual && mats), [tint]: material, ...extra }, color: PLAN_COLOR[gen] ?? SURFACE_MAP.get(material).color, ...rest, shape,
    ...((own.z ?? common.z) && !rest.flat && group !== "Освещение" && PLACES[sub] && gen !== "decor" ? { on: PLACES[sub] } : {}),
    ...(gen === "decor" && (own.z ?? common.z) === 0.75 && { on: PLACES.Мелочи }), ...(sub === "Настольные" && { on: PLACES.Настольные }),
  });
});
const ITEMS = [...LIVING, ...BEDROOM, ...KITCHEN, ...BATH, ...STORAGE, ...TECH, ...LIGHTS, ...DECOR, ...MORE, ...SMALL, ...TERRACE, ...GLOWLAMPS, ...BUILD, ...ENGINEERING, ...MOBILITY,
  ...UPKEEP, ...ORNAMENTS, ...LEISURE, ...DRESSING, ...FINISHING, ...EVERYDAY, ...DAILY].flatMap(expand);

/** Готовое исполнение наследует всё, что не изменено: место, крепление, остальные материалы. */
const variant = (map) => ([from, type, name, w, d, h, material, params, { mats: extra, ...rest } = {}]) => {
  const { model: [gen, usual], ...base } = map.get(from);
  return Object.freeze({
    ...base, ...rest, type, from, name, w, d, h, material, model: Object.freeze([gen, { ...usual, ...params }]), mats: { ...base.mats, [base.tint]: material, ...extra },
    color: PLAN_COLOR[gen] ?? SURFACE_MAP.get(material).color, variants: undefined,
  });
};
/** Исполнения стоят сразу за своей основой, чтобы похожее лежало рядом. */
function withVariants(items) {
  const map = new Map(items.map((item) => [item.type, item]));
  const made = VARIANTS.reduce((rows, row) => rows.set(row[0], [...(rows.get(row[0]) ?? []), row]), new Map());
  return items.flatMap((item) => [item, ...(made.get(item.type) ?? []).map(variant(map))]);
}
export const CATALOG = Object.freeze(withVariants(ITEMS));

/** Свой предмет: название и форму хранит сам предмет, поэтому проект открывается и на чужом устройстве. */
export const CUSTOM_ITEM = Object.freeze({ type: "custom", name: "Свой предмет", group: "Мои предметы", sub: "Мои предметы", room: "Гостиная", w: 1, d: 0.6, h: 0.75, color: "#b5afa3", icon: "box", free: true });
export const CUSTOM_SHAPES = Object.freeze([["box", "Простой блок"], ["sofa", "Диван"], ["armchair", "Кресло"], ["bed", "Кровать"],
  ["table", "Стол"], ["roundtable", "Круглый стол"], ["chair", "Стул"], ["wardrobe", "Шкаф"], ["shelf", "Стеллаж"], ["cabinet", "Тумба"], ["worktop", "Столешница"]]);

export const CATALOG_MAP = new Map([...CATALOG, CUSTOM_ITEM].map((item) => [item.type, item]));
export const itemName = (o) => o.name || CATALOG_MAP.get(o.type).name;
export const itemIcon = (o) => CATALOG_MAP.get(o.type).icon ?? o.type;
export const shapeOf = (o) => o.shape ?? CATALOG_MAP.get(o.type).shape ?? o.type;
export const isLight = (o) => Boolean(CATALOG_MAP.get(o.type).light);
/** Плоское лежит на полу и никому не мешает: ковёр, коврик, трап. */
export const isFlat = (o) => Boolean(CATALOG_MAP.get(o.type).flat);

/** Модули кухни. upper — что стоит над ними по умолчанию. */
export const KITCHEN_MODULES = Object.freeze({
  base: { name: "Тумба", widths: [0.3, 0.4, 0.45, 0.5, 0.6, 0.8] },
  drawers: { name: "Тумба с ящиками", widths: [0.3, 0.4, 0.5, 0.6, 0.8] },
  sink: { name: "Мойка", widths: [0.5, 0.6, 0.8] },
  hob: { name: "Варочная панель и духовка", widths: [0.45, 0.6] },
  dishwasher: { name: "Посудомоечная машина", widths: [0.45, 0.6] },
  washer: { name: "Стиральная машина", widths: [0.6] },
  tall: { name: "Пенал", widths: [0.4, 0.6], tall: true },
  fridge: { name: "Холодильник", widths: [0.6, 0.75], tall: true },
});
export const DEFAULT_KITCHEN = Object.freeze([
  { kind: "fridge", w: 0.6 }, { kind: "sink", w: 0.6 }, { kind: "drawers", w: 0.6 }, { kind: "hob", w: 0.6 },
]);
