/** Балконы и лоджии: мебель у перил, сушилки, хранение, растения и покрытия. */
const base = { group: "Балкон", room: "Балкон", shape: "box", icon: "box", gen: "terrace", mats: { metal: "coated.black", legs: "solid.teak" } };
export const TERRACE = Object.freeze([
  { ...base, sub: "Столики и сиденья", items: [
    ["rail_table", "Столик на перила складной", 0.6, 0.4, 0.4, "solid.teak", { what: "railtable" }, { z: 0.65 }],
    ["rail_bar", "Барная стойка у перил", 1.2, 0.3, 1.08, "solid.teak", { what: "railbar" }],
    ["wall_table", "Стол откидной настенный", 0.8, 0.5, 0.2, "solid.oak", { what: "walltable" }, { z: 0.56 }],
    ["balcony_bar", "Стойка с полками для бокалов", 0.9, 0.35, 1.05, "solid.oak", { what: "ashbar" }],
    ["chest_bench", "Скамья-сундук", 1.1, 0.45, 0.48, "solid.larch", { what: "chest" }],
    ["chest_small", "Сундук-пуф", 0.5, 0.45, 0.45, "solid.oak", { what: "chest" }],
    ["lounger", "Шезлонг", 0.65, 1.8, 0.75, "linen.ecru", { what: "lounger" }, { free: true }],
    ["balcony_sofa", "Диванчик для балкона", 1.3, 0.65, 0.72, "linen.lightgrey", { arm: "slim", legs: "wood", n: 2, pillows: 2 }, { gen: "sofa", shape: "sofa", icon: "sofa", mats: { legs: "solid.teak" } }],
    ["balcony_chair", "Кресло плетёное", 0.65, 0.65, 0.8, "rattan.natural", { kind: "shell" }, { gen: "armchair", shape: "armchair", icon: "armchair", free: true }],
    ["balcony_desk", "Рабочее место на лоджии", 1, 0.5, 0.75, "solid.oak", { legs: "loft" }, { gen: "table", shape: "desk", icon: "desk" }],
    ["balcony_stool", "Табурет складной", 0.38, 0.34, 0.45, "solid.teak", { kind: "folding" }, { gen: "stool", mats: { legs: "solid.teak" }, shape: "stool", icon: "chair", free: true }],
  ] },
  { ...base, sub: "Сушка и хранение", items: [
    ["lift_dryer", "Сушилка «лиана»", 1.6, 0.5, 0.3, "metal.steel", { what: "liftdryer" }, { z: 2.18, free: true, mats: { metal: "coated.white" } }],
    ["wall_dryer", "Сушилка настенная откидная", 0.8, 0.5, 0.2, "coated.white", { what: "walldryer" }, { z: 1.4, mats: { metal: "coated.white" } }],
    ["thermobox", "Термошкаф-погребок", 0.8, 0.5, 0.85, "coated.white", { what: "thermobox" }],
    ["balcony_cabinet", "Шкаф на балкон", 0.8, 0.4, 2.2, "chipplain.white", { auto: "wardrobe" }, { gen: "cabinet", shape: "wardrobe", icon: "wardrobe" }],
    ["balcony_cabinet_low", "Тумба под окно лоджии", 1.2, 0.35, 0.85, "chipplain.white", { auto: "chest" }, { gen: "cabinet", shape: "cabinet", icon: "cabinet" }],
    ["bike_hook", "Крюк для велосипеда", 0.12, 0.32, 0.2, "coated.black", { what: "bikehook" }, { z: 1.8 }],
    ["ski_rack", "Лыжи на креплении", 0.6, 0.2, 1.75, "coated.white", { what: "skis" }, { mats: { metal: "metal.steel", accent: "enamelgloss.burgundy" } }],
  ] },
  { ...base, sub: "Растения и отдых", items: [
    ["railbox_flowers", "Цветы на перилах", 0.8, 0.2, 0.36, "coated.graphite", { what: "railbox", rail: true }, { z: 0.8 }],
    ["railbox_herbs", "Зелень в ящике", 0.6, 0.18, 0.32, "solid.larch", { what: "railbox", herbs: true }, { z: 0.9 }],
    ["greenhouse", "Мини-теплица с подсветкой", 0.7, 0.4, 1.6, "coated.black", { what: "greenhouse" }, { light: true }],
    ["planter_tower", "Вертикальная грядка", 0.4, 0.4, 1.2, "plastic.white", { what: "tower" }, { free: true }],
    ["watering", "Лейка", 0.34, 0.16, 0.26, "coated.olive", { what: "watering" }, { free: true }],
    ["birdfeeder", "Кормушка для птиц", 0.26, 0.24, 0.28, "solid.larch", { what: "birdfeeder" }, { free: true, z: 1.1 }],
    ["parasol", "Зонт от солнца", 1.6, 1.6, 2.2, "linen.ecru", { what: "parasol" }, { free: true }],
    ["awning", "Маркиза", 2, 0.9, 0.7, "linen.beige", { what: "awning" }, { z: 1.8 }],
    ["privacy", "Экран-жалюзи от соседей", 1, 0.05, 1.8, "solid.larch", { what: "privacy" }, { free: true }],
  ] },
  { ...base, sub: "Покрытия", free: true, flat: true, shape: "rug", icon: "rug", items: [
    ["decking", "Террасная плитка", 1.5, 0.9, 0.03, "solid.teak", { what: "decking" }, { variants: [["3 × 0.9 м", 3, 0.9, 0.03]] }],
    ["astroturf", "Искусственная трава", 1.5, 0.9, 0.03, "plastic.sage", { what: "astroturf" }],
  ] },
]);
const lamp = { group: "Освещение", free: true, light: true, gen: "glowlamp" };
export const GLOWLAMPS = Object.freeze([
  { ...lamp, sub: "Люстры", room: "Гостиная", shape: "pendant", icon: "pendant", z: 1.7, mats: { legs: "solid.walnut" }, items: [
    ["chand_cascade", "Люстра-каскад", 0.5, 0.5, 1, "metal.brass", { kind: "cascade", n: 7 }, { z: 1.5 }],
    ["chand_cascade_big", "Каскад на двенадцать капель", 0.7, 0.7, 1.4, "metal.brass", { kind: "cascade", n: 12 }, { z: 1.1 }],
    ["chand_branch", "Люстра-ветвь", 0.9, 0.9, 0.6, "metal.brass", { kind: "branch" }, { z: 1.9 }],
    ["chand_branch_black", "Люстра-ветвь чёрная", 0.9, 0.9, 0.6, "coated.black", { kind: "branch" }, { z: 1.9 }],
    ["chand_wheel", "Люстра-колесо", 0.8, 0.8, 0.8, "coated.black", { kind: "wheel" }, { z: 1.7 }],
    ["chand_spider", "Люстра-паук", 1.4, 1.4, 0.7, "coated.black", { kind: "spider", n: 6 }, { z: 1.8 }],
  ] },
  { ...lamp, sub: "Подвесы", room: "Прихожая", shape: "pendant", icon: "pendant", z: 1.7, items: [
    ["pend_lantern", "Подвес-фонарь", 0.22, 0.22, 0.8, "coated.black", { kind: "lantern", hang: true }],
    ["pend_moon", "Подвес-луна", 0.3, 0.3, 0.8, "metal.steel", { kind: "moon", hang: true }, { room: "Детская" }],
    ["string_light", "Ретрогирлянда", 3, 0.08, 0.4, "coated.black", { kind: "string", n: 12 }, { z: 2, room: "Балкон" }],
  ] },
  { ...lamp, sub: "Потолочные", room: "С/У", shape: "pendant", icon: "pendant", z: 2.43, items: [
    ["ceil_sealed", "Светильник влагозащищённый", 0.28, 0.28, 0.07, "plastic.white", { kind: "sealed", lm: 1200 }],
    ["ceil_sealed_long", "Светильник линейный для балкона", 0.6, 0.08, 0.07, "plastic.white", { kind: "sealed" }, { room: "Балкон" }],
  ] },
  { ...lamp, sub: "Торшеры", room: "Гостиная", shape: "lamp", icon: "lamp", items: [
    ["floor_ring", "Торшер-кольцо", 0.5, 0.26, 1.5, "coated.black", { kind: "ringfloor" }],
    ["floor_corner", "Угловая световая линия", 0.24, 0.24, 1.5, "coated.black", { kind: "corner" }],
    ["floor_uplight", "Прожектор напольный", 0.2, 0.2, 0.22, "coated.black", { kind: "uplight" }],
  ] },
  { ...lamp, sub: "Настольные", room: "Спальня", shape: "lamp", icon: "lamp", z: 0.5, items: [
    ["table_moon", "Ночник-луна", 0.18, 0.18, 0.21, "solid.birch", { kind: "moon" }, { mats: { legs: "solid.birch" } }],
    ["table_tiffany", "Лампа «Тиффани»", 0.36, 0.36, 0.52, "metal.agedbrass", { kind: "tiffany" }],
    ["table_salt", "Соляная лампа", 0.16, 0.16, 0.24, "solid.oak", { kind: "salt" }],
    ["table_lava", "Лава-лампа", 0.12, 0.12, 0.4, "metal.steel", { kind: "lava" }],
    ["table_lantern", "Фонарь со свечой", 0.18, 0.18, 0.32, "coated.black", { kind: "lantern" }, { room: "Балкон" }],
    ["screenbar", "Скринбар на монитор", 0.45, 0.09, 0.1, "coated.black", { kind: "screenbar" }, { room: "Кабинет", z: 1.22 }],
    ["lightbox", "Лайтбокс с буквами", 0.3, 0.06, 0.22, "coated.white", { kind: "lightbox" }],
  ] },
  { ...lamp, sub: "Подсветка", room: "Кухня", shape: "sconce", icon: "strip", free: false, items: [
    ["led_kitchen", "Подсветка столешницы", 1.2, 0.025, 0.02, "metal.steel", { kind: "profile" }, { z: 1.38 }],
    ["led_vertical", "Профиль вертикальный", 0.03, 0.025, 2.2, "coated.black", { kind: "profile" }, { z: 0.15, room: "Гостиная" }],
    ["led_floor", "Подсветка у пола", 1.5, 0.025, 0.02, "metal.steel", { kind: "profile", lm: 300 }, { z: 0.08, room: "Прихожая" }],
    ["led_step", "Подсветка ступени", 0.08, 0.04, 0.08, "coated.black", { kind: "step" }, { z: 0.2, room: "Прихожая" }],
    ["picture_light", "Подсветка картины", 0.4, 0.18, 0.12, "metal.brass", { kind: "picturelight" }, { z: 1.9, room: "Гостиная" }],
    ["mirror_bulbs", "Гримёрная подсветка", 0.7, 0.1, 0.1, "metal.chrome", { kind: "bulbs" }, { z: 1.95, room: "С/У" }],
    ["mirror_bulbs_side", "Гримёрная подсветка вертикальная", 0.1, 0.1, 0.7, "metal.chrome", { kind: "bulbs" }, { z: 1.2, room: "С/У" }],
    ["night_plug", "Ночник в розетку", 0.07, 0.05, 0.1, "plastic.white", { kind: "night" }, { z: 0.3, room: "Прихожая" }],
    ["neon_wave", "Неон «Волна»", 0.7, 0.04, 0.35, "metal.steel", { kind: "neon", sign: "wave" }, { z: 1.6, room: "Гостиная" }],
    ["neon_heart", "Неон «Сердце»", 0.4, 0.04, 0.38, "metal.steel", { kind: "neon", sign: "heart" }, { z: 1.6, room: "Спальня" }],
    ["neon_bolt", "Неон «Молния»", 0.35, 0.04, 0.55, "metal.steel", { kind: "neon", sign: "bolt" }, { z: 1.5, room: "Детская" }],
    ["neon_home", "Неон «Дом»", 0.5, 0.04, 0.5, "metal.steel", { kind: "neon", sign: "home" }, { z: 1.6, room: "Прихожая" }],
  ] },
]);
