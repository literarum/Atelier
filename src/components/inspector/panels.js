/** Содержимое панели свойств для каждого вида выделения. Функции чистые: проект → разметка. */
import { CATALOG_MAP, DOOR_PRESETS, LIMITS, OBJECT_SWATCHES, ROOM_SWATCHES } from "../../core/constants.js";
import { html, icon } from "../../core/html.js";
import { fmt, millimetres, plural } from "../../core/utils.js";
import { objectWarnings } from "../../services/diagnostics.js";
import { bounds } from "../../services/geometry.js";
import { doorLeaf, doorPreset } from "../../services/openings.js";
import { clearFloor } from "../../services/walls.js";
import { balconyArea, indoorArea, roomArea, zoneArea, zoneParts } from "../../services/zones.js";
import { actionButton, checkField, colorField, fieldPair, numberField, selectField, selectRow, statList, textField } from "./fields.js";

const size = (item) => `${fmt(item.w)} × ${fmt(item.d)} м`;
const openingName = (o) => (o.kind === "door" ? "Дверь" : "Окно");
const lineLength = (a) => Math.hypot(a.x2 - a.x1, a.y2 - a.y1);

export function describeSelection(selection, item) {
  if (!item) return { title: "Обзор проекта", description: "Выберите предмет, помещение или проём" };
  switch (selection.kind) {
    case "room": return { title: item.name, description: `Помещение, ${size(item)}` };
    case "object": return { title: CATALOG_MAP.get(item.type).name, description: `Предмет, ${size(item)}` };
    case "opening": return { title: openingName(item), description: `Проём ${millimetres(item.width)} мм` };
    default: return { title: "Размерная линия", description: `${fmt(lineLength(item))} м` };
  }
}

export function overviewPanel(data) {
  const area = bounds(data.rooms);
  return html`
    <section><h3 class="label">Площадь</h3>
      ${statList([
        ["Внутренние помещения", `${fmt(indoorArea(data.rooms))} м²`],
        ["За вычетом стен", `${fmt(clearFloor(data))} м²`],
        ["Балкон", `${fmt(balconyArea(data.rooms))} м²`],
        ...(data.rooms.length ? [["Габарит по осям", `${fmt(area.w)} × ${fmt(area.d)} м`]] : []),
      ])}
      ${scaleNotice(data.meta?.calibration)}
    </section>
    <section><h3 class="label">Помещения</h3>
      <ul class="list">${data.rooms.filter((r) => r.label !== false).map((r) => selectRow({
        kind: "room", id: r.id, title: r.name, color: r.color,
        meta: `${fmt(zoneArea(data.rooms, r))} м²${r.zone ? " · составная зона" : ""}`,
      }))}</ul>
      ${!data.rooms.length && html`<p class="empty">Помещений пока нет. Нарисуйте первое инструментом «Комната» или задайте размеры.</p>`}
      ${actionButton("addRoom", "plus", "Помещение по размерам")}
    </section>
    ${itemsSection(data)}
    <section><h3 class="label">Стены</h3>${fieldPair(
      numberField("Высота, м", "wallHeight", data.settings.wallHeight, { min: 2, max: 4 }),
      numberField("Толщина, м", "wallThickness", data.settings.wallThickness, { min: 0.05, max: 0.6 }),
    )}</section>
    <section><h3 class="label">Масштаб</h3><div class="stack">
      ${actionButton("calibrate", "ruler", "Калибровать по обмеру")}
      ${actionButton("boundary", "boundary", "Сдвинуть общую границу")}</div>
    </section>
    <section><h3 class="label">Проверка и экспорт</h3><div class="stack">
      ${actionButton("diagnose", "check", "Проверить пересечения")}
      ${actionButton("openingSchedule", "list", scheduleTitle(data.openings))}
      ${actionButton("exportCsv", "download", "Экспликация CSV")}
      ${actionButton("exportPlan", "image", "План PNG")}
      ${actionButton("exportScene", "image", "3D-вид PNG")}</div>
    </section>
    <section><h3 class="label">Проект</h3>
      ${textField("Название", "title", data.meta?.title ?? "", LIMITS.title)}
      ${textField("Адрес", "address", data.meta?.address ?? "", LIMITS.address, "Необязательно")}
      <p class="hint">Хранится только в этом браузере и в файле JSON, который вы скачиваете.</p>
    </section>`;
}

