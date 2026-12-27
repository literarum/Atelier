/**
 * Исполнение предметов: что можно настроить у модели каждого вида.
 * Запись: [ключ, подпись, варианты, виды kind, у которых настройка есть] — список, [ключ, подпись] — переключатель, [ключ, подпись, {min, max, step, unit, k}] — число.
 */
import { FRONTS, HANDLES } from "./cabinet-options.js";
import { SMALL } from "./options-small.js";
import { TECH } from "./options-tech.js";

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
const WATER = ["sections", "panel", "tubes", "vertical", "iron", ""];
const frames = [["thin", "Тонкая"], ["wide", "Широкая"]];

const FOLD = ["fold", "Механизм", [["none", "Не раскладывается"], ["euro", "Еврокнижка"], ["book", "Книжка"], ["click", "Клик-кляк"], ["accordion", "Аккордеон"], ["dolphin", "Дельфин"],
  ["telescope", "Выкатной (телескоп)"], ["puma", "Пума"], ["panto", "Тик-так (пантограф)"], ["cot", "Раскладушка (седафлекс)"]]];

const PILLOWS = ["pillowStyle", "Набор подушек", [["plain", "Гладкие"], ["piped", "С кантом"], ["boho", "Бахрома и кисти"], ["hotel", "С ушками, как в отеле"], ["round", "Круглая и узел"], ["bolsters", "С валиком"]]];
const COVER = ["cover", "Одеяло", [["made", "Заправлено до подушек"], ["turn", "Верх отвёрнут"], ["open", "Откинут угол"], ["none", "Без одеяла"]]];

