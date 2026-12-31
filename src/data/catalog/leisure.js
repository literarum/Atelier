/** Спорт, мастерская, электроника, мягкие игрушки и питомцы. */
const box = { shape: "box", icon: "box", free: true };
const fit = { ...box, group: "Спорт и хобби", room: "Спальня", icon: "treadmill", gen: "fitness", mats: { metal: "metal.steel", legs: "coated.black", accent: "plastic.terracotta" } };
const shop = { ...box, group: "Мастерская", room: "Балкон", icon: "drill", gen: "workshop", mats: { metal: "metal.steel", legs: "solid.beech", accent: "plastic.mustard" } };
const tech = { ...box, group: "Техника", room: "Гостиная", icon: "tv", gen: "digital", z: 0.75, mats: { metal: "metal.steel", accent: "plastic.terracotta", accent2: "plastic.grey", legs: "solid.oak" } };
const soft = { ...box, group: "Детская", sub: "Мягкие игрушки", room: "Детская", icon: "heart", gen: "plush", mats: { accent: "boucle.ecru", accent2: "linen.terracotta" } };
const paws = { ...box, group: "Питомцы", room: "Гостиная", icon: "paw", gen: "pet", mats: { metal: "metal.steel", legs: "solid.oak", accent: "boucle.white", accent2: "boucle.terracotta" } };
const PLASTIC = { mats: { accent: "plastic.mustard", accent2: "plastic.terracotta", legs: "solid.oak", metal: "metal.steel" } };
export const LEISURE = Object.freeze([
  { ...fit, sub: "Тренажёры", items: [
    ["elliptic", "Эллиптический тренажёр", 1.35, 0.62, 1.6, "enamelmatt.graphite", { kind: "elliptic" }], ["rower", "Гребной тренажёр", 1.95, 0.5, 0.85, "enamelmatt.graphite", { kind: "rower" }],
      ["rower_water", "Гребной тренажёр с водой", 2.05, 0.55, 0.65, "solid.ash", { kind: "rower", form: "water" }],
    ["gym_station", "Силовая станция", 1.05, 1.5, 2.05, "coated.graphite", { kind: "station" }], ["barbell_rack", "Штанга на стойках со скамьёй", 1.7, 1.35, 1.2, "coated.black", { kind: "barbell", form: "rack" }],
    ["pullup", "Турник настенный", 1, 0.55, 0.4, "coated.black", { kind: "gear", form: "pullup" }, { z: 2, free: false }],
  ] },
  { ...fit, sub: "Инвентарь", items: [
    ["dumbbells_hex", "Гантели гексагональные", 0.3, 0.32, 0.13, "coated.black", { kind: "dumbbell" }], ["dumbbells_vinyl", "Гантели виниловые", 0.2, 0.2, 0.08, "plastic.sage", { kind: "dumbbell",
      form: "vinyl" }], ["dumbbells_disc", "Гантели разборные", 0.42, 0.42, 0.18, "coated.black", { kind: "dumbbell", form: "round" }],
    ["kettlebell", "Гиря", 0.21, 0.21, 0.28, "coated.black", { kind: "kettlebell" }], ["kettlebells", "Набор гирь", 0.66, 0.22, 0.28, "coated.black", { kind: "kettlebell", n: 3 }], ["barbell", "Штанга", 1.6,
      0.42, 0.42, "coated.black", { kind: "barbell" }],
    ["basketball", "Баскетбольный мяч", 0.24, 0.24, 0.24, "leather.cognac", { kind: "balls", form: "basket" }], ["football", "Футбольный мяч", 0.22, 0.22, 0.22, "leather.white", { kind: "balls",
      form: "football" }], ["medball", "Медбол", 0.28, 0.28, 0.28, "leather.black", { kind: "balls", form: "med" }],
    ["ball_rack", "Стойка с мячами", 0.9, 0.35, 1, "leather.cognac", { kind: "balls", form: "rack" }], ["ab_wheel", "Ролик для пресса", 0.32, 0.18, 0.18, "coated.black", { kind: "gear", form: "wheel" }],
      ["foam_roller", "Массажный ролик", 0.45, 0.14, 0.14, "plastic.sage", { kind: "gear", form: "roller" }],
    ["step", "Степ-платформа", 0.78, 0.3, 0.15, "plastic.black", { kind: "gear", form: "step" }], ["jumprope", "Скакалка", 0.4, 0.36, 0.05, "plastic.black", { kind: "gear", form: "rope" }],
      ["bands", "Эспандеры", 0.32, 0.16, 0.3, "plastic.sage", { kind: "gear", form: "bands" }, { z: 0.6 }],
    ["yoga_rolls", "Коврики в рулонах", 0.52, 0.18, 0.62, "plastic.sage", { kind: "gear", form: "mats" }], ["balance", "Балансборд", 0.75, 0.3, 0.13, "solid.birch", { kind: "gear", form: "balance" }],
    ["skateboard", "Скейтборд", 0.8, 0.2, 0.12, "solid.birch", { kind: "boards", form: "skate" }], ["skis", "Лыжи с палками", 0.4, 0.25, 1.75, "enamelgloss.navy", { kind: "boards", form: "ski" }, {
      free: false }], ["snowboard", "Сноуборд", 0.29, 0.14, 1.56, "enamelgloss.graphite", { kind: "boards", form: "snow" }, { free: false }],
    ["surfboard", "Доска для сёрфинга", 0.52, 0.18, 2, "enamelgloss.ivory", { kind: "boards", form: "surf" }, { free: false }], ["supboard", "Сапборд", 0.8, 0.22, 2.4, "enamelgloss.sky", { kind: "boards",
      form: "sup" }, { free: false }], ["rackets", "Теннисные ракетки с мячом", 0.56, 0.12, 0.69, "enamelgloss.terracotta", { kind: "boards", form: "racket" }],
  ] },
  { ...shop, sub: "Рабочее место", items: [
    ["workbench", "Верстак с тисками", 1.5, 0.65, 0.88, "coated.graphite", { kind: "bench" }, { free: false }], ["workbench_lamp", "Верстак с лампой", 1.8, 0.7, 0.9, "coated.navy", { kind: "bench", lamp: true,
      drawers: 4 }, { free: false, light: true }],
    ["toolboard", "Панель с инструментами", 1.5, 0.1, 0.9, "coated.graphite", { kind: "board" }, { z: 1.1, free: false }], ["toolboard_small", "Панель с инструментами малая", 0.8, 0.1, 0.5, "solidboard.maple", {
      kind: "board" }, { z: 1.2, free: false }],
    ["toolchest", "Тележка с ящиками", 0.7, 0.46, 0.95, "enamelgloss.burgundy", { kind: "chest" }], ["toolchest_low", "Тумба инструментальная", 0.6, 0.45, 0.65, "coated.graphite", { kind: "chest", drawers: 4 }],
  ] },
  { ...shop, sub: "Электроинструмент", z: 0.88, items: [
    ["drill_pro", "Шуруповёрт", 0.22, 0.08, 0.22, "plastic.navy", { kind: "power" }], ["anglegrinder", "Болгарка", 0.32, 0.14, 0.13, "plastic.sage", { kind: "power", form: "grinder" }],
      ["jigsaw", "Электролобзик", 0.26, 0.09, 0.21, "plastic.navy", { kind: "power", form: "jigsaw" }],
    ["perforator", "Перфоратор", 0.4, 0.1, 0.24, "plastic.terracotta", { kind: "power", form: "rotary" }], ["sander", "Шлифмашина", 0.26, 0.15, 0.16, "plastic.mustard", { kind: "power", form: "sander" }],
  ] },
  { ...shop, sub: "Ручной инструмент", z: 0.88, items: [
    ["hammer", "Молоток", 0.32, 0.03, 0.12, "metal.steel", { kind: "hand" }], ["screwdriver", "Отвёртка", 0.22, 0.03, 0.035, "metal.steel", { kind: "hand", form: "driver" }], ["pliers", "Плоскогубцы", 0.2, 0.02,
      0.06, "metal.steel", { kind: "hand", form: "pliers" }], ["wrench", "Ключ гаечный", 0.22, 0.01, 0.04, "metal.steel", { kind: "hand", form: "wrench" }],
    ["saw", "Ножовка", 0.5, 0.025, 0.12, "metal.steel", { kind: "hand", form: "saw" }], ["level", "Уровень", 0.6, 0.05, 0.03, "metal.steel", { kind: "hand", form: "level" }], ["tapemeasure", "Рулетка", 0.08,
      0.035, 0.07, "metal.steel", { kind: "hand", form: "tape" }], ["cutter", "Нож строительный", 0.17, 0.015, 0.03, "metal.steel", { kind: "hand", form: "knife" }],
  ] },
  { ...shop, sub: "Стремянки и ремонт", items: [
    ["stepladder", "Стремянка алюминиевая", 0.48, 0.85, 1.4, "metal.steel", { kind: "ladder" }], ["stepladder_low", "Стремянка на две ступени", 0.44, 0.5, 0.55, "coated.black", { kind: "ladder", steps: 2, rail: true }],
      ["ladder_lean", "Лестница приставная", 0.42, 0.08, 2.2, "metal.steel", { kind: "ladder", form: "lean" }],
    ["paint_set", "Валик с ванночкой и кисти", 0.36, 0.4, 0.14, "plastic.terracotta", { kind: "paint" }], ["paint_cans", "Банки краски", 0.62, 0.22, 0.24, "enamelgloss.sage", { kind: "paint", form: "cans" }],
      ["mortar", "Мешки со смесью", 0.6, 0.4, 0.36, "paperplain.white", { kind: "paint", form: "sack", n: 3 }],
    ["vac_shop", "Пылесос строительный", 0.4, 0.4, 0.55, "plastic.mustard", { kind: "machine" }], ["compressor", "Компрессор", 0.72, 0.34, 0.62, "enamelgloss.burgundy", { kind: "machine", form: "compressor" }],
      ["welder", "Сварочный аппарат", 0.18, 0.36, 0.28, "enamelgloss.mustard", { kind: "machine", form: "welder" }],
  ] },
  { ...tech, sub: "Гаджеты", items: [
    ["phone", "Телефон", 0.075, 0.155, 0.008, "metal.gunmetal", { kind: "phone" }], ["phone_dock", "Телефон на зарядке", 0.09, 0.12, 0.19, "metal.steel", { kind: "phone", dock: true }],
      ["tablet_flat", "Планшет", 0.25, 0.18, 0.007, "metal.steel", { kind: "tablet" }], ["tablet_keys", "Планшет с клавиатурой", 0.26, 0.26, 0.2, "metal.steel", { kind: "tablet", keys: true }],
    ["remote", "Пульт с цифрами", 0.05, 0.2, 0.022, "plastic.black", { kind: "remote" }, { z: 0.45 }], ["remote_slim", "Пульт тонкий", 0.036, 0.14, 0.012, "metal.steel", { kind: "remote", form: "slim" }, {
      z: 0.45 }], ["headphones", "Наушники на подставке", 0.19, 0.12, 0.24, "plastic.black", { kind: "headphones", stand: true }],
    ["gamepad", "Геймпад", 0.16, 0.11, 0.055, "plastic.white", { kind: "gamepad" }, { z: 0.45, mats: { accent: "plastic.black" } }], ["gamepad_black", "Геймпад чёрный", 0.16, 0.11, 0.055, "plastic.black", {
      kind: "gamepad" }, { z: 0.45, mats: { accent: "plastic.grey" } }],
  ] },
  { ...tech, sub: "Компьютерные мелочи", room: "Кабинет", items: [
    ["keyboard", "Клавиатура полная", 0.44, 0.135, 0.03, "metal.steel", { kind: "keyboard", form: "full" }], ["keyboard_mech", "Клавиатура механическая", 0.31, 0.115, 0.036, "plastic.black", { kind: "keyboard",
      form: "mech", glow: true }], ["keyboard_low", "Клавиатура тонкая", 0.29, 0.115, 0.016, "metal.steel", { kind: "keyboard", form: "low" }],
    ["mouse", "Мышь", 0.062, 0.115, 0.038, "plastic.white", { kind: "mouse" }], ["mouse_pad", "Мышь с ковриком", 0.068, 0.12, 0.04, "plastic.black", { kind: "mouse", pad: true }], ["printer", "Принтер", 0.44,
      0.34, 0.2, "plastic.white", { kind: "box", form: "printer" }, { mats: { accent: "plastic.black" } }],
    ["router4", "Роутер с антеннами", 0.26, 0.17, 0.2, "plastic.black", { kind: "box", form: "router" }], ["router_mesh", "Меш-система", 0.36, 0.11, 0.12, "plastic.white", { kind: "box", form: "mesh" }],
  ] },
  { ...tech, sub: "Звук и проекторы", items: [
    ["speaker_tube", "Колонка портативная", 0.22, 0.09, 0.09, "linen.blue", { kind: "speaker", form: "tube" }], ["speaker_fabric", "Колонка в ткани", 0.12, 0.12, 0.14, "linen.grey", { kind: "speaker" }],
      ["speaker_show", "Колонка с экраном", 0.2, 0.12, 0.14, "plastic.white", { kind: "speaker", form: "show" }, { room: "Кухня", mats: { accent: "linen.grey" } }],
    ["speakers_shelf", "Полочные колонки", 1.2, 0.24, 0.32, "solid.walnut", { kind: "speaker", form: "shelf" }], ["projector_mini", "Проектор домашний", 0.3, 0.24, 0.12, "plastic.white", { kind: "box",
      form: "projector" }],
  ] },
  { ...tech, sub: "Провода и удлинители", z: 0, items: [
    ["strip5", "Сетевой фильтр на пять розеток", 0.36, 0.055, 0.04, "plastic.white", { kind: "strip" }], ["strip_usb", "Сетевой фильтр с USB", 0.34, 0.06, 0.04, "plastic.black", { kind: "strip", n: 4,
      usb: true }], ["reel", "Удлинитель на катушке", 0.3, 0.26, 0.34, "coated.black", { kind: "wires", form: "reel" }],
    ["cable_bundle", "Провода", 0.8, 0.12, 0.05, "plastic.black", { kind: "wires", form: "bundle" }], ["cable_coil", "Бухта кабеля", 0.32, 0.32, 0.05, "plastic.white", { kind: "wires", form: "coil" }],
  ] },
  { ...tech, sub: "Красота и уход", room: "С/У", z: 0.86, items: [
    ["dryer_hair", "Фен", 0.24, 0.09, 0.24, "plastic.black", { kind: "beauty" }], ["styler", "Выпрямитель", 0.28, 0.04, 0.05, "plastic.black", { kind: "beauty", form: "styler" }],
      ["toothbrush_el", "Электрическая зубная щётка", 0.06, 0.07, 0.24, "plastic.white", { kind: "beauty", form: "brush" }],
  ] },
  { ...soft, items: [
    ["plush_bear", "Медведь", 0.32, 0.36, 0.5, "boucle.camel", { kind: "bear" }], ["plush_bunny", "Заяц", 0.26, 0.3, 0.42, "boucle.white", { kind: "bunny" }], ["plush_cat", "Кот", 0.3, 0.3, 0.4, "boucle.grey", {
      kind: "cat" }], ["plush_dog", "Пёс", 0.28, 0.32, 0.42, "boucle.beige", { kind: "dog" }],
    ["plush_fox", "Лиса", 0.3, 0.32, 0.42, "boucle.terracotta", { kind: "fox" }], ["plush_panda", "Панда", 0.3, 0.32, 0.44, "boucle.white", { kind: "panda" }], ["plush_elephant", "Слон плюшевый", 0.4, 0.34,
      0.42, "boucle.grey", { kind: "elephant" }], ["plush_unicorn", "Единорог", 0.3, 0.32, 0.46, "boucle.white", { kind: "unicorn" }],
    ["plush_octopus", "Осьминог", 0.4, 0.4, 0.34, "velvet.rose", { kind: "octopus" }], ["plush_shark", "Акула", 0.42, 0.9, 0.42, "velvet.blue", { kind: "shark" }], ["plush_dino", "Динозавр", 0.28, 0.6,
      0.5, "velvet.sage", { kind: "dino" }], ["plush_duck", "Утка", 0.3, 0.38, 0.4, "boucle.mustard", { kind: "duck" }],
    ["plush_giant", "Медведь огромный", 0.95, 1, 1.4, "boucle.beige", { kind: "bear" }],
  ] },
  { ...paws, sub: "Лежанки и домики", items: [
    ["pet_bed", "Лежанка", 0.7, 0.55, 0.22, "boucle.grey", { kind: "bed" }], ["pet_sofa", "Диван для питомца", 0.9, 0.6, 0.35, "velvet.sage", { kind: "bed", form: "sofa" }], ["pet_mat", "Матрас для собаки", 1,
      0.7, 0.1, "linen.grey", { kind: "bed", form: "mat" }], ["pet_house", "Домик", 0.48, 0.48, 0.52, "boucle.beige", { kind: "bed", form: "house" }],
    ["pet_hammock", "Гамак на радиатор", 0.46, 0.35, 0.34, "boucle.white", { kind: "bed", form: "hang" }, { z: 0.4, free: false }], ["pet_crate", "Клетка складная", 0.76, 0.5, 0.55, "coated.black", {
      kind: "carrier", form: "crate" }], ["pet_carrier", "Переноска", 0.5, 0.33, 0.32, "plastic.lightgrey", { kind: "carrier" }, PLASTIC], ["pet_bag", "Сумка-переноска", 0.45, 0.26, 0.38, "linen.graphite", {
        kind: "carrier", form: "bag" }],
  ] },
  { ...paws, sub: "Когтеточки", items: [
    ["scratch_post", "Когтеточка-столбик", 0.36, 0.36, 0.6, "boucle.beige", { kind: "tree", levels: 1 }], ["pet_tree", "Когтеточка-домик", 0.6, 0.5, 1.4, "boucle.beige", { kind: "tree", levels: 3 }],
      ["pet_tree_big", "Игровой комплекс с гамаком", 0.75, 0.6, 1.8, "boucle.grey", { kind: "tree", levels: 4, hammock: true, ramp: true }],
    ["pet_tree_ceiling", "Когтеточка под потолок", 0.6, 0.6, 2.4, "boucle.white", { kind: "tree", levels: 6 }], ["scratch_board", "Когтеточка-волна из картона", 0.6, 0.26, 0.2, "solidboard.maple", { kind: "scratch" }],
  ] },
  { ...paws, sub: "Туалет, еда, игры", ...PLASTIC, items: [
    ["pet_litter", "Лоток закрытый", 0.42, 0.55, 0.42, "plastic.white", { kind: "litter" }, { room: "С/У" }], ["pet_litter_open", "Лоток открытый", 0.4, 0.52, 0.16, "plastic.grey", { kind: "litter",
      form: "open" }, { room: "С/У" }], ["pet_litter_auto", "Туалет автоматический", 0.6, 0.62, 0.66, "plastic.white", { kind: "litter", form: "auto" }, { room: "С/У", mats: { accent: "plastic.grey" } }],
    ["pet_bowls", "Миски на подставке", 0.42, 0.22, 0.16, "solid.oak", { kind: "bowls" }, { room: "Кухня", tint: "legs" }], ["pet_feeder", "Кормушка автоматическая", 0.24, 0.36, 0.38, "plastic.white", {
      kind: "feeder" }, { room: "Кухня" }], ["pet_fountain", "Поилка-фонтан", 0.2, 0.2, 0.17, "plastic.white", { kind: "feeder", form: "fountain" }, { room: "Кухня" }],
    ["pet_food", "Мешок корма", 0.4, 0.16, 0.65, "paperplain.mint", { kind: "toys", form: "food" }, { room: "Кухня" }], ["pet_toys", "Ящик с игрушками", 0.4, 0.3, 0.24, "solid.oak", { kind: "toys" }, {
      tint: "legs" }], ["pet_wheel", "Беговое колесо", 0.95, 0.36, 1, "solid.birch", { kind: "toys", form: "wheel" }],
  ] },
  { ...paws, sub: "Аквариумы", gen: "aquarium", free: false, ...PLASTIC, items: [
    ["aquarium", "Аквариум с тумбой", 1, 0.42, 1.25, "enamelmatt.white", {}], ["aquarium_oak", "Аквариум с тумбой дуб", 1.2, 0.45, 1.3, "solidboard.oak", { deco: "castle" }],
      ["aquarium_reef", "Морской аквариум", 1.5, 0.55, 1.4, "enamelmatt.graphite", { deco: "reef", lid: "none" }],
    ["aquarium_desk", "Аквариум настольный", 0.6, 0.3, 0.38, "enamelmatt.white", { lid: "none" }, { z: 0.75, free: true }], ["aquarium_bowl", "Круглый аквариум", 0.3, 0.3, 0.27, "enamelmatt.white", {
      form: "bowl" }, { z: 0.75, free: true }],
  ] },
]);
