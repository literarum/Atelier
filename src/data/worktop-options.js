/** Справочники мастерской столешниц. Размеры в метрах, начало координат — середина столешницы, y — к человеку. */

export const WORKTOP_LIMITS = Object.freeze({ points: 40, cuts: 24, thin: 0.006, thick: 0.12, reach: 8, skirt: 0.3, splash: 0.9 });

export const EDGE_PROFILES = Object.freeze([
  ["straight", "Прямая"], ["r3", "Скругление 3 мм"], ["r9", "Завал R9"], ["bevel", "Фаска 45°"], ["half", "Четверть круга"],
  ["full", "Полукруг"], ["ogee", "Классическая калёвка"], ["shark", "Скос снизу, тонкая грань"],
]);
/** Как обработана сторона контура. */
export const SIDE_KINDS = Object.freeze([
  ["open", "Открытая, с кромкой"], ["wall", "Вплотную к стене"], ["splash", "Бортик у стены"], ["fall", "Боковина до пола"],
]);
export const WORKTOP_THICKNESSES = Object.freeze([
  [0.012, "12 мм"], [0.02, "20 мм"], [0.026, "26 мм"], [0.03, "30 мм"], [0.038, "38 мм"], [0.04, "40 мм"], [0.06, "60 мм"], [0.08, "80 мм"],
]);

/** Вырезы. Размеры типовые: перед раскроем берите шаблон из паспорта техники. device — что стоит в вырезе. */
export const CUT_KINDS = Object.freeze([
  { id: "sink", name: "Мойка", icon: "sink", shape: "rect", w: 0.5, d: 0.4, r: 0.015, device: "sink" },
  { id: "sink2", name: "Мойка с двумя чашами", icon: "sink", shape: "rect", w: 0.76, d: 0.42, r: 0.015, device: "sink2" },
  { id: "basin", name: "Круглая чаша", icon: "sink", shape: "oval", w: 0.4, d: 0.4, r: 0, device: "bowl" },
  { id: "hob", name: "Варочная панель", icon: "stove", shape: "rect", w: 0.56, d: 0.49, r: 0.008, device: "hob" },
  { id: "hob2", name: "Панель «домино»", icon: "stove", shape: "rect", w: 0.27, d: 0.49, r: 0.008, device: "hob2" },
  { id: "tap", name: "Смеситель", icon: "tap", shape: "oval", w: 0.035, d: 0.035, r: 0, device: "tap" },
  { id: "socket", name: "Выдвижные розетки", icon: "socket", shape: "oval", w: 0.06, d: 0.06, r: 0, device: "socket" },
  { id: "cable", name: "Кабель-канал", icon: "point", shape: "oval", w: 0.06, d: 0.06, r: 0, device: "cable" },
  { id: "grille", name: "Решётка над батареей", icon: "radiator", shape: "rect", w: 0.6, d: 0.06, r: 0.004, device: "grille" },
  { id: "rect", name: "Прямоугольный вырез", icon: "room", shape: "rect", w: 0.3, d: 0.2, r: 0.01, device: "" },
  { id: "oval", name: "Круг или овал", icon: "point", shape: "oval", w: 0.2, d: 0.2, r: 0, device: "" },
  { id: "free", name: "Вырез по точкам", icon: "polygon", shape: "free", w: 0.3, d: 0.3, r: 0.01, device: "" },
]);
export const CUT_MAP = new Map(CUT_KINDS.map((c) => [c.id, c]));

const p = (x, y, r = 0, side = "open", bulge = 0) => ({ x, y, r, side, bulge });
const rect = (w, d, r = 0.004, back = "wall") => [p(-w / 2, -d / 2, 0, back), p(w / 2, -d / 2, 0), p(w / 2, d / 2, r), p(-w / 2, d / 2, r)];
const cut = (kind, x, y, extra = {}) => {
  const { w, d, r } = CUT_MAP.get(kind);
  return { kind, x, y, w, d, r, angle: 0, ...extra };
};
export const WORKTOP_BASE = Object.freeze({ t: 0.038, edge: "r3", grain: 0, skirt: 0, splash: 0.04, cuts: [] });
const top = (points, extra = {}) => ({ ...WORKTOP_BASE, points, ...extra });

