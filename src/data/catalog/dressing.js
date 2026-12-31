/** Свет, шторы, кровати, вешалки и радиаторы: варианты исполнения, собранные из настроек моделей. */
const SHEET = { sheet: "sheet.white" };
const lamp = { group: "Освещение", light: true };
const brass = { metal: "metal.brass", shade: "linen.ecru" };
const black = { metal: "coated.black", shade: "linen.ecru" };
const rod = { group: "Текстиль", sub: "Шторы", room: "Гостиная", shape: "curtain", icon: "curtain", gen: "curtain", z: 0.02 };
const heat = { group: "Климат", sub: "Отопление", room: "Гостиная", shape: "radiator", icon: "radiator", gen: "radiator", z: 0.1, mats: { metal: "enamelmatt.white" } };
const coat = { group: "Прихожая", sub: "Вешалки", room: "Прихожая", shape: "hanger", icon: "hanger", gen: "coatrack" };
export const DRESSING = Object.freeze([
  { ...lamp, sub: "Настольные", room: "Спальня", shape: "lamp", icon: "lamp", gen: "tablelamp", free: true, z: 0.5, mats: brass, items: [
    ["table_gourd", "Лампа-тыква с плиссе", 0.34, 0.34, 0.54, "porcelain.white", { kind: "gourd", skin: "pleated", shape: "coolie" }], ["table_turned", "Лампа точёная из дуба", 0.3, 0.3, 0.52, "solid.oak", {
      kind: "turned", shape: "empire" }],
    ["table_column", "Лампа-колонна мраморная", 0.26, 0.26, 0.5, "marbleslab.carrara", { kind: "column", shape: "drum" }], ["table_bottle", "Лампа со стеклянной вазой", 0.32, 0.32, 0.56, "metal.brass", {
      kind: "bottle", skin: "ribbed" }],
    ["table_tripod", "Лампа на треноге", 0.28, 0.28, 0.46, "solid.walnut", { kind: "tripod", shape: "drum" }], ["table_banker", "Лампа банкирская", 0.27, 0.19, 0.36, "enamelgloss.emerald", { kind: "banker" }, {
      room: "Кабинет", z: 0.75 }],
    ["table_cage", "Лампа лофт в клетке", 0.16, 0.16, 0.3, "coated.black", { kind: "cage", bulb: "edison" }, { mats: black }], ["table_portable", "Лампа переносная", 0.12, 0.12, 0.34, "coated.sand", {
      kind: "portable" }],
    ["table_scallop", "Лампа с фестонами", 0.3, 0.3, 0.48, "porcelainmatt.sage", { kind: "ceramic", skin: "scallop", shape: "empire" }],
    ["table_square", "Лампа с квадратным абажуром", 0.3, 0.3, 0.5, "porcelainmatt.graphite", { kind: "column", skin: "square" }], ["table_candle", "Лампа-подсвечник", 0.2, 0.2, 0.44, "metal.agedbrass", {
      kind: "turned", bulb: "candle", skin: "pleated", shape: "cone" }],
  ] },
  { ...lamp, sub: "Бра", room: "Спальня", shape: "sconce", icon: "lamp", gen: "sconce", z: 1.5, mats: brass, items: [
    ["sconce_pleat", "Бра с плиссе", 0.18, 0.2, 0.28, "linen.ecru", { skin: "pleated", cord: true }], ["sconce_reading", "Бра гибкое для чтения", 0.1, 0.3, 0.3, "coated.black", { kind: "reading" }, { z: 1.1,
      mats: black }],
    ["sconce_candles", "Бра с двумя свечами", 0.3, 0.16, 0.3, "metal.agedbrass", { kind: "candles", bulb: "candle" }], ["sconce_disc", "Бра-диск", 0.24, 0.07, 0.24, "coated.white", { kind: "disc" }],
    ["sconce_scallop", "Бра с фестонами", 0.2, 0.2, 0.28, "linen.rose", { skin: "scallop" }], ["sconce_updown_brass", "Бра вверх и вниз, латунь", 0.09, 0.11, 0.24, "metal.brass", { kind: "updown" }],
  ] },
  { ...lamp, sub: "Торшеры", room: "Гостиная", shape: "lamp", icon: "lamp", gen: "floorlamp", free: true, mats: { ...black, legs: "solid.oak" }, items: [
        ["floor_shelf", "Торшер с полками", 0.34, 0.34, 1.6, "solid.walnut", { kind: "shelf" }, { mats: { legs: "solid.walnut" } }], ["floor_pleated", "Торшер с плиссе", 0.45, 0.45, 1.6, "linen.beige", {
          skin: "pleated", shape: "coolie" }, { mats: { metal: "metal.brass" } }],
  ] },
  { ...lamp, sub: "Подвесы", room: "Столовая", shape: "pendant", icon: "pendant", gen: "pendant", free: true, z: 1.7, mats: { metal: "metal.brass" }, items: [
    ["pend_edison", "Подвес с лампой Эдисона", 0.24, 0.24, 0.85, "coated.black", { kind: "cone", bulb: "edison" }, { mats: { metal: "coated.black" } }], ["pend_dome_big", "Подвес-купол большой", 0.65, 0.65,
      0.85, "enamelgloss.emerald", { kind: "dome" }],
    ["pend_globes3", "Подвес-гроздь из трёх шаров", 0.55, 0.55, 0.95, "metal.brass", { kind: "cluster", n: 3 }], ["pend_line_long", "Линейный подвес 1,8 м", 1.8, 0.07, 0.9, "metal.brass", { kind: "bar", lm: 3600 }],
  ] },
  { ...rod, mats: { metal: "metal.brass" }, items: [
    ["curtain_eyelets", "Шторы на люверсах", 2.4, 0.18, 2.45, "linen.beige", { kind: "both", head: "eyelets", end: "cap" }], ["curtain_tabs", "Шторы на петлях", 2.2, 0.17, 2.45, "linen.terracotta", {
      kind: "portiere", head: "tabs", end: "cone" }],
    ["curtain_wave", "Шторы «волна» в потолок", 2.8, 0.18, 2.5, "linen.ecru", { kind: "both", rail: "ceiling", head: "wave" }, { z: 0 }], ["curtain_hidden", "Шторы из скрытой ниши", 3, 0.2, 2.5, "linen.oat", {
      kind: "both", rail: "hidden", head: "wave" }, { z: 0 }],
    ["curtain_pinch", "Шторы «бантик» с подхватами", 2.4, 0.2, 2.45, "velvet.burgundy", { kind: "both", head: "pleats", tie: "rope", end: "leaf" }], ["curtain_band", "Шторы с лентами-подхватами", 2.2, 0.18,
      2.45, "linen.rose", { kind: "both", tie: "band", head: "clips" }],
    ["curtain_pelmet", "Шторы с ламбрекеном", 2.6, 0.24, 2.5, "velvet.emerald", { kind: "both", pelmet: "wave", tie: "hook" }], ["curtain_arch", "Шторы с ламбрекеном-аркой", 2.6, 0.24, 2.5, "linen.grey", {
      kind: "both", pelmet: "arch" }],
    ["curtain_single", "Штора на одну сторону", 1.8, 0.17, 2.45, "linen.sage", { kind: "both", sides: "left", tie: "band" }], ["curtain_pool", "Шторы с напуском на пол", 2.4, 0.2, 2.5, "velvet.beige", {
      kind: "portiere", length: "pool", head: "pleats" }],
    ["curtain_sill", "Шторы до подоконника", 1.6, 0.15, 1.5, "linen.white", { kind: "both", length: "sill" }, { room: "Кухня", z: 0.85 }], ["curtain_threads", "Нитяные шторы", 1.6, 0.1, 2.45, "linen.white", {
      kind: "threads" }],
    ["blind_austrian", "Австрийская штора", 1.4, 0.12, 1.4, "linen.ecru", { kind: "austrian" }, { z: 0.95 }], ["blind_zebra", "Рулонная «день-ночь» в кассете", 1.2, 0.07, 1.5, "linen.grey", { kind: "roller",
      zebra: true, cassette: true, guides: true }, { z: 0.9 }],
        ["blind_japan", "Японские панели", 2.4, 0.12, 2.45, "linen.beige", { kind: "panels" }],
  ] },
  { group: "Спальня", sub: "Кровати двуспальные", room: "Спальня", shape: "bed", icon: "bed", gen: "bed", mats: SHEET, items: [
    ["bed_hotel", "Кровать как в отеле", 1.8, 2.05, 1.25, "velvet.beige", { head: "tufted", set: "five", pillowStyle: "hotel", cover: "turn", plaid: "foot" }],     ["bed_boho", "Кровать с ротангом и бахромой",
      1.6, 2.05, 1.05, "solid.oak", { head: "cane", set: "trio", pillowStyle: "boho", cover: "open", plaid: "corner" }], ["bed_lumbar", "Кровать с длинной подушкой", 1.6, 2.05, 1.1, "boucle.ecru", {
        head: "channels", set: "lumbar", cover: "turn", plaid: "none" }],
    ["bed_iron", "Кровать кованая", 1.6, 2.05, 1.15, "coated.black", { head: "metal", set: "bolster", cover: "made" }], ["bed_minimal", "Кровать-платформа без изголовья", 1.6, 2, 0.45, "solid.ash", { head: "none",
      set: "none", cover: "open", plaid: "none", woodRail: true }],
  ] },
  { ...coat, mats: { metal: "metal.brass", legs: "solid.oak" }, items: [
    ["hanger_ball", "Вешалка с крючками-шариками", 0.8, 0.09, 0.12, "solid.walnut", { kind: "wall", hook: "ball", n: 5 }, { z: 1.6 }], ["hanger_double", "Вешалка с двойными крючками", 1, 0.1, 0.12, "solid.oak",
      { kind: "wall", hook: "double", n: 6 }, { z: 1.6 }],
    ["hanger_flat", "Вешалка с плоскими крючками", 0.7, 0.08, 0.1, "coated.black", { kind: "wall", hook: "flat", n: 5 }, { z: 1.6, mats: { metal: "coated.black" } }],
      ["hanger_peg", "Вешалка с деревянными колышками", 0.9, 0.1, 0.1, "solid.ash", { kind: "wall", hook: "peg", n: 6 }, { z: 1.6 }],
    ["hanger_fold", "Вешалка с откидными крючками", 0.8, 0.08, 0.09, "solid.oak", { kind: "wall", hook: "fold", n: 6 }, { z: 1.6 }], ["hanger_shelf", "Вешалка с полкой и штангой", 1, 0.28, 0.24, "solid.oak", {
      kind: "wall", hook: "double", shelf: true, bar: true }, { z: 1.7 }],
    ["hanger_coats", "Вешалка с одеждой", 1, 0.3, 0.12, "solid.walnut", { kind: "wall", hook: "ball", clothes: true, n: 5 }, { z: 1.65 }],
    ["hanger_rail2", "Рейл двойной на колёсах", 1.2, 0.5, 1.65, "solid.oak", { kind: "rail", double: true, wheels: true, clothes: true }, { mats: { metal: "coated.black" } }],
  ] },
  { ...heat, items: [
    ["radiator_side", "Радиатор с боковой подводкой и термоголовкой", 0.8, 0.09, 0.58, "enamelmatt.white", { kind: "sections", feed: "side", head: "thermo" }],
      ["radiator_bottom", "Радиатор с нижней подводкой из пола", 1, 0.1, 0.5, "enamelmatt.white", { kind: "panel", flat: true, feed: "floor", head: "thermo" }],
    ["radiator_bypass", "Радиатор на стояке с перемычкой", 0.8, 0.09, 0.58, "enamelmatt.white", { kind: "sections", feed: "riser", head: "ball" }], ["radiator_iron", "Чугунный радиатор на ножках", 0.9, 0.18,
      0.62, "metal.agedbrass", { kind: "iron", feed: "floor", head: "retro" }, { z: 0 }],
    ["radiator_smart", "Радиатор с умной термоголовкой", 1, 0.1, 0.5, "enamelmatt.white", { kind: "panel", feed: "side", head: "smart" }], ["radiator_screen", "Радиатор за экраном", 1.1, 0.2,
      0.75, "enamelmatt.white", { kind: "sections", cover: "slats" }, { z: 0 }],
    ["radiator_convector", "Конвектор электрический", 0.8, 0.08, 0.4, "enamelmatt.white", { kind: "electric" }, { z: 0.12 }],
  ] },
]);
