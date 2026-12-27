/** Исполнение дверей и окон: рисунок полотна и части, для которых выбирается материал. */
export const DOOR_DESIGNS = Object.freeze([
  ["flat", "Гладкая"],
  ["panel", "Филёнчатая"],
  ["glass", "С матовым стеклом"],
  ["panel3", "Филёнчатая, три филёнки"],
  ["arched", "Филёнчатая с аркой"],
  ["mould", "С накладным багетом"],
  ["glasstop", "Со стеклом в верхней части"],
  ["glassline", "С вертикальной вставкой из стекла"],
  ["allglass", "Цельностеклянная"],
  ["mirror", "С зеркалом"],
  ["louver", "Жалюзийная"],
  ["loft", "Лофт, стекло в металле"],
  ["lines", "С горизонтальными линиями"],
  ["vlines", "С вертикальными фрезами"],
  ["barn", "Амбарная с раскосом"],
  ["slat", "Реечная"],
  ["entry", "Входная металлическая"],
]);

/** [часть, подпись, для чего подбирать материал, обычный материал] */
export const OPENING_SLOTS = Object.freeze({
  door: [["main", "Полотно", "front", "enamelmatt.white"], ["frame", "Коробка", "front", "enamelmatt.white"], ["casing", "Наличник", "front", "enamelmatt.white"], ["threshold", "Порог", "front", "enamelmatt.white"],
    ["handle", "Ручка и петли", "metal", "metal.steel"], ["glass", "Стекло", "glass", "glass.clear"]],
  window: [["main", "Рама", "frame", "enamelmatt.white"], ["outer", "Рама со стороны улицы", "frame", "enamelmatt.white"], ["sill", "Подоконник", "top", "quartz.white"],
    ["drip", "Отлив", "metal", "coated.white"], ["handle", "Ручка", "metal", "metal.steel"]],
});
