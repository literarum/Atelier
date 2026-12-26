/** Экспликация помещений и проёмов в CSV для Excel с русской локалью. */
import { millimetres, round } from "../core/utils.js";
import { doorLeaf } from "./openings.js";
import { clearFloor } from "./walls.js";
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
      o.kind === "door" ? "дверь" : "окно", o.axis === "h" ? "X" : "Y",
      number(o.coord), number(o.at), millimetres(o.width),
      o.kind === "door" ? millimetres(doorLeaf(o)) : "", millimetres(o.height), millimetres(o.sill),
      o.confidence === "measured" ? "обмер" : "эскиз",
    ]),
  ];
  return "\ufeff" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
}
