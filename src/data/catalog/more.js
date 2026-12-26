/** Дополнительные модели к основным разделам: другие размеры, компоновки и материалы. */
const SHEET = { sheet: "sheet.white", accent: "linen.sage", accent2: "linen.oat", legs: "solid.oak" };
const black = { metal: "coated.black" };
const brass = { metal: "metal.brass" };
const g = (group, sub, room, shape, icon, gen, own, items) => ({ group, sub, room, shape, icon, gen, ...own, items });
export const MORE = Object.freeze([
  g("Гостиная", "Диваны", "Гостиная", "sofa", "sofa", "sofa", { mats: { legs: "solid.oak", accent: "linen.oat" } }, [
    ["sofa_flat", "Диван без спинки-подушек", 2.1, 0.88, 0.74, "velvet.emerald", { arm: "slim", legs: "metal", n: 2, loose: false }, { mats: { legs: "metal.brass" } }],
    ["sofa_olive", "Диван велюровый оливковый", 2.3, 0.95, 0.78, "velvet.olive", { arm: "box", legs: "block", n: 3, pillows: 3 }],
    ["sofa_office", "Диван для кабинета", 1.7, 0.8, 0.78, "leather.brown", { arm: "slim", legs: "metal", n: 2, loose: false, piping: true }, { room: "Кабинет" }],
    ["sofa_deep", "Диван глубокий", 2.6, 1.2, 0.72, "linen.ecru", { arm: "pillow", legs: "none", n: 2, loose: true, pillows: 4 }],
    ["sofa_xl", "Диван пятиместный", 3.4, 1.05, 0.78, "boucle.lightgrey", { arm: "soft", legs: "block", n: 5, pillows: 5 }],
    ["sofa_module1", "Модуль дивана без подлокотников", 0.9, 0.95, 0.72, "chenille.oat", { arm: "none", legs: "none", n: 1, loose: true }],
  ]),
  g("Гостиная", "Угловые диваны", "Гостиная", "cornersofa", "sofa", "cornersofa", { mats: { accent: "linen.oat" } }, [
    ["corner_xl", "Угловой диван большой", 3.4, 2.2, 0.8, "linen.oat", {}],
    ["corner_small2", "Угловой диван компактный", 2.2, 1.45, 0.82, "microfiber.beige", { seatD: 0.8 }],
    ["corner_green", "Угловой диван зелёный", 2.8, 1.8, 0.78, "velvet.emerald", { legs: "metal" }, { mats: { legs: "metal.brass" } }],
    ["corner_accordion", "Угловой диван-аккордеон", 2.8, 1.7, 0.9, "chenille.graphite", { fold: "accordion" }],
  ]),
  g("Гостиная", "Кресла", "Гостиная", "armchair", "armchair", "armchair", { free: true, mats: { legs: "solid.oak" } }, [
    ["arm_wing_green", "Кресло с ушами зелёное", 0.78, 0.85, 1.08, "velvet.emerald", { kind: "wing" }],
    ["arm_egg_white", "Кресло-яйцо светлое", 0.86, 0.82, 1.08, "boucle.white", { kind: "egg", swivel: true }],
    ["arm_shell_rose", "Кресло-ракушка пудровое", 0.78, 0.74, 0.8, "velvet.rose", { kind: "shell" }],
    ["arm_lounge_black", "Лаунж чёрная кожа", 0.72, 0.82, 0.86, "leather.black", { kind: "lounge" }, { mats: { legs: "solid.walnut" } }],
    ["arm_rocker_grey", "Кресло-качалка серое", 0.68, 0.95, 0.98, "boucle.grey", { kind: "rocker" }, { mats: { legs: "solid.birch" } }],
  ]),
  g("Гостиная", "Мебель под телевизор", "Гостиная", "cabinet", "cabinet", "cabinet", {}, [
    ["tvstand_long", "Тумба под ТВ длинная", 2.4, 0.4, 0.42, "veneer.oaksmoke", { auto: "tvstand" }], ["tvstand_small", "Тумба под ТВ компактная", 1.2, 0.38, 0.45, "enamelmatt.white", { auto: "tvstand" }],
    ["tvhang_oak", "Консоль под ТВ подвесная дуб", 1.8, 0.35, 0.3, "veneer.oak", { auto: "tvhang" }, { z: 0.35 }],
    ["tvhang_green", "Консоль под ТВ подвесная зелёная", 2, 0.35, 0.3, "enamelmatt.sage", { auto: "tvhang" }, { z: 0.35 }],
  ]),
  g("Гостиная", "Журнальные столики", "Гостиная", "table", "table", "table", { free: true }, [
    ["coffee_marble_oval", "Столик овальный мраморный", 1.2, 0.65, 0.4, "marbleslab.carrara", { shape: "oval", legs: "twin" }, { mats: { legs: "coated.black" } }],
    ["coffee_white", "Столик белый на полозьях", 1, 0.6, 0.42, "enamelmatt.white", { legs: "sled" }, { mats: { legs: "metal.chrome" } }],
    ["side_marble", "Приставной столик мраморный", 0.4, 0.4, 0.52, "marbleslab.verde", { shape: "round", legs: "pedestal" }, { shape: "roundtable", mats: { legs: "metal.brass" } }],
    ["side_black", "Приставной столик чёрный", 0.45, 0.45, 0.5, "coated.black", { shape: "round", legs: "tripod" }, { shape: "roundtable", mats: { legs: "coated.black" } }],
  ]),
  g("Спальня", "Кровати двуспальные", "Спальня", "bed", "bed", "bed", { mats: SHEET }, [
    ["bed_140", "Кровать 140 × 200", 1.55, 2.12, 1, "linen.grey", { head: "soft" }], ["bed_180", "Кровать 180 × 200", 1.98, 2.14, 1.1, "velvet.graphite", { head: "tiles" }],
    ["bed_200", "Кровать 200 × 200 букле", 2.18, 2.16, 1.15, "boucle.oat", { head: "channels" }],
    ["bed_lift", "Кровать с ящиками мягкая", 1.78, 2.14, 1.1, "chenille.beige", { head: "tufted", storage: true }],
    ["bed_black", "Кровать металлическая чёрная", 1.68, 2.08, 1, "coated.black", { head: "metal" }, { mats: { metal: "coated.black" } }],
    ["bed_walnut", "Кровать ореховая", 1.72, 2.1, 0.95, "linen.white", { head: "panel" }, { mats: { legs: "solid.walnut" } }],
    ["bed_boxspring", "Кровать бокс-спринг", 1.8, 2.1, 1.2, "microfiber.beige", { head: "channels", mattress: 0.32 }],
    ["mattress_140", "Матрас 140 × 200", 1.4, 2, 0.22, "sheet.white", { kind: "mattress" }], ["mattress_180", "Матрас 180 × 200", 1.8, 2, 0.24, "sheet.white", { kind: "mattress" }],
  ]),
  g("Спальня", "Кровати односпальные", "Спальня", "singlebed", "bed", "bed", { mats: SHEET }, [
    ["bed_80", "Кровать 80 × 200", 0.92, 2.08, 0.85, "linen.sage", { head: "panel" }], ["bed_120", "Кровать 120 × 200", 1.32, 2.1, 0.95, "velvet.blue", { head: "soft" }],
    ["mattress_90", "Матрас 90 × 200", 0.9, 2, 0.2, "sheet.white", { kind: "mattress" }],
  ]),
  g("Спальня", "Комоды и туалетные столики", "Спальня", "cabinet", "cabinet", "cabinet", {}, [
    ["chest_tall", "Комод высокий узкий", 0.5, 0.42, 1.25, "veneer.walnut", { auto: "chest", handle: "knob" }], ["chest_green", "Комод зелёный", 1.1, 0.45, 0.9, "enamelmatt.emerald", { auto: "dresser", handle: "cup" }],
    ["chest_flute", "Комод рифлёный", 1.2, 0.45, 0.8, "veneer.oaksmoke", { auto: "dresser", style: "flute" }], ["dresser_white", "Комод белый широкий", 1.6, 0.48, 0.8, "enamelmatt.white", { auto: "dresser",
      handle: "push" }],
  ]),
  g("Спальня", "Прикроватные тумбы", "Спальня", "cabinet", "cabinet", "cabinet", {}, [
    ["night_black", "Тумба прикроватная чёрная", 0.45, 0.38, 0.5, "enamelmatt.black", { auto: "nightstand" }], ["night_cane", "Тумба с ротангом", 0.48, 0.4, 0.55, "veneer.oak", { auto: "nightstand", style: "cane" }],
    ["night_walnut", "Тумба ореховая", 0.5, 0.4, 0.48, "veneer.walnut", { auto: "nightstand", handle: "knob" }],
  ]),
  g("Хранение", "Распашные шкафы", "Спальня", "wardrobe", "wardrobe", "cabinet", {}, [
    ["wardrobe_1", "Шкаф однодверный", 0.5, 0.58, 2.2, "chipplain.white", { auto: "wardrobe" }], ["wardrobe_3m", "Шкаф на стену 3 м", 3, 0.6, 2.4, "enamelmatt.linen", { auto: "wardrobe", handle: "push" }],
    ["wardrobe_shaker", "Шкаф шейкер", 1.6, 0.6, 2.2, "enamelmatt.sage", { auto: "wardrobe", style: "shaker", handle: "knob" }],
    ["wardrobe_slat", "Шкаф с реечными фасадами", 1.8, 0.6, 2.35, "veneer.oak", { auto: "wardrobe", style: "slat", handle: "push" }],
    ["wardrobe_black", "Шкаф чёрный матовый", 1.6, 0.6, 2.4, "enamelmatt.black", { auto: "wardrobe", handle: "push" }], ["wardrobe_low", "Шкаф невысокий", 0.9, 0.52, 1.7, "chipwood.oak", { auto: "wardrobe" }],
  ]),
  g("Хранение", "Стеллажи и книжные шкафы", "Гостиная", "shelf", "shelf", "cabinet", {}, [
    ["bookcase_narrow", "Стеллаж узкий", 0.4, 0.3, 2, "chipwood.oak", { auto: "bookcase" }], ["bookcase_low", "Стеллаж низкий белый", 1.6, 0.35, 0.8, "enamelmatt.white", { auto: "bookcase" }],
    ["bookcase_black", "Стеллаж чёрный", 1, 0.32, 2, "enamelmatt.black", { auto: "bookcase" }], ["vitrine_low", "Витрина низкая", 1, 0.4, 1.2, "veneer.walnut", { auto: "vitrine" }],
    ["buffet_blue", "Буфет синий", 1.6, 0.45, 0.85, "enamelmatt.navy", { auto: "buffet", handle: "ring" }],
  ]),
  g("Прихожая", "Шкафы и обувницы", "Прихожая", "cabinet", "cabinet", "cabinet", {}, [
    ["shoerack_tall", "Обувница высокая", 0.6, 0.2, 1.6, "enamelmatt.white", { auto: "shoerack" }], ["shoerack_oak", "Обувница дубовая", 0.9, 0.24, 1.05, "veneer.oak", { auto: "shoerack" }],
    ["bench_hall_dark", "Банкетка с нишами тёмная", 1, 0.38, 0.48, "enamelmatt.graphite", { auto: "bench" }], ["hallway_small", "Прихожая компактная", 1.2, 0.38, 2.1, "chipwood.oakwhite", { auto: "hallway" }],
  ]),
  g("Кухня", "Гарнитуры", "Кухня", "kitchenrun", "kitchen", "kitchenrun", { kitchen: true, mats: { metal: "metal.steel" } }, [
    ["kitchen_terra", "Кухня терракотовая", 2.4, 0.6, 2.2, "enamelmatt.terracotta", { handle: "knob" }, { mats: { top: "quartz.beige" } }],
    ["kitchen_blackoak", "Кухня чёрный с дубом", 2.4, 0.6, 2.2, "enamelmatt.black", { handle: "push" }, { mats: { top: "quartz.black", unit: "veneer.oak" } }],
    ["kitchen_flute", "Кухня рифлёная", 2.4, 0.6, 2.2, "veneer.ash", { style: "flute", handle: "push" }, { mats: { top: "quartz.white" } }],
    ["kitchen_classic", "Кухня классическая", 2.4, 0.6, 2.2, "enamelmatt.ivory", { style: "classic", handle: "cup" }, { mats: { top: "marbleslab.carrara", metal: "metal.agedbrass" } }],
  ]),
  g("Кухня", "Отдельные модули", "Кухня", "cabinet", "cabinet", "cabinet", {}, [
    ["base_30", "Тумба кухонная узкая", 0.3, 0.6, 0.86, "enamelmatt.white", { auto: "base" }], ["base_80", "Тумба кухонная 80 см", 0.8, 0.6, 0.86, "enamelmatt.white", { auto: "base" }],
    ["drawers_80", "Тумба с ящиками 80 см", 0.8, 0.6, 0.86, "enamelmatt.white", { auto: "drawers" }], ["wall_60", "Шкаф навесной 60 см", 0.6, 0.34, 0.72, "enamelmatt.white", { auto: "wall" }, { z: 1.42 }],
    ["wall_tall", "Шкаф навесной до потолка", 0.8, 0.34, 0.96, "enamelmatt.white", { auto: "wall" }, { z: 1.42 }], ["island_big", "Остров большой", 2.4, 1, 0.9, "enamelmatt.graphite", { auto: "island" }, { free: true }],
  ]),
  g("Кухня", "Холодильники", "Кухня", "fridge", "fridge", "fridge", { mats: { metal: "metal.steel" } }, [
    ["fridge_narrow", "Холодильник узкий", 0.55, 0.6, 1.8, "enamelmatt.white", { kind: "combi" }], ["fridge_beige", "Холодильник бежевый", 0.6, 0.65, 2, "enamelmatt.linen", { kind: "combi" }],
    ["fridge_wide", "Холодильник 70 см", 0.7, 0.7, 1.95, "metal.steel", { kind: "combi", display: true }], ["fridge_side_black", "Side-by-side чёрный", 0.91, 0.72, 1.78, "enamelgloss.black", { kind: "side",
      display: true }],
    ["fridge_mint", "Ретро мятный", 0.6, 0.68, 1.55, "enamelgloss.mint", { kind: "top", retro: true }], ["freezer", "Морозильник", 0.6, 0.62, 1.45, "enamelmatt.white", { kind: "single" }],
  ]),
  g("Столовая", "Обеденные столы", "Кухня", "table", "table", "table", { free: true }, [
    ["dining_small", "Стол на двоих", 0.8, 0.7, 0.75, "solid.birch", { legs: "taper" }, { mats: { legs: "solid.birch" } }], ["dining_big", "Стол на десять человек", 2.6, 1, 0.75, "veneer.oaksmoke", {
      legs: "slabs", t: 0.05 }],
    ["dining_round_white", "Стол круглый белый", 1.1, 1.1, 0.75, "marbleslab.calacatta", { shape: "round", legs: "cone" }, { shape: "roundtable", mats: { legs: "coated.white" } }],
    ["dining_fold", "Стол-полубар", 1.2, 0.5, 0.9, "solid.oak", { legs: "loft", shelf: true }, { mats: { legs: "coated.black" } }],
  ]),
  g("Столовая", "Стулья", "Кухня", "chair", "chair", "chair", { free: true, mats: { legs: "solid.oak", ...black } }, [
    ["chair_velvet_green", "Стул велюровый зелёный", 0.5, 0.55, 0.84, "velvet.emerald", { kind: "soft", base: "steel" }, { mats: { legs: "metal.brass" } }],
    ["chair_white_shell", "Стул с белой чашей", 0.47, 0.52, 0.82, "plastic.white", { kind: "shell", base: "wood" }], ["chair_grey_shell", "Стул с серой чашей", 0.47, 0.52, 0.82, "plastic.grey", { kind: "shell",
      base: "steel" }],
    ["chair_boucle_tub", "Полукресло букле", 0.58, 0.58, 0.78, "boucle.white", { kind: "tub", base: "steel" }], ["chair_vienna_black", "Венский чёрный", 0.45, 0.52, 0.88, "solid.ebony", { kind: "cross" }, {
      mats: { legs: "solid.ebony" } }],
    ["chair_leather", "Стул кожаный", 0.47, 0.55, 0.86, "leather.cognac", { kind: "soft", base: "sled" }],
  ]),
  g("Санузел", "Ванны", "С/У", "bathtub", "bathtub", "bathtub", { mats: { metal: "metal.chrome", panel: "porcelain.white" } }, [
    ["bath_150", "Ванна 150 × 70", 1.5, 0.7, 0.58, "porcelain.white", {}], ["bath_180", "Ванна 180 × 80", 1.8, 0.8, 0.6, "porcelain.white", {}], ["bath_120", "Ванна сидячая 120 × 70", 1.2, 0.7,
      0.62, "porcelain.white", {}],
    ["bath_free_sage", "Ванна отдельностоящая зелёная", 1.65, 0.75, 0.6, "porcelain.sage", { kind: "free", tap: "floor" }, { mats: { metal: "metal.brass" } }],
  ]),
  g("Санузел", "Смесители", "С/У", "box", "tap", "faucet", { free: true, z: 0.86, mats: { metal: "metal.chrome" } }, [
    ["tap_nickel", "Смеситель никель", 0.05, 0.14, 0.17, "metal.nickel", {}], ["tap_copper", "Смеситель медный высокий", 0.05, 0.2, 0.34, "metal.copper", { kind: "arc" }],
    ["tap_gun", "Смеситель графит настенный", 0.24, 0.2, 0.09, "metal.gunmetal", { kind: "wall" }, { z: 1.05, free: false }],
  ]),
  g("Санузел", "Раковины", "С/У", "sink", "sink", "basin", { mats: { metal: "metal.chrome" } }, [
    ["basin_mini2", "Рукомойник", 0.38, 0.26, 0.14, "porcelain.white", { square: true }, { z: 0.72 }], ["basin_black2", "Чаша графитовая", 0.45, 0.45, 0.14, "porcelainmatt.graphite", { kind: "vessel", round: true }, {
      z: 0.86, mats: { metal: "coated.black" } }],
    ["basin_wide", "Раковина широкая", 1, 0.48, 0.15, "porcelain.white", { square: true }, { z: 0.72 }],
  ]),
  g("Санузел", "Мебель", "С/У", "cabinet", "cabinet", "cabinet", {}, [
    ["vanity_oak80", "Тумба с раковиной дуб 80", 0.8, 0.48, 0.5, "veneer.oak", { auto: "vanity" }, { z: 0.35 }], ["vanity_green", "Тумба с раковиной зелёная", 0.6, 0.45, 0.5, "enamelmatt.emerald", {
      auto: "vanity", style: "flute" }, { z: 0.35 }],
    ["mirrorbox_80", "Зеркальный шкаф 80", 0.8, 0.15, 0.7, "enamelmatt.white", { auto: "mirrorbox" }, { z: 1.25 }], ["laundry_dark", "Пенал с корзиной тёмный", 0.4, 0.35, 1.8, "enamelmatt.graphite", { auto: "laundry" }],
  ]),
  g("Техника", "Телевизоры и проекторы", "Гостиная", "tv", "tv", "tv", { mats: { frame: "coated.black", ...black } }, [
    ["tv_32", "Телевизор 32″", 0.72, 0.08, 0.43, "plastic.black", {}, { z: 1.1 }], ["tv_50", "Телевизор 50″", 1.11, 0.07, 0.64, "plastic.black", {}, { z: 0.95 }], ["tv_100", "Телевизор 98″", 2.18, 0.07,
      1.25, "plastic.black", {}, { z: 0.65 }],
  ]),
  g("Освещение", "Подвесы", "Кухня", "pendant", "pendant", "pendant", { free: true, light: true, z: 1.75, mats: black }, [
    ["pend_dome_white", "Подвес-купол белый", 0.4, 0.4, 0.8, "coated.white", { kind: "dome" }], ["pend_terra", "Подвес-колокол терракота", 0.35, 0.35, 0.8, "coated.terracotta", { kind: "bell" }],
    ["pend_bar_brass", "Линейный подвес латунь", 1.5, 0.06, 0.9, "metal.brass", { kind: "bar", lm: 2800 }, { mats: brass }], ["pend_trio", "Подвес из трёх шаров", 0.5, 0.5, 0.95, "coated.black", {
      kind: "cluster", n: 3 }],
    ["pend_rattan_big", "Подвес плетёный большой", 0.8, 0.8, 0.9, "rattan.natural", { kind: "rattan" }],
  ]),
  g("Освещение", "Бра", "Спальня", "sconce", "lamp", "sconce", { light: true, z: 1.6, mats: brass }, [
    ["sconce_black_globe", "Бра-шар чёрное", 0.14, 0.18, 0.2, "coated.black", { kind: "globe" }], ["sconce_white_up", "Бра вверх и вниз белое", 0.1, 0.11, 0.18, "coated.white", { kind: "updown" }],
    ["sconce_pair", "Бра с льняным абажуром", 0.18, 0.16, 0.3, "linen.white", {}],
  ]),
  g("Текстиль", "Ковры", "Гостиная", "rug", "rug", "rug", { free: true, flat: true, mats: { accent: "loop.graphite" } }, [
    ["rug_big", "Ковёр 3 × 4 м", 4, 3, 0.015, "plush.oat", {}], ["rug_runner2", "Дорожка 0.8 × 3 м", 3, 0.8, 0.012, "loop.grey", { border: true }], ["rug_green", "Ковёр зелёный", 2.3, 1.6, 0.015, "plush.sage", {}],
    ["rug_terra", "Ковёр терракотовый с бахромой", 2, 1.4, 0.015, "loop.terracotta", { fringe: true }], ["rug_round_big", "Ковёр круглый 2 м", 2, 2, 0.015, "plush.ecru", { shape: "round" }],
  ]),
  g("Текстиль", "Шторы", "Гостиная", "curtain", "curtain", "curtain", { z: 0.02, mats: black }, [
    ["curtain_velvet2", "Портьеры бархатные синие", 2.4, 0.18, 2.45, "velvet.blue", { kind: "portiere" }], ["curtain_white_full", "Тюль и шторы белые", 3, 0.2, 2.5, "linen.white", { kind: "both", rail: "ceiling" }],
    ["curtain_dark", "Шторы затемняющие", 2.4, 0.18, 2.5, "microfiber.graphite", { kind: "portiere", closed: true }],
  ]),
  g("Декор", "Зеркала", "Спальня", "mirror", "mirror", "mirror", { tint: "frame", z: 1.1, mats: { frame: "coated.black" } }, [
    ["mirror_round_small", "Зеркало круглое 50 см", 0.5, 0.03, 0.5, "metal.brass", { shape: "round" }, { z: 1.35 }], ["mirror_wide", "Зеркало широкое", 1.4, 0.03, 0.8, "coated.black", {}],
    ["mirror_arch_gold", "Зеркало-арка золотое", 0.7, 0.03, 1.6, "metal.gold", { shape: "arch" }, { z: 0.4 }],
  ]),
  g("Декор", "Растения", "Гостиная", "plant", "plant", "plant", { free: true }, [
    ["plant_olive_big", "Олива высокая", 0.7, 0.7, 1.9, "porcelainmatt.greige", { kind: "olive" }], ["plant_palm_small", "Пальма настольная", 0.35, 0.35, 0.6, "porcelainmatt.white", { kind: "palm" }, { z: 0.75 }],
    ["plant_monstera_stand", "Монстера на подставке", 0.7, 0.7, 1.3, "porcelainmatt.sage", { kind: "monstera", stand: true }], ["plant_cactus_big", "Кактус высокий", 0.35, 0.35, 1.2, "porcelainmatt.powder", {
      kind: "cactus" }],
  ]),
]);
