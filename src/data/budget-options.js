/** Справочники сметы: разделы, состояния, допущения и связь предметов с работами. */

export const SECTIONS = Object.freeze([
  ["rebuild", "Перепланировка", "hammer"], ["finish", "Отделка", "tiles"], ["openings", "Двери и окна", "door"], ["electric", "Электрика", "socket"],
  ["plumbing", "Сантехника", "tap"], ["kitchen", "Кухня", "kitchen"], ["furniture", "Мебель", "sofa"], ["tech", "Техника", "tv"], ["light", "Свет", "pendant"],
  ["decor", "Текстиль и декор", "rug"], ["other", "Прочее", "more"],
]);
export const SECTION_MAP = new Map(SECTIONS.map(([id, name, icon]) => [id, { id, name, icon }]));
export const KINDS = Object.freeze({ material: "Материал", work: "Работа", goods: "Изделие" });
/** Состояние строки. «Уже есть» не стоит денег; «Оплачено» закрепляет сумму. */
export const LINE_STATUSES = Object.freeze([["plan", "Запланировано"], ["ordered", "Заказано"], ["paid", "Оплачено"], ["have", "Уже есть"]]);
export const LEVELS = Object.freeze([["low", "Эконом"], ["mid", "Средний"], ["high", "Выше среднего"]]);
export const UNITS = Object.freeze(["шт.", "м²", "м", "л", "рул.", "кг", "м³", "усл."]);
/** Подготовка, которая нужна не каждой квартире, поэтому включается отдельно. */
export const PREPARATION = Object.freeze([
  ["walls", "Выравнивание и грунтование стен"], ["screed", "Стяжка или наливной пол"], ["strip", "Снятие старой отделки"],
]);

export const BUDGET_DEFAULTS = Object.freeze({ level: "mid", reserve: 10, adjust: 0, works: true, guide: true });
/** Нормы расхода: [начальное значение, подпись, шаг, наименьшее, наибольшее]. */
export const NORMS = Object.freeze({
  paintLayers: [2, "Слоёв краски", 1, 1, 6],
  paintRate: [0.12, "Расход краски, л/м² на слой", 0.01, 0.01, 2],
  rollWidth: [1.06, "Ширина рулона обоев, м", 0.01, 0.3, 3],
  rollLength: [10.05, "Длина рулона обоев, м", 0.01, 1, 60],
  plinthLength: [2.5, "Длина планки плинтуса, м", 0.1, 0.5, 6],
  glueRate: [5, "Плиточный клей, кг/м²", 0.5, 0.5, 20],
  tileThickness: [9, "Толщина плитки, мм", 0.5, 3, 30],
});
export const BUDGET_LIMITS = Object.freeze({ price: 100_000_000, qty: 1_000_000, rates: 6000, lines: 4000, extra: 300, text: 200, link: 500, memo: 2000, links: 12 });

/** Чем укладывают покрытие: коллекция → статья работ. null — цена материала уже с работой. */
const each = (value, keys) => keys.split(" ").map((key) => [key, value]);
export const TILED = Object.freeze("woodtile marble60 marble120 marblematt beton60 beton120 terrazzo60 travertine slate metro metroflat zellige kitkat"
  .concat(" square15 square30 hex hexmarble hexsmall mosaic penny scales pebble cementtile chess clinker brickstretch ledger").split(" "));
export const FLOOR_WORK = new Map([
  ...each("w:laminate", "laminateboard"), ...each("w:spc", "spc stonevinyl"), ...each("w:parquet", "board solidboard herring english basket cork"), ...each("w:linoleum", "linoleum"),
  ...each("w:carpet", "loop plush sisal"), ...each("w:screed", "screed"), ...each("w:deck", "deck"), ...each("w:tilefloor", `${TILED.join(" ")} granite marbleslab`), ...each(null, "microcement"),
]);
export const WALL_WORK = new Map([
  ...each("w:paint", "paintmatt paintsatin paintchalk limewash"), ...each("w:paper", "paperplain paperlinen paperstripe papergeo paperleaf paperdamask paperdots papergrid"),
  ...each("w:deco", "travplaster barkbeetle"), ...each("w:venetian", "venetian"), ...each("w:slat", "slat lining"), ...each("w:tilewall", TILED.join(" ")), ...each(null, "microcement"),
]);
export const CEILING_WORK = new Map([
  ...each("w:paintceiling", "paintmatt limewash"), ...each("w:slat", "slat lining"), ...each(null, "stretchmatt stretchsatin stretchgloss microcement"),
]);