function scheduleTitle(openings) {
  const doors = openings.filter((o) => o.kind === "door").length;
  const windows = openings.length - doors;
  return `Ведомость: ${doors} ${plural(doors, ["дверь", "двери", "дверей"])}, ${windows} ${plural(windows, ["окно", "окна", "окон"])}`;
}

const scaleNotice = (calibration) => html`<p class="notice">${icon("info")}<span>${calibration
  ? `Масштаб откалиброван вами: X ×${fmt(calibration.factorX ?? calibration.factor, 3)}, Y ×${fmt(calibration.factorY ?? calibration.factor, 3)}. Это не полный обмер.`
  : "Размеры сняты с изображения и условны. Не используйте их для строительных решений без обмера."}</span></p>`;

function itemsSection(data) {
  const { objects, openings, annotations } = data;
  return html`<section><h3 class="label">Мебель, двери и окна</h3>
    <ul class="list">
      ${objects.map((o) => selectRow({ kind: "object", id: o.id, title: CATALOG_MAP.get(o.type).name, meta: size(o), iconName: o.type }))}
      ${openings.map((o) => selectRow({ kind: "opening", id: o.id, title: openingName(o), meta: `${millimetres(o.width)} мм`, iconName: o.kind }))}
      ${annotations.map((a) => selectRow({ kind: "annotation", id: a.id, title: "Размерная линия", meta: `${fmt(lineLength(a))} м`, iconName: "ruler" }))}
    </ul>
    <div class="stack">
      ${actionButton("addOpening", "plus", "Дверь или окно по координатам")}
      ${actionButton("addMeasurement", "plus", "Размер по координатам")}
    </div></section>`;
}

export function roomPanel(room, data) {
  const parts = zoneParts(data.rooms, room);
  return html`
    <section>${textField("Название", "name", room.name, LIMITS.roomName)}
      ${fieldPair(
        numberField("Ширина, м", "w", room.w, { min: LIMITS.minRoomSide, max: LIMITS.maxRoomSide }),
        numberField("Глубина, м", "d", room.d, { min: LIMITS.minRoomSide, max: LIMITS.maxRoomSide }))}
      ${fieldPair(numberField("Левый край X, м", "x", room.x), numberField("Верхний край Y, м", "y", room.y))}
      ${statList([
        ["Площадь участка", `${fmt(roomArea(room))} м²`],
        ...(parts.length > 1 ? [["Площадь всей зоны", `${fmt(zoneArea(data.rooms, room))} м²`]] : []),
      ])}
      <p class="hint">Соседние помещения не могут пересекаться. Чтобы подвинуть стену между ними, сдвиньте общую границу.</p>
      ${actionButton("boundary", "boundary", "Сдвинуть общую границу")}
    </section>
    ${parts.length > 1 && html`<section><h3 class="label">Части зоны</h3><ul class="list">
      ${parts.map((part) => selectRow({ kind: "room", id: part.id, title: part.name, meta: size(part), color: part.color, exact: true, current: part.id === room.id }))}
    </ul></section>`}
    <section>${colorField("Покрытие пола", room.color, ROOM_SWATCHES)}</section>
    <section>${actionButton("remove", "trash", "Удалить помещение", "btn--danger-quiet")}</section>`;
}

