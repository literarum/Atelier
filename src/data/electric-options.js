/**
 * Нагрузки, линии и крепёж. Мощность — обычная для вида техники: точную пишут на шильдике и в паспорте прибора.
 * Сечение и автомат подбирает services/cable-size.js; окончательный выбор за проектом электрика.
 */

/** Техника по виду модели: [мощность кВт, нужная точка, высота точки, своя линия]. */
export const LOADS = Object.freeze({
  hob: [7, "sockethob", 0.15, true], stove: [7, "sockethob", 0.15, true], oven: [3, "socket", 0.15, true], fridge: [0.2, "socket", 0.3, true], winecooler: [0.15, "socket", 0.3], dishwasher: [2.2, "socket", 0.3, true],
  washer: [2.2, "socketwet", 1, true], boiler: [2, "socketwet", 1.8, true], microwave: [1.2, "socket", 1.1], hood: [0.2, "socket", 2.05], kettle: [2.2, "socket", 1.1], coffeemaker: [1.5, "socket", 1.1],
    toaster: [0.9, "socket", 1.1],
  mixer: [0.5, "socket", 1.1], multicooker: [0.9, "socket", 1.1], airfryer: [1.7, "socket", 1.1], gadget: [0.8, "socket", 1.1], conditioner: [1, "socket", 2.2, true], breezer: [1, "socket", 2],
    fan: [0.05, "socket", 0.3],
  tv: [0.15, "socket2", 1.1], monitor: [0.05, "socket2", 0.6], laptop: [0.09, "socket", 0.6], pc: [0.6, "socket2", 0.3], projector: [0.25, "socket", 2.3], speaker: [0.05, "socket", 0.3], console_: [0.03, "socket", 0.3],
  robotvac: [0.05, "socket", 0.3], cleaner: [0.05, "socket", 0.3], towelrail: [0.1, "socketwet", 0.6], gizmo: [0.01, "socket", 0.3], floorlamp: [0.01, "socket", 0.3], tablelamp: [0.01, "socket", 0.6],
  officechair: null,
});
/** Свои линии называются по технике. */
export const LINE_NAMES = Object.freeze({
  hob: "Варочная панель", stove: "Плита", oven: "Духовой шкаф", fridge: "Холодильник", dishwasher: "Посудомоечная машина", washer: "Стиральная машина", boiler: "Водонагреватель", conditioner: "Кондиционер",
});
/**
 * Линии: наименьшее сечение мм² и автомат А, верхний предел подбора, предел розеток и выключателей А, допустимые потери %.
 * Потери — таблица G.52.1 ГОСТ Р 50571.5.52: освещение 3 %, остальное 5 %.
 */
export const CABLES = Object.freeze({
  light: { area: 1.5, breaker: 10, top: 16, limit: 16, drop: 3 },
  socket: { area: 2.5, breaker: 16, top: 16, limit: 16, drop: 5 },
  power: { area: 4, breaker: 16, top: 40, limit: 32, drop: 5 },
  low: { area: 0, breaker: 0, cable: "UTP 5e и слаботочные", article: "e:cablelow" },
});
export const BREAKERS = Object.freeze([10, 16, 20, 25, 32, 40]);
export const AREAS = Object.freeze([1.5, 2.5, 4, 6, 10]);
/** Длительный ток медного трёхжильного кабеля в ПВХ при 30 °C, однофазная сеть: ГОСТ Р 50571.5.52, таблица B.52.2, способы B2, C и A2. */
export const AMPACITY = Object.freeze({ pipe: [16.5, 23, 30, 38, 52], plaster: [19.5, 27, 36, 46, 63], hollow: [14, 18.5, 25, 32, 43] });
export const LAYS = Object.freeze([
  ["pipe", "В гофре: стена, потолок, стяжка", "в гофре"], ["plaster", "В штробе под штукатуркой, без трубы", "под штукатуркой"], ["hollow", "В гофре внутри утеплённой перегородки", "в утеплённой перегородке"],
]);
/** Снижение тока, когда кабели лежат вплотную: таблица B.52.17 того же стандарта. */
export const NEARBY = Object.freeze({ 1: 1, 2: 0.8, 3: 0.7, 4: 0.65 });
export const NEARBY_NAMES = Object.freeze([[1, "Порознь"], [2, "По 2 вплотную"], [3, "По 3 вплотную"], [4, "По 4 вплотную"]]);
export const ROUTES = Object.freeze([["ceiling", "Под потолком"], ["floor", "В стяжке пола"]]);
/** Цвета линий на плане и в 3D: соседние различаются и тоном, и светлотой, а рядом всегда стоит номер. */
export const CIRCUIT_COLORS = Object.freeze(["#c2571a", "#2f6fd0", "#1b8a5a", "#b8860b", "#8a4fc9", "#c93a6b", "#0f8f9c", "#6b7a1e"]);
export const PIPE_COLORS = Object.freeze({ cold: "#2f7fd6", hot: "#d6452f", drain: "#7a6a5a" });

/** Крепёж по материалу стены: [основной, лёгкие предметы, на что обратить внимание]. */
export const FASTENERS = Object.freeze({
  concrete: ["Анкерный болт 10×80", "Дюбель 6×40 и шуруп 4×45", "Арматуру обходят: сдвиньте отверстие на 2–3 см."],
  brick: ["Рамный дюбель 10×100", "Дюбель 6×40 и шуруп 4×45", "В пустотелом кирпиче распорный анкер проворачивается: берите химический с сетчатой гильзой."],
  block: ["Химический анкер или шуруп для газобетона", "Дюбель для газобетона 6×50", "Обычный распорный дюбель в ячеистом бетоне не держит."],
  plaster: ["Сквозная шпилька или длинный рамный дюбель", "Дюбель 6×40 и шуруп 4×45", "Плита 80 мм: тяжёлое крепят насквозь или к соседней стене."],
  drywall: ["Шуруп в закладную из фанеры или бруса", "Дюбель «бабочка» или «Молли»", "Без закладной тяжёлое не вешают: лист несёт мало."],
  wood: ["Глухарь 8×80", "Шуруп 4×45", "Крепите в брус или стойку, а не в обшивку."],
  "": ["Крепёж по материалу стены", "Дюбель 6×40 и шуруп 4×45", "Укажите материал стены в её свойствах — программа подберёт крепёж."],
});
