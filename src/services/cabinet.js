/**
 * Расчёт корпусной мебели. Из одного описания получаются и трёхмерная модель, и деталировка,
 * поэтому размеры в 3D и в списке деталей всегда совпадают. Начало координат — середина пола под изделием.
 */
import { finite, sum } from "../core/utils.js";
import { BASES, CABINET_LIMITS, DOORS, FILLS, FRONTS, HANDLES } from "../data/cabinet-options.js";

const BACK = 0.003;
const GAP = 0.003;
/** Система купе занимает по глубине около 10 см: два направляющих профиля и полотна. */
const TRACK = 0.1;
/** Ширина царги, м. */
const RAIL = 0.08;
const OVERLAP = 0.03;
/** Плотность из справочника Blum, кг/м³: ДСП 680, МДФ 760. */
const DENSITY = { chip: 680, mdf: 760 };

const one = (options, value) => options.some(([key]) => key === value);
const between = (v, min, max) => finite(v) && v >= min && v <= max;

export function cabinetValid(b) {
  const L = CABINET_LIMITS;
  const size = (v) => v === null || v === undefined || between(v, 0.02, L.maxSide);
  return Boolean(
    b &&
    typeof b === "object" &&
    between(b.t, 0.01, 0.05) &&
    between(b.edge, 0.1, 3) &&
    one(BASES, b.base) &&
    between(b.baseH, 0, 0.6) &&
    between(b.top, 0, 0.12) &&
    between(b.over, 0, 0.4) &&
    one(FRONTS, b.style) &&
    one(HANDLES, b.handle) &&
    typeof b.back === "boolean" &&
    (b.rails === undefined || typeof b.rails === "boolean") &&
    Number.isInteger(b.sliding) &&
    b.sliding >= 0 &&
    b.sliding <= 6 &&
    b.sliding !== 1 &&
    Array.isArray(b.columns) &&
    b.columns.length > 0 &&
    b.columns.length <= L.columns &&
    b.columns.every(
      (c) =>
        c &&
        size(c.w) &&
        Array.isArray(c.cells) &&
        c.cells.length > 0 &&
        c.cells.length <= L.cells &&
        c.cells.every(
          (q) =>
            q &&
            size(q.h) &&
            one(FILLS, q.fill) &&
            one(DOORS, q.front) &&
            Number.isInteger(q.n) &&
            q.n >= 0 &&
            q.n <= L.items &&
            (q.glass === undefined || typeof q.glass === "boolean") &&
            (q.open === undefined || typeof q.open === "boolean"),
        ),
    ),
  );
}

/** Делит длину: заданные размеры сохраняются, остаток поровну между остальными. Если не помещается — всё сжимается пропорционально. */
export function share(total, sizes) {
  const fixed = sum(sizes, (v) => v ?? 0);
  const free = sizes.filter((v) => v === null || v === undefined).length;
  const least = free * CABINET_LIMITS.minCell;
  const room = total - least;
  const k = fixed > room || !free ? Math.max(0, room) / (fixed || 1) : 1;
  const rest = free ? (total - fixed * k) / free : 0;
  return sizes.map((v) => (v === null || v === undefined ? rest : v * k));
}

/** Петли на дверь по высоте: таблица Hettich для дверей шириной до 600 мм. */
export const hingeCount = (height) => (height <= 0.9 ? 2 : height <= 1.6 ? 3 : height <= 2 ? 4 : 5);