export function objectPanel(o, data) {
  const warnings = objectWarnings(o, data);
  const limits = { min: 0.1, max: LIMITS.maxObjectSide };
  return html`
    ${warnings.length > 0 && html`<div class="notice notice--warning" role="status">${icon("warning")}<ul>${warnings.map((text) => html`<li>${text}</li>`)}</ul></div>`}
    <section><h3 class="label">Положение центра</h3>
      ${fieldPair(numberField("X, м", "x", o.x), numberField("Y, м", "y", o.y))}
      ${fieldPair(
        numberField("Поворот, °", "rotation", o.rotation, { min: -3600, max: 3600, step: 1 }),
        actionButton("rotate", "rotate", "На 90°", "btn--align-end"))}
      ${checkField("Закрепить положение", "locked", o.locked)}
    </section>
    <section><h3 class="label">Габариты</h3>
      ${fieldPair(numberField("Ширина, м", "w", o.w, limits), numberField("Глубина, м", "d", o.d, limits))}
      ${numberField("Высота, м", "h", o.h, { min: 0.01, max: LIMITS.maxObjectSide })}
    </section>
    <section>${colorField("Цвет", o.color, OBJECT_SWATCHES)}</section>
    <section><div class="stack">${actionButton("duplicate", "copy", "Дублировать")}
      ${actionButton("remove", "trash", "Удалить", "btn--danger-quiet")}</div></section>`;
}

export function openingPanel(o) {
  const isDoor = o.kind === "door";
  return html`
    <section><h3 class="label">Размеры</h3>
      ${isDoor && doorFields(o)}
      ${fieldPair(
        numberField("Ширина проёма, м", "width", o.width, { min: 0.35, max: 3 }),
        numberField("Высота, м", "height", o.height, { min: 0.5, max: 3.6 }))}
      ${isDoor
        ? numberField("Ширина полотна, м", "leafWidth", doorLeaf(o), { min: 0.35, max: 2.95 })
        : numberField("Низ над полом, м", "sill", o.sill, { min: 0, max: 3 })}
    </section>
    <section><h3 class="label">Положение</h3>
      ${numberField(`Центр вдоль стены (${o.axis === "h" ? "X" : "Y"}), м`, "at", o.at)}
      <p class="hint">${o.axis === "h" ? "Горизонтальная" : "Вертикальная"} стена, ${o.axis === "h" ? "Y" : "X"} = ${fmt(o.coord)} м. Проём можно перетаскивать по этой стене; для другой стены поставьте новый.</p>
      ${isDoor && doorDirection(o)}
      ${checkField("Размеры сверены мной на месте", "measured", o.confidence === "measured")}
      <p class="hint">Ваша отметка, а не независимая проверка. Изменение геометрии её снимает.</p>
    </section>
    <section>${actionButton("remove", "trash", isDoor ? "Удалить дверь" : "Удалить окно", "btn--danger-quiet")}</section>`;
}

const doorFields = (o) => html`${selectField("Типоразмер", "doorPreset", [
  ["custom", "Нестандартный"],
  ...DOOR_PRESETS.map((p) => [p.id, `${p.label}, проём ${millimetres(p.opening)} мм`]),
], doorPreset(o)?.id ?? "custom")}
  <p class="hint">Проёмы 710/810/910 мм — справочные значения приложения Б ГОСТ 475-2016. Новую дверь подбирайте по обмеру и документации изготовителя.</p>`;

const doorDirection = (o) => html`${selectField("Петли", "hinge", o.axis === "h"
  ? [["start", "Слева"], ["end", "Справа"]]
  : [["start", "Сверху"], ["end", "Снизу"]], o.hinge ?? "start")}
  ${checkField("Открывать в другую сторону", "flip", o.flip)}`;

export const annotationPanel = (a) => html`
  <section>${statList([["Расстояние", `${fmt(lineLength(a), 3)} м`]])}
    ${fieldPair(numberField("X1, м", "x1", a.x1), numberField("Y1, м", "y1", a.y1))}
    ${fieldPair(numberField("X2, м", "x2", a.x2), numberField("Y2, м", "y2", a.y2))}
  </section>
  <section>${actionButton("remove", "trash", "Удалить линию", "btn--danger-quiet")}</section>`;
