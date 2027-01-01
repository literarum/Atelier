/** Содержимое панели свойств. Функции чистые: проект → разметка. Здесь — обзор и общие части. */
import { LIMITS } from "../../core/constants.js";
import { html, icon } from "../../core/html.js";
import { fmt, millimetres, plural } from "../../core/utils.js";
import { itemIcon, itemName } from "../../data/catalog.js";
import { POINT_MAP } from "../../data/utilities.js";
import { bounds } from "../../services/geometry.js";
import { openingName } from "../../services/openings.js";
import { surveyConflicts } from "../../services/survey.js";
import { COMMENT_TEXT } from "../../services/comments.js";
import { clearFloor } from "../../services/walls.js";
import { balconyArea, indoorArea, zoneArea } from "../../services/zones.js";
import { costOverview } from "./cost-section.js";
import { actionButton, checkField, fieldPair, numberField, selectRow, statList, textField } from "./fields.js";

const size = (item) => `${fmt(item.w)} × ${fmt(item.d)} м`;
const lineLength = (a) => Math.hypot(a.x2 - a.x1, a.y2 - a.y1);

const wallTitle = (w) => (w.free ? "Перегородка" : w.balconyExterior ? "Ограждение балкона" : w.facade ? "Стена между комнатой и балконом" : w.exterior ? "Наружная стена" : "Внутренняя стена");

const signature = ({ author, at }) => `${author || "Без имени"}, ${new Date(at).toLocaleString("ru", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}`;