/** Общие размеры корпуса: по ним ставятся все детали. */
function bodyOf(b, { w, d, h }) {
  const { t } = b;
  const sliding = b.sliding > 1;
  const hasFront = sliding || b.columns.some((c) => c.cells.some((q) => q.front !== "none" || q.fill === "drawers"));
  const front = hasFront && !sliding ? t : 0;
  const over = b.top ? b.over : 0;
  // Столешница нависает только спереди и по бокам корпуса: сам корпус уменьшается на свес.
  const width = w - 2 * over;
  const zFront = d / 2 - over - front;
  const zBack = -d / 2;
  const low = b.base === "none" ? 0 : b.baseH;
  const high = h - b.top;
  const tall = high - low;
  const middle = (zBack + (b.back ? BACK : 0) + zFront) / 2;
  const body = zFront - zBack - (b.back ? BACK : 0);
  const span = width - 2 * t;
  const widths = share(span - t * (b.columns.length - 1), b.columns.map((c) => c.w));
  // Под открытым столом нет ни дна, ни цоколя: корпус есть только у закрытых колонок.
  const closed = b.columns.map((c) => !c.cells.every((q) => q.open));
  const solid = closed.every(Boolean) ? [[0, span]] : closed.map((ok, i) => ok && [-span / 2 + sum(widths.slice(0, i)) + t * i + widths[i] / 2, widths[i]]).filter(Boolean);
  const zInner = sliding ? zFront - TRACK : zFront;
  const innerMiddle = (zBack + (b.back ? BACK : 0) + zInner) / 2;
  const innerDepth = zInner - zBack - (b.back ? BACK : 0);
  return { t, w, d, h, sliding, width, zFront, zBack, low, high, tall, middle, body, span, widths, closed: closed.every(Boolean), solid, zInner, innerMiddle, innerDepth };
}
/** Боковины, дно, верх, задняя стенка и столешница. */
function carcass(b, { t, w, d, h, width, zFront, zBack, low, high, tall, middle, body, span, closed, solid }, add) {
  for (const side of [-1, 1]) {
    // С цоколем боковины стоят на полу, на ножках — висят над ним.
    const from = b.base === "plinth" ? 0 : low;
    add("Боковина", "main", [side * (width / 2 - t / 2), (from + high) / 2, middle], [t, high - from, body], [[high - from, 1]], { grain: "y" });
  }
  for (const [cx, cw] of solid) add("Дно", "main", [cx, low + t / 2, middle], [cw, t, body], [[cw, 1]], { grain: "x" });
  // Под врезную мойку и варочную панель корпус сверху держат две царги: крышка перерезала бы чашу.
  if (b.rails) for (const z of [zBack + (b.back ? BACK : 0) + RAIL / 2, zFront - RAIL / 2]) add("Царга", "main", [0, high - t / 2, z], [span, t, RAIL], [[span, 1]], { grain: "x" });
  else if (!b.top || closed) add("Крышка корпуса", "main", [0, high - t / 2, middle], [span, t, body], [[span, 1]], { grain: "x" });
  if (b.back) add("Задняя стенка", "inner", [0, low + tall / 2, zBack + BACK / 2], [width - 0.004, tall - 0.004, BACK], [], { material: "hdf", grain: "y" });
  if (b.top)
    add("Столешница", "top", [0, h - b.top / 2, 0], [w, b.top, d], [[w, 1], [d, 2]], { material: "top", grain: "x" });
}
/** Цоколь либо ножки. */
function support(b, { t, width, zFront, zBack, low, solid }, add, need) {
  if (b.base === "plinth" && low > 0) {
    for (const [cx, cw] of solid) {
      add("Цоколь передний", "main", [cx, low / 2, zFront - 0.05], [cw - 0.002, low - 0.002, t], [[cw - 0.002, 1]], { grain: "x" });
      add("Цоколь задний", "main", [cx, low / 2, zBack + 0.06], [cw - 0.002, low - 0.002, t], [], { grain: "x" });
    }
    need("Опора регулируемая", Math.max(4, 2 * (Math.ceil(width / 0.6) + 1)));
  } else if (b.base !== "none" && low > 0) need(b.base === "metal" ? "Опора металлическая" : "Ножка деревянная", width > 1.3 ? 6 : 4);
}
/** Двери-купе внахлёст на двух направляющих. */
function slidingDoors(b, { t, span, tall, low, zFront }, add, need) {
  const door = (span + (b.sliding - 1) * OVERLAP) / b.sliding;
  const dh = tall - 2 * t - 0.012;
  for (let i = 0; i < b.sliding; i++) {
    add("Дверь-купе", "front", [-span / 2 + door / 2 + i * (door - OVERLAP), low + tall / 2, zFront - (i % 2 ? 0.066 : 0.026)], [door, dh, 0.016], [], {
      grain: "y",
      door: { kind: "slide", index: i },
      frame: true,
    });
    need("Ролик нижний", 2);
    need("Ролик верхний", 2);
    need("Доводчик двери-купе", 1);
  }
  need("Направляющая купе, верх и низ", 2);
  need("Профиль-ручка вертикальный", b.sliding * 2);
}
/** Фасад ячейки: закрывает половину каждой перегородки, а у края — боковину целиком. */
const frontOf = (t, [x, cw, first, last], [y, ch, top, bottom]) => ({
  left: x - (first ? t : t / 2) + GAP / 2, right: x + cw + (last ? t : t / 2) - GAP / 2, top: y + (top ? t : t / 2) - GAP / 2, bottom: y - ch - (bottom ? t : t / 2) + GAP / 2,
});
/** Колонка ci: перегородка слева, ячейки сверху вниз, как их видят на экране, их наполнение и фасады. */
function columnParts(b, frame, ci, x, { cells, add, need }) {
  const { t, sliding, high, low, tall, middle, body, zInner, innerMiddle, innerDepth, zFront } = frame;
  const { cells: list } = b.columns[ci];
  const cw = frame.widths[ci];
  const cx = x + cw / 2;
  const [z, deep] = sliding ? [innerMiddle, innerDepth] : [middle, body];
  if (ci) add("Перегородка", "main", [x - t / 2, low + tall / 2, z], [t, tall - 2 * t, deep], [[tall - 2 * t, 1]], { grain: "y" });
  const heights = share(tall - 2 * t - t * (list.length - 1), list.map((q) => q.h));
  let y = high - t;
  list.forEach((q, qi) => {
    const ch = heights[qi];
    if (qi) add("Горизонт", "main", [cx, y + t / 2, z], [cw, t, deep], [[cw, 1]], { grain: "x" });
    const front = frontOf(t, [x, cw, ci === 0, ci === b.columns.length - 1], [y, ch, qi === 0, qi === list.length - 1]);
    const cell = { column: ci, index: qi, x: cx, y: y - ch / 2, z: innerMiddle, w: cw, h: ch, d: innerDepth, front, zFront: zFront + t / 2, fill: q.fill };
    cells.push(cell);
    fillCell(q, cell, { b, add, need, zInner });
    if (!sliding && q.fill !== "drawers" && q.front !== "none") closeCell(q, cell, { b, add, need });
    y -= ch + t;
  });
}

