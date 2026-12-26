/** Справочники конструктора мебели. Размеры в метрах. */

export const CABINET_LIMITS = Object.freeze({ columns: 8, cells: 8, items: 10, minCell: 0.08, maxSide: 6 });

export const BASES = Object.freeze([["plinth", "Цоколь"], ["legs", "Ножки"], ["metal", "Металлические опоры"], ["none", "Без основания"]]);
export const FRONTS = Object.freeze([
  ["flat", "Гладкий"],
  ["shaker", "Рамочный (шейкер)"],
  ["classic", "Классика с фаской"],
  ["slat", "Реечный"],
  ["flute", "Фрезерованный"],
  ["cane", "Рамка с ротангом"],
]);
export const HANDLES = Object.freeze([
  ["bar", "Скоба"],
  ["slim", "Тонкая планка"],
  ["knob", "Кнопка"],
  ["cup", "Ракушка"],
  ["edge", "Торцевой профиль"],
  ["ring", "Кольцо"],
  ["leather", "Кожаная петля"],
  ["gola", "Без ручек, профиль Gola"],
  ["push", "Без ручек, нажимное открывание"],
]);
export const FILLS = Object.freeze([
  ["empty", "Пусто"],
  ["shelves", "Полки"],
  ["drawers", "Ящики"],
  ["rod", "Штанга для одежды"],
  ["basket", "Выдвижные корзины"],
  ["shoes", "Наклонные полки для обуви"],
  ["wine", "Ячейки для вина"],
  ["oven", "Духовой шкаф"],
  ["microwave", "Микроволновая печь"],
]);
export const DOORS = Object.freeze([
  ["none", "Открыто"],
  ["left", "Дверь, петли слева"],
  ["right", "Дверь, петли справа"],
  ["pair", "Две двери"],
  ["up", "Подъёмный фасад"],
  ["down", "Откидной фасад"],
]);
export const THICKNESSES = Object.freeze([[0.016, "16 мм"], [0.018, "18 мм"], [0.022, "22 мм"], [0.025, "25 мм"]]);
export const EDGES = Object.freeze([[0.4, "0,4 мм"], [1, "1 мм"], [2, "2 мм"]]);

/** Материалы частей по умолчанию. */
export const CABINET_MATS = Object.freeze({ main: "chipplain.white", front: "chipwood.oak", top: "microcement.light", metal: "metal.steel", inner: "chipplain.lightgrey", glass: "glass.clear" });
export const CABINET_SLOTS = Object.freeze([
  ["main", "Корпус", "front"],
  ["front", "Фасады", "front"],
  ["top", "Столешница", "top"],
  ["inner", "Внутри", "front"],
  ["metal", "Ручки и опоры", "metal"],
  ["glass", "Стекло", "glass"],
]);

const cell = (fill, front = "none", n = 1, h = null, extra = {}) => ({ h, fill, n, front, ...extra });
const column = (cells, w = null) => ({ w, cells });
const base = { t: 0.016, edge: 1, base: "plinth", baseH: 0.08, top: 0, over: 0, style: "flat", handle: "slim", back: true, sliding: 0, gap: 0.003 };