/** Готовые формы: [код, название, контур]. */
export const WORKTOP_SHAPES = Object.freeze([
  { id: "straight", name: "Прямая", spec: top(rect(2.4, 0.6)) },
  { id: "cornerRight", name: "Угловая правая", spec: top([p(-1.2, -0.8, 0, "wall"), p(1.2, -0.8, 0, "wall"), p(1.2, 0.8), p(0.6, 0.8), p(0.6, -0.2, 0.01), p(-1.2, -0.2)]) },
  { id: "cornerLeft", name: "Угловая левая", spec: top([p(-1.2, -0.8, 0, "wall"), p(1.2, -0.8), p(1.2, -0.2), p(-0.6, -0.2, 0.01), p(-0.6, 0.8), p(-1.2, 0.8, 0, "wall")]) },
  { id: "ushape", name: "П-образная", spec: top([
    p(-1.3, -0.9, 0, "wall"), p(1.3, -0.9, 0, "wall"), p(1.3, 0.9), p(0.7, 0.9), p(0.7, -0.3, 0.01), p(-0.7, -0.3, 0.01), p(-0.7, 0.9), p(-1.3, 0.9, 0, "wall"),
  ]) },
  { id: "island", name: "Остров", spec: top(rect(2, 0.95, 0.01, "open").map((q) => ({ ...q, r: 0.01 }))) },
  { id: "waterfall", name: "Остров «водопад»", spec: top([p(-1, -0.475), p(1, -0.475, 0, "fall"), p(1, 0.475), p(-1, 0.475, 0, "fall")], { t: 0.02, edge: "straight" }) },
  { id: "peninsula", name: "Полуостров со скруглением", spec: top([p(-1, -0.4, 0, "wall"), p(0.6, -0.4, 0, "open", 0.4), p(0.6, 0.4), p(-1, 0.4, 0, "wall")]) },
  { id: "sinkhob", name: "С мойкой и варочной", spec: top(rect(2.8, 0.6), { cuts: [cut("sink", -0.75, 0.01), cut("tap", -0.75, -0.24), cut("hob", 0.65, 0)] }) },
  { id: "bevel", name: "Со скошенным углом", spec: top([p(-0.9, -0.3, 0, "wall"), p(0.9, -0.3), p(0.9, 0), p(0.6, 0.3, 0.02), p(-0.9, 0.3)]) },
  { id: "column", name: "С обходом колонны", spec: top([
    p(-1, -0.3, 0, "wall"), p(0.1, -0.3, 0, "wall"), p(0.1, -0.1, 0, "wall"), p(0.4, -0.1, 0, "wall"), p(0.4, -0.3, 0, "wall"), p(1, -0.3), p(1, 0.3, 0.02), p(-1, 0.3, 0.02),
  ]) },
  { id: "breakfast", name: "Барная консоль", spec: top([p(-0.8, -0.2, 0, "wall"), p(0.8, -0.2), p(0.8, 0.2, 0.19), p(-0.8, 0.2, 0.19)]) },
  { id: "round", name: "Круглая", spec: top([p(-0.5, 0, 0, "open", 0.5), p(0.5, 0, 0, "open", 0.5)], { t: 0.026, edge: "half" }) },
  { id: "organic", name: "Мягкая, «галька»", spec: top([p(-0.9, -0.3, 0.28), p(0.35, -0.45, 0.4), p(0.95, 0.05, 0.36), p(0.4, 0.48, 0.4), p(-0.8, 0.4, 0.34)], { t: 0.026, edge: "half" }) },
  { id: "windowsill", name: "Подоконник-стол", spec: top([p(-0.9, -0.28, 0, "wall"), p(0.9, -0.28, 0, "wall"), p(0.9, 0.05), p(0.75, 0.28, 0.12), p(-0.75, 0.28, 0.12), p(-0.9, 0.05, 0, "wall")], {
    t: 0.026, cuts: [cut("grille", 0, -0.2)],
  }) },
  { id: "vanity", name: "Под накладную раковину", spec: top(rect(1.2, 0.5, 0.004), { t: 0.02, edge: "straight", skirt: 0.08, cuts: [cut("basin", 0, 0.02), cut("tap", 0, -0.21)] }) },
  { id: "desk", name: "Рабочая с выемкой", spec: top([p(-0.8, -0.38, 0, "wall"), p(0.8, -0.38), p(0.8, 0.38, 0.04), p(0.45, 0.38, 0.06, "open", -0.14), p(-0.45, 0.38, 0.06), p(-0.8, 0.38, 0.04)], {
    t: 0.026, cuts: [cut("cable", 0.6, -0.28), cut("cable", -0.6, -0.28)],
  }) },
]);
export const WORKTOP_SHAPE_MAP = new Map(WORKTOP_SHAPES.map((s) => [s.id, s.spec]));
export const newCut = cut;
export const newPoint = p;

/**
 * Лист или слэб, из которого режут, м: [длина, ширина], и плотность, кг/м³.
 * Кварц 3,05 × 1,44 — Caesarstone. Остальное — распространённые форматы, у поставщика могут быть другие.
 */
export const SHEETS = Object.freeze({
  stone: { name: "слэб", size: [3.05, 1.44], density: 2400 },
  acrylic: { name: "лист", size: [3.68, 0.76], density: 1700 },
  wood: { name: "щит", size: [3, 0.6], density: 700 },
  board: { name: "плита", size: [3.05, 0.6], density: 700 },
});
