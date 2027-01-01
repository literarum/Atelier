/** Настройки необычных и служебных светильников: форма, число ламп и детали. Запись та же, что в options.js. */
import { count, of, off, on, pick } from "./option-kit.js";

export const GLOW = [
  of(count(3, 16, "Плафонов"), "cascade"), pick("drop", "Форма плафона", [["tulip", "Капля"], ["ball", "Шар"], ["tube", "Цилиндр"], ["cone", "Конус"]], "cascade"),
  of(count(3, 9, "Ветвей"), "branch"), pick("drop", "Плафон", [["ball", "Шар"], ["cup", "Чаша"], ["none", "Открытая лампа"]], "branch"), off("leaves", "Листья на ветвях", "branch"),
  of(count(4, 16, "Ламп"), "wheel"), off("candles", "Патроны-свечи", "wheel"), off("second", "Второе колесо сверху", "wheel"),
  pick("bars", "Переплёт", [["none", "Без переплёта"], ["cross", "Крестом"], ["lattice", "Решёткой"]], "lantern"), pick("inside", "Внутри", [["candle", "Свеча"], ["bulb", "Лампа на патроне"]], "lantern"),
  of(count(3, 12, "Подвесов"), "spider"), pick("drop", "Плафон", [["none", "Открытая лампа"], ["cone", "Конус"], ["bell", "Колокол"]], "spider"),
  on("craters", "Кратеры", "moon"), off("halo", "Обод вокруг", "moon"),
  of(count(8, 24, "Долей в абажуре"), "tiffany"), off("beads", "Бусины по краю", "tiffany"), off("chain", "Выключатель-цепочка", "tiffany"),
  pick("form", "Корпус", [["soft", "Скруглённый"], ["round", "Круглый"], ["slim", "Прямой"]], "night"), off("sensor", "Датчик движения", "night"),
  pick("form", "Форма", [["rock", "Скала"], ["ball", "Огранённый шар"], ["pyramid", "Пирамида"], ["bowl", "Чаша с кусками соли"]], "salt"), off("knob", "Ручка яркости", "salt"),
  of(count(2, 9, "Пузырей"), "lava"), pick("form", "Колба", [["rocket", "Ракета"], ["tube", "Цилиндр"]], "lava"),
  pick("sign", "Рисунок", [["wave", "Волна"], ["heart", "Сердце"], ["bolt", "Молния"], ["home", "Дом"], ["star", "Звезда"], ["moon", "Месяц"], ["smile", "Улыбка"]], "neon"),
  off("rim", "Рамка по краю", "neon"),
  pick("text", "Надпись", [["home", "Наш милый дом"], ["hello", "Привет"], ["mir", "Дом милый дом"], ["none", "Без букв"]], "lightbox"), off("feet", "На ножках", "lightbox"),
  pick("lens", "Рассеиватель", [["flat", "Прямой"], ["round", "Полукруглый"], ["dots", "Точки без рассеивателя"]], "profile"), off("touch", "Сенсорный выключатель", "profile"),
  pick("form", "Накладка", [["visor", "С козырьком"], ["slot", "Щель"], ["louver", "Жалюзи"], ["round", "Круглая"]], "step"), off("sensor", "Датчик движения", "step"),
  pick("arms", "Кронштейн", [["one", "Один"], ["two", "Два"]], "picturelight"), off("fins", "Рёбра охлаждения", "picturelight"),
  of(count(2, 14, "Ламп"), "bulbs"), off("rim", "Кант по краю", "bulbs"), off("clips", "Защёлки", "sealed"), off("sensor", "Датчик движения", "sealed"), off("grid", "Защитная решётка", "sealed"),
  off("second", "Малое кольцо внутри", "ringfloor"), pick("foot", "Основание", [["disc", "Диск"], ["square", "Квадрат"]], "ringfloor", "corner"),
  off("knob", "Сенсор на стойке", "ringfloor", "corner"), pick("form", "Корпус", [["cone", "Конус"], ["tube", "Цилиндр"]], "uplight"), off("grid", "Решётка от слепящего света", "uplight"),
  off("back", "Задняя подсветка", "screenbar"), off("knob", "Ручка яркости на корпусе", "screenbar"),
  of(count(4, 30, "Ламп"), "string"), pick("drop", "Плафон", [["none", "Открытая лампа"], ["cone", "Конус"], ["cage", "Клетка"]], "string"),
];