/** Готовые заготовки, с которых удобно начать. */
export const CABINET_PRESETS = Object.freeze([
  {
    id: "wardrobe",
    name: "Распашной шкаф",
    icon: "wardrobe",
    w: 1.8,
    d: 0.6,
    h: 2.4,
    build: { ...base, columns: [column([cell("shelves", "pair", 1, 0.4), cell("rod", "pair"), cell("drawers", "none", 2, 0.4)]), column([cell("shelves", "pair", 5)])] },
  },
  {
    id: "coupe",
    name: "Шкаф-купе",
    icon: "wardrobe",
    w: 2.4,
    d: 0.65,
    h: 2.5,
    build: {
      ...base,
      sliding: 3,
      columns: [
        column([cell("empty", "none", 1, 0.35), cell("rod"), cell("drawers", "none", 2, 0.36)]),
        column([cell("empty", "none", 1, 0.35), cell("shelves", "none", 5)]),
        column([cell("empty", "none", 1, 0.35), cell("rod"), cell("rod")]),
      ],
    },
  },
  {
    id: "bookcase",
    name: "Стеллаж",
    icon: "shelf",
    w: 1.2,
    d: 0.32,
    h: 2.1,
    build: { ...base, handle: "push", t: 0.018, columns: [column([cell("shelves", "none", 5)]), column([cell("shelves", "none", 3), cell("empty", "pair", 1, 0.6)])] },
  },
  {
    id: "dresser",
    name: "Комод",
    icon: "cabinet",
    w: 1.2,
    d: 0.45,
    h: 0.85,
    build: { ...base, base: "legs", baseH: 0.15, top: 0.018, over: 0.004, columns: [column([cell("drawers", "none", 3)]), column([cell("drawers", "none", 3)])] },
  },
  {
    id: "tvstand",
    name: "Тумба под телевизор",
    icon: "cabinet",
    w: 1.8,
    d: 0.42,
    h: 0.5,
    build: { ...base, base: "metal", baseH: 0.12, handle: "push", columns: [column([cell("shelves", "left", 1)]), column([cell("empty"), cell("drawers", "none", 1)], 0.7), column([cell("shelves", "right", 1)])] },
  },
  {
    id: "base",
    name: "Кухонная тумба",
    icon: "kitchen",
    w: 1.2,
    d: 0.6,
    h: 0.88,
    build: { ...base, baseH: 0.1, top: 0.038, over: 0.02, columns: [column([cell("drawers", "none", 3)]), column([cell("shelves", "pair", 1)])] },
  },
  {
    id: "wall",
    name: "Навесной шкаф",
    icon: "kitchen",
    w: 1.2,
    d: 0.35,
    h: 0.72,
    z: 1.45,
    build: { ...base, base: "none", baseH: 0, columns: [column([cell("shelves", "left", 2)]), column([cell("shelves", "right", 2, null, { glass: true })])] },
  },
  { id: "vanity", name: "Тумба под раковину", icon: "cabinet", w: 0.8, d: 0.48, h: 0.5, z: 0.35, build: { ...base, base: "none", baseH: 0, top: 0.02, over: 0.005, columns: [column([cell("drawers", "none", 2)])] } },
  {
    id: "hallway",
    name: "Прихожая",
    icon: "hanger",
    w: 1.6,
    d: 0.42,
    h: 2.2,
    build: { ...base, columns: [column([cell("shelves", "pair", 4)], 0.8), column([cell("shelves", "none", 0, 0.35), cell("rod"), cell("shoes", "none", 2, 0.45)])] },
  },
  {
    id: "desk",
    name: "Письменный стол с тумбой",
    icon: "desk",
    w: 1.4,
    d: 0.65,
    h: 0.75,
    build: { ...base, baseH: 0.05, top: 0.025, over: 0.01, back: false, columns: [column([cell("drawers", "none", 3)], 0.42), column([cell("empty", "none", 1, null, { open: true })])] },
  },
  {
    id: "island",
    name: "Кухонный остров",
    icon: "kitchen",
    w: 1.8,
    d: 0.9,
    h: 0.9,
    build: { ...base, baseH: 0.1, top: 0.04, over: 0.03, columns: [column([cell("drawers", "none", 3)]), column([cell("oven", "none")], 0.6), column([cell("shelves", "pair", 1)])] },
  },
  {
    id: "column",
    name: "Пенал с духовкой",
    icon: "fridge",
    w: 0.6,
    d: 0.6,
    h: 2.2,
    build: { ...base, baseH: 0.1, columns: [column([cell("shelves", "left", 1), cell("microwave", "none", 1, 0.4), cell("oven", "none", 1, 0.6), cell("drawers", "none", 2, 0.6)])] },
  },
]);
