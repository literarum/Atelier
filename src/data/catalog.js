/** Каталог мебели и оборудования, метры. Размеры — типовые ориентиры, а не конкретные модели. */

/**
 * `room` — помещение по умолчанию; `variants` — другие распространённые размеры [подпись, ширина, глубина, высота];
 * `z` — высота низа над полом; `shape` — чья модель и условный знак используются; `icon` — значок в списке.
 */
export const CATALOG = Object.freeze([
  { type: "sofa", name: "Диван", group: "Гостиная", room: "Гостиная", w: 2.0, d: 0.85, h: 0.76, color: "#7c999a",
    variants: [["Двухместный", 1.6, 0.85, 0.76], ["Трёхместный", 2.2, 0.95, 0.8]] },
  { type: "table", name: "Журнальный стол", group: "Гостиная", room: "Гостиная", w: 1.1, d: 0.6, h: 0.42, color: "#ac8568",
    variants: [["Маленький", 0.6, 0.6, 0.45], ["Большой", 1.3, 0.7, 0.42]] },
  { type: "rug", name: "Ковёр", group: "Гостиная", room: "Гостиная", w: 2.0, d: 1.4, h: 0.025, color: "#c9b5a1",
    variants: [["1,2 × 0,8", 1.2, 0.8, 0.025], ["3 × 2", 3, 2, 0.025]] },
  { type: "plant", name: "Комнатное растение", group: "Гостиная", room: "Гостиная", w: 0.45, d: 0.45, h: 1.15, color: "#5b8c76" },
  { type: "bed", name: "Кровать двуспальная", group: "Спальня", room: "Спальня", w: 1.6, d: 2.0, h: 0.62, color: "#c1a29e",
    variants: [["1400", 1.4, 2, 0.62], ["1800", 1.8, 2, 0.62], ["2000", 2, 2, 0.62]] },
  { type: "wardrobe", name: "Шкаф", group: "Спальня", room: "Спальня", w: 1.6, d: 0.6, h: 2.25, color: "#b1afa5",
    variants: [["Узкий", 0.8, 0.6, 2.25], ["1200", 1.2, 0.6, 2.25], ["2000", 2, 0.6, 2.35]] },
  { type: "desk", name: "Рабочий стол", group: "Спальня", room: "Спальня", w: 1.2, d: 0.6, h: 0.75, color: "#aa896e",
    variants: [["1000", 1, 0.6, 0.75], ["1400", 1.4, 0.7, 0.75], ["1600", 1.6, 0.8, 0.75]] },
  { type: "chair", name: "Стул", group: "Спальня", room: "Спальня", w: 0.48, d: 0.48, h: 0.82, color: "#a07e62" },
  { type: "kitchen", name: "Кухонный гарнитур", group: "Кухня", room: "Кухня", w: 2.25, d: 0.6, h: 0.9, color: "#c2aa8c",
    variants: [["1800", 1.8, 0.6, 0.9], ["3000", 3, 0.6, 0.9]] },
  { type: "fridge", name: "Холодильник", group: "Кухня", room: "Кухня", w: 0.65, d: 0.64, h: 1.9, color: "#bcc7c5",
    variants: [["Узкий", 0.55, 0.6, 1.8], ["Двухдверный", 0.91, 0.7, 1.8]] },
  { type: "stove", name: "Плита (условно)", group: "Кухня", room: "Кухня", w: 0.6, d: 0.6, h: 0.86, color: "#a3a9a8",
    variants: [["Узкая", 0.5, 0.6, 0.86]] },
  { type: "sink", name: "Раковина", group: "Санузел", room: "С/У", w: 0.55, d: 0.45, h: 0.85, color: "#e5e9e5",
    variants: [["Малая", 0.4, 0.3, 0.85], ["Большая", 0.8, 0.48, 0.85]] },
  { type: "bathtub", name: "Ванна", group: "Санузел", room: "С/У", w: 1.5, d: 0.75, h: 0.58, color: "#d7e2e1",
    variants: [["1400", 1.4, 0.7, 0.58], ["1700", 1.7, 0.75, 0.6], ["1800", 1.8, 0.8, 0.6]] },
  { type: "toilet", name: "Унитаз", group: "Санузел", room: "С/У", w: 0.42, d: 0.66, h: 0.72, color: "#e0e5e4" },
  { type: "lamp", name: "Торшер", group: "Освещение", room: "Гостиная", w: 0.34, d: 0.34, h: 1.65, color: "#d4ad78" },
  { type: "shelf", name: "Стеллаж", group: "Хранение", room: "Гостиная", w: 0.85, d: 0.35, h: 1.8, color: "#b59a7d",
    variants: [["Узкий", 0.45, 0.35, 1.8], ["Широкий", 1.5, 0.35, 1.8]] },
  { type: "cornersofa", name: "Угловой диван", group: "Гостиная", room: "Гостиная", w: 2.6, d: 1.7, h: 0.8, color: "#7c999a", icon: "sofa",
    variants: [["Большой", 3, 2, 0.85]] },
  { type: "armchair", name: "Кресло", group: "Гостиная", room: "Гостиная", w: 0.85, d: 0.85, h: 0.85, color: "#9a8d7c",
    variants: [["Компактное", 0.7, 0.75, 0.85]] },
  { type: "pouf", name: "Пуф", group: "Гостиная", room: "Гостиная", w: 0.5, d: 0.5, h: 0.42, color: "#c5aaa0", icon: "lamp" },
  { type: "tvstand", name: "Тумба под ТВ", group: "Гостиная", room: "Гостиная", w: 1.6, d: 0.4, h: 0.5, color: "#ac8568", shape: "cabinet", icon: "cabinet",
    variants: [["1200", 1.2, 0.4, 0.5], ["2000", 2, 0.4, 0.45]] },
  { type: "tv", name: "Телевизор", group: "Гостиная", room: "Гостиная", w: 1.23, d: 0.08, h: 0.71, color: "#39434a", z: 0.9,
    variants: [["43″", 0.96, 0.08, 0.56], ["65″", 1.45, 0.08, 0.83]] },
  { type: "diningtable", name: "Обеденный стол", group: "Кухня", room: "Кухня", w: 1.2, d: 0.8, h: 0.75, color: "#ac8568", shape: "table", icon: "table",
    variants: [["На двоих", 0.8, 0.6, 0.75], ["1600", 1.6, 0.9, 0.75]] },
  { type: "roundtable", name: "Круглый стол", group: "Кухня", room: "Кухня", w: 1.0, d: 1.0, h: 0.75, color: "#ac8568", icon: "table",
    variants: [["Ø 800", 0.8, 0.8, 0.75], ["Ø 1200", 1.2, 1.2, 0.75]] },
  { type: "barstool", name: "Барный стул", group: "Кухня", room: "Кухня", w: 0.4, d: 0.4, h: 0.95, color: "#a07e62", icon: "chair" },
  { type: "kitchenrun", name: "Кухня из модулей", group: "Кухня", room: "Кухня", w: 2.4, d: 0.6, h: 0.9, color: "#d8cfbf", icon: "kitchen" },
  { type: "dishwasher", name: "Посудомоечная машина", group: "Кухня", room: "Кухня", w: 0.6, d: 0.6, h: 0.85, color: "#d5dbda", shape: "washer", icon: "washer",
    variants: [["Узкая", 0.45, 0.6, 0.85]] },
  { type: "wallcabinet", name: "Навесной шкаф", group: "Кухня", room: "Кухня", w: 0.8, d: 0.35, h: 0.72, color: "#c2aa8c", z: 1.45, shape: "cabinet", icon: "cabinet" },
  { type: "hood", name: "Вытяжка", group: "Кухня", room: "Кухня", w: 0.6, d: 0.5, h: 0.4, color: "#a3a9a8", z: 1.6, icon: "kitchen" },
  { type: "singlebed", name: "Кровать односпальная", group: "Спальня", room: "Спальня", w: 0.9, d: 2.0, h: 0.6, color: "#c1a29e", icon: "bed",
    variants: [["1200", 1.2, 2, 0.6]] },
  { type: "crib", name: "Детская кроватка", group: "Спальня", room: "Спальня", w: 1.25, d: 0.65, h: 0.95, color: "#d6c6ae", icon: "bed" },
  { type: "nightstand", name: "Прикроватная тумба", group: "Спальня", room: "Спальня", w: 0.45, d: 0.4, h: 0.5, color: "#b1a18f", shape: "cabinet", icon: "cabinet" },
  { type: "dresser", name: "Комод", group: "Спальня", room: "Спальня", w: 1.0, d: 0.45, h: 0.85, color: "#b1a18f", shape: "cabinet", icon: "cabinet" },
  { type: "vanity", name: "Туалетный столик", group: "Спальня", room: "Спальня", w: 1.0, d: 0.45, h: 0.76, color: "#c8b39d", shape: "desk", icon: "desk" },
  { type: "mirror", name: "Зеркало", group: "Спальня", room: "Спальня", w: 0.6, d: 0.04, h: 1.6, color: "#b8cdd3", z: 0.2 },
  { type: "bookcase", name: "Книжный шкаф", group: "Хранение", room: "Гостиная", w: 0.8, d: 0.3, h: 2.1, color: "#b59a7d", shape: "shelf", icon: "shelf" },
  { type: "console", name: "Консоль", group: "Хранение", room: "Прихожая", w: 1.1, d: 0.35, h: 0.8, color: "#ac8568", shape: "table", icon: "table" },
  { type: "hanger", name: "Вешалка", group: "Прихожая", room: "Прихожая", w: 1.0, d: 0.35, h: 1.9, color: "#a07e62" },
  { type: "shoerack", name: "Обувница", group: "Прихожая", room: "Прихожая", w: 0.8, d: 0.3, h: 0.5, color: "#b1a18f", shape: "cabinet", icon: "cabinet" },
  { type: "shower", name: "Душевая кабина", group: "Санузел", room: "С/У", w: 0.9, d: 0.9, h: 2.0, color: "#dbe6e6",
    variants: [["800", 0.8, 0.8, 2], ["1200 × 800", 1.2, 0.8, 2]] },
  { type: "washer", name: "Стиральная машина", group: "Санузел", room: "С/У", w: 0.6, d: 0.5, h: 0.85, color: "#e4e8e7",
    variants: [["Узкая", 0.6, 0.4, 0.85], ["Глубокая", 0.6, 0.6, 0.85]] },
  { type: "dryer", name: "Сушильная машина", group: "Санузел", room: "С/У", w: 0.6, d: 0.6, h: 0.85, color: "#e4e8e7", shape: "washer", icon: "washer" },
  { type: "bidet", name: "Биде", group: "Санузел", room: "С/У", w: 0.37, d: 0.55, h: 0.4, color: "#e8ece9", icon: "toilet" },
  { type: "cornerbath", name: "Угловая ванна", group: "Санузел", room: "С/У", w: 1.4, d: 1.4, h: 0.6, color: "#d7e2e1", icon: "bathtub" },
  { type: "boiler", name: "Водонагреватель", group: "Санузел", room: "С/У", w: 0.45, d: 0.45, h: 0.9, color: "#e4e8e7", z: 1.2 },
  { type: "towelrail", name: "Полотенцесушитель", group: "Санузел", room: "С/У", w: 0.5, d: 0.1, h: 0.8, color: "#a9b4b5", z: 0.9, shape: "radiator", icon: "radiator" },
  { type: "pendant", name: "Подвесной светильник", group: "Освещение", room: "Кухня", w: 0.45, d: 0.45, h: 0.35, color: "#d4ad78", z: 1.75 },
  { type: "chandelier", name: "Люстра", group: "Освещение", room: "Гостиная", w: 0.7, d: 0.7, h: 0.4, color: "#d4ad78", z: 2.05, shape: "pendant", icon: "pendant" },
  { type: "sconce", name: "Бра", group: "Освещение", room: "Спальня", w: 0.15, d: 0.12, h: 0.25, color: "#d4ad78", z: 1.6, icon: "lamp" },
  { type: "tablelamp", name: "Настольная лампа", group: "Освещение", room: "Спальня", w: 0.25, d: 0.25, h: 0.45, color: "#d4ad78", z: 0.5, shape: "lamp", icon: "lamp" },
  { type: "radiator", name: "Радиатор", group: "Климат", room: "Гостиная", w: 0.8, d: 0.1, h: 0.58, color: "#e8eae8", z: 0.1,
    variants: [["Короткий", 0.5, 0.1, 0.58], ["Длинный", 1.2, 0.1, 0.58]] },
  { type: "aircon", name: "Кондиционер", group: "Климат", room: "Спальня", w: 0.85, d: 0.2, h: 0.3, color: "#eef1f0", z: 2.1 },
  { type: "piano", name: "Пианино", group: "Прочее", room: "Гостиная", w: 1.5, d: 0.6, h: 1.2, color: "#4b4038" },
  { type: "treadmill", name: "Беговая дорожка", group: "Прочее", room: "Спальня", w: 1.7, d: 0.75, h: 1.3, color: "#59636a" },
]);
/** Свой предмет: название и форму хранит сам предмет, поэтому проект открывается и на чужом устройстве. */
export const CUSTOM_ITEM = Object.freeze({ type: "custom", name: "Свой предмет", group: "Мои предметы", room: "Гостиная", w: 1, d: 0.6, h: 0.75, color: "#b5afa3", icon: "box" });
export const CUSTOM_SHAPES = Object.freeze([["box", "Простой блок"], ["sofa", "Диван"], ["armchair", "Кресло"], ["bed", "Кровать"],
  ["table", "Стол"], ["roundtable", "Круглый стол"], ["chair", "Стул"], ["wardrobe", "Шкаф"], ["shelf", "Стеллаж"], ["cabinet", "Тумба"]]);

export const CATALOG_MAP = new Map([...CATALOG, CUSTOM_ITEM].map((item) => [item.type, item]));
export const itemName = (o) => o.name || CATALOG_MAP.get(o.type).name;
export const itemIcon = (o) => CATALOG_MAP.get(o.type).icon ?? o.type;
export const shapeOf = (o) => o.shape ?? CATALOG_MAP.get(o.type).shape ?? o.type;
export const LIGHT_SHAPES = new Set(["lamp", "pendant", "sconce"]);
export const isLight = (o) => LIGHT_SHAPES.has(shapeOf(o));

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
