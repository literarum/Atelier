/**
 * Отделка. pattern — номер рисунка в шейдере и на плане (0 — ровный цвет), tile — размер элемента, м.
 * waste — запас на подрезку, %: типичные рекомендации продавцов, а не норма; меняется в окне расчёта.
 */
export const FLOORS = Object.freeze([
  { id: "plain", name: "Без рисунка", pattern: 0, waste: 5, color: "#ebeee5" },
  { id: "laminate", name: "Ламинат", pattern: 1, tile: [1.3, 0.2], waste: 7, color: "#d9c09c" },
  { id: "parquet", name: "Паркет ёлочкой", pattern: 2, tile: [0.5, 0.1], waste: 12, color: "#c99f6c" },
  { id: "tile", name: "Плитка 30 × 30", pattern: 3, tile: [0.3, 0.3], waste: 10, color: "#d8dcda" },
  { id: "largetile", name: "Керамогранит 60 × 60", pattern: 4, tile: [0.6, 0.6], waste: 10, color: "#c9c8c4" },
  { id: "carpet", name: "Ковролин", pattern: 5, waste: 5, color: "#b9b3ab" },
  { id: "concrete", name: "Наливной пол", pattern: 0, waste: 5, color: "#c5c8c7" },
]);
export const WALL_FINISHES = Object.freeze([
  { id: "paint", name: "Краска", pattern: 0, waste: 5, color: "#e0ded7" },
  { id: "wallpaper", name: "Обои", pattern: 6, waste: 10, color: "#dfe3da" },
  { id: "walltile", name: "Плитка 20 × 30", pattern: 7, tile: [0.3, 0.2], waste: 10, color: "#dbe5e6" },
  { id: "brick", name: "Кирпич", pattern: 8, waste: 10, color: "#b9846c" },
  { id: "panel", name: "Деревянные рейки", pattern: 9, waste: 10, color: "#b48f68" },
]);
export const FLOOR_MAP = new Map(FLOORS.map((m) => [m.id, m]));
export const FINISH_MAP = new Map(WALL_FINISHES.map((m) => [m.id, m]));
export const DEFAULT_FINISH = Object.freeze({ type: "paint", color: "#e0ded7" });

export const WALL_MATERIALS = Object.freeze([
  ["", "Не указан"],
  ["concrete", "Бетонная панель"],
  ["brick", "Кирпич"],
  ["block", "Пеноблок или газоблок"],
  ["plaster", "Гипсовые плиты"],
  ["drywall", "Гипсокартон"],
  ["wood", "Дерево"],
]);
export const BEARING = Object.freeze([
  ["", "Не определена"],
  ["yes", "Несущая"],
  ["no", "Ненесущая"],
]);

/** Расход краски, л/м² на слой: середина диапазона 7–10 м²/л из памятки производителя. */
export const ESTIMATE_DEFAULTS = Object.freeze({ paintLayers: 2, paintRate: 0.12, rollWidth: 1.06, rollLength: 10.05, plinthLength: 2.5 });

/** Обозначения из прежних версий проекта → поверхность из базы. Цвет в проекте хранится отдельно и сохраняется. */
export const LEGACY_SURFACES = Object.freeze({
  plain: { id: "screed.light" },
  concrete: { id: "screed.light" },
  laminate: { id: "laminateboard.oak" },
  parquet: { id: "english.oak" },
  tile: { id: "square30.white" },
  largetile: { id: "beton60.light" },
  carpet: { id: "loop.ecru" },
  paint: { id: "paintmatt.white" },
  wallpaper: { id: "paperlinen.ivory" },
  walltile: { id: "metroflat.white", options: { tile: [0.3, 0.2], lay: "grid" } },
  brick: { id: "clinker.red" },
  panel: { id: "slat.oak" },
});