/** @returns {{panels, hardware, cells}} детали с положением середины [x, y, z] и размерами [по x, по y, по z] */
export function cabinetParts(b, size) {
  const panels = [];
  const hardware = new Map();
  const cells = [];
  const need = (name, count, unit = "шт.") => hardware.set(name, { name, unit, count: (hardware.get(name)?.count ?? 0) + count });
  const add = (name, slot, [x, y, z], box, edges, extra = {}) => panels.push({ name, slot, at: [x, y, z], size: box, edges, material: "chip", ...extra });
  const frame = bodyOf(b, size);
  const { t, span, widths, width, tall } = frame;
  carcass(b, frame, add);
  support(b, frame, add, need);
  let x = -span / 2;
  b.columns.forEach((_, ci) => {
    columnParts(b, frame, ci, x, { cells, add, need });
    x += widths[ci] + t;
  });
  if (frame.sliding) slidingDoors(b, frame, add, need);
  need("Стяжка конфирмат 7 × 50", 2 * 4 + (b.columns.length - 1) * 4 + sum(b.columns, (c) => (c.cells.length - 1) * 4));
  if (b.back) need("Саморез для задней стенки", Math.ceil((2 * (width + tall)) / 0.15));
  return { panels, hardware: [...hardware.values()], cells };
}

