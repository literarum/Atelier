/** Декор: вазы, свечи, фигурки, шкатулки, часы, панно и безделушки. */
const base = { group: "Декор", room: "Гостиная", shape: "box", icon: "heart", gen: "ornament", free: true, z: 0.75, mats: { metal: "metal.agedbrass", legs: "solid.walnut", accent: "enamelmatt.terracotta" } };
const wall = { z: 1.4, free: false };
export const ORNAMENTS = Object.freeze([
  { ...base, sub: "Вазы", items: [
    ["vase_classic", "Ваза классическая", 0.18, 0.18, 0.32, "porcelain.white", { kind: "vase", form: "classic" }], ["vase_bottle", "Ваза-бутыль", 0.16, 0.16, 0.38, "porcelainmatt.graphite", { kind: "vase",
      form: "bottle" }], ["vase_amphora", "Амфора с ручками", 0.24, 0.24, 0.42, "porcelainmatt.greige", { kind: "vase", form: "amphora", handles: true }],
    ["vase_ribbed", "Ваза ребристая", 0.2, 0.2, 0.3, "porcelainmatt.white", { kind: "vase", form: "ball", relief: "ribs" }], ["vase_bubble", "Ваза из сфер", 0.17, 0.17, 0.36, "enamelgloss.sage", { kind: "vase",
      form: "bubble" }], ["vase_cone", "Ваза-конус", 0.18, 0.18, 0.34, "glass.clear", { kind: "vase", form: "cone" }],
    ["vase_rings", "Ваза с кольцами", 0.2, 0.2, 0.34, "enamelmatt.terracotta", { kind: "vase", form: "tulip", relief: "rings" }], ["vase_flat", "Ваза плоская", 0.28, 0.09, 0.28, "porcelainmatt.white", {
      kind: "vase", form: "ball" }],
    ["vase_pampas", "Ваза с пампасной травой", 0.22, 0.22, 0.95, "porcelainmatt.greige", { kind: "vase", form: "bottle", bouquet: "pampas" }], ["vase_eucalyptus", "Ваза с эвкалиптом", 0.18, 0.18,
      0.6, "glass.clear", { kind: "vase", form: "cylinder", bouquet: "eucalyptus" }],
    ["vase_tulips", "Ваза с тюльпанами", 0.18, 0.18, 0.5, "porcelain.white", { kind: "vase", form: "tulip", bouquet: "tulips" }], ["vase_cotton", "Ваза с хлопком", 0.17, 0.17, 0.7, "enamelmatt.graphite", {
      kind: "vase", form: "bottle", bouquet: "cotton" }],
    ["vase_daisies", "Ваза с ромашками", 0.17, 0.17, 0.42, "porcelainmatt.white", { kind: "vase", form: "ball", relief: "ribs", bouquet: "daisies" }], ["vase_floor_big", "Ваза напольная высокая", 0.32, 0.32,
      1.3, "porcelainmatt.graphite", { kind: "vase", form: "amphora", bouquet: "pampas" }, { z: 0 }],
  ] },
  { ...base, sub: "Свечи и подсвечники", mats: { metal: "metal.agedbrass", accent: "enamelmatt.ivory" }, items: [
    ["candle_set", "Свечи на подносе", 0.26, 0.2, 0.2, "solid.walnut", { kind: "candle" }], ["candle_twist", "Свечи витые", 0.24, 0.2, 0.24, "marbleslab.calacatta", { kind: "candle", form: "twist" }],
      ["candle_jar", "Свеча в стакане", 0.09, 0.09, 0.1, "glass.clear", { kind: "candle", form: "jar" }],
    ["candle_stick", "Подсвечник", 0.1, 0.1, 0.4, "metal.agedbrass", { kind: "candle", form: "stick" }], ["candle_sticks", "Три подсвечника", 0.32, 0.11, 0.46, "coated.black", { kind: "candle", form: "stick",
      n: 3 }], ["candelabra", "Канделябр", 0.4, 0.14, 0.42, "metal.agedbrass", { kind: "candle", form: "menorah" }],
  ] },
  { ...base, sub: "Фигурки и скульптуры", items: [
    ["fig_elephant", "Слон, статуэтка", 0.2, 0.24, 0.2, "enamelgloss.ivory", { kind: "figure", form: "elephant" }], ["fig_cat", "Кошка", 0.13, 0.14, 0.26, "enamelgloss.black", { kind: "figure", form: "cat" }],
      ["fig_bird", "Птица", 0.18, 0.09, 0.15, "solid.oak", { kind: "figure", form: "bird" }],
    ["fig_deer", "Олень полигональный", 0.2, 0.26, 0.34, "metal.agedbrass", { kind: "figure", form: "deer" }], ["fig_head", "Бюст", 0.2, 0.2, 0.36, "paintmatt.white", { kind: "figure", form: "head" }],
      ["fig_knot", "Узел", 0.24, 0.12, 0.24, "porcelainmatt.white", { kind: "figure", form: "knot" }],
    ["fig_chain", "Цепь деревянная", 0.42, 0.12, 0.1, "solid.oak", { kind: "figure", form: "chain" }], ["fig_arches", "Радуга из арок", 0.22, 0.05, 0.17, "enamelmatt.terracotta", { kind: "figure",
      form: "arches" }, { mats: { accent: "enamelmatt.sage", legs: "enamelmatt.mustard" } }],
  ] },
  { ...base, sub: "Шкатулки и часы", mats: { metal: "metal.agedbrass", legs: "solid.walnut", accent: "velvet.burgundy" }, items: [
    ["casket", "Шкатулка", 0.24, 0.17, 0.11, "solid.walnut", { kind: "casket" }, { room: "Спальня" }], ["casket_round", "Шкатулка круглая", 0.15, 0.15, 0.1, "porcelain.white", { kind: "casket", form: "round" },
      { room: "Спальня" }], ["casket_chest", "Сундучок", 0.26, 0.17, 0.18, "solid.oak", { kind: "casket", form: "chest" }],
    ["clock_alarm", "Будильник", 0.13, 0.07, 0.17, "enamelgloss.sage", { kind: "clock", form: "alarm" }, { room: "Спальня" }], ["clock_sun", "Часы-солнце", 0.6, 0.05, 0.6, "metal.agedbrass", { kind: "clock",
      form: "sun" }, { z: 1.4, free: false }], ["clock_pendulum", "Часы с маятником", 0.24, 0.12, 0.62, "solid.walnut", { kind: "clock", form: "pendulum" }, wall],
    ["clock_flip", "Часы перекидные", 0.22, 0.09, 0.1, "enamelmatt.mustard", { kind: "clock", form: "flip" }], ["hourglass", "Песочные часы", 0.1, 0.1, 0.19, "solid.oak", { kind: "clock", form: "hourglass" }],
  ] },
  { ...base, sub: "Панно на стену", items: [
    ["macrame", "Макраме", 0.7, 0.04, 0.9, "linen.ecru", { kind: "wallart" }, wall], ["wall_plates", "Тарелки на стене", 0.9, 0.03, 0.6, "porcelain.white", { kind: "wallart", form: "plates" }, wall],
      ["dreamcatcher", "Ловец снов", 0.32, 0.03, 0.75, "linen.ecru", { kind: "wallart", form: "dream" }, { ...wall, room: "Спальня" }],
    ["wall_mask", "Маска", 0.2, 0.1, 0.42, "solid.walnut", { kind: "wallart", form: "mask" }, wall], ["wall_relief", "Гипсовый рельеф", 0.8, 0.05, 0.8, "paintmatt.ivory", { kind: "wallart", form: "relief" }, wall],
  ] },
  { ...base, sub: "Безделушки", items: [
    ["diffuser", "Диффузор с палочками", 0.08, 0.08, 0.26, "glass.clear", { kind: "curio" }], ["incense", "Благовония", 0.26, 0.05, 0.12, "solid.walnut", { kind: "curio", form: "incense" }],
      ["snowglobe", "Снежный шар", 0.11, 0.11, 0.14, "solid.walnut", { kind: "curio", form: "globe" }],
    ["model_ship", "Модель парусника", 0.44, 0.14, 0.4, "solid.walnut", { kind: "curio", form: "ship" }, { mats: { accent: "linen.ecru", legs: "solid.oak" } }], ["model_plane", "Модель биплана", 0.32, 0.36,
      0.14, "enamelgloss.burgundy", { kind: "curio", form: "plane" }, { mats: { accent: "enamelgloss.ivory" } }],
    ["vinyls", "Пластинки", 0.18, 0.32, 0.32, "enamelmatt.navy", { kind: "curio", form: "vinyl" }],
  ] },
]);
