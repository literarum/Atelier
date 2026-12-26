/** Исполнение дверей и окон: рисунок полотна и части, для которых выбирается материал. */
export const DOOR_DESIGNS = Object.freeze([
  ["flat", "Гладкая"],
  ["panel", "Филёнчатая"],
  ["glass", "С матовым стеклом"],
  ["loft", "Лофт, стекло в металле"],
  ["lines", "С горизонтальными линиями"],
  ["slat", "Реечная"],
  ["entry", "Входная металлическая"],
]);

/** [часть, подпись, для чего подбирать материал, обычный материал] */
export const OPENING_SLOTS = Object.freeze({
  door: [["main", "Полотно", "front", "enamelmatt.white"], ["frame", "Коробка и наличник", "front", "enamelmatt.white"], ["handle", "Ручка и петли", "metal", "metal.steel"], ["glass", "Стекло", "glass", "glass.clear"]],
  window: [["main", "Рама", "frame", "enamelmatt.white"], ["sill", "Подоконник", "top", "quartz.white"], ["drip", "Отлив", "metal", "coated.white"], ["handle", "Ручка", "metal", "metal.steel"]],
});
