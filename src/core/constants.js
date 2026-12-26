/** Конфигурация и справочники приложения. Здесь нет логики — только данные. */

export const STORAGE_KEYS = Object.freeze({
  current: "atelier8_project_reference_v4",
  legacy: ["atelier8_project_reference_v2", "atelier8_project_reference_v1", "atelier8_project_v2"],
  recoveryPrefix: "atelier8_project_reference_v4_recovery_",
});

export const LIMITS = Object.freeze({
  importBytes: 2 * 1024 * 1024,
  historyDepth: 75,
  rooms: 120,
  objects: 700,
  openings: 300,
  annotations: 500,
  coordinate: 200,
  minRoomSide: 0.25,
  minDrawnRoomSide: 0.5,
  maxRoomSide: 60,
  maxObjectSide: 15,
  title: 120,
  address: 160,
  roomName: 80,
});

/** Геометрические допуски и пропорции стен, метры. */
export const WALL = Object.freeze({
  exteriorFactor: 1.45,
  balconyThickness: 0.055,
  /** Минимальный простенок между краем проёма и углом. */
  openingMargin: 0.08,
  /** Дальше этого расстояния нажатие не считается нажатием на стену. */
  snapDistance: 0.3,
  epsilon: 0.001,
});

export const OPENING_DEFAULTS = Object.freeze({
  door: { width: 0.81, height: 2.07, sill: 0, leafWidth: 0.7, hinge: "start" },
  window: { width: 1.2, height: 1.25, sill: 0.9 },
});

export const COLORS = Object.freeze({
  wall: "#e0ded7",
  glass: "#78b4c2",
  newRoom: "#e7eee7",
});

export const ROOM_SWATCHES = Object.freeze([
  ["#ebeee5", "светло-оливковый"], ["#eee7e4", "пудровый"], ["#ede7dc", "песочный"], ["#e2eae8", "мятный"],
  ["#e5e8ed", "серо-голубой"], ["#d5dcd2", "шалфей"], ["#dcd6c9", "льняной"],
]);

export const OBJECT_SWATCHES = Object.freeze([
  ["#7c999a", "серо-бирюзовый"], ["#c5aaa0", "терракотовый"], ["#ae886e", "орех"], ["#b5afa3", "серо-бежевый"],
  ["#dce7e1", "светло-мятный"], ["#b5c5a3", "фисташковый"], ["#5e8e79", "зелёный"], ["#d4ad78", "охра"],
]);

/** `room` — название помещения, куда предмет ставится по умолчанию. */
export const CATALOG = Object.freeze([
  { type: "sofa", name: "Диван", group: "Гостиная", room: "Гостиная", w: 2.0, d: 0.85, h: 0.76, color: "#7c999a" },
  { type: "table", name: "Журнальный стол", group: "Гостиная", room: "Гостиная", w: 1.1, d: 0.6, h: 0.42, color: "#ac8568" },
  { type: "rug", name: "Ковёр", group: "Гостиная", room: "Гостиная", w: 2.0, d: 1.4, h: 0.025, color: "#c9b5a1" },
  { type: "plant", name: "Комнатное растение", group: "Гостиная", room: "Гостиная", w: 0.45, d: 0.45, h: 1.15, color: "#5b8c76" },
  { type: "bed", name: "Кровать двуспальная", group: "Спальня", room: "Спальня", w: 1.6, d: 2.0, h: 0.62, color: "#c1a29e" },
  { type: "wardrobe", name: "Шкаф", group: "Спальня", room: "Спальня", w: 1.6, d: 0.6, h: 2.25, color: "#b1afa5" },
  { type: "desk", name: "Рабочий стол", group: "Спальня", room: "Спальня", w: 1.2, d: 0.6, h: 0.75, color: "#aa896e" },
  { type: "chair", name: "Стул", group: "Спальня", room: "Спальня", w: 0.48, d: 0.48, h: 0.82, color: "#a07e62" },
  { type: "kitchen", name: "Кухонный гарнитур", group: "Кухня", room: "Кухня", w: 2.25, d: 0.6, h: 0.9, color: "#c2aa8c" },
  { type: "fridge", name: "Холодильник", group: "Кухня", room: "Кухня", w: 0.65, d: 0.64, h: 1.9, color: "#bcc7c5" },
  { type: "stove", name: "Плита (условно)", group: "Кухня", room: "Кухня", w: 0.6, d: 0.6, h: 0.86, color: "#a3a9a8" },
  { type: "sink", name: "Раковина", group: "Санузел", room: "С/У", w: 0.55, d: 0.45, h: 0.85, color: "#e5e9e5" },
  { type: "bathtub", name: "Ванна", group: "Санузел", room: "С/У", w: 1.5, d: 0.75, h: 0.58, color: "#d7e2e1" },
  { type: "toilet", name: "Унитаз", group: "Санузел", room: "С/У", w: 0.42, d: 0.66, h: 0.72, color: "#e0e5e4" },
  { type: "lamp", name: "Торшер", group: "Освещение", room: "Гостиная", w: 0.34, d: 0.34, h: 1.65, color: "#d4ad78" },
  { type: "shelf", name: "Стеллаж", group: "Хранение", room: "Гостиная", w: 0.85, d: 0.35, h: 1.8, color: "#b59a7d" },
]);
export const CATALOG_MAP = new Map(CATALOG.map((item) => [item.type, item]));

/**
 * Проектные ориентиры, а не обмер. Габариты проёмов 710/810/910 × 2070 мм приведены
 * в справочном приложении Б ГОСТ 475-2016 (с 01.10.2026 заменён на ГОСТ 475-2026).
 */
export const DOOR_PRESETS = Object.freeze([
  { id: "compact", label: "Узкая · полотно 600 мм", leaf: 0.6, opening: 0.71 },
  { id: "interior", label: "Межкомнатная · полотно 700 мм", leaf: 0.7, opening: 0.81 },
  { id: "entry", label: "Входная · полотно 800 мм", leaf: 0.8, opening: 0.91 },
]);

export const LAYERS = Object.freeze([
  ["walls", "Стены"],
  ["openings", "Двери и окна"],
  ["furniture", "Мебель"],
  ["labels", "Подписи помещений"],
  ["dimensions", "Размеры помещений"],
  ["notes", "Размерные линии"],
  ["reference", "Подложка чертежа"],
  ["cutaway", "Разрез ближних стен в 3D"],
  ["ceiling", "Потолок в 3D"],
]);
export const SETTING_FLAGS = Object.freeze(["snap", ...LAYERS.map(([key]) => key)]);

export const GRID_STEPS = Object.freeze([0.05, 0.1, 0.25, 0.5]);

/** Подсказки выводятся рядом с планом, пока инструмент активен. */
export const TOOLS = Object.freeze({
  select: { key: "KeyV", hint: "" },
  room: { key: "KeyR", hint: "Протяните прямоугольник или отметьте два угла" },
  door: { key: "KeyD", hint: "Нажмите на стену, чтобы поставить дверь" },
  window: { key: "KeyW", hint: "Нажмите на стену, чтобы поставить окно" },
  measure: { key: "KeyM", hint: "Отметьте две точки или протяните линию" },
  pan: { key: "KeyH", hint: "Перетаскивайте план" },
});
