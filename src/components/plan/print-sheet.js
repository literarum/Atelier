/** Листы для печати: план в точном масштабе, рамка, экспликация и штамп. Размеры — в миллиметрах. */
import { millimetres, fmt } from "../../core/utils.js";
import { bounds } from "../../services/geometry.js";
import { pointSchedule } from "../../services/utilities.js";
import { indoorArea, zoneRows } from "../../services/zones.js";
import { LIGHT } from "./plan-palette.js";
import { canvasMeasure, drawText, textWidth } from "./plan-text.js";
import { PlanPainter } from "./plan-painter.js";
import { SvgContext } from "./svg-context.js";

export const SHEETS = Object.freeze({ A4: [297, 210], A3: [420, 297] });
export const SCALES = Object.freeze([20, 25, 50, 75, 100, 200]);
/** iOS не создаёт холсты больше 16,7 млн пикселей. */
const MAX_PIXELS = 16_000_000;
const MAX_DPI = 300;
const FRAME = { left: 20, other: 5 };
const STAMP = 22;
const TABLE = 62;
/** Место под размерные линии вокруг плана. */
const DIMENSION_ROOM = 16;

export const PAGES = Object.freeze([
  ["plan", "План с мебелью"], ["dimensions", "Размеры без мебели"], ["renovation", "Перепланировка: снос и возведение"], ["utilities", "Электрика и сантехника"],
]);

const field = ([w, h]) => ({ x: FRAME.left + DIMENSION_ROOM, y: FRAME.other + DIMENSION_ROOM - 6, w: w - FRAME.left - FRAME.other - DIMENSION_ROOM - TABLE - 6, d: h - 2 * FRAME.other - STAMP - 2 * DIMENSION_ROOM + 8 });

/** Самый крупный стандартный масштаб, при котором план помещается на лист. */
export function bestScale(data, sheet) {
  const area = bounds(data.rooms);
  const box = field(sheet);
  return SCALES.find((s) => (area.w * 1000) / s <= box.w && (area.d * 1000) / s <= box.d) ?? null;
}

const SETTINGS = {
  plan: { furniture: true, dimensions: false, utilities: false, phase: "after" },
  dimensions: { furniture: false, dimensions: true, utilities: false, phase: "after", materials: false },
  renovation: { furniture: false, dimensions: true, utilities: false, phase: "plan", materials: false },
  utilities: { furniture: true, dimensions: false, utilities: true, phase: "after", materials: false },
};

/** @returns {HTMLCanvasElement} страница, готовая для PDF */
export function drawSheet(data, options) {
  const [w, h] = options.sheet;
  const dpi = Math.min(MAX_DPI, Math.sqrt(MAX_PIXELS / ((w / 25.4) * (h / 25.4))));
  const ppm = dpi / 25.4;
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(w * ppm), height: Math.round(h * ppm) });
  paintSheet(canvas, data, options, [canvas.width / w, canvas.height / h]);
  return canvas;
}
/** Тот же лист вектором. @param measure (текст, шрифт) => ширина; без него берётся холст браузера @returns {string} файл SVG */
export function svgSheet(data, options, measure = canvasMeasure()) {
  const ctx = new SvgContext(options.sheet, measure);
  paintSheet({ getContext: () => ctx }, data, options, [1, 1]);
  return ctx.file(`${data.meta?.title || "План"}, М 1:${options.scale}`);
}
function paintSheet(canvas, data, { page, sheet, scale, number, count }, zoom) {
  const [w, h] = sheet;
  const painter = new PlanPainter(canvas, LIGHT);
  const { ctx } = painter;
  ctx.setTransform(zoom[0], 0, 0, zoom[1], 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const shown = { ...data, settings: { ...data.settings, labels: true, walls: true, openings: true, notes: page === "dimensions", reference: false, clearance: false, comments: false, ...SETTINGS[page] } };
  const area = bounds(data.rooms);
  const box = field(sheet);
  const mmPerMetre = 1000 / scale;
  const origin = { x: box.x + (box.w - area.w * mmPerMetre) / 2 - area.x * mmPerMetre, y: box.y + (box.d - area.d * mmPerMetre) / 2 - area.y * mmPerMetre };
  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.scale(mmPerMetre, mmPerMetre);
  // «Пиксель» плана на бумаге — четверть миллиметра: линии и подписи получаются обычной для чертежа толщины.
  painter.scene(shown, null, mmPerMetre * 4, { printing: true });
  ctx.restore();
  const toSheet = ([x, y]) => [origin.x + x * mmPerMetre, origin.y + y * mmPerMetre];
  ctx.group?.("Оформление листа");
  outerDimensions(ctx, data, area, toSheet);
  frame(ctx, sheet);
  table(ctx, data, page, sheet);
  stamp(ctx, data, { page, sheet, scale, number, count });
  scaleBar(ctx, mmPerMetre, sheet);
}

function text(ctx, value, x, y, { size = 3, weight = 450, align = "left", color = "#1c2a2f", max } = {}) {
  let shown = value;
  while (max && shown.length > 1 && textWidth(ctx, shown, size, weight) > max) shown = `${shown.replace(/…$/, "").slice(0, -1)}…`;
  drawText(ctx, shown, x, y, { size, weight, color, align, baseline: "alphabetic" });
}
const stroke = (ctx, width, ...segments) => {
  ctx.lineWidth = width;
  ctx.strokeStyle = "#1c2a2f";
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of segments) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
};

function frame(ctx, [w, h]) {
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = "#1c2a2f";
  ctx.strokeRect(FRAME.left, FRAME.other, w - FRAME.left - FRAME.other, h - 2 * FRAME.other);
}

