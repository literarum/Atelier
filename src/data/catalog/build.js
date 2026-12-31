/** Строительные элементы: из них собирают перепланировку, как из блоков. */
const C = "rawconcrete.light";
const W = "paintmatt.white";
const base = { group: "Стройка", room: "Гостиная", shape: "wardrobe", icon: "wall", gen: "structure", free: true };
export const BUILD = Object.freeze([
  { ...base, sub: "Балки и ригели", z: 2.25, items: [
    ["beam", "Балка бетонная", 3, 0.2, 0.25, C, { kind: "beam" }, { variants: [["Малая", 2, 0.15, 0.2], ["Большая", 5, 0.3, 0.4]] }],
    ["beam_ledge", "Ригель с полками", 4, 0.4, 0.3, C, { kind: "beam", profile: "ledge" }, { z: 2.2 }],
    ["beam_wall", "Балка под отделку", 3, 0.2, 0.3, W, { kind: "beam" }, { z: 2.2 }],
    ["beam_i", "Балка двутавровая", 4, 0.1, 0.2, "coated.graphite", { kind: "beam", profile: "ibeam" }, { z: 2.3 }],
    ["beam_channel", "Швеллер", 3, 0.08, 0.16, "coated.graphite", { kind: "beam", profile: "channel" }, { z: 2.34 }],
    ["beam_wood", "Балка деревянная декоративная", 4, 0.14, 0.16, "solid.oaksmoke", { kind: "beam", profile: "timber" }, { z: 2.34, mats: { metal: "coated.black" } }],
    ["beam_truss", "Ферма металлическая", 4, 0.06, 0.4, "coated.black", { kind: "beam", profile: "truss" }, { z: 2.1 }],
    ["lintel", "Перемычка над проёмом", 1.3, 0.14, 0.14, C, { kind: "beam" }, { z: 2.1 }],
  ] },
  { ...base, sub: "Колонны и короба", items: [
    ["column", "Колонна прямоугольная", 0.4, 0.4, 2.5, C, { kind: "column" }], ["column_round", "Колонна круглая", 0.35, 0.35, 2.5, C, { kind: "column", profile: "round" }],
    ["column_steel", "Колонна стальная", 0.2, 0.2, 2.5, "coated.graphite", { kind: "column", profile: "ibeam" }, { mats: { metal: "metal.steel" } }],
    ["column_classic", "Колонна классическая", 0.36, 0.36, 2.5, W, { kind: "column", profile: "classic" }],
    ["pilaster", "Пилон у стены", 0.6, 0.2, 2.5, W, { kind: "column" }, { free: false }],
    ["shaft", "Короб для стояка с люком", 0.5, 0.35, 2.5, W, { kind: "shaft", hatch: true }, { free: false, room: "С/У" }],
    ["ventshaft", "Вентиляционный короб", 0.6, 0.3, 2.5, W, { kind: "shaft" }, { free: false, room: "Кухня" }],
    ["pipebox", "Короб для труб низкий", 1.2, 0.18, 0.2, W, { kind: "shaft" }, { free: false, room: "С/У" }],
    ["soffit", "Короб под потолком", 2.5, 0.4, 0.2, W, { kind: "shaft" }, { free: false, z: 2.3 }],
  ] },
  { ...base, sub: "Арки и порталы", items: [
    ["arch_round", "Арка полукруглая", 1.3, 0.16, 2.5, W, { kind: "arch", vault: "round" }], ["arch_ellipse", "Арка эллипсом", 1.8, 0.16, 2.5, W, { kind: "arch", vault: "ellipse" }],
    ["arch_segment", "Арка пологая", 2, 0.16, 2.5, W, { kind: "arch", vault: "segment" }], ["arch_gothic", "Арка стрельчатая", 1.2, 0.16, 2.5, W, { kind: "arch", vault: "gothic" }],
    ["arch_trapeze", "Арка-трапеция", 1.5, 0.16, 2.5, W, { kind: "arch", vault: "trapeze" }], ["portal", "Портал прямой", 1.6, 0.2, 2.4, "solid.oak", { kind: "arch", vault: "portal", post: 0.1 }],
    ["arch_brick", "Арка кирпичная", 1.5, 0.25, 2.5, "clinker.loft", { kind: "arch", vault: "segment", post: 0.25, keystone: true }],
  ] },
  { ...base, sub: "Ступени и пандусы", items: [
    ["ramp", "Пандус", 1.5, 0.9, 0.12, C, { kind: "ramp" }, { variants: [["Для порога", 0.6, 0.8, 0.05], ["Длинный", 2.4, 1, 0.19]] }],
    ["ramp_rail", "Пандус с поручнями и площадкой", 3.4, 1, 0.2, C, { kind: "ramp", rails: true, land: 1 }, { mats: { metal: "metal.steel" } }],
    ["step_one", "Ступень", 1, 0.32, 0.15, "solidboard.oak", { kind: "steps", n: 1 }, { mats: { base: C } }],
    ["steps", "Ступени бетонные", 0.9, 1, 0.45, C, { kind: "steps", n: 3 }, { mats: { base: C } }], ["steps_wood", "Ступени с деревом и светом", 0.9, 1, 0.45, "solidboard.oak", { kind: "steps", n: 3,
      lit: true }, { mats: { base: W } }],
    ["stairs", "Лестница на косоурах", 3.6, 0.9, 2.6, "solidboard.oak", { kind: "steps", n: 14, open: true, rails: true }, { mats: { metal: "coated.black" }, light: false }],
  ] },
  { ...base, sub: "Подиумы и ниши", items: [
    ["podium", "Подиум", 2, 2, 0.2, "laminateboard.oak", { kind: "platform" }, { mats: { base: W } }], ["podium_drawers", "Подиум с ящиками", 2, 1.6, 0.35, "laminateboard.oak", { kind: "platform", drawers: 3 },
      { mats: { base: "enamelmatt.white" } }],
    ["podium_lit", "Подиум с подсветкой", 2, 1.4, 0.18, "laminateboard.oaksand", { kind: "platform", lit: true }, { mats: { base: W } }], ["podium_round", "Подиум круглый", 1.6, 1.6, 0.16, "microcement.light", {
      kind: "platform", round: true }],
    ["niche_wall", "Стенка с нишами", 1.8, 0.25, 2.5, W, { kind: "niches", n: 2, rows: 3 }, { free: false }], ["niche_lit", "Ниши с подсветкой", 1.8, 0.25, 2.5, W, { kind: "niches", n: 2, rows: 3, lit: true }, {
      free: false, light: true }],
    ["niche_arch", "Арочные ниши", 1.6, 0.25, 2.5, "venetian.milk", { kind: "niches", n: 2, rows: 1, arched: true }, { free: false }],
    ["bath_niche", "Полка-ниша в ванной", 1.2, 0.16, 1.2, "marble60.carrara", { kind: "niches", n: 1, rows: 1 }, { free: false, room: "С/У" }],
  ] },
  { ...base, sub: "Пол в разрезе", items: [
    ["floor_water", "Тёплый пол водяной, разрез", 0.9, 0.45, 0.16, "porcelainmatt.greige", { kind: "layers", heat: "water", finish: "tile" }, { mats: { base: "rawconcrete.grey", accent: "screed.grey" } }],
  ] },
  { ...base, sub: "Перегородки", items: [
    ["wall_block", "Стена-блок", 1.5, 0.12, 2.5, W, { kind: "wall" }], ["wall_low", "Полустенок с полкой", 1.4, 0.14, 1.1, W, { kind: "halfwall" }, { mats: { top: "solid.oak" } }],
    ["wall_curve", "Стена дугой", 1.8, 0.1, 2.5, W, { kind: "curve", depth: 0.5 }], ["screen_loft", "Перегородка лофт", 2.4, 0.05, 2.5, "coated.black", { kind: "screen" }],
    ["screen_door", "Перегородка с раздвижной створкой", 2.6, 0.05, 2.4, "coated.black", { kind: "screen", door: true }, { mats: { metal: "metal.steel" } }],
    ["screen_frost", "Перегородка с матовым стеклом", 1.6, 0.05, 2.4, "coated.white", { kind: "screen", panel: "frost", n: 2, rows: 1 }],
    ["screen_slats", "Перегородка реечная", 1.4, 0.06, 2.5, "solid.oak", { kind: "screen", panel: "slats" }], ["screen_blocks", "Стена из стеклоблоков", 1.2, 0.08, 2.4, "screed.light", { kind: "screen",
      panel: "blocks" }, { room: "С/У" }],
  ] },
]);
