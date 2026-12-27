/** Конфигурация и справочники приложения. Здесь нет логики — только данные. */

export const STORAGE_KEYS = Object.freeze({
  current: "atelier8_project_reference_v4",
  library: "atelier8_library_v1",
  libraryItem: "atelier8_library_v1:",
  prices: "atelier8_prices_v1",
  customItems: "atelier8_custom_items_v1",
  backup: "atelier8_backup_v1",
  preferences: "atelier8_preferences_v1",
  legacy: ["atelier8_project_reference_v2", "atelier8_project_reference_v1", "atelier8_project_v2"],
  recoveryPrefix: "atelier8_project_reference_v4_recovery_",
});

export const LIMITS = Object.freeze({
  importBytes: 14 * 1024 * 1024,
  imageBytes: 30 * 1024 * 1024,
  imageSide: 2400,
  historyDepth: 75,
  rooms: 120,
  objects: 700,
  openings: 300,
  annotations: 500,
  walls: 400,
  points: 600,
  comments: 300,
  vertices: 40,
  kitchenModules: 20,
  coordinate: 200,
  minRoomSide: 0.25,
  minDrawnRoomSide: 0.5,
  maxRoomSide: 60,
  maxObjectSide: 15,
  thinnest: 0.005,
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
  double: { width: 1.31, leafWidth: 1.2 },
  sliding: { width: 0.91, leafWidth: 0.8 },
  arch: { width: 1.0, height: 2.1 },
  round: { width: 1.0, height: 2.2 },
  empty: { width: 0.9, height: 2.1 },
  entry: { width: 0.96, height: 2.07, leafWidth: 0.86 },
  pocket: { width: 0.91, leafWidth: 0.8 },
  folding: { width: 0.91, leafWidth: 0.8 },
  bifold: { width: 0.91, leafWidth: 0.8 },
  french: { width: 1.5, height: 2.1, sill: 0.02 },
  slider: { width: 2.6, height: 1.45, sill: 0.95 },
  casement2: { width: 1.45, height: 1.4, sill: 0.85 },
  casement3: { width: 2.05, height: 1.4, sill: 0.85 },
  block: { width: 2.1, height: 2.2, sill: 0 },
  panoramic: { width: 1.8, height: 2.1, sill: 0.1 },
});

/** Вид проёма. Первый вариант — значение по умолчанию. */
export const OPENING_STYLES = Object.freeze({
  door: [["swing", "Дверь"], ["double", "Двустворчатая дверь"], ["entry", "Входная дверь"], ["sliding", "Раздвижная вдоль стены"], ["pocket", "Раздвижная в пенале"], ["folding", "Складная «гармошка»"],
    ["bifold", "Складная «книжка»"],
    ["arch", "Обрамлённый проём"], ["round", "Арка полукруглая"], ["empty", "Проём без отделки"]],
  window: [["single", "Окно"], ["casement2", "Двустворчатое окно"], ["casement3", "Трёхстворчатое окно"], ["panoramic", "Панорамное окно"], ["grid", "Окно с раскладкой"], ["fixed", "Глухое окно"],
    ["french", "Французский балкон"], ["slider", "Сдвижное остекление"], ["block", "Балконный блок из секций"]],
});
/** Состояние стены или проёма при перепланировке; отсутствие значения — существует и остаётся. */
export const STATUSES = Object.freeze([["existing", "Без изменений"], ["demolish", "Снести"], ["new", "Возвести"]]);
export const OPENING_STATUSES = Object.freeze([["existing", "Без изменений"], ["demolish", "Заложить"], ["new", "Прорезать"]]);
export const PHASES = Object.freeze([["plan", "Перепланировка"], ["before", "Было"], ["after", "Стало"]]);

export const COLORS = Object.freeze({
  wall: "#e0ded7",
  glass: "#78b4c2",
  newRoom: "#e7eee7",
});

