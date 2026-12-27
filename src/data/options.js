/**
 * Исполнение предметов: что можно настроить у модели каждого вида.
 * Запись: [ключ, подпись, варианты, виды kind, у которых настройка есть] — список, [ключ, подпись] — переключатель, [ключ, подпись, {min, max, step, unit, k}] — число.
 */
import { FRONTS, HANDLES } from "./cabinet-options.js";

const legs = ["legs", "Опоры", [["wood", "Деревянные"], ["metal", "Металлические"], ["block", "Низкие бруски"], ["none", "Скрытые"]]];
const cm = (min, max, step = 0.01) => ({ min, max, step, unit: "м" });
const lumen = ["lm", "Световой поток", { min: 100, max: 8000, step: 50, unit: "лм", light: true }];
const kelvin = ["k", "Цветовая температура", { min: 2200, max: 6500, step: 100, unit: "К", light: true }];
const LIGHT = [lumen, kelvin];
const STUFF = ["stuff", "Что внутри", [["clothes", "Одежда"], ["kitchen", "Посуда"], ["books", "Книги"], ["bath", "Средства и полотенца"], ["boxes", "Коробки"], ["shoes", "Обувь"], ["toys", "Игрушки"],
  ["none", "Пусто"]]];
const SHADE = ["shape", "Форма абажура", [["empire", "Трапеция"], ["drum", "Цилиндр"], ["cone", "Конус"], ["coolie", "Широкий конус"]]];
const SKIN = ["skin", "Ткань абажура", [["smooth", "Гладкая"], ["pleated", "Плиссе"], ["ribbed", "Рёбра"], ["square", "Квадратный"], ["scallop", "Фестоны"]]];
const BULB = ["bulb", "Лампа", [["a60", "Груша"], ["globe", "Шар"], ["candle", "Свеча"], ["edison", "Эдисона"], ["tube", "Трубка"], ["reflector", "Рефлектор"]]];
const DRESSED = [SHADE, SKIN, BULB, ["nocord", "Без шнура"]];
const ON_ROD = ["both", "portiere", "tulle", "cafe"];
const frames = [["thin", "Тонкая"], ["wide", "Широкая"]];

const FOLD = ["fold", "Механизм", [["none", "Не раскладывается"], ["euro", "Еврокнижка"], ["book", "Книжка"], ["click", "Клик-кляк"], ["accordion", "Аккордеон"], ["dolphin", "Дельфин"],
  ["telescope", "Выкатной (телескоп)"], ["puma", "Пума"], ["panto", "Тик-так (пантограф)"], ["cot", "Раскладушка (седафлекс)"]]];

const PILLOWS = ["pillowStyle", "Набор подушек", [["plain", "Гладкие"], ["piped", "С кантом"], ["boho", "Бахрома и кисти"], ["hotel", "С ушками, как в отеле"], ["round", "Круглая и узел"], ["bolsters", "С валиком"]]];
const COVER = ["cover", "Одеяло", [["made", "Заправлено до подушек"], ["turn", "Верх отвёрнут"], ["open", "Откинут угол"], ["none", "Без одеяла"]]];

