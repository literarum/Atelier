/** Печатная смета: листы A4 с таблицей по разделам, итогами и нумерацией. Размеры — в миллиметрах. */
import { SECTION_MAP } from "../../data/budget-options.js";
import { PRICES_DATE } from "../../data/prices.js";
import { drawText, textWidth } from "../plan/plan-text.js";
import { missingText, money, quantity, sumText } from "./cost-parts.js";

const [W, H] = [210, 297];
const PPM = 200 / 25.4;
const EDGE = { left: 18, right: 12, top: 16, bottom: 16 };
const INK = "#1c2a2f";
const SOFT = "#5c6d73";
const ROW = 5.6;
/** Правые края столбцов «Количество», «Цена», «Сумма». */
const COLUMNS = { room: 104, qty: 146, price: 170, sum: W - EDGE.right };

/** @returns {{count: number, sheets: Generator<HTMLCanvasElement>}} листы рисуются по одному: на телефоне память под все сразу не выделить */
export function budgetSheets(cost, names, title) {
  const rows = tableRows(cost, names);
  const pages = paginate(rows);
  const count = pages.length;
  const draw = function* () {
    for (const [index, page] of pages.entries()) yield drawPage(page, { title, number: index + 1, count });
  };
  return { count, sheets: draw() };
}

function tableRows(cost, names) {
  const rows = [];
  for (const section of cost.sections.filter((s) => !s.off)) {
    rows.push({ kind: "section", name: section.name, sum: money(section.sum) });
    for (const l of cost.lines.filter((q) => q.section === section.id && !q.off)) {
      const price = l.total !== undefined ? "за всё" : l.price === null ? "—" : `${l.source === "guide" ? "≈ " : ""}${money(l.price)}`;
      rows.push({ kind: "line", name: l.name, room: names.get(l.room) ?? "Вся квартира", qty: quantity(l.qty, l.unit), price, sum: sumText(l) });
    }
  }
  const total = (name, value, strong = false) => rows.push({ kind: "total", name, sum: value, strong });
  total("Сумма строк", money(cost.sum));
  if (cost.reserve) total(`Резерв ${String(cost.budget.reserve).replace(".", ",")} %`, money(cost.reserve));
  total("Итого", money(cost.total), true);
  if (cost.rest !== null) total(cost.rest < 0 ? "Сверх лимита" : "Свободно до лимита", money(Math.abs(cost.rest)));
  total("Оплачено", money(cost.paid));
  total("Осталось", money(cost.left));
  if (cost.missing) total("Итог неполный", missingText(cost.missing));
  const off = cost.sections.filter((s) => s.off).map((s) => SECTION_MAP.get(s.id).name);
  if (off.length) total("Не входит в итог", off.join(", "));
  return rows;
}
const heightOf = (row) => (row.kind === "section" ? ROW * 1.7 : ROW);
function paginate(rows) {
  const pages = [];
  let room = 0;
  rows.forEach((row, i) => {
    // Заголовок раздела не остаётся внизу листа без единой строки, а итоги не разрываются.
    const isFirstTotal = row.kind === "total" && rows[i - 1]?.kind !== "total";
    const need = isFirstTotal ? ROW * (rows.length - i) : heightOf(row) + (row.kind === "section" && rows[i + 1] ? heightOf(rows[i + 1]) : 0);
    if (room < need) {
      pages.push([]);
      room = H - EDGE.top - EDGE.bottom - 20;
    }
    pages.at(-1).push(row);
    room -= heightOf(row);
  });
  return pages;
}

function drawPage(rows, { title, number, count }) {
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(W * PPM), height: Math.round(H * PPM) });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  const text = (value, x, y, { size = 2.9, weight = 450, align = "left", color = INK, max } = {}) => {
    let shown = value;
    while (max && shown.length > 1 && textWidth(ctx, shown, size, weight) > max) shown = `${shown.replace(/…$/, "").slice(0, -1)}…`;
    drawText(ctx, shown, x, y, { size, weight, color, align, baseline: "alphabetic" });
  };
  const line = (y, width = 0.15) => {
    ctx.fillStyle = INK;
    ctx.fillRect(EDGE.left, y, W - EDGE.left - EDGE.right, width);
  };
  text(`Смета: ${title}`, EDGE.left, EDGE.top + 3, { size: 5, weight: 650, max: 130 });
  text(`Лист ${number} из ${count}`, COLUMNS.sum, EDGE.top + 3, { align: "right", color: SOFT });
  let y = EDGE.top + 13;
  text("Позиция", EDGE.left, y, { color: SOFT, size: 2.6 });
  text("Помещение", COLUMNS.room, y, { color: SOFT, size: 2.6 });
  for (const [key, name] of [["qty", "Количество"], ["price", "Цена"], ["sum", "Сумма"]]) text(name, COLUMNS[key], y, { color: SOFT, size: 2.6, align: "right" });
  line(y + 1.6, 0.3);
  y += 1.6;
  for (const row of rows) {
    y += heightOf(row);
    const strong = row.kind === "section" || row.strong;
    const style = { weight: strong ? 650 : 450, size: strong ? 3.3 : 2.9 };
    text(row.name, EDGE.left, y, { ...style, max: (row.kind === "line" ? COLUMNS.room : 150) - EDGE.left - 3 });
    if (row.room) text(row.room, COLUMNS.room, y, { color: SOFT, max: 24 });
    if (row.qty) text(row.qty, COLUMNS.qty, y, { align: "right" });
    if (row.price) text(row.price, COLUMNS.price, y, { align: "right" });
    text(row.sum, COLUMNS.sum, y, { ...style, align: "right", max: row.kind === "total" ? 120 : 32 });
    if (row.kind === "section") line(y + 1.5);
  }
  text(`Предварительный расчёт, не оферта. Знак ≈ — ориентир по открытым прайсам, ${PRICES_DATE}. Atelier`, EDGE.left, H - 9, { size: 2.4, color: SOFT });
  return canvas;
}