function fillCell(q, c, { b, add, need, zInner }) {
  const { t } = b;
  const { x, w, h, d } = c;
  const bottom = c.y - h / 2;
  if (q.fill === "shelves") {
    for (let i = 1; i <= q.n; i++) {
      add("Полка съёмная", "inner", [x, bottom + (h * i) / (q.n + 1), c.z - 0.01], [w - 0.002, t, d - 0.022], [[w, 1]], { grain: "x" });
      need("Полкодержатель", 4);
    }
  } else if (q.fill === "rod") {
    need("Штанга, труба 25 мм", 1);
    need("Держатель штанги", 2);
  } else if (q.fill === "basket") {
    need("Корзина выдвижная", Math.max(1, q.n));
  } else if (q.fill === "shoes") {
    const n = Math.max(1, q.n);
    for (let i = 0; i < n; i++) add("Полка наклонная", "inner", [x, bottom + 0.09 + ((h - 0.06) * i) / n, c.z], [w - 0.002, t, Math.min(d - 0.03, 0.34)], [[w, 1]], { grain: "x", tilt: 18,
      ...(q.front === "down" && { tray: true }) });
    need("Полкодержатель", 4 * n);
  } else if (q.fill === "drawers") {
    const n = Math.max(1, q.n);
    const fronts = c.front;
    const step = (fronts.top - fronts.bottom + GAP) / n;
    // Направляющие выпускают с шагом 50 мм; берётся ближайшая, которая помещается по глубине.
    const runner = Math.max(0.25, Math.floor((d - 0.02) / 0.05) * 0.05);
    const inset = b.sliding > 1;
    for (let i = 0; i < n; i++) {
      const y = fronts.bottom + step * i + (step - GAP) / 2;
      const fh = step - GAP;
      const side = Math.max(0.06, Math.min(fh - 0.04, 0.22));
      const box = w - 0.026;
      const drawer = `${c.column}-${c.index}-${i}`;
      const zf = inset ? zInner - t / 2 : c.zFront;
      const by = y - fh / 2 + 0.018 + side / 2;
      const zb = zf - t / 2 - runner / 2;
      add("Фасад ящика", "front", [x + (inset ? 0 : (fronts.left + fronts.right) / 2 - x), y, zf], [inset ? w - 0.004 : fronts.right - fronts.left, fh, t], "all", {
        material: "mdf",
        grain: "x",
        drawer,
        facade: true,
        handle: "drawer",
        travel: runner,
      });
      for (const s of [-1, 1]) add("Боковина ящика", "inner", [x + s * (box / 2 - t / 2), by, zb], [t, side, runner], [[runner, 1]], { grain: "z", drawer });
      for (const s of [-1, 1]) add("Стенка ящика", "inner", [x, by, zb + s * (runner / 2 - t / 2)], [box - 2 * t, side, t], [[box - 2 * t, 1]], { grain: "x", drawer });
      add("Дно ящика", "inner", [x, by - side / 2 + 0.002, zb], [box, BACK, runner], [], { material: "hdf", grain: "x", drawer });
      need(`Направляющая ${Math.round(runner * 1000)} мм, пара`, 1);
      if (!["gola", "push"].includes(b.handle)) need("Ручка", 1);
    }
    if (b.handle === "push") need("Толкатель для ящика", n);
  }
}

function closeCell(q, c, { b, add, need }) {
  const { left, right, top, bottom } = c.front;
  const [fw, fh] = [right - left, top - bottom];
  const y = (top + bottom) / 2;
  const facade = (x, width, door) => {
    add(q.glass ? "Фасад со стеклом" : "Фасад", "front", [x, y, c.zFront], [width, fh, b.t], "all", { material: "mdf", grain: "y", door, facade: true, ...(q.fill === "shoes" && door.kind === "down" && {
      tray: true }), glass: q.glass, handle: door.kind });
    if (door.kind === "left" || door.kind === "right") need("Петля накладная с доводчиком", hingeCount(fh));
    else {
      need("Петля накладная с доводчиком", 2);
      need(door.kind === "up" ? "Подъёмник газовый" : "Кронштейн откидного фасада", 2);
    }
    if (b.handle === "push") need("Толкатель", 1);
    else if (b.handle !== "gola") need("Ручка", 1);
  };
  if (q.front === "pair") {
    const half = (fw - GAP) / 2;
    facade(left + half / 2, half, { kind: "left" });
    facade(right - half / 2, half, { kind: "right" });
  } else facade((left + right) / 2, fw, { kind: q.front });
}