export function describeSelection(selection, item) {
  if (!item) return { title: "Обзор проекта", description: "Выберите предмет, помещение или проём" };
  switch (selection.kind) {
    case "room": return { title: item.name, description: `Помещение, ${size(item)}` };
    case "object": return { title: itemName(item), description: `Предмет, ${size(item)}` };
    case "opening": return { title: openingName(item), description: `Проём ${millimetres(item.width)} мм` };
    case "wall": return { title: wallTitle(item), description: `Длина по оси ${fmt(item.end - item.start)} м` };
    case "point": return { title: POINT_MAP.get(item.kind).name, description: `Высота ${fmt(item.height)} м` };
    case "group": return { title: `Предметов: ${item.items.length}`, description: "Двигаются и поворачиваются вместе" };
    case "comment": return { title: item.done ? "Замечание решено" : "Замечание", description: signature(item) };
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
      ${scaleNotice(data)}
    </section>
    ${costOverview(data)}
    <section><h3 class="label">Помещения</h3>
      <ul class="list">${data.rooms.filter((r) => r.label !== false).map((r) => selectRow({
        kind: "room", id: r.id, title: r.name, color: r.color,
        meta: `${fmt(zoneArea(data.rooms, r))} м²${r.survey ? " · обмер" : ""}${r.zone ? " · составная зона" : ""}`,
      }))}</ul>
      ${!data.rooms.length && html`<p class="empty">Помещений пока нет. Обмерьте первое рулеткой, нарисуйте инструментом «Комната» или задайте размеры.</p>`}
      <div class="stack">${actionButton("survey", "tape", "Обмерить помещение")}
      ${actionButton("addRoom", "plus", "Помещение по размерам")}</div>
    </section>
    ${itemsSection(data)}
    <section><h3 class="label">Проверка и расчёты</h3><div class="stack">
      ${actionButton("diagnose", "check", "Проверить план и удобство")}
      ${actionButton("estimate", "calculator", "Рассчитать материалы")}
      ${actionButton("renovation", "hammer", "Ведомость перепланировки")}
      ${actionButton("openingSchedule", "list", scheduleTitle(data.openings))}
      ${data.points.length > 0 && actionButton("pointSchedule", "socket", `Ведомость сетей: ${data.points.length}`)}</div>
    </section>
    <section><h3 class="label">Экспорт</h3><div class="stack">
      ${actionButton("pdf", "printer", "PDF в масштабе")}
      ${actionButton("exportCsv", "upload", "Экспликация CSV")}
      ${actionButton("exportPlan", "image", "План PNG")}
      ${actionButton("exportScene", "image", "3D-вид PNG")}</div>
    </section>
    <section><h3 class="label">Стены</h3>${fieldPair(
      numberField("Высота, м", "wallHeight", data.settings.wallHeight, { min: 2, max: 4 }),
      numberField("Толщина, м", "wallThickness", data.settings.wallThickness, { min: 0.05, max: 0.6 }),
    )}</section>
    <section><h3 class="label">Масштаб</h3><div class="stack">
      ${actionButton("size", "scale", "Изменить размеры квартиры")}
      ${actionButton("calibrate", "ruler", "Калибровать по обмеру")}
      ${actionButton("boundary", "boundary", "Сдвинуть общую границу")}</div>
    </section>
    <section><h3 class="label">Проект</h3>
      ${textField("Название", "title", data.meta?.title ?? "", LIMITS.title)}
      ${textField("Адрес", "address", data.meta?.address ?? "", LIMITS.address, "Необязательно")}
      <p class="hint">Хранится только в этом браузере и в файле JSON, который вы скачиваете. В ссылку адрес не попадает.</p>
    </section>`;
}

function scheduleTitle(openings) {
  const doors = openings.filter((o) => o.kind === "door").length;
  const windows = openings.length - doors;
  return `Ведомость: ${doors} ${plural(doors, ["дверь", "двери", "дверей"])}, ${windows} ${plural(windows, ["окно", "окна", "окон"])}`;
}

function scaleNotice(data) {
  const { calibration } = data.meta ?? {};
  const surveyed = data.rooms.filter((r) => r.survey).length;
  const conflicts = surveyConflicts(data);
  const text = surveyed
    ? `Обмерено помещений: ${surveyed} из ${data.rooms.length}. ${surveyed === data.rooms.length ? "Модель построена по вашему обмеру." : "Размеры остальных условны."}`
    : calibration
      ? `Масштаб откалиброван вами: X ×${fmt(calibration.factorX ?? calibration.factor, 3)}, Y ×${fmt(calibration.factorY ?? calibration.factor, 3)}. Это не полный обмер.`
      : "Размеры условны. Не используйте их для строительных решений без обмера.";
  return html`<p class="notice">${icon("info")}<span>${text}</span></p>
    ${conflicts.length > 0 && html`<div class="notice notice--warning">${icon("warning")}<ul>${conflicts.map(({ room, difference }) => html`
      <li>${room.name}: модель разошлась с обмером${difference ? ` на ${Math.round(difference * 100)} см` : ""}</li>`)}</ul></div>`}`;
}

function itemsSection(data) {
  const { objects, openings, annotations, points, comments = [] } = data;
  return html`<section><h3 class="label">Мебель, двери и окна</h3>
    <ul class="list">
      ${objects.map((o) => selectRow({ kind: "object", id: o.id, title: itemName(o), meta: size(o), iconName: itemIcon(o) }))}
      ${openings.map((o) => selectRow({ kind: "opening", id: o.id, title: openingName(o), meta: `${millimetres(o.width)} мм`, iconName: o.kind }))}
      ${data.walls.filter((w) => w.free).map((w) => selectRow({ kind: "wall", id: w.id, title: "Перегородка", meta: `${fmt(w.end - w.start)} м`, iconName: "wall" }))}
      ${points.map((p) => selectRow({ kind: "point", id: p.id, title: POINT_MAP.get(p.kind).name, meta: `высота ${fmt(p.height)} м`, iconName: "socket" }))}
      ${annotations.map((a) => selectRow({ kind: "annotation", id: a.id, title: "Размерная линия", meta: `${fmt(lineLength(a))} м`, iconName: "ruler" }))}
      ${comments.map((c, i) => selectRow({ kind: "comment", id: c.id, title: `${i + 1}. ${c.text || "Замечание без текста"}`, meta: c.done ? "Решено" : signature(c), iconName: "comment" }))}
    </ul>
    <div class="stack">
      ${actionButton("addOpening", "plus", "Дверь или окно по координатам")}
      ${actionButton("addMeasurement", "plus", "Размер по координатам")}
    </div></section>`;
}

export const commentPanel = (c) => html`
  <section><div class="field"><label for="field-text">Замечание</label>
      <textarea id="field-text" data-field="text" rows="4" maxlength="${COMMENT_TEXT}" placeholder="Что исправить или обсудить в этом месте">${c.text}</textarea></div>
    ${checkField("Решено", "commentDone", c.done === true)}</section>
  <section><h3 class="label">Ответы</h3>
    ${c.replies?.length > 0 && html`<ol class="chat chat--plain">${c.replies.map((r) => html`<li><span class="row__meta">${signature(r)}</span><p>${r.text}</p></li>`)}</ol>`}
    <div class="field"><label for="field-reply">Новый ответ</label><textarea id="field-reply" data-field="reply" rows="2" maxlength="${COMMENT_TEXT}"></textarea></div>
    ${actionButton("commentReply", "comment", "Ответить")}</section>
  <section>${actionButton("remove", "trash", "Удалить замечание", "btn--danger-quiet")}</section>`;

export const annotationPanel = (a) => html`
  <section>${statList([["Расстояние", `${fmt(lineLength(a), 3)} м`]])}
    ${fieldPair(numberField("X1, м", "x1", a.x1), numberField("Y1, м", "y1", a.y1))}
    ${fieldPair(numberField("X2, м", "x2", a.x2), numberField("Y2, м", "y2", a.y2))}
  </section>
  <section>${actionButton("remove", "trash", "Удалить линию", "btn--danger-quiet")}</section>`;
