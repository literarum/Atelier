/** Названия отделки из прежних версий проекта. */
export const LEGACY_NAMES = Object.freeze({
  plain: "Без рисунка", laminate: "Ламинат", parquet: "Паркет ёлочкой", tile: "Плитка 30 × 30", largetile: "Керамогранит 60 × 60", carpet: "Ковролин", concrete: "Наливной пол",
  paint: "Краска", wallpaper: "Обои", walltile: "Плитка 20 × 30", brick: "Кирпич", panel: "Деревянные рейки",
});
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
  tile: { id: "beton60.light", options: { tile: [0.3, 0.3] } },
  largetile: { id: "beton60.light" },
  carpet: { id: "loop.ecru" },
  paint: { id: "paintmatt.white" },
  wallpaper: { id: "paperlinen.ivory" },
  walltile: { id: "metroflat.white", options: { tile: [0.3, 0.2], lay: "grid" } },
  brick: { id: "clinker.red" },
  panel: { id: "slat.oak" },
});

/** Плинтусы и карнизы: [код, название]. */
export const PLINTHS = Object.freeze([["mid", "80 мм"], ["low", "60 мм"], ["high", "120 мм"], ["none", "Без плинтуса"]]);
export const CORNICES = Object.freeze([
  ["none", "Без карниза"], ["cove", "Галтель 60 мм"], ["step", "Ступенчатый 100 мм"], ["shadow", "Теневой зазор"], ["light", "С подсветкой"],
]);