export const OPTIONS = Object.freeze({
  sofa: [
    FOLD,
    ["arm", "Подлокотники", [["box", "Прямые"], ["slim", "Узкие"], ["soft", "Мягкие"], ["roll", "Валиком"], ["pillow", "Подушкой"], ["none", "Без подлокотников"]]],
    ["armH", "Высота подлокотника", cm(0.35, 0.9)], ["armW", "Ширина подлокотника", cm(0.06, 0.35)], ["seat", "Высота сиденья", cm(0.3, 0.55)], ["backD", "Толщина спинки", cm(0.1, 0.35)],
    ["n", "Мест", { min: 1, max: 6, step: 1 }], legs, ["leg", "Высота опор", cm(0.02, 0.25)],
    ["tufted", "Стяжка пуговицами"], ["piping", "Кант по швам"], ["loose", "Отдельные подушки спинки"], ["pillows", "Декоративных подушек", { min: 0, max: 6, step: 1 }], PILLOWS, ["throwOver", "Плед"],
  ],
  cornersofa: [FOLD, ["seatD", "Глубина секции", cm(0.7, 1.2)], ["seat", "Высота сиденья", cm(0.3, 0.55)], ["backD", "Толщина спинки", cm(0.1, 0.35)], legs, ["leg", "Высота опор", cm(0.02, 0.25)], ["pillows",
    "Декоративных подушек", { min: 0, max: 6, step: 1 }], PILLOWS],
  armchair: [["kind", "Вид", [["classic", "Классическое"], ["wing", "С ушами"], ["egg", "«Яйцо»"], ["shell", "Ракушка"], ["lounge", "Лаунж"], ["rocker", "Качалка"], ["recliner", "Реклайнер"], ["bag", "Мешок"]]],
    ["tufted", "Стяжка пуговицами"],
    ["swivel", "Поворотное"]],
  pouf: [["round", "Круглый"], ["legs", "На ножках"], ["tufted", "Стяжка пуговицами"]],
  chair: [
    ["kind", "Вид", [["wood", "Деревянный"], ["soft", "Мягкий"], ["cross", "Венский"], ["spindle", "С прутьями"], ["shell", "Литая чаша"], ["tub", "Полукресло"], ["metal", "Металлический"], ["folding", "Складной"]]],
    ["base", "Опора", [["wood", "Деревянные ножки"], ["steel", "Металлические ножки"], ["sled", "Полозья"], ["castors", "Колёса"]]], ["seat", "Высота сиденья", cm(0.38, 0.55)], ["arms", "Подлокотники"], ["tufted",
      "Стяжка"],
  ],
  stool: [["kind", "Вид", [["soft", "Мягкий"], ["wood", "Деревянный"], ["folding", "Складной"]]], ["base", "Опора", [["disc", "Диск"], ["steel", "Металлические ножки"], ["sled", "Полозья"],
    ["wood", "Деревянные ножки"]]], ["back", "Спинка"]],
  officechair: [["mesh", "Сетчатая спинка"], ["head", "Подголовник"], ["gaming", "Игровое"]],
  table: [
    ["shape", "Форма столешницы", [["rect", "Прямоугольная"], ["soft", "Скруглённая"], ["round", "Круглая"], ["oval", "Овальная"], ["boat", "«Лодка»"], ["live", "Живой край"]]],
    ["t", "Толщина столешницы", cm(0.01, 0.1, 0.001)],
    ["legs", "Опоры", [["straight", "Прямые ножки"], ["taper", "Конусные ножки"], ["turned", "Точёные ножки"], ["hairpin", "«Шпильки»"], ["sled", "Полозья"], ["loft", "Рамы лофт"], ["xframe", "Х-образные"],
      ["trestle", "Козлы"],
      ["pedestal", "Одна опора"], ["drum", "Барабан"], ["cone", "Конус"], ["twin", "Две тумбы"], ["slabs", "Боковины"], ["flute", "Рифлёная опора"], ["cross", "Крестовина"], ["folding", "Складные"],
        ["tripod", "Тренога"], ["standing",
        "Подъёмный механизм"], ["castors", "Без ножек"]]],
    ["drawers", "Ящиков", { min: 0, max: 5, step: 1 }], ["shelf", "Нижняя полка"],
  ],
  nesting: [["shape", "Форма", [["rect", "Прямоугольная"], ["round", "Круглая"], ["oval", "Овальная"]]], ["legs", "Опоры", [["hairpin", "«Шпильки»"], ["taper", "Конусные"], ["sled", "Полозья"], ["straight",
    "Прямые"]]]],
  vanity: [["mirror", "Зеркало"]],
  cabinet: [["style", "Фасады", FRONTS], ["handle", "Ручки", HANDLES], STUFF],
  kitchenrun: [["style", "Фасады", FRONTS], ["handle", "Ручки", HANDLES], ["glass", "Стекло в верхних шкафах"], ["gas", "Газовая варочная"], ["builtin", "Встроенный холодильник"], STUFF],
  bed: [
    ["head", "Изголовье", [["soft", "Мягкое"], ["panel", "Щитовое"], ["channels", "Вертикальные каналы"], ["tiles", "Мягкие плитки"], ["tufted", "Каретная стяжка"], ["wings", "С крыльями"], ["slats", "Реечное"],
      ["cane", "Ротанг"], ["metal", "Металлическое"], ["none", "Без изголовья"]]],
    ["mattress", "Толщина матраса", cm(0.1, 0.35)], ["bare", "Без белья"],
    ["pillows", "Спальных подушек", { min: 0, max: 4, step: 1 }], ["lay", "Как лежат", [["flat", "Лежат"], ["lean", "Стоят у изголовья"], ["stack", "В два ряда"]]],
    ["set", "Декоративные подушки", [["none", "Нет"], ["pair", "Две"], ["trio", "Три"], ["five", "Пять"], ["lumbar", "Одна длинная"], ["bolster", "Валик"]]], PILLOWS, COVER,
    ["plaid", "Плед", [["foot", "В изножье"], ["corner", "Наискосок"], ["stack", "Сложен стопкой"], ["none", "Нет"]]], ["storage", "Ящики в основании"], ["lift", "Подъёмный механизм с коробом"], ["podium", "Подиум"],
      ["canopy", "Балдахин"], ["woodRail", "Деревянная царга"],
  ],
  bunk: [["guard", "Бортик", [["rails", "Рейки"], ["solid", "Сплошной"]]], ["flatSteps", "Широкие ступени"], ["trundle", "Выкатное третье место"], ["mattress", "Толщина матраса", cm(0.08, 0.2)], ["bare", "Без белья"], COVER,
    ["set", "Подушки", [["none", "Только спальная"], ["pair", "С одной декоративной"], ["trio", "С двумя"]]], PILLOWS],
  stove: [["gas", "Газовая"]],
  hob: [["gas", "Газовая"], ["n", "Конфорок", { min: 2, max: 5, step: 1 }]],
  fridge: [["kind", "Компоновка", [["combi", "Морозилка снизу"], ["top", "Морозилка сверху"], ["side", "Side-by-side"], ["french", "French Door"], ["single", "Однокамерный"]]], ["retro", "Ретро"], ["display",
    "Дисплей"]],
  hood: [["kind", "Вид", [["dome", "Купольная"], ["slant", "Наклонная"], ["built", "Встраиваемая"], ["island", "Островная"], ["tee", "Т-образная"]]]],
  washer: [["dark", "Тёмный люк"]],
  sink: [["n", "Чаш", { min: 1, max: 2, step: 1 }], ["wing", "Крыло для сушки"], ["round", "Круглая"], ["deep", "Глубина чаши", cm(0.1, 0.25)], ["tap", "Смеситель"]],
  bathtub: [["kind", "Вид", [["built", "Встроенная с экраном"], ["free", "Отдельностоящая"], ["claw", "На лапах"]]], ["tap", "Смеситель", [["wall", "На борту"], ["floor", "Напольный"]]], ["water", "Наполнена водой"]],
  shower: [["kind", "Вид", [["cabin", "Уголок"], ["walkin", "Стеклянная перегородка"]]], ["quarter", "Четверть круга"], ["linear", "Линейный трап"]],
  showerset: [["rain", "Верхняя лейка"], ["square", "Квадратные формы"]],
  toilet: [["wall", "Подвесной"], ["box", "Прямоугольные формы"]],
  basin: [["kind", "Вид", [["inset", "Встроенная"], ["vessel", "Накладная"], ["pedestal", "На пьедестале"]]], ["round", "Круглая"], ["square", "Прямоугольная"]],
  faucet: [["kind", "Вид", [["basin", "Для раковины"], ["arc", "Высокий излив"], ["wall", "Из стены"]]]],
  towelrail: [["kind", "Вид", [["ladder", "Лесенка"], ["snake", "Змеевик"]]], ["towel", "С полотенцем"]],
  boiler: [["flat", "Плоский корпус"]],
  tv: [["stand", "На подставке"], ["frame", "Рамка-картина"]],
  monitor: [["wide", "Широкоформатный"]],
  pc: [["rgb", "Подсветка"]],
  radiator: [["kind", "Вид", [["sections", "Секционный"], ["panel", "Панельный"], ["tubes", "Трубчатый"], ["vertical", "Вертикальный"], ["floor", "Напольный конвектор"]]], ["flat", "Гладкая панель"], ["bare",
    "Без подводки"]],
  conditioner: [["kind", "Вид", [["split", "Настенный блок"], ["floor", "Напольный"], ["cassette", "Кассетный"], ["outdoor", "Наружный блок"]]]],
  rug: [["shape", "Форма", [["rect", "Прямоугольный"], ["round", "Круглый"], ["oval", "Овальный"]]], ["border", "Кайма"], ["fringe", "Бахрома"]],
  curtain: [
    ["kind", "Вид", [["both", "Шторы и тюль"], ["portiere", "Только шторы"], ["tulle", "Только тюль"], ["cafe", "Кафе, нижняя часть окна"], ["roman", "Римская"], ["austrian", "Австрийская"], ["roller", "Рулонная"],
      ["pleated", "Плиссе"], ["panels", "Японские панели"], ["threads", "Нитяные"], ["blinds", "Жалюзи"], ["vertical", "Вертикальные жалюзи"]]],
    ["rail", "Карниз", [["rod", "Штанга"], ["ceiling", "Потолочный профиль"], ["hidden", "Скрытый в нише"]], ON_ROD], ["end", "Наконечники", [["ball", "Шар"], ["cap", "Заглушка"], ["cone", "Точёный"], ["cage", "Витой"], ["leaf", "Лист"]],
      ON_ROD],
    ["head", "Верх штор", [["rings", "Кольца с крючками"], ["clips", "Зажимы"], ["eyelets", "Люверсы"], ["tabs", "Петли"], ["hooks", "Крючки на тесьме"], ["wave", "«Волна»"], ["pleats", "«Бантик», защипы"]], ON_ROD],
    ["part", "Полотно, доля окна", { min: 0.08, max: 0.5, step: 0.01 }, ["both", "portiere"]], ["sides", "Полотна", [["two", "Два"], ["left", "Одно слева"], ["right", "Одно справа"]], ["both", "portiere"]],
    ["length", "Длина", [["floor", "До пола"], ["sill", "До подоконника"], ["pool", "С напуском"]], ["both", "portiere", "tulle"]],
    ["tie", "Подхваты", [["none", "Нет"], ["band", "Лента"], ["rope", "Шнур с кистью"], ["hook", "Крюк"]], ["both", "portiere"]], ["pelmet", "Ламбрекен", [["none", "Нет"], ["flat", "Прямой"], ["wave", "Волной"], ["arch", "Аркой"]],
      ON_ROD],
    ["closed", "Задёрнуты", undefined, ["both", "portiere", "roman", "austrian", "roller", "pleated"]], ["drop", "Опущены на", { min: 0.1, max: 1, step: 0.05 }, ["roman", "austrian", "roller", "pleated"]],
    ["zebra", "День-ночь", undefined, ["roller"]], ["cassette", "Кассета", undefined, ["roller"]], ["guides", "Направляющие", undefined, ["roller"]],
    ["slat", "Ширина ламели", cm(0.016, 0.127, 0.001), ["blinds", "vertical"]], ["turn", "Поворот ламелей", { min: 0, max: 90, step: 1, unit: "°" }, ["blinds", "vertical"]], ["woodSlat", "Деревянные", undefined, ["blinds"]],
  ],
  plant: [
    ["kind", "Растение", [["ficus", "Фикус"], ["monstera", "Монстера"], ["olive", "Олива"], ["tree", "Деревце"], ["banana", "Банан"], ["palm", "Пальма"], ["sansevieria", "Сансевиерия"], ["cactus", "Кактус"], ["grass",
      "Злаки"], ["succulent", "Суккулент"],
      ["flowers", "Цветы"], ["hanging", "Ампельное"]]], ["stand", "На подставке"],
  ],
  mirror: [["shape", "Форма", [["rect", "Прямоугольное"], ["soft", "Скруглённое"], ["round", "Круглое"], ["arch", "Арка"], ["blob", "Свободная форма"]]], ["frame", "Рама", frames], ["light", "Подсветка"]],
  picture: [["frame", "Рама", [...frames, ["none", "Без рамы"]]], ["art", "Сюжет", [[0, "Абстракция"], [1, "Линии"], [2, "Пейзаж"], [3, "Геометрия"]]], ["gallery", "Серия картин"]],
  coatrack: [["kind", "Вид", [["tree", "Напольная"], ["wall", "Настенная"], ["rail", "Рейл"]]], ["shelf", "Полка"], ["clothes", "С одеждой"]],
  speaker: [["kind", "Вид", [["box", "Колонка"], ["bar", "Саундбар"], ["smart", "Умная колонка"]]], ["floor", "Напольная"]],
  pendant: [
    ["kind", "Вид", [["cone", "Конус"], ["dome", "Купол"], ["bell", "Колокол"], ["globe", "Шар"], ["drum", "Барабан"], ["ring", "Кольцо"], ["rings", "Кольца"], ["bar", "Линейный"], ["cluster", "Гроздь"], ["sputnik",
      "Спутник"], ["candles", "Свечи"], ["rattan", "Ротанг"], ["paper", "Бумажный"]]],
    ["n", "Ламп", { min: 1, max: 16, step: 1 }], ["crystal", "Хрусталь"], BULB, ...LIGHT,
  ],
  ceilinglamp: [["kind", "Вид", [["round", "Круглый"], ["spot", "Встроенный"], ["tube", "Накладной цилиндр"], ["panel", "Панель"], ["strip", "Линейный"], ["track", "Трековый"], ["wood", "С деревом"]]], ["n",
    "Спотов на треке", { min: 1, max: 12, step: 1 }], ...LIGHT],
  floorlamp: [["kind", "Вид", [["shade", "С абажуром"], ["tripod", "Тренога"], ["arc", "Дуга"], ["reading", "Для чтения"], ["column", "Колонна"], ["globe", "Шар"], ["corner", "Угловая линия"], ["uplight", "В потолок, с лампой"],
    ["shelf", "С полками"]]], ...DRESSED, ...LIGHT],
  tablelamp: [["kind", "Вид", [["shade", "На стойке"], ["ceramic", "Керамическая ваза"], ["gourd", "«Тыква»"], ["turned", "Точёная"], ["column", "Колонна"], ["bottle", "Стеклянная"], ["tripod", "Тренога"],
    ["desk", "Рабочая"], ["mushroom", "«Гриб»"], ["globe", "Шар"], ["banker", "Банкирская"], ["cage", "Лофт в клетке"], ["portable", "Переносная"], ["salt", "Соляная"]]], ...DRESSED, ...LIGHT],
  sconce: [["kind", "Вид", [["shade", "С абажуром"], ["updown", "Вверх и вниз"], ["globe", "Шар"], ["bar", "Линейное"], ["swing", "На кронштейне"], ["reading", "Гибкое для чтения"], ["candles", "Две свечи"], ["disc", "Диск"]]],
    SKIN, BULB, ["cord", "Выключатель-шнурок"], ...LIGHT],
  garland: [BULB, ...LIGHT],
  glowlamp: LIGHT,
  robotvac: [["station", "Станция", [["charge", "Зарядная"], ["empty", "С самоочисткой"], ["wash", "С мойкой салфеток"], ["none", "Без станции"]]],
    ["form", "Корпус", [["round", "Круглый"], ["d", "D-образный"], ["square", "Квадратный"]]], ["tower", "Башня лидара"], ["eye", "Камера спереди"],
    ["mop", "Влажная уборка", [["none", "Нет"], ["disc", "Два диска"], ["roller", "Валик"]]]],
  structure: [
    ["profile", "Сечение", [["rect", "Прямоугольное"], ["ledge", "С полками"], ["ibeam", "Двутавр"], ["channel", "Швеллер"], ["timber", "Брус с хомутами"], ["truss", "Ферма"]], ["beam"]],
    ["profile", "Сечение", [["rect", "Прямоугольное"], ["round", "Круглое"], ["ibeam", "Двутавр"], ["classic", "С капителью"]], ["column"]],
    ["vault", "Форма свода", [["round", "Полукруг"], ["ellipse", "Эллипс"], ["segment", "Пологая дуга"], ["gothic", "Стрельчатая"], ["trapeze", "Трапеция"], ["portal", "Прямой портал"]], ["arch"]],
    ["post", "Ширина опоры", cm(0.02, 0.6, 0.001), ["arch"]], ["rise", "Подъём свода", cm(0.05, 1.6, 0.001), ["arch"]], ["keystone", "Замковый камень", undefined, ["arch"]],
    ["n", "Количество: ступеней, ниш, секций", { min: 1, max: 24, step: 1 }, ["steps", "niches", "screen"]], ["rows", "Рядов", { min: 1, max: 8, step: 1 }, ["niches", "screen"]],
    ["open", "Без подступенков", undefined, ["steps"]], ["rails", "Поручни", undefined, ["steps", "ramp"]], ["land", "Площадка наверху", cm(0, 3, 0.001), ["ramp"]], ["lit", "Подсветка", undefined,
      ["steps", "platform", "niches"]],
    ["drawers", "Ящиков в подиуме", { min: 0, max: 6, step: 1 }, ["platform"]], ["round", "Круглый", undefined, ["platform"]], ["deep", "Глубина ниш, доля", { min: 0.2, max: 0.95, step: 0.05 }, ["niches"]],
      ["arched", "Арочный верх", undefined, ["niches"]],
    ["panel", "Заполнение", [["glass", "Прозрачное стекло"], ["frost", "Матовое стекло"], ["slats", "Рейки"], ["blocks", "Стеклоблоки"]], ["screen"]], ["door", "Раздвижная створка", undefined, ["screen"]],
    ["hatch", "Ревизионный люк", undefined, ["shaft"]], ["depth", "Изгиб", cm(0.1, 2, 0.01), ["curve"]],
  ],
});