export const WORK_NAMES = Object.freeze({
  "w:laminate": "Укладка ламината", "w:spc": "Укладка кварцвинила", "w:parquet": "Укладка паркета", "w:linoleum": "Укладка линолеума", "w:carpet": "Укладка ковролина",
  "w:screed": "Стяжка или наливной пол", "w:tilefloor": "Укладка плитки на пол", "w:tilewall": "Облицовка стен плиткой", "w:floor": "Укладка пола", "w:wall": "Отделка стен", "w:ceiling": "Отделка потолка",
  "w:paint": "Покраска стен", "w:paintceiling": "Покраска потолка", "w:paper": "Поклейка обоев", "w:deco": "Нанесение штукатурки", "w:venetian": "Венецианская штукатурка",
  "w:close": "Закладка проёма", "w:slat": "Монтаж реек", "w:deck": "Монтаж террасной доски", "w:plinth": "Монтаж плинтуса", "w:cove": "Монтаж карниза", 
  "w:level": "Выравнивание стен", "w:primer": "Грунтование стен", "w:stripfloor": "Снятие старого пола", "w:stripwall": "Снятие старых обоев",
  "w:cut": "Пробивка проёма", "w:rubbish": "Вывоз строительного мусора", "w:door": "Установка двери", "w:window": "Установка окна",
  "w:point": "Монтаж точки", "w:panel": "Сборка щита", "w:pipe": "Разводка труб", "w:lowpoint": "Монтаж слаботочной точки", "w:device": "Монтаж устройства",
  "w:kitchen": "Сборка кухни", "w:topcut": "Вырез в столешнице", "w:topfit": "Установка столешницы", "w:topedge": "Обработка торца",
  "w:toilet": "Установка унитаза", "w:bath": "Установка ванны", "w:shower": "Установка душевой", "w:basin": "Установка раковины", "w:tap": "Установка смесителя", "w:sink": "Установка мойки",
  "w:rail": "Установка полотенцесушителя", "w:boiler": "Установка водонагревателя", "w:washer": "Подключение стиральной машины",
  "w:chandelier": "Подключение люстры", "w:spot": "Установка светильника", "w:sconce": "Установка бра", "w:hob": "Подключение варочной панели", "w:oven": "Подключение духовки", "w:hood": "Установка вытяжки",
  "w:dishwasher": "Подключение посудомоечной машины", "w:conditioner": "Монтаж кондиционера", "w:radiator": "Монтаж радиатора", "w:tv": "Навеска телевизора", "w:cornice": "Установка карниза для штор",
  "w:mirror": "Навеска зеркала", "w:picture": "Навеска картины", "w:shelf": "Навеска полки",
  "w:wardrobe": "Сборка шкафа", "w:coupe": "Сборка шкафа-купе", "w:bed": "Сборка кровати", "w:bunk": "Сборка двухъярусной кровати",
  "w:chest": "Сборка комода или тумбы", "w:nightstand": "Сборка прикроватной тумбы", "w:chair": "Сборка стула", "w:assembly": "Сборка мебели",
});

