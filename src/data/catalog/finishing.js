/** Погонаж, лепнина и предметы, которых не хватало разделам: этажерки, манежи, штативы, кашпо, новые статуэтки. */
const W = "paintmatt.white";
const wall = { free: false };
const trim = { group: "Стройка", room: "Гостиная", shape: "box", icon: "wall", gen: "trimwork" };
const ware = { shape: "box", icon: "box", gen: "homeware", free: true, mats: { metal: "coated.black", legs: "solid.oak", accent: "linen.sage" } };
const plinth = { kind: "plinth" };
const cornice = { kind: "cornice" };
const figure = (form) => ({ kind: "figure", form });
export const FINISHING = Object.freeze([
  { ...trim, sub: "Плинтусы и пороги", items: [
    ["trim_modern", "Плинтус прямой", 2, 0.016, 0.08, W, plinth], ["trim_high", "Плинтус высокий", 2, 0.018, 0.15, W, { ...plinth, form: "classic" }], ["trim_euro", "Плинтус со скруглением", 2, 0.02,
      0.06, "veneer.oak", { ...plinth, form: "euro" }],
    ["trim_stepped", "Плинтус ступенчатый", 2, 0.022, 0.12, W, { ...plinth, form: "stepped" }], ["trim_lit", "Плинтус с подсветкой", 2, 0.02, 0.1, "enamelmatt.graphite", { ...plinth, lit: true }, { light: true }],
    ["trim_alu", "Плинтус алюминиевый", 2, 0.012, 0.06, "metal.steel", { ...plinth, channel: true }],
    ["threshold", "Порожек стыковочный", 0.9, 0.04, 0.005, "metal.steel", { kind: "threshold" }, { flat: true, free: true, mats: { metal: "metal.steel" } }], ["threshold_step", "Порожек с перепадом", 0.9, 0.045,
      0.006, "metal.brass", { kind: "threshold", form: "step" }, {
      flat: true, free: true }],
  ] },
  { ...trim, sub: "Карнизы и лепнина", ...wall, items: [
    ["cornice_cove", "Потолочный плинтус", 2, 0.07, 0.07, W, cornice, { z: 2.43 }], ["cornice_classic", "Карниз классический", 2, 0.12, 0.14, W, { ...cornice, form: "classic" }, { z: 2.36 }],
      ["cornice_dentil", "Карниз с сухариками", 2, 0.12, 0.15, W, { ...cornice,
      form: "classic", dentils: true }, { z: 2.35 }], ["cornice_step", "Карниз ступенчатый", 2, 0.1, 0.1, W, { ...cornice, form: "step" }, { z: 2.4 }],
    ["cornice_lit", "Карниз со скрытым светом", 2, 0.09, 0.09, W, { ...cornice, lit: true }, { z: 2.3, light: true }],
    ["rosette", "Розетка потолочная с лепестками", 0.6, 0.6, 0.05, W, { kind: "rosette", form: "petals" }, { z: 2.45, free: true }], ["rosette_big", "Розетка потолочная большая", 0.95, 0.95, 0.07, W, {
      kind: "rosette", form: "petals", n: 18 }, { z: 2.43, free: true }],
    ["rosette_rings", "Розетка гладкая", 0.5, 0.5, 0.035, W, { kind: "rosette", form: "rings" }, { z: 2.465, free: true }], ["corbel", "Кронштейн-консоль", 0.12, 0.2, 0.25, W, { kind: "corbel" }, { z: 1.8 }],
  ] },
  { ...trim, sub: "Молдинги и панели", ...wall, items: [
    ["mould_rail", "Молдинг-рейка", 2, 0.02, 0.05, W, { kind: "molding", form: "rail" }, { z: 0.9 }], ["mould_frame", "Рамка из молдинга", 0.8, 0.02, 1.4, W, { kind: "molding", form: "frame", n: 1 }, { z: 0.6 }],
    ["mould_three", "Три рамки из молдинга", 2.4, 0.02, 1.4, W, { kind: "molding", form: "frame", n: 3 }, { z: 0.6 }], ["mould_double", "Двойная рамка из молдинга", 1, 0.022, 1.6, W, { kind: "molding",
      form: "frame", n: 1, double: true }, { z: 0.5 }],
    ["mould_low", "Нижний ряд рамок", 2.4, 0.02, 0.6, W, { kind: "molding", form: "frame", n: 4 }, { z: 0.15 }],
    ["panel_waves", "Панель 3D «волны»", 1.2, 0.04, 1.2, W, { kind: "relief", form: "waves" }, { z: 0.6 }], ["panel_diamonds", "Панель 3D «ромбы»", 1.2, 0.045, 1.2, W, { kind: "relief", form: "diamonds" }, { z: 0.6 }],
    ["panel_bubbles", "Панель 3D «сферы»", 1.2, 0.05, 1.2, W, { kind: "relief", form: "bubbles", cell: 0.15 }, { z: 0.6 }], ["panel_flutes", "Панель 3D «каннелюры»", 1.2, 0.035, 2.4, "enamelmatt.sage", {
      kind: "relief", form: "flutes", cell: 0.12 }],
  ] },
  { ...ware, group: "Хранение", sub: "Этажерки", room: "Гостиная", shape: "shelf", icon: "shelf", ...wall, items: [
    ["etagere", "Этажерка металлическая", 0.6, 0.32, 1.4, "chipwood.oakrustic", { kind: "etagere", form: "frame", n: 4 }], ["etagere_white", "Этажерка белая узкая", 0.4, 0.3, 1.1, "enamelmatt.white", {
      kind: "etagere", form: "frame", n: 4 }, { mats: { metal: "coated.white" } }],
    ["etagere_ladder", "Этажерка-лестница", 0.6, 0.42, 1.8, "solid.oak", { kind: "etagere", form: "ladder", n: 5 }], ["etagere_round", "Этажерка круглая точёная", 0.45, 0.45, 1.05, "solid.walnut", {
      kind: "etagere", form: "round", n: 3 }, { mats: { legs: "solid.walnut" } }],
    ["etagere_corner", "Этажерка угловая", 0.42, 0.42, 1.5, "solid.oak", { kind: "etagere", form: "corner", n: 5 }], ["etagere_bath", "Этажерка для ванной", 0.38, 0.26, 0.95, "glass.frosted", { kind: "etagere",
      form: "frame", n: 3, filled: false }, { room: "С/У", mats: {
      metal: "metal.chrome" } }],
  ] },
  { ...ware, group: "Детская", sub: "Мебель", room: "Детская", items: [
    ["playpen", "Манеж с сеткой", 1.2, 1.2, 0.7, "linen.lightgrey", { kind: "playpen", form: "mesh" }], ["playpen_wood", "Манеж деревянный", 1.1, 1, 0.75, "solid.beech", { kind: "playpen", form: "bars" }, {
      mats: { legs: "solid.beech" } }],
  ] },
  { ...ware, group: "Спорт и хобби", sub: "Творчество и съёмка", room: "Кабинет", items: [
    ["mannequin", "Манекен портновский", 0.38, 0.26, 1.55, "linen.ecru", { kind: "mannequin" }], ["mannequin_male", "Манекен мужской", 0.44, 0.27, 1.65, "linen.graphite", { kind: "mannequin", form: "male" }, {
      mats: { legs: "solid.walnut" } }],
    ["mic_desk", "Микрофон настольный", 0.13, 0.13, 0.36, "coated.black", { kind: "mic", form: "desk" }, { z: 0.75 }], ["mic_boom", "Микрофон на пантографе", 0.7, 0.08, 0.6, "coated.graphite", { kind: "mic",
      form: "boom" }, { z: 0.75 }],
    ["mic_stand", "Микрофон на стойке", 0.32, 0.32, 1.6, "metal.steel", { kind: "mic", form: "stand", filter: true }],
    ["tripod_camera", "Штатив с камерой", 0.7, 0.7, 1.5, "coated.black", { kind: "tripod", load: "camera" }], ["tripod_phone", "Штатив с телефоном", 0.55, 0.55, 1.4, "coated.black", { kind: "tripod", load: "phone" }],
    ["tripod_ring", "Кольцевая лампа на штативе", 0.6, 0.6, 1.8, "coated.black", { kind: "tripod", load: "ring" }, { light: true }], ["tripod_level", "Лазерный уровень на штативе", 0.6, 0.6,
      1.2, "enamelmatt.terracotta", { kind: "tripod", load: "level" }],
    ["puzzle", "Пазл в сборке", 0.7, 0.5, 0.006, "enamelmatt.ochre", { kind: "puzzle" }, { z: 0.75, mats: { accent: "enamelmatt.terracotta" } }],
  ] },
  { ...ware, group: "Климат", sub: "Охлаждение и воздух", room: "Гостиная", items: [
    ["purifier", "Очиститель воздуха", 0.26, 0.26, 0.56, "plastic.white", { kind: "purifier", form: "tower" }], ["purifier_black", "Очиститель воздуха чёрный", 0.3, 0.3, 0.7, "plastic.black", { kind: "purifier",
      form: "tower" }],
    ["purifier_cube", "Очиститель воздуха куб", 0.3, 0.3, 0.42, "plastic.white", { kind: "purifier", form: "cube" }],
  ] },
  { ...ware, group: "Декор", sub: "Кашпо", room: "Гостиная", icon: "plant", items: [
    ["pot_cone", "Кашпо напольное", 0.34, 0.34, 0.36, "porcelainmatt.white", { kind: "planter", form: "cone" }], ["pot_tall", "Кашпо высокое", 0.32, 0.32, 0.7, "rawconcrete.light", { kind: "planter",
      form: "cone" }], ["pot_legs", "Кашпо на ножках", 0.34, 0.34, 0.5, "porcelainmatt.graphite", {
      kind: "planter", form: "cone", legs: true }], ["pot_bowl", "Кашпо-чаша", 0.42, 0.42, 0.24, "enamelmatt.terracotta", { kind: "planter", form: "bowl" }], ["pot_cube", "Кашпо-короб деревянный", 0.7, 0.3,
        0.35, "solid.larch", { kind: "planter", form: "cube" }],
    ["pot_hanging", "Кашпо в макраме", 0.22, 0.22, 0.95, "porcelainmatt.sage", { kind: "planter", form: "hanging" }, { z: 1.4 }], ["pot_wall", "Кашпо настенное", 0.24, 0.14, 0.2, "porcelainmatt.white", {
      kind: "planter", form: "wall" }, { z: 1.4, free: false }],
  ] },
  { group: "Декор", sub: "Фигурки и скульптуры", room: "Гостиная", shape: "box", icon: "heart", gen: "ornament", free: true, z: 0.75, mats: { metal: "metal.agedbrass", legs: "solid.walnut",
    accent: "enamelmatt.terracotta" }, items: [
    ["fig_owl", "Сова", 0.13, 0.12, 0.2, "porcelainmatt.greige", figure("owl")], ["fig_turtle", "Черепаха", 0.18, 0.2, 0.09, "enamelgloss.sage", figure("turtle"), { mats: { accent: "enamelgloss.olive" } }],
      ["fig_horse", "Лошадь", 0.12, 0.34, 0.32, "solid.walnut", figure("horse"), {
      mats: { legs: "solid.wenge" } }], ["fig_dancer", "Танцовщица", 0.2, 0.2, 0.36, "metal.agedbrass", figure("dancer"), { mats: { accent: "porcelain.powder" } }], ["fig_couple", "Пара", 0.18, 0.09,
        0.32, "porcelainmatt.white", figure("couple"), { mats: { accent: "porcelainmatt.graphite" } }],
    ["fig_stones", "Пирамида из камней", 0.18, 0.18, 0.24, "microcement.grey", figure("stones"), { mats: { accent: "microcement.light", legs: "microcement.dark" } }], ["fig_lighthouse", "Маяк", 0.14, 0.14,
      0.36, "enamelgloss.white", figure("lighthouse"), { mats: {
      accent: "enamelgloss.brickred", legs: "microcement.dark" } }], ["fig_pineapple", "Ананас", 0.12, 0.12, 0.28, "metal.gold", figure("pineapple"), { mats: { accent: "metal.gold" } }], ["fig_drop", "Капля",
        0.2, 0.08, 0.3, "enamelgloss.black", figure("drop")],
    ["bookends", "Держатели для книг", 0.42, 0.13, 0.22, "marblematt.carrara", figure("bookends")],
  ] },
]);
