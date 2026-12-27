/** Принадлежности ванной, уборка, стирка и бытовая химия. */
const bath = { group: "Санузел", room: "С/У", shape: "box", icon: "box", gen: "bathware", mats: { metal: "metal.chrome", legs: "solid.teak", accent: "boucle.sage" } };
const care = { group: "Уборка и стирка", room: "С/У", shape: "box", icon: "box", gen: "cleaning", free: true, mats: { metal: "metal.steel", accent: "plastic.mustard" } };
const BLACK = { mats: { metal: "coated.black" } };
const BRASS = { mats: { metal: "metal.agedbrass" } };
export const UPKEEP = Object.freeze([
  { ...bath, sub: "Мелочи", items: [
    ["paperholder", "Держатель бумаги", 0.16, 0.11, 0.12, "metal.chrome", { kind: "paper" }, { z: 0.7 }], ["paper_lid", "Держатель бумаги с крышкой", 0.15, 0.12, 0.13, "metal.chrome", { kind: "paper",
      form: "lid" }, { z: 0.7 }],
    ["paper_shelf", "Держатель бумаги с полкой для телефона", 0.16, 0.11, 0.16, "coated.black", { kind: "paper", form: "shelf" }, { z: 0.7, ...BLACK }], ["paper_double", "Держатель на два рулона", 0.16, 0.11,
      0.3, "metal.agedbrass", { kind: "paper", form: "double" }, { z: 0.6, ...BRASS }],
    ["paper_stand", "Стойка с запасом бумаги", 0.2, 0.2, 0.66, "coated.black", { kind: "paper", form: "stand" }, { free: true, ...BLACK }], ["paper_recessed", "Держатель бумаги встроенный", 0.17, 0.1,
      0.17, "metal.steel", { kind: "paper", form: "recessed" }, { z: 0.68 }],
    ["bathshelf", "Полка в душ", 0.3, 0.12, 0.08, "metal.chrome", { kind: "shelf" }, { z: 1.1 }], ["bathshelf_wire", "Полка-решётка в душ", 0.32, 0.13, 0.3, "coated.black", { kind: "shelf", form: "wire",
      tiers: 2 }, { z: 1, ...BLACK }],
    ["bathshelf_corner", "Полка угловая стеклянная", 0.24, 0.24, 0.3, "metal.chrome", { kind: "shelf", form: "corner", tiers: 2 }, { z: 1 }], ["bathshelf_wood", "Полка из тика", 0.45, 0.14, 0.2, "solid.teak", {
      kind: "shelf", form: "wood" }, { z: 1.2, tint: "main" }],
    ["toiletbrush", "Ёршик", 0.1, 0.1, 0.38, "metal.steel", { kind: "brush" }, { free: true, tint: "main" }], ["toiletbrush_wall", "Ёршик настенный", 0.1, 0.13, 0.42, "coated.black", { kind: "brush",
      form: "wall" }, { z: 0.12, tint: "main", ...BLACK }],
    ["soap", "Дозатор для мыла", 0.07, 0.07, 0.18, "porcelainmatt.white", { kind: "dispenser" }, { z: 0.86, free: true, tint: "main" }], ["soap_clear", "Дозатор стеклянный", 0.075, 0.075, 0.19, "glass.clear", {
      kind: "dispenser", form: "clear" }, { z: 0.86, free: true, ...BRASS }],
    ["soap_wall", "Два дозатора на стене", 0.08, 0.11, 0.2, "porcelainmatt.graphite", { kind: "dispenser", form: "wall", n: 2 }, { z: 1.1, tint: "main", ...BLACK }],
    ["soapdish", "Мыльница с мылом", 0.13, 0.095, 0.05, "porcelainmatt.white", { kind: "soapdish" }, { z: 0.86, free: true, tint: "main" }], ["soapdish_wood", "Мыльница из тика", 0.13, 0.09, 0.05, "solid.teak",
      { kind: "soapdish", form: "wood" }, { z: 0.86, free: true, tint: "legs" }],
    ["soapdish_wire", "Мыльница металлическая", 0.13, 0.1, 0.05, "metal.chrome", { kind: "soapdish", form: "wire" }, { z: 0.86, free: true }],
    ["hook_single", "Крючок", 0.04, 0.07, 0.07, "metal.chrome", { kind: "hooks", n: 1 }, { z: 1.6 }], ["hook_row", "Планка с крючками", 0.42, 0.075, 0.09, "metal.chrome", { kind: "hooks" }, { z: 1.6 }],
    ["hook_wood", "Вешалка с деревянной планкой", 0.6, 0.08, 0.1, "solid.oak", { kind: "hooks", wood: true, hook: "double" }, { z: 1.65, room: "Прихожая", tint: "main", ...BLACK }],
    ["hook_pegs", "Колышки деревянные", 0.7, 0.08, 0.08, "solid.oak", { kind: "hooks", wood: true, hook: "peg" }, { z: 1.65, room: "Прихожая", tint: "main", mats: { metal: "solid.oak" } }],
    ["towelbar", "Штанга для полотенец", 0.6, 0.08, 0.06, "metal.chrome", { kind: "rail", towel: true }, { z: 1.2 }], ["towelbar_double", "Штанга двойная", 0.6, 0.13, 0.06, "coated.black", { kind: "rail", n: 2,
      towel: true }, { z: 1.2, ...BLACK }],
    ["grabbar", "Поручень для ванны", 0.45, 0.08, 0.08, "metal.steel", { kind: "rail", grab: true }, { z: 0.75 }],
    ["hamper", "Корзина для белья", 0.42, 0.32, 0.6, "rattan.natural", { kind: "hamper" }, { tint: "main" }], ["hamper_box", "Корзина для белья прямая", 0.45, 0.35, 0.6, "enamelmatt.white", { kind: "hamper",
      form: "box" }, { tint: "main" }],
    ["hamper_sort", "Сортировщик белья", 0.7, 0.4, 0.75, "linen.ecru", { kind: "hamper", form: "frame", bags: 3 }, { tint: "main", ...BLACK }],
    ["bathmat_boucle", "Коврик для ванной, петля", 0.8, 0.5, 0.02, "boucle.grey", { kind: "mat" }, { free: true, flat: true, tint: "main" }], ["bathmat_round", "Коврик круглый", 0.7, 0.7, 0.022, "boucle.sage", {
      kind: "mat", form: "round" }, { free: true, flat: true, tint: "main" }],
    ["bathmat_wood", "Настил из тика", 0.7, 0.45, 0.035, "solid.teak", { kind: "mat", form: "wood" }, { free: true, flat: true, tint: "legs" }],
  ] },
  { ...bath, sub: "Экраны под ванну", items: [
    ["screen_plain", "Экран гладкий с дверцей", 1.7, 0.025, 0.54, "enamelgloss.white", { kind: "screen" }, { tint: "main" }], ["screen_slide", "Экран раздвижной", 1.7, 0.035, 0.54, "enamelgloss.white", {
      kind: "screen", form: "slide" }, { tint: "main" }],
    ["screen_panel", "Экран с филёнками", 1.7, 0.025, 0.54, "enamelmatt.sage", { kind: "screen", form: "panel" }, { tint: "main" }], ["screen_slat", "Экран реечный", 1.7, 0.035, 0.54, "solid.oak", {
      kind: "screen", form: "slat" }, { tint: "main" }],
    ["screen_tile", "Экран под плитку с люком", 1.7, 0.05, 0.56, "marble60.carrara", { kind: "screen", form: "tile" }, { tint: "main" }],
  ] },
  { ...care, sub: "Бытовая химия", items: [
    ["chem_set", "Набор бытовой химии", 0.75, 0.16, 0.28, "plastic.white", { kind: "goods" }], ["chem_caddy", "Переноска со средствами", 0.42, 0.22, 0.28, "plastic.sage", { kind: "goods", n: 4, caddy: true }],
      ["chem_spray", "Спрей для уборки", 0.1, 0.06, 0.26, "plastic.white", { kind: "goods", form: "spray" }],
    ["chem_jug", "Гель для стирки", 0.18, 0.09, 0.27, "plastic.navy", { kind: "goods", form: "jug" }], ["chem_duck", "Средство для унитаза", 0.09, 0.06, 0.27, "plastic.sage", { kind: "goods", form: "duck" }],
      ["chem_bottle", "Средство для посуды", 0.08, 0.08, 0.24, "plastic.mustard", { kind: "goods", form: "bottle" }],
    ["chem_powder", "Стиральный порошок", 0.17, 0.07, 0.24, "plastic.white", { kind: "goods", form: "powder" }], ["chem_pods", "Капсулы для стирки", 0.13, 0.13, 0.16, "plastic.white", { kind: "goods",
      form: "pods" }], ["chem_sponges", "Губки", 0.1, 0.07, 0.12, "plastic.mustard", { kind: "goods", form: "sponges" }],
  ] },
  { ...care, sub: "Вёдра, швабры, щётки", items: [
    ["pail", "Ведро с ручкой", 0.3, 0.3, 0.28, "plastic.navy", { kind: "pail" }], ["pail_wring", "Ведро с отжимом", 0.4, 0.28, 0.28, "plastic.grey", { kind: "pail", form: "wring" }],
      ["pail_spin", "Ведро с центрифугой", 0.46, 0.28, 0.27, "plastic.lightgrey", { kind: "pail", form: "spin" }],
    ["basin_wash", "Таз", 0.42, 0.42, 0.16, "plastic.white", { kind: "pail", form: "basin" }], ["mop_flat", "Швабра плоская", 0.42, 0.14, 1.3, "plastic.grey", { kind: "mop" }],
      ["mop_string", "Швабра верёвочная", 0.36, 0.36, 1.35, "plastic.navy", { kind: "mop", form: "string" }],
    ["broom_pan", "Метла с совком", 0.3, 0.14, 1.25, "plastic.grey", { kind: "mop", form: "broom", pan: true }], ["squeegee", "Сгон для воды", 0.45, 0.06, 1.2, "plastic.black", { kind: "mop", form: "squeegee" }],
  ] },
  { ...care, sub: "Мусор", room: "Кухня", mats: { metal: "metal.steel", accent: "plastic.black" }, items: [
    ["bin_pedal", "Ведро с педалью", 0.29, 0.29, 0.62, "metal.steel", { kind: "trash", form: "pedal" }], ["bin_square", "Ведро прямоугольное с педалью", 0.36, 0.3, 0.64, "enamelmatt.graphite", { kind: "trash",
      form: "square" }], ["bin_sensor", "Ведро сенсорное", 0.3, 0.25, 0.56, "metal.steel", { kind: "trash", form: "sensor" }],
    ["bin_swing", "Ведро с качающейся крышкой", 0.28, 0.28, 0.5, "plastic.white", { kind: "trash", form: "swing" }], ["bin_mesh", "Корзина для бумаг", 0.27, 0.27, 0.32, "coated.black", { kind: "trash",
      form: "mesh" }, { room: "Кабинет", ...BLACK }],
    ["bin_sort", "Раздельный сбор: три секции", 0.75, 0.35, 0.65, "enamelmatt.lightgrey", { kind: "trash", form: "sort", n: 3 }], ["bin_wheels", "Контейнер на колёсах", 0.5, 0.55, 0.95, "plastic.sage", {
      kind: "trash", form: "wheels", bag: false }, { room: "Балкон" }],
    ["bin_bath", "Ведро маленькое для ванной", 0.2, 0.2, 0.28, "enamelmatt.white", { kind: "trash", form: "pedal" }, { room: "С/У" }],
  ] },
  { ...care, sub: "Глажка и сушка", room: "Спальня", items: [
    ["iron", "Утюг", 0.28, 0.12, 0.29, "plastic.navy", { kind: "iron" }, { z: 0.85 }], ["iron_station", "Парогенератор", 0.4, 0.24, 0.3, "plastic.white", { kind: "iron", form: "station" }, { z: 0.85 }],
      ["garment_steamer", "Отпариватель напольный", 0.32, 0.3, 1.55, "plastic.white", { kind: "steamer" }],
    ["airer_tower", "Сушилка-башня на колёсах", 0.62, 0.62, 1.5, "metal.steel", { kind: "airer", linen: true }], ["airer_tower_black", "Сушилка-башня чёрная", 0.62, 0.62, 1.5, "coated.black", { kind: "airer",
      tiers: 4 }, BLACK], ["airer_wall", "Сушилка настенная раздвижная", 0.7, 0.5, 0.18, "metal.steel", { kind: "airer", form: "wall" }, { z: 1.5, free: false }],
  ] },
]);
