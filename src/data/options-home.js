/** Настройки посуды и вещей на каждый день. Запись та же, что в options.js. */
import { count, of, off, on, pick } from "./option-kit.js";

const NAPKIN = off("napkin", "Салфетка сверху", "plate");
export const HOME = {
  tableware: [
    pick("form", "Форма", [["flat", "С бортом"], ["coupe", "Без борта"], ["deep", "Глубокая"], ["square", "Квадратная"]], "plate"), of(count(1, 24, "В стопке"), "plate"), of(count(1, 12, "В стопке"), "bowl"), NAPKIN,
    off("rim", "Металлический ободок", "plate", "bowl", "cup", "glass"), off("band", "Цветная полоса", "plate", "bowl", "cup"),
    pick("food", "Внутри", [["none", "Пусто"], ["salad", "Салат"], ["soup", "Суп"]], "bowl"),
    pick("form", "Форма", [["round", "Округлая"], ["straight", "Прямая"], ["espresso", "Эспрессо"], ["mug", "Кружка"]], "cup"), on("saucer", "Блюдце", "cup"), on("handle", "Ручка", "cup"),
      off("spoon", "Ложка на блюдце", "cup"),
    pick("drink", "Налито", [["none", "Пусто"], ["tea", "Чай"], ["coffee", "Кофе"], ["milk", "Молоко"], ["water", "Вода"]], "cup"),
    pick("form", "Форма", [["tumbler", "Стакан"], ["highball", "Высокий"], ["wine", "Для вина"], ["flute", "Для шампанского"], ["martini", "Коктейльный"], ["shot", "Рюмка"]], "glass"), of(count(1, 12, "Штук"), "glass"),
    pick("drink", "Налито", [["none", "Пусто"], ["water", "Вода"], ["wine", "Вино"], ["milk", "Молоко"], ["tea", "Чай"]], "glass"), off("tint", "Дымчатое стекло", "glass"),
    pick("form", "Что лежит", [["set", "Набор"], ["fork", "Вилка"], ["knife", "Нож"], ["spoon", "Ложка"]], "cutlery"), of(count(1, 6, "Персон"), "cutlery"), off("napkin", "На салфетке", "cutlery"),
    pick("grip", "Ручки", [["steel", "Металл"], ["wood", "Дерево"], ["color", "Цветные"]], "cutlery"),
    pick("form", "Вид", [["decanter", "Графин"], ["pitcher", "Кувшин с ручкой"]], "jug"), off("solid", "Керамический", "jug"), off("lid", "Пробка", "jug"), pick("drink", "Налито", [["water", "Вода"],
      ["wine", "Вино"], ["milk", "Молоко"], ["none", "Пусто"]], "jug"),
    pick("form", "Вид", [["sugar", "Сахарница"], ["tureen", "Супница"], ["butter", "Маслёнка"]], "pot"), on("handles", "Ручки", "pot"), pick("food", "Внутри", [["full", "Полная"], ["none", "Пустая"]], "pot"),
    pick("form", "Вид", [["shaker", "Солонки"], ["mill", "Мельницы"]], "shakers"), off("handle", "Ручка", "thermos"), on("ring", "Кольцо", "napkin"),
    pick("form", "Форма", [["rect", "Прямоугольная"], ["round", "Круглая"]], "cloth"), off("border", "Кайма", "cloth"), off("runner", "Дорожка поверх", "cloth"),
  ],
  everyday: [
    pick("form", "Вид", [["closed", "Домашние"], ["flip", "Шлёпанцы"]], "slippers"), off("fur", "Мех", "slippers"), on("patch", "Нашивка", "backpack"), off("bottle", "Бутылка в кармане", "backpack"),
      on("belt", "Пояс", "robe"),
    on("back", "Спинка", "sled"), on("rope", "Верёвка", "sled"), off("stripe", "Цветные планки", "sled"), pick("form", "Вид", [["figure", "Фигурные"], ["hockey", "Хоккейные"]], "skates"),
    ["skewers", "Шампуров", { min: 0, max: 12, step: 1 }, ["brazier"]], on("meat", "Мясо на шампурах", "brazier"), off("shelf", "Полка внизу", "brazier"),
    pick("form", "Вид", [["wall", "Настенный"], ["desk", "Домик"]], "calendar"), on("picture", "Картинка", "calendar"), on("mark", "Рамка на дате", "calendar"),
    of(count(1, 8, "Ящиков"), "mailbox"), on("number", "Точки вентиляции", "mailbox"), off("paper", "Газета в щели", "mailbox"),
    pick("form", "Форма", [["rect", "Прямоугольный"], ["quarter", "Четверть круга"]], "tray"), pick("drain", "Слив", [["round", "Круглый"], ["line", "Линейный"]], "tray"), off("grip", "Насечка от скольжения", "tray"),
    on("valve", "Кнопка смыва", "urinal"), off("lid", "Крышка", "urinal"), off("drawn", "Сдвинута к краю", "showercurtain"), off("clear", "Прозрачная", "showercurtain"), off("border", "Цветная кайма", "showercurtain"),
    on("strap", "Ремешок", "camcorder"), off("mic", "Микрофон", "camcorder"),
    pick("form", "Профиль", [["flat", "Накладной"], ["corner", "Угловой"], ["bare", "Без профиля"]], "ledstrip"), ["power", "Свет на метр", { min: 200, max: 2400, step: 100, unit: "лм" }, ["ledstrip"]],
    pick("kelvin", "Оттенок света", [[2700, "Тёплый"], [3000, "Мягкий"], [4000, "Нейтральный"], [6000, "Холодный"]], "ledstrip"), on("cord", "Провод", "ledstrip"),
    of(count(1, 12, "Рулонов"), "rolls"), on("quilt", "Тиснение", "rolls"), off("pack", "В упаковке", "rolls"),
  ],
};