export const OBJECT_SWATCHES = Object.freeze([
  ["#7c999a", "серо-бирюзовый"], ["#c5aaa0", "терракотовый"], ["#ae886e", "орех"], ["#b5afa3", "серо-бежевый"],
  ["#dce7e1", "светло-мятный"], ["#b5c5a3", "фисташковый"], ["#5e8e79", "зелёный"], ["#d4ad78", "охра"],
]);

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
  ["materials", "Покрытия пола"],
  ["labels", "Подписи помещений"],
  ["dimensions", "Размеры помещений"],
  ["notes", "Размерные линии"],
  ["comments", "Замечания"],
  ["utilities", "Электрика и сантехника"],
  ["wiring", "Кабели и трубы"],
  ["mounts", "Точки крепления"],
  ["ceilings", "Потолочный свет"],
  ["clearance", "Место для пользования"],
  ["sweeps", "Открывание дверей"],
  ["areas", "Площадь в подписях"],
  ["gridLines", "Линии сетки"],
  ["reference", "Подложка чертежа"],
]);
export const SCENE_LAYERS = Object.freeze([
  ["cutaway", "Разрез ближних стен"],
  ["xray", "Просвечивать стены перед выбранным"],
  ["ceiling", "Потолок"],
  ["sun", "Солнце и тени"],
  ["lamps", "Светильники"],
]);
export const SETTING_FLAGS = Object.freeze(["snap", ...[...LAYERS, ...SCENE_LAYERS].map(([key]) => key)]);
/** Числовые параметры проекта и их границы. */
export const SETTING_RANGES = Object.freeze({
  wallHeight: [2, 4], wallThickness: [0.05, 0.6], grid: [0.01, 1],
  north: [0, 360], latitude: [-66, 66], month: [1, 12], hour: [0, 24], passage: [0.5, 1.2], labelSize: [0.7, 1.6],
});
export const DEFAULT_SETTINGS = Object.freeze({
  wallHeight: 2.5, wallThickness: 0.14, grid: 0.05, snap: true, dimensions: false, walls: true, furniture: true,
  labels: true, openings: true, ceiling: false, notes: true, comments: true, reference: false, cutaway: true, materials: true,
  utilities: true, wiring: false, mounts: false, ceilings: true, clearance: false, xray: true, sun: false, lamps: false, phase: "plan",
  north: 0, latitude: 54, month: 6, hour: 12, passage: 0.7, sweeps: true, areas: true, gridLines: true,
});

export const GRID_STEPS = Object.freeze([0.05, 0.1, 0.25, 0.5]);

/** Подсказки выводятся рядом с планом, пока инструмент активен. */
export const TOOLS = Object.freeze({
  select: { key: "KeyV", hint: "" },
  room: { key: "KeyR", hint: "Протяните прямоугольник или отметьте два угла" },
  polygon: { key: "KeyP", hint: "Отмечайте углы по порядку. Нажмите на первый угол или Enter, чтобы замкнуть" },
  wall: { key: "KeyL", hint: "Протяните перегородку или отметьте два конца" },
  door: { key: "KeyD", hint: "Нажмите на стену, чтобы поставить дверь" },
  window: { key: "KeyW", hint: "Нажмите на стену, чтобы поставить окно" },
  point: { key: "KeyU", hint: "Нажмите у стены, чтобы поставить точку" },
  comment: { key: "KeyN", hint: "Нажмите на место, к которому относится замечание" },
  measure: { key: "KeyM", hint: "Отметьте две точки или протяните линию" },
  pan: { key: "KeyH", hint: "Перетаскивайте план" },
});
/** Служебные инструменты: включаются из окон, а не с панели. */
export const HIDDEN_TOOLS = Object.freeze({
  scale: { hint: "Выберите предмет или помещение и потяните за край. Числа — кнопкой «Числами»" },
  demolish: { hint: "Нажмите на стену, проём или конструкцию. Повторное нажатие возвращает" },
  paint: { hint: "Нажимайте на стены и помещения. Материал выбирается на вкладке «Ремонт»" },
  underlayScale: { hint: "Отметьте на чертеже два конца известного размера" },
  underlayMove: { hint: "Перетащите чертёж на место. Esc — готово" },
});

/** Адрес опубликованного редактора: его получает ссылка, созданная в автономном файле. */
export const SITE = "https://literarum.github.io/Atelier/";
/** Что и как показано на экране — личное дело каждого: при совместной работе эти настройки не передаются. */
export const VIEW_SETTINGS = Object.freeze([...SETTING_FLAGS, "phase", "layers", "labelSize"]);
