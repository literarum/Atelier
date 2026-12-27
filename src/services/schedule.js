/** Экспликация помещений и проёмов в CSV для Excel с русской локалью. */
import { millimetres, round } from "../core/utils.js";
import { itemName } from "../data/catalog.js";
import { mountRows } from "./mounting.js";
import { doorLeaf, openingName } from "./openings.js";
import { pointSchedule } from "./utilities.js";
import { clearFloor } from "./walls.js";
import { pipePlan, wiringPlan } from "./wiring.js";
import { indoorArea, zoneRows } from "./zones.js";

/** Значение, начинающееся с =, +, @, - или табуляции, Excel выполнил бы как формулу. */
const cell = (value) => {
  const text = String(value ?? "");
  const isNumber = /^-?\d+(,\d+)?$/.test(text);
  const safe = !isNumber && /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};
/** Число в виде «4,56»: с точкой русский Excel распознал бы его как текст или дату. */
const number = (value, digits = 3) => String(round(value, digits)).replace(".", ",");
/** Площади — с сотыми, как в интерфейсе и в документах БТИ. */
const areaCell = (value) => value.toFixed(2).replace(".", ",");

export function scheduleCsv(data) {
  const rows = [
    ["ATELIER 8", "Условная модель, не БТИ"],
    ["Зона", "Тип", "Площадь м²", "Части"],
    ...zoneRows(data).map((g) => [g.name, g.kind === "balcony" ? "балкон" : "внутренняя", areaCell(g.area), g.parts]),
    ["Итого внутренних зон", "", areaCell(indoorArea(data.rooms))],
    ["Модельная чистая площадь пола", "", areaCell(clearFloor(data))],
    ["Проём", "Ось", "Координата стены м", "Центр м", "Ширина мм", "Полотно мм", "Высота мм", "Низ мм", "Источник"],
    ...data.openings.map((o) => [
      openingName(o).toLocaleLowerCase("ru"), { h: "X", v: "Y", s: "наклонная" }[o.axis],
      number(o.coord), number(o.at), millimetres(o.width),
      o.kind === "door" ? millimetres(doorLeaf(o)) : "", millimetres(o.height), millimetres(o.sill),
      o.confidence === "measured" ? "обмер" : "эскиз",
    ]),
  ];
  if (data.points?.length) {
    rows.push(["Точка", "Помещение", "Высота м", "Заметка"]);
    for (const p of pointSchedule(data).rows) rows.push([p.name, p.room, number(p.height), p.note]);
  }
  return csv(rows);
}
export const csv = (rows) => "\ufeff" + rows.map((row) => row.map(cell).join(";")).join("\r\n");

/** Расчёт материалов из estimate(). */
export const estimateCsv = ({ rooms, totals }) => csv([
  ["Материал", "Нужно", "Запас %", "С запасом", "Единица", "Количество"],
  ...totals.map((r) => [r.name, number(r.net, 2), r.waste, number(r.gross, 2), r.unit, r.pieces ?? ""]),
  ["Помещение", "Пол м²", "Стены м²", "Плинтус м"],
  ...rooms.map((r) => [r.name, areaCell(r.floorArea), areaCell(r.wallArea), number(r.plinth, 2)]),
]);

/** Линии щита, трубы и крепёж одной таблицей для мастера. */
export function networkCsv(data) {
  const { lines } = wiringPlan(data);
  const comma = (v) => String(v).replace(".", ",");
  return csv([
    ["Линия", "Точек", "Мощность, кВт", "Ток, А", "Автомат, А", "Кабель", "Выдержит, А", "Длина, м", "Потери, %"], ...lines.map((l) => [l.name, l.points.length, comma(l.kw), comma(l.amps), l.breaker || "",
      l.cable, comma(l.holds || ""),
      comma(l.length), comma(l.drop)]),
    [], ["Труба", "Диаметр, мм", "Длина, м", "Перепад, м"], ...pipePlan(data).rows.map((r) => [r.name, r.size, comma(r.length), comma(r.fall ?? "")]),
    [], ["Предмет", "Вес, кг", "Точек", "На точку, кг", "Крепёж", "Высота, м", "Как крепить"], ...mountRows(data).map(({ o, mount: m }) => [itemName(o), comma(m.mass), m.points.length, comma(m.each), m.fastener,
      comma(m.height), [m.note, m.about, m.proof && `Проверочный груз крюка ${m.proof} кг, 10 минут`].filter(Boolean).join(" ")]),
  ]);
}