/** Настройки модели с учётом её вида: у балки и арки они разные. */
export const optionsOf = (name, kind) => (OPTIONS[name] ?? []).filter(([, , , kinds]) => !kinds || kinds.includes(kind));

/** Подписи частей и назначение материала: [подпись, для чего подбирать]. */
export const SLOTS = Object.freeze({
  main: ["Основа", "furniture"], front: ["Фасады", "front"], top: ["Столешница", "top"], inner: ["Внутри", "front"], legs: ["Опоры", "legs"], metal: ["Металл", "metal"], accent: ["Акцент", "fabric"],
  sheet: ["Постельное бельё", "fabric"], glass: ["Стекло", "glass"], frame: ["Рама", "frame"], shade: ["Абажур", "fabric"], panel: ["Экран", "bath"], plate: ["Клавиша", "metal"],
  accent2: ["Второй акцент", "fabric"], main2: ["Одеяло", "fabric"], unit: ["Верхние шкафы", "front"], base: ["Основание", "top"], cane: ["Плетение", "front"], towel: ["Полотенце", "fabric"],
  handle: ["Ручка", "metal"], sill: ["Подоконник", "top"], drip: ["Отлив", "metal"], railing: ["Ограждение", "metal"], casing: ["Наличник", "front"],
});
/** Уточнения подписей и назначения для отдельных видов моделей. */
export const SLOT_NAMES = Object.freeze({
  cabinet: { main: ["Корпус", "front"], metal: ["Ручки и опоры", "metal"] }, kitchenrun: { main: ["Корпус", "front"], metal: ["Ручки и смеситель", "metal"], unit: ["Бытовая техника", "front"] },
  table: { main: ["Столешница", "top"], metal: ["Фурнитура", "metal"] }, nesting: { main: ["Столешница", "top"] }, cornerdesk: { main: ["Столешница", "top"] }, vanity: { main: ["Столешница", "top"] },
    worktop: { main: ["Столешница", "top"], metal: ["Мойка и смеситель", "metal"] },
  sofa: { main: ["Обивка", "fabric"], accent: ["Плед и часть подушек", "fabric"], accent2: ["Остальные подушки", "fabric"] }, cornersofa: { main: ["Обивка", "fabric"], accent2: ["Подушки", "fabric"],
    accent: ["Подушки", "fabric"] },
  armchair: { main: ["Обивка", "fabric"] }, pouf: { main: ["Обивка", "fabric"] }, officechair: { main: ["Обивка", "fabric"] }, chair: { main: ["Сиденье", "furniture"] }, stool: { main: ["Сиденье", "furniture"] },
    daybed: { main: ["Обивка", "fabric"] },
  bed: { main: ["Обивка кровати", "fabric"], accent: ["Плед", "fabric"], accent2: ["Декоративные подушки", "fabric"] }, bunk: { main2: ["Одеяло", "fabric"] }, curtain: { main: ["Ткань", "fabric"], metal: ["Карниз",
    "metal"] },
  rug: { main: ["Ворс", "fabric"], accent: ["Кайма", "fabric"] }, plant: { main: ["Кашпо", "bath"] }, picture: { accent: ["Краска 1", "fabric"], accent2: ["Краска 2", "fabric"] },
  bathtub: { main: ["Чаша", "bath"] }, cornerbath: { main: ["Чаша", "bath"] }, basin: { main: ["Чаша", "bath"] }, toilet: { main: ["Чаша", "bath"] }, bidet: { main: ["Чаша", "bath"] },
  fridge: { main: ["Корпус", "front"] }, stove: { main: ["Корпус", "front"] }, washer: { main: ["Корпус", "front"] }, dishwasher: { main: ["Корпус", "front"] }, hood: { main: ["Корпус", "front"] },
    radiator: { main: ["Секции", "metal"] },
  pendant: { main: ["Плафон", "furniture"] }, ceilinglamp: { main: ["Корпус", "metal"] }, sconce: { main: ["Корпус", "metal"] }, tablelamp: { main: ["Корпус", "furniture"] }, mirror: { metal: ["Рама", "metal"] },
  structure: { main: ["Отделка", "wall"], base: ["Основание", "wall"], top: ["Полка", "top"] },
  electric: { plate: ["Рамка и клавиши", "metal"], metal: ["Контакты", "metal"] }, device: { main: ["Корпус", "metal"], plate: ["Корпус", "metal"] },
});
/** Материал частей, которым каталог ничего не назначил. */
export const FALLBACK = Object.freeze({
  main: "matting.oat",
  legs: "solid.oak",
  metal: "metal.steel",
  accent: "linen.terracotta",
  accent2: "linen.sage",
  main2: "linen.oat",
  sheet: "sheet.white",
  frame: "solid.oak",
  inner: "chipplain.lightgrey",
  front: "chipplain.white",
  top: "chipplain.white",
  base: "marbleslab.carrara",
  unit: "enamelmatt.white",
  towel: "microfiber.ecru",
  cane: "rattan.natural",
  leather: "leather.cognac",
  glass: "glass.clear",
  frosted: "glass.frosted",
  ply: "plywood.birch",
  shade: "linen.ecru",
  plate: "plastic.white",
  panel: "enamelmatt.white",
});
/** Из чего обычно делают часть: по назначению подбираются коллекции базы материалов. */
export const PURPOSE_USES = Object.freeze({
  floor: ["floor"], wall: ["wall"], ceiling: ["ceiling"], furniture: ["fabric", "front", "top", "metal", "ceramic"], front: ["front"], top: ["top"], legs: ["front", "metal"], metal: ["metal"], fabric: ["fabric"],
    glass: ["glass"],
  frame: ["front", "metal"], bath: ["ceramic", "front", "wall"],
});
