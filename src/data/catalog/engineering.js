/** Инженерия: котлы и колонки, трубы, учёт воды, газа и электричества, люки, вентиляция. */
const base = { group: "Инженерия", room: "С/У", shape: "box", icon: "pipe" };
const heat = { ...base, gen: "boiler", icon: "boiler", room: "Кухня", mats: { metal: "metal.brass", accent: "enamelgloss.mustard" } };
const net = { ...base, gen: "pipework", mats: { metal: "metal.brass", accent: "enamelgloss.mustard" } };
const WHITE = "enamelmatt.white";
const GRAPHITE = "enamelmatt.graphite";
export const ENGINEERING = Object.freeze([
  { ...heat, sub: "Котлы газовые", z: 1.2, items: [
    ["boiler_gas", "Котёл газовый настенный", 0.4, 0.3, 0.73, WHITE, { kind: "wallgas" }, { variants: [["24 кВт", 0.4, 0.3, 0.73], ["35 кВт", 0.45, 0.34, 0.76]] }],
    ["boiler_cond", "Котёл конденсационный", 0.44, 0.36, 0.72, WHITE, { kind: "wallgas", front: "soft", control: "touch", window: false }],
    ["boiler_cond_glass", "Котёл конденсационный, чёрное стекло", 0.4, 0.36, 0.84, GRAPHITE, { kind: "wallgas", front: "glass", control: "touch", window: false }],
    ["boiler_retro", "Котёл с ручками и манометром", 0.42, 0.32, 0.75, "enamelmatt.ivory", { kind: "wallgas", front: "ribs", control: "dials" }],
    ["boiler_chimney", "Котёл с дымоходом вверх", 0.4, 0.33, 0.73, WHITE, { kind: "wallgas", flue: "up", control: "dials" }],
    ["boiler_floor", "Котёл напольный газовый", 0.42, 0.55, 0.85, WHITE, { kind: "floorgas" }, { z: 0, free: false }],
    ["boiler_floor_big", "Котёл напольный 40 кВт", 0.6, 0.65, 0.95, "enamelmatt.burgundy", { kind: "floorgas", control: "screen" }, { z: 0 }],
  ] },
  { ...heat, sub: "Котлы электрические", z: 1.2, items: [
    ["boiler_el", "Электрокотёл настенный", 0.34, 0.25, 0.72, WHITE, { kind: "electric" }], ["boiler_el_slim", "Электрокотёл узкий", 0.22, 0.2, 0.68, WHITE, { kind: "electric", control: "screen" }],
    ["boiler_el_glass", "Электрокотёл со стеклянной панелью", 0.4, 0.28, 0.75, GRAPHITE, { kind: "electric", front: "glass" }], ["boiler_el_dials", "Электрокотёл с ручками", 0.38, 0.24,
      0.7, "enamelmatt.lightgrey", { kind: "electric", control: "dials" }],
  ] },
  { ...heat, sub: "Газовые колонки", z: 1.2, items: [
    ["geyser", "Колонка газовая", 0.31, 0.22, 0.58, WHITE, { kind: "geyser" }], ["geyser_glass", "Колонка со стеклянной панелью", 0.33, 0.2, 0.6, GRAPHITE, { kind: "geyser", front: "glass", control: "touch",
      window: false }],
    ["geyser_turbo", "Колонка турбированная", 0.35, 0.19, 0.55, "metal.steel", { kind: "geyser", flue: "coax", control: "screen" }], ["geyser_soft", "Колонка скруглённая кремовая", 0.34, 0.24,
      0.65, "enamelmatt.ivory", { kind: "geyser", front: "soft" }],
  ] },
  { ...heat, sub: "Водонагреватели", room: "С/У", z: 1.3, items: [
    ["heater_30", "Бойлер 30 л узкий", 0.34, 0.35, 0.58, WHITE, { kind: "tank" }], ["heater_80", "Бойлер 80 л", 0.45, 0.47, 0.8, WHITE, { kind: "tank", control: "screen" }],
    ["heater_lying", "Бойлер горизонтальный", 0.9, 0.45, 0.45, WHITE, { kind: "tank", lying: true }], ["heater_flat_glass", "Бойлер плоский, стеклянная панель", 0.5, 0.28, 0.9, "metal.steel", { kind: "tank",
      flat: true, front: "glass", control: "touch" }],
    ["heater_under", "Бойлер под мойку 10 л", 0.36, 0.3, 0.36, WHITE, { kind: "tank", flat: true }, { z: 0.16 }], ["heater_indirect", "Бойлер косвенного нагрева", 0.55, 0.55, 1.2, WHITE, { kind: "indirect" }, { z: 0 }],
    ["heater_instant", "Проточный нагреватель", 0.27, 0.09, 0.17, WHITE, { kind: "instant" }], ["heater_instant_glass", "Проточный нагреватель, стекло", 0.38, 0.1, 0.24, GRAPHITE, { kind: "instant", front: "glass" }],
  ] },
  { ...net, sub: "Трубы", z: 0.1, items: [
    ["pipe_pp", "Труба полипропилен", 1.5, 0.05, 0.05, "plastic.white", { kind: "pipe", pipe: "pp" }], ["pipe_pair", "Две трубы: подача и обратка", 1.5, 0.06, 0.12, "plastic.white", { kind: "pipe", pipe: "pp", n: 2 }],
    ["pipe_steel", "Труба стальная окрашенная", 1.5, 0.06, 0.06, WHITE, { kind: "pipe", pipe: "steel" }], ["pipe_copper", "Труба медная", 1.5, 0.04, 0.04, "metal.copper", { kind: "pipe", pipe: "copper" }],
    ["pipe_pex", "Труба из сшитого полиэтилена", 1.5, 0.045, 0.045, "plastic.terracotta", { kind: "pipe", pipe: "pex" }], ["pipe_wrap", "Труба в утеплителе", 1.5, 0.08, 0.08, "plastic.white", { kind: "pipe",
      wrap: true }],
    ["pipe_valve", "Труба с шаровым краном", 0.6, 0.06, 0.06, "plastic.white", { kind: "pipe", valve: true }], ["pipe_vert", "Труба вертикальная", 0.05, 0.06, 2.5, "plastic.white", { kind: "pipe" }, { z: 0 }],
    ["pipe_sewer", "Труба канализационная 50", 1.2, 0.07, 0.07, "plastic.grey", { kind: "pipe", pipe: "sewer" }], ["pipe_elbow", "Поворот трубы", 0.25, 0.05, 0.25, "plastic.white", { kind: "elbow" }],
    ["riser", "Стояк: канализация и вода", 0.32, 0.18, 2.5, "plastic.white", { kind: "riser" }, { z: 0 }], ["siphon", "Сифон бутылочный", 0.24, 0.22, 0.26, "plastic.white", { kind: "siphon" }, { z: 0.5 }],
    ["siphon_pipe", "Сифон трубный хром", 0.24, 0.22, 0.26, "metal.chrome", { kind: "siphon", face: "pipe" }, { z: 0.5 }],
  ] },
  { ...net, sub: "Учёт и коллекторы", z: 0.9, items: [
    ["water_node", "Узел учёта воды", 0.7, 0.12, 0.34, "plastic.white", { kind: "waternode" }], ["water_node_long", "Узел учёта на два стояка", 0.75, 0.12, 0.62, "plastic.white", { kind: "waternode", lines: 4 }],
    ["meter_cold", "Счётчик холодной воды", 0.11, 0.09, 0.08, "metal.brass", { kind: "watermeter" }], ["meter_hot", "Счётчик горячей воды", 0.11, 0.09, 0.08, "metal.brass", { kind: "watermeter", hot: true }],
    ["meter_gas", "Счётчик газовый", 0.21, 0.17, 0.29, "enamelgloss.white", { kind: "gasmeter" }, { room: "Кухня", z: 1.5 }], ["gas_valve", "Газовый кран с датчиком", 0.26, 0.06, 0.4, "metal.brass", {
      kind: "gasvalve" }, { room: "Кухня", z: 0.9 }],
    ["manifold", "Коллекторный шкаф тёплого пола", 0.75, 0.13, 0.65, WHITE, { kind: "manifold" }, { z: 0.3, room: "Прихожая" }], ["manifold_open", "Коллектор воды без шкафа", 0.55, 0.12, 0.45, WHITE, {
      kind: "manifold", door: "none", pump: false, n: 4 }, { z: 0.5 }],
    ["filter_three", "Фильтр магистральный тройной", 0.42, 0.14, 0.36, "plastic.white", { kind: "filter" }, { z: 0.4 }], ["filter_steel", "Фильтр стальной", 0.14, 0.14, 0.34, "metal.steel", { kind: "filter",
      n: 1, face: "steel" }, { z: 0.6 }],
  ] },
  { ...net, sub: "Щиты и кабели", room: "Прихожая", z: 1.5, items: [
    ["shield_24", "Щиток на 24 модуля", 0.32, 0.1, 0.4, WHITE, { kind: "shield", rows: 2 }], ["shield_meter", "Щит со счётчиком", 0.4, 0.13, 0.55, "enamelmatt.lightgrey", { kind: "shield", rows: 3, meter: true,
      door: "smoke" }],
    ["shield_big", "Щит на 72 модуля", 0.55, 0.13, 0.7, WHITE, { kind: "shield", rows: 4 }], ["meter_power", "Электросчётчик", 0.12, 0.07, 0.13, "plastic.white", { kind: "powermeter" }],
    ["cableduct", "Кабель-канал", 1.5, 0.02, 0.04, "plastic.white", { kind: "cableduct" }, { z: 0.08 }], ["cableduct_vert", "Кабель-канал вертикальный", 0.04, 0.02, 2.2, "plastic.white", { kind: "cableduct" }, { z: 0 }],
    ["cableduct_floor", "Кабель-канал напольный", 1.5, 0.018, 0.07, "plastic.grey", { kind: "cableduct", round: true }, { z: 0 }],
  ] },
  { ...net, sub: "Люки и вентиляция", z: 0.4, items: [
    ["hatch_tile", "Люк под плитку", 0.4, 0.065, 0.6, "marble60.carrara", { kind: "hatch" }, { tint: "front", variants: [["300 × 400", 0.3, 0.065, 0.4], ["400 × 300", 0.4, 0.065, 0.3], ["600 × 1200", 0.6, 0.065,
      1.2]] }],
    ["hatch_paint", "Люк под покраску съёмный", 0.4, 0.05, 0.4, "paintmatt.white", { kind: "hatch", door: "lift" }, { tint: "front" }], ["hatch_metal", "Люк металлический с замком", 0.3, 0.04, 0.4, WHITE, {
      kind: "hatch", door: "metal" }],
    ["hatch_plastic", "Люк пластиковый", 0.2, 0.03, 0.3, "plastic.white", { kind: "hatch", door: "plastic" }],
    ["grille", "Решётка вентиляционная", 0.2, 0.014, 0.2, "plastic.white", { kind: "grille" }, { z: 2.2, room: "Кухня" }], ["grille_long", "Решётка щелевая", 0.8, 0.014, 0.1, "coated.black", { kind: "grille" },
      { z: 2.3 }],
    ["grille_disc", "Анемостат", 0.16, 0.03, 0.16, "plastic.white", { kind: "grille", face: "disc" }, { z: 2.25 }], ["fan_bath", "Вентилятор вытяжной", 0.17, 0.06, 0.17, "plastic.white", { kind: "fan" }, { z: 2.15 }],
    ["fan_flat", "Вентилятор с плоской панелью", 0.18, 0.05, 0.18, "coated.black", { kind: "fan", face: "flat" }, { z: 2.15 }],
    ["duct_round", "Воздуховод круглый", 2, 0.16, 0.16, "metal.steel", { kind: "duct" }, { z: 2.1, room: "Кухня" }], ["duct_rect", "Воздуховод прямоугольный", 2, 0.204, 0.06, "metal.steel", { kind: "duct",
      face: "rect" }, { z: 2.3, room: "Кухня" }],
    ["duct_flex", "Гофра алюминиевая", 1.2, 0.12, 0.14, "metal.steel", { kind: "duct", face: "flex" }, { z: 2.1, room: "Кухня" }],
  ] },
]);