const mm = (v) => Math.round(v * 1000);
/** Деталировка: размеры пропила без кромки, количество, кромление и общие итоги. */
export function cutList(b, size) {
  const { panels, hardware } = cabinetParts(b, size);
  const rows = new Map();
  let edge = 0;
  for (const p of panels) {
    const sides = [...p.size].sort((x, y) => y - x);
    const thick = Math.min(...p.size);
    // Длина детали — вдоль волокон: так её кладут на лист.
    const along = p.size["xyz".indexOf(p.grain)];
    const across = p.size.filter((v) => v !== thick || p.size.filter((q) => q === thick).length > 1).find((v) => v !== along) ?? sides[1];
    const edging =
      p.edges === "all"
        ? [
            [along, 2],
            [across, 2],
          ]
        : p.edges;
    const taped = sum(edging, ([length, n]) => length * n);
    edge += taped;
    const cut = (value, other) =>
      value -
      (sum(edging.filter(([length]) => Math.abs(length - other) < 0.0015), ([, n]) => n) *
        b.edge) /
        1000;
    const [length, width] = p.material === "chip" || p.material === "mdf" ? [cut(along, across), cut(across, along)] : [along, across];
    const key = [p.name, p.slot, mm(length), mm(width), mm(thick)].join("|");
    const row = rows.get(key) ?? { name: p.name, slot: p.slot, material: p.material, length: mm(length), width: mm(width), thick: mm(thick), count: 0, edge: edging.map(([l, n]) => `${mm(l)} × ${n}`).join(", ") };
    row.count++;
    rows.set(key, row);
  }
  const list = [...rows.values()];
  const area = (material) =>
    sum(list.filter((r) => material.includes(r.material)), (r) => (r.length * r.width * r.count) / 1e6);
  const weight = sum(panels, (p) => p.size[0] * p.size[1] * p.size[2] * (p.material === "chip" ? DENSITY.chip : DENSITY.mdf));
  return { rows: list, hardware, edge, area: { chip: area(["chip"]), mdf: area(["mdf"]), hdf: area(["hdf"]) }, weight, parts: sum(list, (r) => r.count) };
}

/** Понятные предупреждения о том, что трудно или опасно сделать. */
export function cabinetWarnings(b, size) {
  const { panels, cells } = cabinetParts(b, size);
  const notes = new Set();
  const shelves = panels.filter((p) => p.name === "Полка съёмная" || p.name === "Горизонт");
  if (shelves.some((p) => p.size[0] > (b.t >= 0.022 ? 1 : 0.8))) notes.add(`Полка длиннее ${b.t >= 0.022 ? 100 : 80} см из плиты ${mm(b.t)} мм может прогнуться: добавьте перегородку или возьмите плиту толще`);
  if (panels.some((p) => p.door && ["left", "right"].includes(p.door.kind) && p.size[0] > 0.6)) notes.add("Дверь шире 60 см тяжела для обычных петель: разделите её на две");
  if (panels.some((p) => p.facade && p.drawer && p.size[1] < 0.1)) notes.add("Фасад ящика ниже 10 см: внутрь почти ничего не поместится");
  // ГОСТ 13025.1-85 в пересказе учебного пособия: глубина для одежды на плечиках от 560 мм.
  if (cells.some((c) => c.fill === "rod" && c.d < 0.52)) notes.add("Глубина меньше 52 см: одежда на плечиках поперёк не поместится, нужна торцевая штанга");
  if (cells.some((c) => c.fill === "rod" && c.h < 0.9)) notes.add("Отделение со штангой ниже 90 см: рубашки будут касаться дна");
  if (cells.some((c) => ["oven", "microwave"].includes(c.fill) && (c.w < 0.54 || c.w > 0.62))) notes.add("Для встроенной техники обычно нужна ниша шириной 56–60 см");
  if (cells.some((c) => c.w < 0.12 || c.h < CABINET_LIMITS.minCell)) notes.add("Есть слишком узкие отделения: уменьшите их число");
  if (size.h > 2.05 && size.d < 0.42) notes.add("Высокий и неглубокий корпус нужно закрепить к стене");
  return [...notes];
}
