/** Слои: у каждого своя видимость на плане и в 3D, прозрачность и замок. Мебель делится по разделам каталога. */
import { LAYERS, SCENE_LAYERS } from "../core/constants.js";
import { CATALOG_MAP } from "../data/catalog.js";

/** Слои самой планировки: ключ совпадает с общим выключателем в настройках. */
export const BASE_LAYERS = Object.freeze([["walls", "Стены"], ["openings", "Двери и окна"], ["utilities", "Электрика и сантехника"]]);
const OF_KIND = Object.freeze({ wall: "walls", opening: "openings", point: "utilities" });
export const VIEWS = Object.freeze([["plan", "На плане"], ["scene", "В 3D"]]);

export const layerOf = (kind, item) => (kind === "object" ? `g:${CATALOG_MAP.get(item.type).group}` : OF_KIND[kind]);
/** Доля видимости 0…1: 0 — слой скрыт. */
export const shareOf = (settings, layer, view) => settings.layers?.[layer]?.[view] ?? 1;
export const isLockedLayer = (settings, layer) => Boolean(settings.layers?.[layer]?.lock);
export const objectShare = (settings, o, view) => (settings.furniture ? shareOf(settings, layerOf("object", o), view) : 0);
/** Предметы, которые видны в этом виде. */
export const shownObjects = ({ settings, objects }, view) => objects.filter((o) => objectShare(settings, o, view) > 0);
/** Можно ли взять элемент мышью: слой виден и не закрыт замком. */
export const canPick = (settings, kind, item, view) => {
  const layer = layerOf(kind, item);
  return !layer || ((kind === "object" ? objectShare(settings, item, view) : shareOf(settings, layer, view)) > 0 && !isLockedLayer(settings, layer));
};

/** Разделы мебели, которые есть в проекте: [{id, name, count}]. */
export function furnitureLayers(objects) {
  const counts = new Map();
  for (const o of objects) {
    const { group } = CATALOG_MAP.get(o.type);
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => a[0].localeCompare(b[0], "ru")).map(([name, count]) => ({ id: `g:${name}`, name, count }));
}

/** Меняет одно свойство слоя; слой без отличий от обычного не хранится. */
export function setLayer(settings, id, patch) {
  const next = { ...settings.layers?.[id], ...patch };
  for (const [view] of VIEWS) if (next[view] === 1) delete next[view];
  if (!next.lock) delete next.lock;
  settings.layers = { ...settings.layers, [id]: next };
  if (!Object.keys(next).length) delete settings.layers[id];
  if (!Object.keys(settings.layers).length) delete settings.layers;
}
const isBase = (id) => BASE_LAYERS.some(([key]) => key === id);
export const seenLayer = (settings, id, view) => (!isBase(id) || settings[id]) && shareOf(settings, id, view) > 0;
export function toggleLayer(settings, id, view) {
  if (isBase(id) && !settings[id]) {
    // Слой был выключен целиком: второй вид остаётся скрытым, пока его не включат отдельно.
    settings[id] = true;
    for (const [other] of VIEWS) setLayer(settings, id, { [other]: other === view ? 1 : 0 });
  } else setLayer(settings, id, { [view]: shareOf(settings, id, view) ? 0 : 1 });
}
/** Оставляет видимым один раздел мебели; повторное нажатие возвращает остальные. */
export function soloLayer(settings, id, layers) {
  const others = layers.filter((l) => l.id !== id);
  const alone = others.length > 0 && others.every((l) => VIEWS.every(([view]) => shareOf(settings, l.id, view) === 0));
  for (const l of layers) setLayer(settings, l.id, { plan: alone || l.id === id ? 1 : 0, scene: alone || l.id === id ? 1 : 0 });
}

const flags = (on, off) => Object.fromEntries([...on.map((key) => [key, true]), ...off.map((key) => [key, false])]);
const PLAN = LAYERS.map(([key]) => key).filter((key) => key !== "reference");
const only = (...on) => flags(on, PLAN.filter((key) => !on.includes(key)));
/** Готовые наборы: что показать для обычных задач. */
export const LAYER_SETS = Object.freeze([
  ["all", "Обычный вид", { ...only("walls", "openings", "furniture", "materials", "labels", "notes", "utilities", "ceilings"), layers: undefined }],
  ["drawing", "Чертёж", { ...only("walls", "openings", "labels", "dimensions", "notes"), layers: undefined }],
  ["furniture", "Расстановка", { ...only("walls", "openings", "furniture", "labels", "dimensions", "clearance"), layers: { walls: { plan: 0.6 } } }],
  ["networks", "Сети", { ...only("walls", "openings", "furniture", "labels", "utilities", "wiring", "mounts", "ceilings"), layers: undefined }],
  ["empty", "Без мебели", { ...only("walls", "openings", "materials", "labels", "utilities"), layers: undefined }],
]);
const STORED = [...LAYERS, ...SCENE_LAYERS].map(([key]) => key);
/** Снимок видимости для своего набора. */
export const layerSnapshot = (settings) => ({ ...Object.fromEntries(STORED.map((key) => [key, Boolean(settings[key])])), layers: structuredClone(settings.layers) });
export function applyLayers(settings, set) {
  for (const key of STORED) if (typeof set[key] === "boolean") settings[key] = set[key];
  if (set.layers) settings.layers = structuredClone(set.layers);
  else delete settings.layers;
}

const share = (value) => value === undefined || (typeof value === "number" && value >= 0 && value <= 1);
export const layersValid = (layers) => layers === undefined || (Boolean(layers) && typeof layers === "object" && !Array.isArray(layers) && Object.keys(layers).length <= 60 &&
  Object.entries(layers).every(([id, l]) => id.length <= 60 && l && typeof l === "object" && share(l.plan) && share(l.scene) && (l.lock === undefined || typeof l.lock === "boolean")));
