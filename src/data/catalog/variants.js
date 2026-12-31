/**
 * Готовые исполнения: берут за основу предмет каталога и меняют размер, материал и устройство.
 * [основа, код, название, ширина, глубина, высота, материал, что изменено, остальное]
 */
export const VARIANTS = Object.freeze([
  // --- кухня ---
  ["kettle", "kettle_glass", "Чайник стеклянный", 0.22, 0.17, 0.25, "metal.steel", { body: "glass" }],
  ["kettle", "kettle_drip", "Чайник для пуровера", 0.27, 0.15, 0.24, "coated.black", { spout: "goose", display: true }], ["kettle", "kettle_mint", "Чайник мятный", 0.22, 0.17, 0.24, "enamelgloss.mint", {}],
  ["toaster", "toaster_4", "Тостер на четыре ломтика", 0.36, 0.28, 0.2, "metal.steel", { n: 4, rack: true }], ["toaster", "toaster_cream", "Тостер кремовый", 0.3, 0.18, 0.2, "enamelgloss.ivory", { rack: true }],
  ["coffeemaker", "coffee_barista", "Кофемашина рожковая", 0.32, 0.36, 0.38, "metal.steel", { portafilter: true, milk: true, cups: true }],
  ["coffeemaker", "coffeemaker_white", "Кофемашина белая узкая", 0.22, 0.43, 0.34, "plastic.white", { steam: false, cups: true }],
  ["microwave", "microwave_white", "Микроволновка белая с ручками", 0.44, 0.34, 0.26, "enamelgloss.white", { control: "knobs" }],
  ["microwave", "microwave_steel", "Микроволновка стальная", 0.51, 0.41, 0.3, "metal.steel", { control: "keys" }],
  ["multicooker", "multicooker_white", "Мультиварка белая", 0.28, 0.33, 0.26, "plastic.white", {}], ["blender", "blender_red", "Блендер красный с ягодами", 0.19, 0.2, 0.42, "enamelgloss.brickred", { fill: "berry" }],
  ["blender", "blender_green", "Блендер с зелёным смузи", 0.18, 0.18, 0.4, "plastic.sage", { fill: "green" }],
  ["pot", "pot_copper", "Кастрюля медная", 0.28, 0.22, 0.17, "metal.copper", { lid: "same" }], ["pot", "pot_glass", "Кастрюля со стеклянной крышкой", 0.3, 0.24, 0.2, "metal.steel", { lid: "glass" }],
  ["pot", "pot_ladle", "Ковш", 0.32, 0.16, 0.12, "metal.steel", { handles: "long", lid: "none" }], ["pot", "pot_green", "Кастрюля чугунная зелёная", 0.32, 0.25, 0.18, "enamelgloss.forest", { lid: "same" }],
  ["fryingpan", "pan_lid", "Сковорода с крышкой", 0.48, 0.28, 0.09, "coated.black", { lid: true }], ["fryingpan", "pan_eggs", "Сковорода с яичницей", 0.42, 0.24, 0.06, "coated.black", { food: "eggs" }],
  ["fryingpan", "pan_copper", "Сковорода медная", 0.44, 0.25, 0.06, "metal.copper", {}],
  ["cuttingboard", "board_round", "Доска круглая", 0.34, 0.025, 0.34, "solid.walnut", { form: "round" }], ["cuttingboard", "board_groove", "Доска с желобком", 0.45, 0.03, 0.3, "solid.beech", { form: "rect",
    groove: true }],
  ["mugtree", "mugtree_white", "Подставка с белыми кружками", 0.26, 0.26, 0.36, "coated.black", { plain: true, n: 6 }, { mats: { accent: "porcelain.white" } }],
  // --- гостиная и декор ---
  ["cushion", "cushion_round", "Подушка круглая", 0.4, 0.14, 0.4, "velvet.rose", { shape: "round" }], ["cushion", "cushion_bolster", "Подушка-валик", 0.55, 0.2, 0.2, "velvet.emerald", { shape: "bolster" }],
  ["cushion", "cushion_knot", "Подушка-узел", 0.3, 0.26, 0.28, "boucle.terracotta", { shape: "knot" }], ["cushion", "cushion_long", "Подушка прямоугольная", 0.6, 0.15, 0.35, "linen.oat", { edge: "piping" }],
  ["cushion", "cushion_fringe", "Подушка с бахромой", 0.45, 0.16, 0.45, "linen.ecru", { edge: "fringe" }], ["cushion", "cushion_pom", "Подушка с помпонами", 0.42, 0.16, 0.42, "linen.sage", { edge: "pompoms" }],
  ["cushion", "cushion_tassel", "Подушка с кистями", 0.45, 0.16, 0.45, "matting.mustard", { edge: "tassels" }], ["cushion", "cushion_tuft", "Подушка со стяжкой", 0.5, 0.18, 0.5, "velvet.blue", { tuft: true,
    edge: "piping" }],
  ["plaid", "plaid_fringe", "Плед с бахромой", 0.6, 0.45, 0.1, "boucle.ecru", { edge: "fringe" }], ["plaid", "plaid_sage", "Плед шалфейный", 0.55, 0.42, 0.09, "chenille.sage", { edge: "fringe" }],
  ["plaid", "plaid_grey", "Плед серый плюшевый", 0.62, 0.46, 0.12, "plush.grey", {}], ["plaid", "plaid_mustard", "Плед горчичный", 0.6, 0.45, 0.1, "matting.mustard", {}],
  ["books", "books_long", "Книги, полный ряд", 0.8, 0.18, 0.28, "paperplain.white", { n: 40 }], ["books", "books_few", "Несколько книг", 0.18, 0.16, 0.23, "paperplain.white", { n: 6 }],
  ["bookstack", "bookstack_tall", "Высокая стопка книг", 0.28, 0.22, 0.26, "paperplain.white", { n: 9 }], ["bookstack", "bookstack_two", "Два альбома", 0.34, 0.27, 0.06, "paperplain.white", { n: 2 }],
  ["casket", "casket_velvet", "Шкатулка светлая", 0.22, 0.16, 0.1, "enamelgloss.powder", { form: "box", metal: false }], ["casket", "casket_big", "Ларец", 0.34, 0.24, 0.24, "solid.mahogany", { form: "chest" }],
  ["casket", "casket_round_wood", "Шкатулка круглая тиковая", 0.18, 0.18, 0.12, "solid.teak", { form: "round" }],
  ["globe", "globe_lit", "Глобус с подсветкой", 0.3, 0.3, 0.42, "solid.walnut", { light: true, base: "disc" }], ["globe", "globe_big", "Глобус напольный", 0.5, 0.5, 0.7, "solid.mahogany", { base: "turned" }, { z: 0 }],
  ["wall_plates", "wall_plates_three", "Три тарелки на стене", 0.7, 0.03, 0.35, "porcelain.sage", { n: 3 }], ["wall_plates", "wall_plates_seven", "Семь тарелок на стене", 1.1, 0.03, 0.8, "porcelain.white", { n: 7 }],
  ["garland", "garland_candle", "Гирлянда с лампами-свечами", 3, 0.06, 0.35, "coated.black", { bulb: "candle" }], ["garland", "garland_globe", "Гирлянда с шарами", 4, 0.08, 0.4, "coated.white", { bulb: "globe" }],
  ["xmastree", "xmas_snow", "Ёлка заснеженная", 1, 1, 1.9, "coated.white", { snow: true, toys: "blue", top: "spire" }], ["xmastree", "xmas_gold", "Ёлка с золотыми шарами", 1.1, 1.1, 2.2, "coated.white", { toys: "gold",
    base: "basket" }],
  ["partition", "partition_dark", "Ширма тёмная", 1.6, 0.4, 1.7, "solid.walnut", {}, { mats: { legs: "solid.walnut" } }], ["partition", "partition_white", "Ширма белая", 1.4, 0.4, 1.7, "enamelmatt.white", {}, {
    mats: { legs: "enamelmatt.white" } }],
  ["guitar", "guitar_black", "Гитара чёрная", 0.4, 0.32, 1.05, "enamelgloss.black", { guard: false }], ["guitar", "guitar_wall", "Гитара без стойки", 0.38, 0.12, 1.02, "solid.mahogany", { stand: false }],
  ["organizer", "organizer_full", "Органайзер полный", 0.26, 0.11, 0.2, "solid.oak", { n: 14 }], ["organizer", "organizer_black", "Органайзер чёрный", 0.24, 0.1, 0.18, "coated.black", { n: 5 }],
  // --- прихожая, путешествия, велосипеды ---
  ["suitcase", "suitcase_wave", "Чемодан с рёбрами поперёк", 0.45, 0.27, 0.68, "plastic.sage", { face: "wave", tag: true }], ["suitcase", "suitcase_diamond", "Чемодан с диагоналями", 0.5, 0.3, 0.76, "plastic.black", {
    face: "diamond", guards: true }], ["suitcase", "suitcase_alu", "Чемодан алюминиевый", 0.46, 0.26, 0.69, "metal.steel", { face: "ribs", guards: true, tag: true }],
  ["suitcase", "suitcase_plain", "Чемодан гладкий", 0.4, 0.23, 0.55, "plastic.terracotta", { face: "plain" }],
  ["stroller", "stroller_walk", "Коляска прогулочная", 0.58, 0.9, 1.02, "linen.graphite", { seat: true, cup: true }],
  ["bicycle", "bicycle_mtb", "Велосипед горный", 1.8, 0.7, 1.08, "coated.emerald", { frame: "mtb", bar: "flat", bottle: true }], ["bicycle", "bicycle_road", "Велосипед шоссейный", 1.7, 0.45, 1, "enamelgloss.brickred", {
    frame: "road", bar: "drop", bottle: true, lights: false }],
  ["bicycle", "bicycle_lady", "Велосипед с корзиной", 1.75, 0.6, 1.05, "enamelgloss.mint", { frame: "lady", basket: true, fenders: true, rack: true }],
  ["bicycle", "bicycle_kids", "Велосипед детский", 1.1, 0.5, 0.75, "enamelgloss.sky", { frame: "kids", fenders: true, basket: true }],
  ["shoes", "shoes_white", "Обувь светлая", 0.28, 0.3, 0.12, "leather.white", {}], ["shoes", "shoes_brown", "Обувь коричневая", 0.28, 0.3, 0.12, "leather.brown", {}],
  // --- техника и дом ---
  ["laptop", "laptop_work", "Ноутбук с мышью и зарядкой", 0.36, 0.25, 0.24, "metal.gunmetal", { light: true, mouse: true, cord: true }], ["laptop", "laptop_gold", "Ноутбук тонкий", 0.3, 0.21, 0.2, "metal.gold", {}],
  ["printer", "printer_black", "Принтер чёрный", 0.42, 0.33, 0.19, "plastic.black", {}], ["remote", "remote_white", "Пульт белый", 0.045, 0.16, 0.018, "plastic.white", { form: "slim" }],
  ["router", "router_8", "Роутер с восемью антеннами", 0.3, 0.2, 0.2, "plastic.black", { n: 8 }], ["router", "router_none", "Роутер без антенн", 0.2, 0.14, 0.14, "plastic.white", { n: 0 }],
  ["humidifier", "humidifier_night", "Увлажнитель с ночником", 0.2, 0.2, 0.3, "plastic.sage", { night: true, oil: true }], ["humidifier", "humidifier_big", "Увлажнитель большой", 0.28, 0.28, 0.42, "plastic.black", {}],
  ["dryer_hair", "dryer_hair_rose", "Фен розовый", 0.24, 0.09, 0.22, "plastic.terracotta", {}], ["hairdryer", "hairdryer_diffuser", "Фен настенный с диффузором", 0.14, 0.24, 0.26, "plastic.black", {
    nozzle: "diffuser" }],
  ["iron", "iron_flat", "Утюг на подошве", 0.28, 0.12, 0.16, "plastic.navy", { form: "flat" }], ["ironing", "ironing_sleeve", "Гладильная доска с рукавом", 1.35, 0.42, 0.92, "linen.denim", { sleeve: true }],
  ["ironing", "ironing_small", "Гладильная доска узкая", 1.1, 0.32, 0.86, "linen.sage", { rest: false }],
  ["aircon", "aircon_black", "Кондиционер чёрный", 0.86, 0.22, 0.29, "plastic.black", {}], ["aircon", "aircon_small", "Кондиционер компактный", 0.7, 0.2, 0.26, "plastic.white", {}],
  ["aircon_floor", "aircon_floor_black", "Кондиционер напольный чёрный", 0.38, 0.38, 0.74, "plastic.black", {}],
  ["fan_floor", "fan_floor_white", "Вентилятор напольный белый", 0.42, 0.42, 1.25, "plastic.white", {}], ["fan_ceiling", "fan_ceiling_wood", "Вентилятор потолочный деревянный", 1.3, 1.3, 0.35, "solid.oak", {}],
  ["extension", "extension_1", "Удлинитель на одну розетку", 0.1, 0.06, 0.05, "plastic.white", { n: 1, key: false }], ["extension", "extension_10", "Удлинитель на десять розеток", 0.56, 0.06,
    0.05, "plastic.black", { n: 10,
    slant: true, surge: true }], ["extension", "extension_usb", "Удлинитель на три розетки с USB", 0.24, 0.06, 0.05, "plastic.white", { n: 3, usb: true }],
  ["workbench", "workbench_drawers", "Верстак с шестью ящиками", 1.8, 0.7, 0.9, "solid.beech", { drawers: 6 }], ["workbench", "workbench_small", "Верстак компактный", 1, 0.55, 0.85, "solid.pine", { drawers: 2 }],
  ["ladder", "ladder_3", "Стремянка на три ступени", 0.44, 0.5, 0.75, "metal.steel", { steps: 3, rail: true }], ["ladder", "ladder_7", "Стремянка на семь ступеней", 0.5, 0.95, 1.75, "metal.steel", { steps: 7,
    shelf: true }],
  ["mop", "mop_spray", "Швабра с распылителем", 0.4, 0.3, 1.3, "plastic.sage", { spray: true }], ["bin", "bin_white", "Мусорное ведро белое", 0.28, 0.28, 0.6, "enamelmatt.white", {}],
  ["bin", "bin_small", "Мусорное ведро малое", 0.2, 0.2, 0.28, "metal.brass", {}],
  // --- питомцы ---
  ["pet_bed", "pet_bed_pink", "Лежанка круглая плюшевая", 0.6, 0.6, 0.2, "plush.rose", { form: "ring" }], ["pet_bed", "pet_bed_big", "Лежанка для большой собаки", 1.1, 0.85, 0.26, "microfiber.grey", { form: "sofa" }],
  ["pet_bowls", "pet_bowls_one", "Миска керамическая", 0.22, 0.22, 0.09, "solid.oak", { n: 1, form: "ceramic" }], ["pet_bowls", "pet_bowls_three", "Три миски на подставке", 0.6, 0.22, 0.14, "solid.walnut", { n: 3 }],
  // --- балкон ---
  ["lounger", "lounger_wheels", "Шезлонг с колёсами и подлокотниками", 0.7, 1.9, 0.78, "solid.teak", { wheels: true, arms: true }],
  ["hammock", "hammock_fringe", "Гамак с бахромой", 2.4, 1, 1, "linen.ecru", { fringe: true }],
  ["awning", "awning_green", "Маркиза зелёная", 2.4, 1.2, 0.3, "linen.sage", {}], ["parasol", "parasol_green", "Зонт зелёный с оборкой", 2.2, 2.2, 2.4, "linen.olive", { valance: true, n: 8 }],
  // --- санузел ---
  ["trap", "trap_tile", "Трап под плитку", 0.8, 0.07, 0.01, "metal.steel", { pattern: "tile" }], ["trap", "trap_holes", "Трап с точками чёрный", 0.6, 0.07, 0.01, "coated.black", { pattern: "holes" }],
  ["trap", "trap_waves", "Трап «волна» латунный", 0.7, 0.07, 0.01, "metal.brass", { pattern: "waves" }], ["trap", "trap_square", "Трап точечный", 0.12, 0.12, 0.01, "metal.steel", { pattern: "holes" }],
  ["bidet", "bidet_black", "Биде чёрное", 0.36, 0.54, 0.4, "porcelain.black", {}], ["towelrail", "towelrail_brass", "Полотенцесушитель латунный", 0.5, 0.1, 0.8, "metal.brass", {}],
  ["towelrail", "towelrail_white", "Полотенцесушитель белый высокий", 0.5, 0.1, 1.2, "coated.white", {}], ["towelrail_snake", "towelrail_snake_black", "Змеевик чёрный", 0.6, 0.12, 0.6, "coated.black", {}],
  ["screen_panel", "screen_panel_oak", "Экран под ванну дубовый", 1.7, 0.03, 0.55, "chipwood.oak", {}],
  // --- стройка ---
  ["wall_block", "wall_brick", "Перегородка из кирпича", 1.5, 0.12, 2.5, "clinker.red", { finish: "brick" }], ["wall_block", "wall_brick_white", "Перегородка из белого кирпича", 1.5, 0.12, 2.5, "clinker.white",
    { finish: "brick",
    skirt: true }], ["wall_block", "wall_brick_half", "Стенка в кирпич", 1.2, 0.25, 1, "clinker.old", { finish: "brick", shelf: true }],
  ["wall_block", "wall_gasblock", "Перегородка из газоблока", 1.8, 0.1, 2.5, "rawconcrete.light", { finish: "block" }], ["wall_block", "wall_frame", "Перегородка каркасная с ГКЛ", 1.8, 0.1, 2.5, "paintmatt.white", {
    finish: "frame" }], ["wall_low", "wall_low_brick", "Полустенок кирпичный", 1.4, 0.14, 1.1, "clinker.loft", { finish: "brick" }],
  ["shaft", "shaft_brick", "Вентблок бетонный", 0.7, 0.4, 2.5, "rawconcrete.grey", { hatch: false }], ["column", "column_wood", "Колонна в реечной отделке", 0.4, 0.4, 2.5, "slat.oak", {}],
  // --- пол в разрезе ---
  ["floor_water", "floor_cable", "Тёплый пол кабельный, разрез", 0.9, 0.45, 0.14, "porcelainmatt.white", { heat: "cable" }],
  ["floor_water", "floor_film", "Тёплый пол плёночный, разрез", 0.9, 0.45, 0.12, "laminateboard.oak", { heat: "film", mesh: false }],
  ["floor_water", "floor_screed", "Стяжка с утеплителем, разрез", 0.9, 0.45, 0.14, "laminateboard.oaksand", { heat: "none", finish: "board" }],
  ["floor_water", "floor_rough", "Стяжка без покрытия, разрез", 0.9, 0.45, 0.12, "rawconcrete.light", { heat: "none", finish: "none", insulate: false }],
]);