export const OPTIONS = Object.freeze({
  ...SMALL,
  ...TECH,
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
  boiler: [
    ["kind", "Вид", [["tank", "Накопительный бак"], ["instant", "Проточный электрический"], ["indirect", "Косвенного нагрева"], ["geyser", "Газовая колонка"], ["wallgas", "Газовый настенный котёл"], ["floorgas", "Газовый напольный котёл"],
      ["electric", "Электрокотёл"]]],
    ["front", "Лицевая панель", [["plain", "Гладкая"], ["flat", "С острым краем"], ["soft", "Скруглённая"], ["ribs", "С рёбрами"], ["glass", "Чёрное стекло"]]],
    ["control", "Управление", [["screen", "Дисплей и кнопки"], ["dials", "Ручки"], ["touch", "Сенсорное"], ["none", "Скрыто"]]],
    ["flue", "Дымоход", [["coax", "Коаксиальный в стену"], ["up", "Труба вверх"], ["left", "Влево"], ["right", "Вправо"], ["none", "Нет"]], ["wallgas", "floorgas", "geyser"]],
    ["window", "Окно с пламенем", undefined, ["wallgas", "geyser"], true], ["pipes", "Подводка с кранами", undefined, undefined, true], ["flat", "Плоский корпус", undefined, ["tank"]], ["lying", "Горизонтальный", undefined, ["tank"]],
  ],
  bathware: [
    ["form", "Вид", [["open", "Открытый"], ["lid", "С крышкой"], ["shelf", "С полкой"], ["double", "На два рулона"], ["recessed", "Встроенный"], ["stand", "Напольная стойка"]], ["paper"]],
    ["form", "Вид", [["glass", "Стекло"], ["wire", "Решётка"], ["wood", "Дерево"], ["corner", "Угловая"]], ["shelf"]], ["tiers", "Ярусов", { min: 1, max: 4, step: 1 }, ["shelf"]], ["rail", "Бортик", undefined, ["shelf"], true], ["stuff", "Флаконы и мыло", undefined, ["shelf"], true],
    ["form", "Вид", [["round", "Круглый"], ["square", "Квадратный"], ["wall", "На стене"]], ["brush"]], ["form", "Вид", [["woven", "Плетёная"], ["plain", "Гладкая"], ["box", "Прямая"], ["frame", "Мешки на раме"]], ["hamper"]],
    ["bags", "Мешков", { min: 1, max: 4, step: 1 }, ["hamper"]], ["form", "Вид", [["round", "Круглый"], ["square", "Квадратный"], ["clear", "Прозрачный"], ["wall", "На стене"]], ["dispenser"]], ["n", "Количество", { min: 1, max: 4, step: 1 }, ["dispenser"]],
    ["form", "Вид", [["dish", "Чаша"], ["wood", "Рейки"], ["wire", "Проволочная"]], ["soapdish"]], ["n", "Крючков", { min: 1, max: 14, step: 1 }, ["hooks"]],
    ["hook", "Крючок", [["single", "Одинарный"], ["double", "Двойной"], ["knob", "Кнопка"], ["peg", "Колышек"], ["square", "Прямой"]], ["hooks"]], ["size", "Размер крючков", { min: 0.6, max: 2, step: 0.1 }, ["hooks"]], ["wood", "Деревянная планка", undefined, ["hooks"]],
    ["bar", "Общая планка", undefined, ["hooks"], true], ["n", "Штанг", { min: 1, max: 3, step: 1 }, ["rail"]], ["grab", "Опорный поручень", undefined, ["rail"]], ["ring", "Кольцо", undefined, ["rail"]], ["towel", "Полотенце", undefined, ["rail"]],
    ["form", "Вид", [["plain", "Гладкий с дверцей"], ["slide", "Раздвижной"], ["panel", "С филёнками"], ["slat", "Реечный"], ["tile", "Под плитку"]], ["screen"]], ["form", "Вид", [["pile", "Ворсовый"], ["round", "Круглый"], ["wood", "Рейки"]], ["mat"]],
    ["rose", "Накладка", [["round", "Круглая"], ["square", "Квадратная"], ["slim", "Тонкая"]], ["paper", "shelf", "brush", "hooks", "rail"]],
  ],
  cleaning: [
    ["shirt", "Рубашка на плечиках", undefined, ["steamer"]], ["mitt", "Рукавица", undefined, ["steamer"]],
    ["form", "Что стоит", [["set", "Набор"], ["spray", "Спрей"], ["jug", "Канистра"], ["bottle", "Флакон"], ["duck", "Гель под ободок"], ["powder", "Порошок"], ["pods", "Капсулы"], ["sponges", "Губки"]], ["goods"]], ["n", "Количество", { min: 1, max: 14, step: 1 }, ["goods"]],
    ["caddy", "Переноска", undefined, ["goods"]], ["form", "Вид", [["pail", "С ручкой"], ["wring", "С отжимом"], ["spin", "С центрифугой"], ["basin", "Таз"]], ["pail"]], ["water", "Налита вода", undefined, ["pail"]],
    ["form", "Вид", [["pedal", "С педалью"], ["square", "Прямоугольное"], ["sensor", "Сенсорное"], ["swing", "Качающаяся крышка"], ["mesh", "Сетка"], ["sort", "Раздельный сбор"], ["wheels", "На колёсах"]], ["trash"]], ["n", "Секций", { min: 1, max: 4, step: 1 }, ["trash"]],
    ["bag", "Пакет", undefined, ["trash"], true], ["form", "Вид", [["stand", "Стоит на пятке"], ["flat", "Стоит на подошве"], ["station", "Со станцией"]], ["iron"]],
    ["form", "Насадка", [["flat", "Плоская"], ["string", "Верёвочная"], ["broom", "Щётка"], ["squeegee", "Сгон"]], ["mop"]], ["pan", "Совок", undefined, ["mop"]], ["form", "Вид", [["tower", "Башня"], ["wall", "Настенная"]], ["airer"]], ["tiers", "Ярусов", { min: 1, max: 5, step: 1 }, ["airer"]],
    ["linen", "Бельё", undefined, ["airer"]],
  ],
  ornament: [
    ["form", "Силуэт", [["classic", "Классический"], ["bottle", "Бутыль"], ["amphora", "Амфора"], ["cylinder", "Цилиндр"], ["cone", "Конус"], ["bubble", "Сферы"], ["ball", "Шар"], ["tulip", "Тюльпан"]], ["vase"]],
    ["relief", "Рельеф", [["smooth", "Гладкая"], ["ribs", "Рёбра"], ["rings", "Кольца"]], ["vase"]], ["handles", "Ручки", undefined, ["vase"]],
    ["bouquet", "Букет", [["none", "Пустая"], ["pampas", "Пампасная трава"], ["eucalyptus", "Эвкалипт"], ["tulips", "Тюльпаны"], ["cotton", "Хлопок"], ["daisies", "Ромашки"]], ["vase"]],
    ["form", "Вид", [["pillar", "Столбики"], ["twist", "Витые"], ["jar", "В стакане"], ["stick", "Подсвечник"], ["menorah", "Канделябр"]], ["candle"]], ["n", "Количество", { min: 1, max: 7, step: 1 }, ["candle", "wallart"]], ["lit", "Горит", undefined, ["candle"], true],
    ["form", "Фигура", [["elephant", "Слон"], ["cat", "Кошка"], ["bird", "Птица"], ["deer", "Олень"], ["head", "Бюст"], ["knot", "Узел"], ["chain", "Цепь"], ["arches", "Арки"]], ["figure"]],
    ["form", "Вид", [["box", "Прямая"], ["round", "Круглая"], ["chest", "Сундучок"]], ["casket"]], ["metal", "Металлические уголки", undefined, ["casket"], true],
    ["form", "Вид", [["alarm", "Будильник"], ["sun", "Солнце"], ["pendulum", "С маятником"], ["flip", "Перекидные"], ["hourglass", "Песочные"]], ["clock"]],
    ["form", "Вид", [["macrame", "Макраме"], ["plates", "Тарелки"], ["dream", "Ловец снов"], ["mask", "Маска"], ["relief", "Рельеф"]], ["wallart"]],
    ["form", "Вид", [["diffuser", "Диффузор"], ["stone", "Диффузор керамический"], ["incense", "Благовония"], ["globe", "Снежный шар"], ["ship", "Парусник"], ["plane", "Биплан"], ["vinyl", "Пластинки"]], ["curio"]],
  ],
  fitness: [
    ["bottle", "Бутылка воды", undefined, ["elliptic"]], ["wheels", "Транспортные ролики", undefined, ["elliptic"], true], ["tablet", "Планшет", undefined, ["elliptic"]],
    ["n", "Плит в стеке", { min: 6, max: 24, step: 1 }, ["station"]], ["dumbbells", "Гантели на стойках", undefined, ["station"]], ["mirror", "Щиток за стеком", undefined, ["station"]],
    ["form", "Вид", [["hex", "Гексагональные"], ["vinyl", "Виниловые"], ["round", "Разборные"]], ["dumbbell"]], ["n", "Количество", { min: 1, max: 6, step: 1 }, ["dumbbell", "kettlebell"]], ["form", "Вид", [["floor", "На полу"], ["rack", "На стойках"]], ["barbell"]],
    ["plates", "Блинов на сторону", { min: 1, max: 6, step: 1 }, ["barbell"]], ["form", "Нагрузка", [["fan", "Воздушная"], ["water", "Водяная"]], ["rower"]], ["form", "Мяч", [["basket", "Баскетбольный"], ["football", "Футбольный"], ["med", "Медбол"], ["rack", "Стойка"]], ["balls"]],
    ["form", "Доска", [["skate", "Скейтборд"], ["ski", "Лыжи"], ["snow", "Сноуборд"], ["surf", "Сёрфборд"], ["sup", "Сапборд"], ["racket", "Ракетки"]], ["boards"]],
    ["form", "Вид", [["balance", "Балансборд"], ["pullup", "Турник"], ["step", "Степ-платформа"], ["wheel", "Ролик для пресса"], ["bands", "Эспандеры"], ["rope", "Скакалка"], ["roller", "Массажный ролик"], ["mats", "Коврики"]], ["gear"]],
  ],
  workshop: [
    ["form", "Инструмент", [["hammer", "Молоток"], ["driver", "Отвёртка"], ["pliers", "Плоскогубцы"], ["wrench", "Ключ"], ["saw", "Ножовка"], ["level", "Уровень"], ["tape", "Рулетка"], ["knife", "Нож"]], ["hand"]],
    ["form", "Инструмент", [["drill", "Шуруповёрт"], ["grinder", "Болгарка"], ["jigsaw", "Лобзик"], ["rotary", "Перфоратор"], ["sander", "Шлифмашина"]], ["power"]], ["empty", "Без инструментов", undefined, ["board"]], ["drawers", "Ящиков", { min: 0, max: 9, step: 1 }, ["bench", "chest"]],
    ["vice", "Тиски", undefined, ["bench"], true], ["lamp", "Лампа", undefined, ["bench"]], ["form", "Вид", [["step", "Стремянка"], ["lean", "Приставная"]], ["ladder"]], ["steps", "Ступеней", { min: 1, max: 9, step: 1 }, ["ladder"]], ["rail", "Поручень", undefined, ["ladder"]],
    ["form", "Вид", [["tray", "Валик и кисти"], ["cans", "Банки"], ["sack", "Мешки"]], ["paint"]], ["n", "Количество", { min: 1, max: 8, step: 1 }, ["paint"]], ["form", "Вид", [["vac", "Пылесос"], ["compressor", "Компрессор"], ["welder", "Сварка"]], ["machine"]],
  ],
  digital: [
    ["dock", "На подставке", undefined, ["phone"]], ["off", "Экран выключен", undefined, ["phone"]], ["lens", "Камер", { min: 1, max: 3, step: 1 }, ["phone"]], ["keys", "Клавиатура", undefined, ["tablet"]], ["stand", "Подставка", undefined, ["tablet", "headphones"]],
    ["form", "Вид", [["digits", "С цифрами"], ["slim", "Тонкий"]], ["remote"]], ["form", "Раскладка", [["mech", "Компактная"], ["full", "С цифровым блоком"], ["low", "Низкие клавиши"]], ["keyboard"]], ["glow", "Подсветка", undefined, ["keyboard"]],
    ["form", "Вид", [["air", "Беспроводная"], ["wired", "Проводная"]], ["mouse"]], ["pad", "Коврик", undefined, ["mouse"]], ["pad", "Сенсорная панель", undefined, ["gamepad"], true],
    ["form", "Вид", [["smart", "Умная"], ["tube", "Портативная"], ["shelf", "Полочные"], ["show", "С экраном"]], ["speaker"]], ["n", "Количество", { min: 1, max: 5, step: 1 }, ["speaker"]], ["n", "Розеток", { min: 2, max: 10, step: 1 }, ["strip"]], ["usb", "Гнёзда USB", undefined, ["strip"]],
    ["wall", "Крепление", undefined, ["strip"]], ["form", "Вид", [["coil", "Бухта"], ["reel", "Катушка"], ["bundle", "Провода"]], ["wires"]], ["form", "Прибор", [["dryer", "Фен"], ["styler", "Выпрямитель"], ["brush", "Зубная щётка"]], ["beauty"]],
    ["form", "Прибор", [["router", "Роутер"], ["mesh", "Меш-система"], ["projector", "Проектор"], ["printer", "Принтер"]], ["box"]], ["n", "Антенн или модулей", { min: 1, max: 8, step: 1 }, ["box"]],
  ],
  plush: [
    ["kind", "Зверь", [["bear", "Медведь"], ["bunny", "Заяц"], ["cat", "Кот"], ["dog", "Пёс"], ["fox", "Лиса"], ["panda", "Панда"], ["elephant", "Слон"], ["unicorn", "Единорог"], ["octopus", "Осьминог"], ["shark", "Акула"], ["dino", "Динозавр"], ["duck", "Утка"]]],
    ["bow", "Бант", undefined, ["bear", "bunny", "cat", "dog", "fox", "panda", "elephant", "unicorn"], true],
  ],
  pet: [
    ["ball", "Мячик", undefined, ["scratch"]], ["catnip", "Мята", undefined, ["scratch"]],
    ["form", "Вид", [["ring", "Круглая"], ["sofa", "Диван"], ["mat", "Матрас"], ["house", "Домик"], ["hang", "Гамак на радиатор"]], ["bed"]], ["levels", "Ярусов", { min: 1, max: 7, step: 1 }, ["tree"]], ["den", "Домик внизу", undefined, ["tree"], true],
    ["top", "Верхняя площадка", [["nest", "Гнездо"], ["flat", "Полка"]], ["tree"]], ["hammock", "Гамак", undefined, ["tree"]], ["ramp", "Лесенка", undefined, ["tree"]], ["form", "Вид", [["hood", "Закрытый"], ["open", "Открытый"], ["auto", "Автоматический"]], ["litter"]],
    ["n", "Мисок", { min: 1, max: 4, step: 1 }, ["bowls"]], ["form", "Миски", [["steel", "Стальные"], ["ceramic", "Керамические"]], ["bowls"]], ["form", "Вид", [["dry", "Кормушка"], ["fountain", "Фонтан"]], ["feeder"]],
    ["form", "Вид", [["hard", "Пластиковая"], ["bag", "Сумка"], ["crate", "Клетка"]], ["carrier"]], ["form", "Вид", [["box", "Ящик с игрушками"], ["food", "Корм"], ["wheel", "Беговое колесо"]], ["toys"]],
  ],
  aquarium: [
    ["form", "Форма", [["tank", "Прямоугольный"], ["bowl", "Круглый"]]], ["lid", "Крышка", [["hood", "Со светильником"], ["none", "Открытый со светильником"]]], ["deco", "Оформление", [["plants", "Растения"], ["reef", "Кораллы"], ["castle", "Замок"]]],
    ["fish", "Рыб", { min: 0, max: 30, step: 1 }], ["air", "Пузырьки", undefined, undefined, true],
  ],
  scooter: [
    ["wheel", "Колёса", [[0.13, "5 дюймов"], [0.14, "5,5 дюйма"], [0.165, "6,5 дюйма"], [0.203, "8 дюймов"], [0.216, "8,5 дюйма"], [0.254, "10 дюймов"], [0.279, "11 дюймов"], [0.305, "12 дюймов"], [0.33, "13 дюймов"]]],
    ["tyre", "Шины", [["air", "Надувные дорожные"], ["knobby", "Внедорожные"], ["solid", "Цельнолитые"]]], ["drive", "Мотор", [["rear", "В заднем колесе"], ["front", "В переднем колесе"], ["both", "Два мотора"]]],
    ["brake", "Тормоз", [["disc", "Дисковый"], ["none", "Электронный"]]], ["grip", "Покрытие деки", [["ribs", "Рифлёное"], ["dots", "Точки"]]], ["screen", "Экран", [["small", "Компактный"], ["big", "Широкий"]]],
    ["folded", "Сложен"], ["dual", "Широкая дека и двойная подвеска"], ["spring", "Подвеска"], ["glow", "Подсветка деки"], ["seat", "Сиденье"], ["basket", "Корзина"], ["bag", "Сумка на руле"], ["mirrors", "Зеркала"], ["three", "Три колеса"],
    ["kids", "Детская дека"],
  ],
  pipework: [
    ["pipe", "Материал труб", [["pp", "Полипропилен"], ["steel", "Сталь"], ["copper", "Медь"], ["pex", "Сшитый полиэтилен"], ["inox", "Нержавейка"], ["sewer", "Канализационная"]], ["pipe", "elbow", "riser", "waternode"]],
    ["n", "Количество", { min: 1, max: 12, step: 1 }, ["pipe", "manifold", "filter"]], ["step", "Шаг муфт", cm(0.3, 4, 0.05), ["pipe"]], ["wrap", "Утеплитель", undefined, ["pipe"]], ["valve", "Кран", undefined, ["pipe"]],
    ["clamps", "Хомуты", undefined, ["pipe"], true], ["lines", "Линий воды", { min: 1, max: 4, step: 1 }, ["waternode"]], ["reducer", "Редукторы с манометром", undefined, ["waternode"], true],
    ["long", "Длина счётчика", [[0.08, "80 мм"], [0.11, "110 мм"]], ["waternode"]], ["handle", "Ручки кранов", [["lever", "Рычаг"], ["wing", "Бабочка"]], ["waternode", "gasvalve"]], ["hot", "Для горячей воды", undefined, ["watermeter"]],
    ["sensor", "Датчик утечки", undefined, ["gasvalve"], true], ["door", "Дверца", [["tile", "Под плитку, нажимная"], ["lift", "Съёмная под покраску"], ["metal", "Металлическая с замком"], ["plastic", "Пластиковая"]], ["hatch"]],
    ["tiles", "Плиток по ширине", { min: 1, max: 8, step: 1 }, ["hatch"]], ["door", "Дверца", [["solid", "Глухая"], ["none", "Без дверцы"]], ["manifold"]], ["pump", "Насос", undefined, ["manifold"], true],
    ["pipes", "Подводка", undefined, ["gasmeter"], true], ["valve", "Кран", undefined, ["gasmeter"], true], ["box", "В шкафчике", undefined, ["gasmeter"]], ["rail", "На рейке", undefined, ["powermeter"]], ["seal", "Пломба", undefined, ["powermeter"], true],
    ["rows", "Рядов модулей", { min: 1, max: 6, step: 1 }, ["shield"]], ["meter", "Счётчик внутри", undefined, ["shield"]], ["door", "Дверца", [["solid", "Глухая"], ["smoke", "Тонированная"], ["none", "Без дверцы"]], ["shield"]],
    ["round", "Скруглённый профиль", undefined, ["cableduct"]], ["corners", "Заглушки", undefined, ["cableduct"], true], ["face", "Лицо", [["slats", "Жалюзи"], ["mesh", "Сетка"], ["disc", "Анемостат"]], ["grille"]],
    ["face", "Крышка", [["rings", "Решётка"], ["flat", "Плоская панель"]], ["fan"]], ["face", "Сечение", [["round", "Круглый"], ["rect", "Прямоугольный"], ["flex", "Гофра"]], ["duct"]],
    ["face", "Вид", [["bottle", "Бутылочный"], ["pipe", "Трубный"], ["chrome", "Хромированный"]], ["siphon"]], ["face", "Колбы", [["clear", "Прозрачные"], ["steel", "Стальные"]], ["filter"]],
  ],
  tv: [["stand", "На подставке"], ["frame", "Рамка-картина"]],
  monitor: [["wide", "Широкоформатный"]],
  pc: [["rgb", "Подсветка"]],
  radiator: [
    ["kind", "Вид", [["sections", "Секционный"], ["panel", "Панельный"], ["tubes", "Трубчатый"], ["vertical", "Вертикальный"], ["iron", "Чугунный"], ["electric", "Электрический конвектор"], ["floor", "Конвектор в полу"]]],
    ["flat", "Гладкая панель", undefined, ["panel"]], ["feed", "Подводка", [["side", "Сбоку из стены"], ["floor", "Снизу из пола"], ["riser", "Стояк с перемычкой"], ["none", "Без подводки"]], WATER],
    ["head", "Головка", [["thermo", "Термостатическая"], ["smart", "Умная с табло"], ["ball", "Шаровой кран"], ["retro", "Маховик"], ["none", "Без головки"]], WATER], ["air", "Кран Маевского", undefined, WATER, true],
    ["left", "Подводка слева", undefined, WATER], ["cover", "Экран", [["none", "Нет"], ["slats", "Рейки"], ["mesh", "Перфорация"], ["frame", "Рамка с ротангом"]], [...WATER, "electric"]], ["towel", "Полотенце сверху"],
  ],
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
  coatrack: [["kind", "Вид", [["tree", "Напольная"], ["wall", "Настенная"], ["rail", "Рейл"]]], ["shelf", "Полка", undefined, ["wall", "rail"]], ["clothes", "С одеждой"],
    ["hook", "Крючки", [["double", "Двойные"], ["ball", "Шарик"], ["flat", "Плоские"], ["peg", "Деревянные колышки"], ["fold", "Откидные"], ["single", "Одинарные"]], ["wall"]], ["n", "Крючков", { min: 1, max: 20, step: 1 }, ["wall"]], ["rows", "Рядов крючков", { min: 1, max: 4, step: 1 }, ["wall"]],
    ["bar", "Штанга под полкой", undefined, ["wall"]], ["arms", "Рожков", { min: 3, max: 10, step: 1 }, ["tree"]], ["double", "Две штанги", undefined, ["rail"]], ["wheels", "Колёса", undefined, ["rail"]], ["ring", "Кольцо для зонтов", undefined, ["tree"]]],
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
    ["finish", "Поверхность", [["plain", "Гладкая"], ["brick", "Кирпичная кладка"], ["block", "Газоблок со швами"], ["frame", "Каркас с листом ГКЛ"], ["slats", "Рейки"], ["panels", "Филёнки"]], ["wall", "halfwall"]],
    ["skirt", "Плинтус", undefined, ["wall", "halfwall"]], ["shelf", "Полка сверху", undefined, ["wall", "halfwall"]],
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

/** Вид модели: у посуды и мелочей он записан в what. */
export const kindOf = (params = {}) => params.kind ?? params.what;
/** Настройки модели с учётом её вида: у балки и арки они разные. */
export const optionsOf = (name, kind) => (OPTIONS[name] ?? []).filter(([, , , kinds]) => !kinds || kinds.includes(kind ?? ""));

/** Что включено, пока пользователь не выключил: пятое поле записи. */
export const usualOf = (name, kind, key) => optionsOf(name, kind).find(([k]) => k === key)?.[4];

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
    radiator: { main: ["Секции", "metal"], metal: ["Экран и ножки", "metal"] },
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
