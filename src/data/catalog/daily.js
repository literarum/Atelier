/** Обиходные вещи, которые есть почти в каждом доме: детские, для уборки, ванной, рабочего стола и прихожей. */
const thing = { shape: "box", gen: "daily", free: true, mats: { metal: "metal.steel", legs: "solid.beech", accent: "plastic.sage", accent2: "linen.white" } };
export const DAILY = Object.freeze([
  { ...thing, group: "Детская", sub: "Уход и кормление", room: "Детская", icon: "heart", items: [
    ["potty", "Горшок детский", 0.28, 0.33, 0.26, "plastic.white", { kind: "potty" }],
    ["potty_lid", "Горшок с крышкой и ручками", 0.34, 0.35, 0.28, "plastic.sage", { kind: "potty", lid: true, handles: true }, { mats: { accent: "plastic.white" } }],
    ["highchair", "Стульчик для кормления", 0.56, 0.66, 1, "plastic.white", { kind: "highchair" }, { mats: { accent: "linen.sage" } }],
    ["highchair_wheels", "Стульчик для кормления на колёсах", 0.56, 0.66, 1.02, "plastic.lightgrey", { kind: "highchair", wheels: true, meal: true }, { room: "Кухня", mats: { legs: "coated.white",
      accent: "leather.beige" } }],
  ] },
  { ...thing, group: "Детская", sub: "Игрушки", room: "Детская", icon: "heart", items: [
    ["doll", "Кукла с косами", 0.18, 0.12, 0.42, "linen.rose", { kind: "doll" }, { mats: { accent: "linen.camel", accent2: "linen.white" } }],
    ["doll_loose", "Кукла с распущенными волосами", 0.18, 0.12, 0.42, "linen.teal", { kind: "doll", hair: "loose" }, { mats: { accent: "leather.brown", accent2: "linen.mustard" } }],
  ] },
  { ...thing, group: "Санузел", sub: "Мелочи для ванной", room: "С/У", icon: "shower", items: [
    ["plunger", "Вантуз", 0.15, 0.15, 0.46, "plastic.terracotta", { kind: "plunger" }],
    ["plunger_bellows", "Вантуз-гармошка на поддоне", 0.17, 0.17, 0.48, "plastic.black", { kind: "plunger", form: "bellows", holder: true }, { mats: { accent: "plastic.white" } }],
    ["razor", "Станок для бритья с помазком", 0.13, 0.09, 0.17, "plastic.black", { kind: "razor" }, { z: 0.86, mats: { metal: "metal.chrome" } }],
    ["razor_safety", "Т-образная бритва с чашей", 0.13, 0.09, 0.17, "solid.walnut", { kind: "razor", form: "safety", bowl: true }, { z: 0.86, mats: { metal: "metal.brass", legs: "solid.walnut" } }],
  ] },
  { ...thing, group: "Уборка и стирка", sub: "Вёдра, швабры, щётки", room: "Прихожая", icon: "box", items: [
    ["besom", "Веник", 0.34, 0.12, 0.85, "plastic.grey", { kind: "besom" }, { mats: { accent: "linen.terracotta" } }],
    ["besom_long", "Метла", 0.36, 0.16, 1.45, "plastic.grey", { kind: "besom", form: "long" }, { room: "Балкон", mats: { legs: "solid.pine" } }],
    ["besom_pan", "Веник с совком", 0.34, 0.12, 0.85, "plastic.terracotta", { kind: "besom", pan: true }, { mats: { accent: "linen.graphite" } }],
  ] },
  { ...thing, group: "Уборка и стирка", sub: "Глажка и сушка", room: "С/У", icon: "washer", items: [
    ["pegs", "Прищепки в корзинке", 0.22, 0.18, 0.2, "solid.beech", { kind: "pegs" }, { mats: { accent: "solid.oak" } }],
    ["pegs_bag", "Прищепки в мешочке", 0.2, 0.16, 0.2, "plastic.white", { kind: "pegs", form: "bag", mixed: true }, { mats: { accent: "linen.beige" } }],
  ] },
  { ...thing, group: "Декор", sub: "Рабочий стол и полки", room: "Кабинет", icon: "image", z: 0.75, items: [
    ["scissors", "Ножницы", 0.08, 0.21, 0.01, "plastic.black", { kind: "scissors" }],
    ["scissors_tailor", "Ножницы портновские", 0.1, 0.27, 0.013, "coated.black", { kind: "scissors", form: "tailor", case: true }, { mats: { legs: "leather.cognac" } }],
    ["glasses", "Очки круглые", 0.142, 0.15, 0.045, "metal.gold", { kind: "glasses", thin: true }],
    ["glasses_square", "Очки в толстой оправе", 0.145, 0.15, 0.045, "enamelgloss.black", { kind: "glasses", form: "square", case: true }, { mats: { accent: "leather.cognac" } }],
    ["sunglasses", "Очки солнечные", 0.146, 0.15, 0.052, "metal.gold", { kind: "glasses", form: "aviator", sun: true, thin: true }],
    ["magnifier", "Лупа", 0.09, 0.2, 0.016, "solid.walnut", { kind: "magnifier" }, { mats: { metal: "metal.brass" } }],
    ["notebook", "Блокнот с ручкой", 0.14, 0.21, 0.018, "leather.graphite", { kind: "notebook" }, { mats: { accent: "coated.terracotta" } }],
    ["notebook_spiral", "Тетрадь на пружине", 0.17, 0.21, 0.014, "enamelmatt.sage", { kind: "notebook", form: "spiral" }, { mats: { accent: "plastic.navy" } }],
  ] },
  { ...thing, group: "Прихожая", sub: "Одежда и сумки", room: "Прихожая", icon: "wardrobe", items: [
    ["coat", "Пальто на плечиках", 0.62, 0.24, 1.25, "loop.camel", { kind: "coat" }, { z: 0.55, free: false, mats: { legs: "solid.walnut", accent: "loop.camel", accent2: "linen.graphite" } }],
    ["coat_scarf", "Пальто с шарфом", 0.62, 0.24, 1.25, "loop.graphite", { kind: "coat", scarf: true }, { z: 0.55, free: false, mats: { legs: "solid.walnut", accent: "loop.graphite", accent2: "linen.burgundy" } }],
    ["downjacket", "Пуховик с капюшоном", 0.64, 0.28, 0.95, "linen.teal", { kind: "coat", form: "down", hood: true }, { z: 0.85, free: false, mats: { legs: "plastic.black", accent: "linen.graphite",
      accent2: "linen.mustard" } }],
    ["hat_knit", "Шапка вязаная", 0.22, 0.22, 0.25, "linen.terracotta", { kind: "hat" }, { z: 1, mats: { accent: "linen.ecru" } }],
    ["hat_fedora", "Шляпа с полями", 0.36, 0.38, 0.13, "linen.camel", { kind: "hat", form: "fedora" }, { z: 1, mats: { accent: "leather.brown" } }],
    ["hat_cap", "Бейсболка", 0.19, 0.28, 0.13, "linen.graphite", { kind: "hat", form: "cap" }, { z: 1, mats: { accent: "linen.graphite", accent2: "leather.camel" } }],
  ] },
  { ...thing, group: "Питомцы", sub: "Прогулки", room: "Прихожая", icon: "paw", items: [
    ["leash", "Поводок и ошейник на крючке", 0.22, 0.12, 0.6, "linen.teal", { kind: "leash" }, { z: 1.05, free: false, mats: { accent: "leather.cognac", metal: "metal.brass" } }],
    ["leash_rope", "Поводок-верёвка с пакетами", 0.22, 0.12, 0.6, "linen.mustard", { kind: "leash", form: "rope", bags: true }, { z: 1.05, free: false, mats: { accent: "leather.brown" } }],
  ] },
  { ...thing, group: "Спорт и хобби", sub: "Музыка", room: "Гостиная", icon: "piano", free: false, items: [
    ["grandpiano", "Рояль кабинетный", 1.5, 1.7, 1, "enamelgloss.black", { kind: "grandpiano" }, { shape: "grandpiano", mats: { metal: "metal.brass", accent: "leather.black" } }],
    ["grandpiano_white", "Рояль белый", 1.5, 1.55, 1, "enamelgloss.white", { kind: "grandpiano", legs: "round" }, { shape: "grandpiano", mats: { metal: "metal.brass", accent: "leather.cream" } }],
  ] },
]);
