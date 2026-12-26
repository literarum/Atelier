/** Ремонт: виды новых стен, готовые стили отделки и порядок работ. */

/** [код, название, толщина м, материал] — толщины обычные для квартиры. */
export const PARTITIONS = Object.freeze([
  ["drywall", "Гипсокартон на каркасе", 0.1, "drywall"], ["plaster", "Пазогребневая плита", 0.08, "plaster"], ["block", "Газоблок", 0.1, "block"],
  ["brick", "Кирпич в полкирпича", 0.12, "brick"], ["concrete", "Монолитный бетон", 0.16, "concrete"], ["wood", "Деревянный каркас", 0.1, "wood"],
]);
export const PARTITION_MAP = new Map(PARTITIONS.map((p) => [p[0], p]));

/** Что красит кисть: [код, название, назначение материала, начальный материал]. */
export const BRUSHES = Object.freeze([
  ["wall", "Стена", "wall", { id: "paintmatt.linen", color: "" }], ["walls", "Все стены комнаты", "wall", { id: "paintmatt.linen", color: "" }],
  ["floor", "Пол", "floor", { id: "laminateboard.oak", color: "" }], ["ceiling", "Потолок", "ceiling", { id: "paintmatt.white", color: "" }],
]);

const wet = (floor, wall) => ({ floor, wall });
/** Готовые стили. wet — санузел: там полы и стены из плитки; kitchen заменяет пол кухни. */
export const STYLES = Object.freeze([
  { id: "shell", name: "Предчистовая", note: "Стяжка и ровные белые стены", floor: "screed.grey", wall: "paintmatt.white", ceiling: "paintmatt.white", wet: wet("screed.grey", "microcement.white"),
    plinth: "none", door: "flat" },
  { id: "light", name: "Светлая", note: "Дуб, тёплый белый, белый плинтус", floor: "laminateboard.oakwhite", wall: "paintmatt.milk", ceiling: "stretchmatt.white", wet: wet("beton60.light", "square30.white"),
    plinth: "mid" },
  { id: "nordic", name: "Скандинавская", note: "Ёлочка из дуба и серо-бежевые стены", floor: "herring.oak", wall: "paintmatt.linen", ceiling: "paintmatt.white", wet: wet("hex.grey", "metro.white"), plinth: "high" },
  { id: "warm", name: "Тёплый минимализм", note: "Микроцемент, известь, теневой зазор", floor: "microcement.warm", wall: "limewash.sand", ceiling: "stretchmatt.milk",
    wet: wet("microcement.warm", "microcement.ivory"), plinth: "none", cornice: "shadow" },
  { id: "loft", name: "Лофт", note: "Тёмный дуб, бетон, чёрный плинтус", floor: "laminateboard.oaksmoke", wall: "rawconcrete.light", ceiling: "paintmatt.white", wet: wet("beton60.dark", "metro.black"),
    plinth: "mid", plinthMaterial: "coated.black" },
  { id: "classic", name: "Классика", note: "Английская ёлка, обои, карниз", floor: "english.oakhoney", wall: "paperdamask.ivory", ceiling: "paintmatt.white", wet: wet("marblematt.carrara", "marble60.carrara"),
    plinth: "high", cornice: "step" },
  { id: "nature", name: "Природная", note: "Шалфей, натуральный дуб, травертин", floor: "board.oak", wall: "paintmatt.sage", ceiling: "paintmatt.white", wet: wet("travertine.ivory", "zellige.sage"), plinth: "mid" },
  { id: "rent", name: "Под сдачу", note: "Кварцвинил и моющаяся краска", floor: "spc.oaksand", wall: "paintsatin.greige", ceiling: "stretchmatt.white", wet: wet("beton60.grey", "square30.milk"), plinth: "mid" },
]);

/** Порядок работ: [код, название, что входит, разделы и статьи сметы]. */
export const STAGES = Object.freeze([
  ["demolish", "Демонтаж", "Снос стен и проёмов, снятие старой отделки, вывоз мусора", ["w:demolish", "w:cut", "w:rubbish", "w:strip"]],
  ["walls", "Стены и конструкции", "Перегородки, балки, арки, закладка проёмов", ["r:", "w:build", "w:close", "g:build"]],
  ["networks", "Электрика и трубы", "Штробы, кабель, выводы воды и канализации, щит", ["e:", "w:point", "w:pipe", "w:panel", "w:lowpoint"]],
  ["base", "Стяжка и штукатурка", "Основание пола, выравнивание и грунт", ["w:screed", "w:level", "w:primer"]],
  ["ceilings", "Потолки", "Натяжное полотно, свет в профиле, покраска", ["f:edge", "f:line", "f:frame", "f:niche", "w:paintceiling", "w:ceiling"]],
  ["finish", "Чистовая отделка", "Плитка, краска, обои, пол и плинтус",
    ["m:", "c:", "s:", "w:tile", "w:paint", "w:paper", "w:deco", "w:venetian", "w:slat", "w:laminate", "w:spc", "w:parquet", "w:linoleum", "w:carpet", "w:floor", "w:wall", "w:plinth", "w:cove"]],
  ["doors", "Двери и окна", "Полотна, коробки, наличники, остекление", ["o:", "w:door", "w:window", "f:glass"]],
  ["fitting", "Сантехника и свет", "Приборы, смесители, люстры, розетки", ["p:", "w:toilet", "w:bath", "w:shower", "w:basin", "w:tap", "w:sink", "w:rail", "w:boiler", "w:chandelier", "w:spot", "w:sconce", "w:device"]],
  ["furniture", "Мебель и техника", "Кухня, шкафы, навеска, подключение", ["g:", "k:", "b:", "h:", "t:", "a:", "x:", "w:"]],
]);