/** Раздел сметы по разделу каталога; более точный ключ «группа/подгруппа» важнее. */
export const SECTION_OF = Object.freeze({
  Гостиная: "furniture", Спальня: "furniture", Детская: "furniture", Столовая: "furniture", Хранение: "furniture", Прихожая: "furniture", Кабинет: "furniture", Балкон: "furniture",
  Кухня: "tech", "Кухня/Гарнитуры": "kitchen", "Кухня/Отдельные модули": "kitchen", "Кухня/Мойки": "kitchen", "Кухня/Столешницы": "kitchen",
  Стройка: "rebuild", "Санузел/Мелочи": "decor", "Санузел/Мелочи для ванной": "decor", "Кухня/Посуда и мелочи": "decor", "Прихожая/Мелочи у входа": "decor", "Балкон/Растения и отдых": "decor", "Балкон/Покрытия": "decor",
  Санузел: "plumbing", "Санузел/Мебель": "furniture", "Санузел/Стирка и сушка": "tech", Техника: "tech", Климат: "tech", Освещение: "light", Текстиль: "decor", Декор: "decor", "Мои предметы": "other",
  Инженерия: "plumbing", "Инженерия/Щиты и кабели": "electric", "Инженерия/Люки и вентиляция": "rebuild", "Прихожая/Электросамокаты": "decor", "Санузел/Экраны под ванну": "plumbing",
  "Уборка и стирка": "decor", Мастерская: "decor", "Спорт и хобби": "decor", Питомцы: "decor", "Детская/Игрушки": "decor", "Детская/Мягкие игрушки": "decor",
});
/** Работы по виду модели. Точнее, чем по разделу каталога. */
export const WORK_BY_MODEL = Object.freeze({
  toilet: "w:toilet", bidet: "w:toilet", bathtub: "w:bath", cornerbath: "w:bath", shower: "w:shower", basin: "w:basin", faucet: "w:tap", sink: "w:sink", towelrail: "w:rail", boiler: "w:boiler",
  washer: "w:washer", hob: "w:hob", oven: "w:oven", hood: "w:hood", dishwasher: "w:dishwasher", radiator: "w:radiator", tv: "w:tv", bunk: "w:bunk", bed: "w:bed", daybed: "w:bed",
  ceilinglamp: "w:spot", pendant: "w:chandelier", sconce: "w:sconce", mirror: "w:mirror", picture: "w:picture", chair: "w:chair", officechair: "w:chair", curtain: "w:cornice",
});
export const WORK_BY_TYPE = Object.freeze({ aircon: "w:conditioner", mirror_floor: null });
export const WORK_BY_SUB = Object.freeze({
  "Хранение/Распашные шкафы": "w:wardrobe", "Хранение/Шкафы-купе": "w:coupe", "Хранение/Стеллажи и книжные шкафы": "w:wardrobe", "Хранение/Полки": "w:shelf", "Прихожая/Шкафы и обувницы": "w:wardrobe",
  "Спальня/Комоды и туалетные столики": "w:chest", "Спальня/Прикроватные тумбы": "w:nightstand", "Гостиная/Мебель под телевизор": "w:chest",
});
/** Предметы, цена которых зависит от размера: ориентир умножается на ширину, площадь на полу или площадь полотна. */
export const SCALED = Object.freeze({ "Хранение/Шкафы-купе": "w", "Текстиль/Ковры": "wd", "Текстиль/Шторы": "wh" });
/** Модели, для которых ориентир в прайсах задан видом техники, а не разделом каталога. */
export const PRICED_MODELS = Object.freeze(["fridge", "washer", "dishwasher", "hob", "oven", "hood", "stove", "microwave", "tv", "boiler", "bathtub", "shower", "toilet", "faucet", "towelrail", "showerset"]);
/** Модели, к которым ориентир раздела не относится: светильники особой формы, конструкции, мелочи. */
export const UNPRICED_MODELS = new Set(["structure", "smallware", "tableware", "daily", "everyday", "terrace", "gizmo", "homeware", "trimwork"]);
/** Предметы со своим ориентиром по коду каталога. */
export const PRICED_TYPES = Object.freeze(["aircon", "robot", "toilet", "blind_white", "blind_roman", "soundbar", "shoe_tall", "shoerack", "shoerack_tall"]);
/** Стоят в том же разделе каталога, но устроены иначе, поэтому общий ориентир к ним не относится. */
export const NO_GUIDE = new Set([
  "openwardrobe", "openwardrobe_dark", "vanity", "vanity_white", "changing", "arm_bag", "bench", "bartable", "bistro", "office_shell",
  "bath_free", "bath_stone", "bath_black", "bath_claw", "toilet_black", "shower_walkin", "shower_black", "shower_bronze", "dryer",
  "ceil_spot", "ceil_spot_black", "ceil_tube", "ceil_strip", "ceil_track", "ceil_track_white", "garland", "doormat", "bathmat",
  "vitrine", "vitrine_black", "vitrine_low", "buffet", "buffet_cane", "buffet_blue", "bookwall", "curtain_tulle", "blind_roman", "blind_roller", "blind_wood", "blind_vertical", "mirror_wall", "mirror_floor",
]);

/** Коллекция фасада → группа цены кухни и фасадов. */
export const FRONT_KIND = new Map([
  ...each("chip", "chipplain chipwood"), ...each("film", "flutedpaint"), ...each("hpl", "hpl"), ...each("enamel", "enamelmatt enamelgloss"), ...each("solid", "solid veneer"),
]);
export const FRONT_NAMES = Object.freeze({ chip: "ЛДСП", film: "МДФ в плёнке", hpl: "пластик", enamel: "эмаль", solid: "массив или шпон", other: "особый материал" });