/** Цепочки размеров по осям снизу и слева: сначала участки, затем габарит. */
function outerDimensions(ctx, data, area, toSheet) {
  const chain = (key, size) => [...new Set(data.rooms.filter((r) => r.kind !== "balcony").flatMap((r) => [r[key], r[key] + r[size]]).map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  const row = (stops, offset, horizontal) => {
    const edge = horizontal ? toSheet([0, area.y + area.d])[1] + offset : toSheet([area.x, 0])[0] - offset;
    const at = (v) => (horizontal ? toSheet([v, 0])[0] : toSheet([0, v])[1]);
    const place = (a, b) => (horizontal ? [a, b] : [b, a]);
    stroke(ctx, 0.18, [...place(at(stops[0]), edge), ...place(at(stops.at(-1)), edge)],
      ...stops.map((s) => [...place(at(s), edge).map((v, i) => v + (i ? 1 : -1)), ...place(at(s), edge).map((v, i) => v + (i ? -1 : 1))]));
    stops.slice(1).forEach((stop, i) => {
      const [from, to] = [at(stops[i]), at(stop)];
      const label = String(millimetres(stop - stops[i]));
      if (Math.abs(to - from) < label.length * 1.7) return;
      ctx.save();
      ctx.translate(...place((from + to) / 2, edge));
      if (!horizontal) ctx.rotate(-Math.PI / 2);
      text(ctx, label, 0, -0.9, { size: 2.5, align: "center" });
      ctx.restore();
    });
  };
  for (const [key, size, horizontal] of [["x", "w", true], ["y", "d", false]]) {
    const stops = chain(key, size);
    if (stops.length < 2) continue;
    row(stops, 6, horizontal);
    if (stops.length > 2) row([stops[0], stops.at(-1)], 12, horizontal);
  }
}

function table(ctx, data, page, [w]) {
  const x = w - FRAME.other - TABLE;
  let y = FRAME.other + 8;
  const line = (cells, options) => {
    text(ctx, cells[0], x + 2, y, { size: 2.7, max: TABLE - 22, ...options });
    text(ctx, cells[1], w - FRAME.other - 2, y, { size: 2.7, align: "right", ...options });
    stroke(ctx, 0.1, [x, y + 1.6, w - FRAME.other, y + 1.6]);
    y += 5.2;
  };
  if (page === "utilities") {
    text(ctx, "Точки", x + 2, y, { size: 3.4, weight: 650 });
    y += 6;
    for (const [name, count] of pointSchedule(data).counts) line([name, `${count} шт.`]);
    return;
  }
  text(ctx, "Экспликация", x + 2, y, { size: 3.4, weight: 650 });
  y += 6;
  for (const zone of zoneRows(data).slice(0, 24)) line([zone.name, `${fmt(zone.area)} м²`]);
  line(["Внутренние помещения", `${fmt(indoorArea(data.rooms))} м²`], { weight: 650 });
  y += 2;
  text(ctx, "Площади по осям стен", x + 2, y, { size: 2.2, color: "#4a5c62" });
  if (page !== "renovation") return;
  y += 8;
  for (const [color, name] of [[LIGHT.wall, "Стены без изменений"], [LIGHT.demolish, "Снести или заложить"], [LIGHT.build, "Возвести или прорезать"]]) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y - 2.4, 7, 2.8);
    text(ctx, name, x + 11, y, { size: 2.7 });
    y += 5;
  }
}

function stamp(ctx, data, { page, sheet: [w, h], scale, number, count }) {
  const top = h - FRAME.other - STAMP;
  const left = w - FRAME.other - 130;
  stroke(ctx, 0.5, [left, top, w - FRAME.other, top], [left, top, left, h - FRAME.other]);
  stroke(ctx, 0.2, [left, top + 11, w - FRAME.other, top + 11], [left + 80, top + 11, left + 80, h - FRAME.other], [left + 105, top + 11, left + 105, h - FRAME.other]);
  text(ctx, data.meta?.title || "Без названия", left + 3, top + 7.2, { size: 4.2, weight: 650, max: 122 });
  text(ctx, PAGES.find(([key]) => key === page)[1], left + 3, top + 18, { size: 3, max: 74 });
  text(ctx, `М 1:${scale}`, left + 92.5, top + 18, { size: 3.4, weight: 650, align: "center" });
  text(ctx, `Лист ${number} из ${count}`, left + 117.5, top + 18, { size: 2.8, align: "center" });
  text(ctx, "Эскиз без инженерного расчёта, не документ БТИ.", FRAME.left + 3, h - FRAME.other - 8.5, { size: 2.4, color: "#4a5c62" });
  text(ctx, "Печатайте в натуральную величину (100 %), без подгонки под страницу.", FRAME.left + 3, h - FRAME.other - 4.5, { size: 2.4, color: "#4a5c62" });
}

/** Линейка для проверки масштаба после печати. */
function scaleBar(ctx, mmPerMetre, [, h]) {
  const [x, y] = [FRAME.left + 3, h - FRAME.other - 15];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff" : "#1c2a2f";
    ctx.fillRect(x + i * mmPerMetre, y, mmPerMetre, 1.6);
    ctx.lineWidth = 0.15;
    ctx.strokeStyle = "#1c2a2f";
    ctx.strokeRect(x + i * mmPerMetre, y, mmPerMetre, 1.6);
  }
  for (const i of [0, 1, 2, 3]) text(ctx, i === 3 ? "3 м" : String(i), x + i * mmPerMetre, y - 1, { size: 2.3, align: "center" });
}
