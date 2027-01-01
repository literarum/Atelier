/**
 * Инструменты конструкций на плане. mode: opening — нажатие на стену; line — протяжка задаёт длину;
 * rect — протяжка задаёт длину и глубину; point — только нажатие. Вариант — вид проёма или тип из каталога.
 */
const own = (type, name, mode = null) => [type, name, mode];
export const STRUCTURES = Object.freeze({
  opening: { icon: "opening", name: "Проём", mode: "opening", hint: "Нажмите на стену, где нужен проём", variants: [own("empty", "Проём без отделки"), own("arch", "Обрамлённый проём")] },
  arch: {
    icon: "arch", name: "Арка", mode: "line", hint: "Нажмите на стену или протяните арку между стенами",
    variants: [own("round", "В стене: полукруглая", "opening"), own("arch_round", "Отдельная: полукруглая"), own("arch_ellipse", "Отдельная: эллипс"), own("arch_segment", "Отдельная: пологая"),
      own("arch_gothic", "Отдельная: стрельчатая"), own("arch_trapeze", "Отдельная: трапеция"), own("arch_brick", "Отдельная: кирпичная"), own("portal", "Портал прямой")],
  },
  balcony: {
    icon: "balcony", name: "Балкон", mode: "opening", hint: "Нажмите на стену между комнатой и балконом: там встанет дверь или блок",
    // Полный перечень с разделами собирает services/opening-kinds.js, здесь — то, что выбрано вначале.
    variants: [own("block:right", "Балконный блок: окно и дверь справа")],
  },
  shaft: {
    icon: "chase", name: "Короб", mode: "rect", hint: "Протяните прямоугольник или нажмите у стены",
    variants: [own("shaft", "Короб стояка с люком"), own("pipebox", "Короб для труб низкий", "line"), own("soffit", "Короб под потолком", "line")],
  },
  duct: {
    icon: "duct", name: "Вентканал", mode: "rect", hint: "Протяните прямоугольник или нажмите у стены",
    variants: [own("ventshaft", "Вентиляционный короб"), own("duct_rect", "Воздуховод прямоугольный", "line"), own("duct_round", "Воздуховод круглый", "line"), own("duct_flex", "Гофра", "line")],
  },
  column: {
    icon: "column", name: "Колонна", mode: "rect", hint: "Нажмите или протяните по размеру колонны",
    variants: [own("column", "Прямоугольная"), own("column_round", "Круглая"), own("column_steel", "Стальная"), own("column_classic", "Классическая"), own("pilaster", "Пилон у стены")],
  },
  beam: {
    icon: "beam", name: "Балка", mode: "line", hint: "Протяните балку от опоры до опоры",
    variants: [own("beam", "Бетонная"), own("beam_wall", "Под отделку"), own("beam_ledge", "Ригель с полками"), own("beam_i", "Двутавр"), own("beam_channel", "Швеллер"),
      own("beam_wood", "Деревянная"), own("beam_truss", "Ферма"), own("lintel", "Перемычка")],
  },
  niche: {
    icon: "niche", name: "Ниша", mode: "line", hint: "Протяните вдоль стены",
    variants: [own("niche_wall", "Стенка с нишами"), own("niche_lit", "С подсветкой"), own("niche_arch", "Арочные ниши"), own("bath_niche", "Полка-ниша в ванной")],
  },
  screen: {
    icon: "screen", name: "Перегородка", mode: "line", hint: "Протяните перегородку от края до края",
    variants: [own("wall_low", "Полустенок с полкой"), own("screen_loft", "Лофт, стекло"), own("screen_door", "Лофт с раздвижной створкой"), own("screen_frost", "Матовое стекло"),
      own("screen_slats", "Реечная"), own("screen_blocks", "Стеклоблоки"), own("wall_curve", "Дугой"), own("wall_block", "Стена-блок")],
  },
  stairs: {
    icon: "stairs", name: "Ступени", mode: "rect", hint: "Протяните прямоугольник по размеру",
    variants: [own("steps", "Ступени бетонные"), own("steps_wood", "Ступени с деревом"), own("stairs", "Лестница на косоурах"), own("step_one", "Одна ступень"), own("ramp", "Пандус"),
      own("ramp_rail", "Пандус с поручнями"), own("podium", "Подиум"), own("podium_drawers", "Подиум с ящиками"), own("podium_lit", "Подиум с подсветкой")],
  },
  pipe: {
    icon: "pipe", name: "Труба", mode: "line", hint: "Протяните трубу вдоль стены или нажмите у стояка",
    variants: [own("pipe_pp", "Полипропилен"), own("pipe_pair", "Подача и обратка"), own("pipe_copper", "Медь"), own("pipe_steel", "Сталь"), own("pipe_pex", "Сшитый полиэтилен"),
      own("pipe_wrap", "В утеплителе"), own("pipe_sewer", "Канализация 110"), own("riser", "Стояк целиком", "point")],
  },
  hatch: {
    icon: "hatch", name: "Люк", mode: "point", hint: "Нажмите у стены, где нужен доступ",
    variants: [own("hatch_tile", "Под плитку"), own("hatch_paint", "Под покраску"), own("hatch_metal", "Металлический"), own("hatch_plastic", "Пластиковый")],
  },
});
export const structureMode = (tool, variant) => {
  const { mode, variants } = STRUCTURES[tool];
  return variants.find(([key]) => key === variant)?.[2] ?? mode;
};
