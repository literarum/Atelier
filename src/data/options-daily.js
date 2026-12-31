/** Настройки обиходных вещей. Запись та же, что в options.js. */
import { count, of, off, on, pick } from "./option-kit.js";

export const DAILY_OPTIONS = [
  on("back", "Спинка", "potty"), off("handles", "Ручки", "potty"), off("lid", "Крышка", "potty"),
  on("tray", "Столик", "highchair"), on("cushion", "Мягкий вкладыш", "highchair"), on("belt", "Ремни", "highchair"), off("wheels", "Колёса", "highchair"), off("meal", "Завтрак на столике", "highchair"),
  pick("form", "Чаша", [["cup", "Классическая"], ["bellows", "Гармошка"]], "plunger"), off("holder", "Поддон", "plunger"), on("loop", "Петля для подвеса", "plunger", "besom"),
  pick("form", "Вид", [["short", "Веник"], ["long", "Метла"]], "besom"), off("pan", "Совок", "besom"), pick("rows", "Перевязей", [[3, "Три"], [4, "Четыре"]], "besom"),
  pick("form", "Во что сложены", [["basket", "Корзинка"], ["bag", "Мешочек"]], "pegs"), of(count(1, 40, "Прищепок"), "pegs"), off("mixed", "Разноцветные", "pegs"), on("handle", "Ручка", "pegs"),
  pick("form", "Вид", [["office", "Канцелярские"], ["tailor", "Портновские"]], "scissors"), off("case", "Чехол", "scissors", "glasses"),
  pick("form", "Оправа", [["round", "Круглая"], ["square", "Прямоугольная"], ["aviator", "Капли"]], "glasses"), off("thin", "Тонкая оправа", "glasses"), off("sun", "Тёмные стёкла", "glasses"),
  off("lamp", "Подсветка", "magnifier"), off("pouch", "Чехол", "magnifier"),
  pick("form", "Покрой", [["coat", "Пальто"], ["down", "Стёганый пуховик"]], "coat"), off("zip", "Молния вместо пуговиц", "coat"), off("hood", "Капюшон", "coat"), off("scarf", "Шарф", "coat"),
  pick("form", "Вид", [["knit", "Вязаная"], ["fedora", "С полями"], ["cap", "Бейсболка"]], "hat"), on("pompom", "Помпон", "hat"), on("band", "Лента", "hat"), on("badge", "Нашивка", "hat"),
  pick("hair", "Причёска", [["braids", "Косы"], ["loose", "Распущенные"]], "doll"), on("bow", "Бант", "doll"), on("apron", "Фартук", "doll"),
  pick("form", "Поводок", [["tape", "Лента"], ["rope", "Верёвка"]], "leash"), on("collar", "Ошейник", "leash"), on("tag", "Адресник", "leash"), off("bags", "Контейнер с пакетами", "leash"),
  pick("form", "Переплёт", [["bound", "Книжный"], ["spiral", "Пружина"]], "notebook"), on("pen", "Ручка", "notebook"), on("band", "Резинка", "notebook"), on("mark", "Закладка", "notebook"),
  pick("form", "Станок", [["cartridge", "Со сменной кассетой"], ["safety", "Т-образный"]], "razor"), on("brush", "Помазок", "razor"), off("bowl", "Чаша с пеной", "razor"),
  on("stool", "Банкетка", "grandpiano"), on("notes", "Ноты и пюпитр", "grandpiano"), pick("legs", "Ножки", [["square", "Гранёные"], ["round", "Точёные"]], "grandpiano"), off("lid", "Накидка на крышке", "grandpiano"),
];
