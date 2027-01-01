/** Свойства помещений и стен. */
import { LIMITS, STATUSES } from "../../core/constants.js";
import { html, icon } from "../../core/html.js";
import { fmt, lowerFirst, millimetres } from "../../core/utils.js";
import { CEILING_BASES } from "../../data/ceiling-options.js";
import { SHELL_FIT, TRIM_FIT } from "../../data/fit-options.js";
import { BEARING, CORNICES, PLINTHS, WALL_MATERIALS } from "../../data/materials.js";
import { makeOf } from "../../data/window-makes.js";
import { ceilingHeight, overOf } from "../../services/ceiling.js";
import { trimUsual } from "../../services/finish.js";
import { usualValue } from "../../services/fit.js";
import { endpoints } from "../../services/lines.js";
import { OPENING_KINDS } from "../../services/opening-kinds.js";
import { openingName } from "../../services/openings.js";
import { roomSlots, wallSlot } from "../../services/slots.js";
import { clearSize } from "../../services/survey.js";
import { allWalls, glazing, onWall, roomsBeside, wallThickness } from "../../services/walls.js";
import { mergeCandidates, roomArea, shellOf, zoneArea, zoneParts } from "../../services/zones.js";
import { openingIcon } from "../opening-icon.js";
import { actionButton, fieldPair, fitSection, iconAction, materialRow, numberField, selectField, selectRow, statList, textField } from "./fields.js";

export function roomPanel(room, data) {
  const parts = zoneParts(data.rooms, room);
  const candidates = mergeCandidates(data.rooms, room);
  const clear = room.points ? null : clearSize(room, data);
  const sides = { min: LIMITS.minRoomSide, max: LIMITS.maxRoomSide };
  return html`
    <section>${textField("Название", "name", room.name, LIMITS.roomName)}
      ${statList([
        ["Площадь участка", `${fmt(roomArea(room))} м²`],
        ...(parts.length > 1 ? [["Площадь всей зоны", `${fmt(zoneArea(data.rooms, room))} м²`]] : []),
        ...(clear ? [["Между стенами", `${fmt(clear.w)} × ${fmt(clear.d)} м`]] : []),
        ...(room.survey ? [["Обмер", `невязка ${fmt(room.survey.gap * 100, 1)} см`]] : []),
      ])}
      ${actionButton("survey", "tape", room.survey ? "Обмерить заново" : "Обмерить рулеткой")}
    </section>
    <section>${selectField("Назначение", "roomKind", [["", "Помещение квартиры"], ["balcony", "Балкон или лоджия"]], room.kind ?? "")}</section>
    ${room.kind === "balcony" && fitSection("Балкон", SHELL_FIT, room.shell, usualValue, "shell")}
    ${room.kind === "balcony" && glazedSection(room, data)}
    <section><h3 class="label">Отделка</h3><ul class="list">${roomSlots(room).map((row) => materialRow(row.label, row.target, row))}</ul>
      ${fieldPair(selectField("Плинтус", "plinth", PLINTHS, room.plinth ?? "mid"), selectField("Карниз", "cornice", CORNICES, room.cornice ?? "none"))}
      ${actionButton("ceiling", "ceiling", room.over ? "Изменить потолок и свет" : "Мастерская потолка")}
      ${room.over && html`<p class="hint">${ceilingNote(room, data)}</p>`}
      <p class="hint">Одну стену можно отделать иначе: выберите её на плане или в 3D.</p></section>
    ${trimSection(room)}
    <section><h3 class="label">Размеры по осям стен</h3>
      ${fieldPair(numberField("Ширина, м", "w", room.w, sides), numberField("Глубина, м", "d", room.d, sides))}
      ${fieldPair(numberField("Левый край X, м", "x", room.x), numberField("Верхний край Y, м", "y", room.y))}
      <p class="hint">Соседние помещения не могут пересекаться. Чтобы подвинуть общую стену, выберите её на плане и перетащите.</p>
      ${actionButton("size", "scale", "Точные размеры и масштаб")}
      ${actionButton("boundary", "boundary", "Сдвинуть общую границу")}
    </section>
    ${wallsSection(room, data)}
    ${vertexSection(room)}
    ${parts.length > 1 && html`<section><h3 class="label">Части зоны</h3><ul class="list">
      ${parts.map((part) => selectRow({ kind: "room", id: part.id, title: part.name, meta: `${fmt(part.w)} × ${fmt(part.d)} м`, color: part.color, exact: true, current: part.id === room.id }))}
    </ul>${actionButton("splitZone", "split", "Разделить на помещения")}</section>`}
    ${candidates.length > 0 && html`<section>${selectField("Объединить с соседним", "mergeWith", [["", "Выберите помещение"], ...candidates.map((r) => [r.id, r.name])], "")}
      <p class="hint">Стена между ними исчезнет вместе с дверью в ней.</p></section>`}
    <section>${actionButton("remove", "trash", "Удалить помещение", "btn--danger-quiet")}</section>`;
}

function ceilingNote(room, { settings }) {
  const { base, lines, spots } = overOf(room);
  const parts = [CEILING_BASES.find(([id]) => id === base)[1], `высота ${fmt(ceilingHeight(settings, room))} м`, ...(lines.length ? [`линий света: ${lines.length}`] : []),
    ...(spots.length ? [`спотов: ${spots.length}`] : [])];
  return `${parts.join(", ")}.`;
}

/** Профиль и размеры погонажа: только того, который в комнате есть. */
function trimSection(room) {
  const none = { Плинтус: (room.plinth ?? "mid") === "none", Карниз: (room.cornice ?? "none") === "none" };
  const groups = TRIM_FIT.filter(([name]) => !none[name]);
  const own = trimUsual(room);
  return groups.length > 0 && fitSection("Точная настройка погонажа", groups, room.trim, (option) => own[option[0]] ?? usualValue(option), "trim");
}

/** Стены списком: без мыши их иначе не выбрать. */
function wallsSection(room, data) {
  const walls = allWalls(data).filter((w) => {
    const { a, b } = roomsBeside(w, data);
    return !w.free && (a?.id === room.id || b?.id === room.id);
  });
  return html`<section><h3 class="label">Стены</h3><ul class="list">${walls.map((w) => {
    const { a, b } = roomsBeside(w, data);
    const neighbour = a?.id === room.id ? b : a;
    return selectRow({ kind: "wall", id: w.id, title: neighbour ? `К помещению «${neighbour.name}»` : "Наружная", meta: [`${fmt(w.end - w.start)} м`, ...openingsOf(w,
      data).map((o) => openingName(o).toLowerCase())].join(", "), iconName: "wall" });
  })}</ul></section>`;
}

function vertexSection(room) {
  if (!room.points) return html`<section>${actionButton("toPolygon", "polygon", "Изменить форму по точкам")}</section>`;
  return html`<section><h3 class="label">Углы</h3>
    <p class="hint">Перетаскивайте углы на плане. Точка посередине стороны добавляет новый угол.</p>
    ${room.points.map(([x, y], i) => html`<div class="vertex">
      <div class="field"><label for="field-p-${i}-0">${i + 1}: X, м</label><input id="field-p-${i}-0" data-field="p-${i}-0" type="number" inputmode="decimal" step="0.001" value="${x}"></div>
      <div class="field"><label for="field-p-${i}-1">Y, м</label><input id="field-p-${i}-1" data-field="p-${i}-1" type="number" inputmode="decimal" step="0.001" value="${y}"></div>
      ${iconAction("removeVertex", "close", `Удалить угол ${i + 1}`, { index: i, disabled: room.points.length <= 3 })}</div>`)}
  </section>`;
}

/** Остекление каждой стены балкона настраивается отдельно. */
function glazedSection(room, data) {
  const list = glazing({ ...data, openings: [] }).map((o) => [o, allWalls(data).find((w) => w.id === o.glazing)]).filter(([, w]) => Object.values(roomsBeside(w, data)).some((r) => r?.id === room.id));
  if (!list.length) return html`<section><p class="hint">Выберите вид остекления: после этого каждую стену балкона можно собрать из своих секций.</p></section>`;
  return html`<section><h3 class="label">Остекление по стенам</h3><div class="stack">${list.map(([, w]) => html`<button type="button" class="btn" data-action="glazing" data-value="${w.id}">
    ${icon("window")}<span>Стена ${fmt(w.end - w.start)} м${w.glass && ", своя схема"}</span></button>`)}</div></section>`;
}

const openingsOf = (wall, data) => data.openings.filter((o) => onWall(o, wall));
/** Двери и окна этой стены. У стены между комнатой и балконом раздел первый и сразу раскрыт на балконных дверях. */
function openingsSection(wall, data, passage) {
  const list = openingsOf(wall, data);
  const groups = passage ? OPENING_KINDS : [...OPENING_KINDS.slice(1), OPENING_KINDS[0]];
  return html`<section><h3 class="label">${passage ? "Выход на балкон: двери и окна" : "Двери и окна"}</h3>
    ${list.length > 0 && html`<ul class="list">${list.map((o) => selectRow({ kind: "opening", id: o.id, title: openingName(o), meta: `${millimetres(o.width)} × ${millimetres(o.height)} мм${o.kind === "window"
      ? `, ${lowerFirst(makeOf(o.fit).name)}` : ""}`, iconName: o.kind === "window" ? "window" : "door" }))}</ul>`}
    ${passage && list.length > 1 && list.some((o) => o.kind === "door") && html`${actionButton("joinOnWall", "window", "Собрать в балконный блок")}
      <p class="hint">Дверь и окно встанут в одну раму на том же месте, размеры сохранятся.</p>`}
    <p class="hint">${list.length ? "Нажмите на проём, чтобы сменить вид, материал рамы и размеры. Ниже — что можно добавить рядом." : "Нажмите на вид: проём встанет посередине стены, потом его можно сдвинуть."}</p>
    ${groups.map(([name, kinds]) => html`<details class="fold" data-fold="wall:${name}"><summary>${name}${icon("chevron")}</summary><div class="fold__body"><ul class="opening-kinds">
      ${kinds.map(([key, title]) => html`<li><button type="button" class="row" data-action="addOnWall" data-value="${key}">${openingIcon(key)}<span class="row__text"><span class="row__title">${title}</span></span>
        <span class="row__action">${icon("plus")}</span></button></li>`)}</ul></div></details>`)}</section>`;
}

export function wallPanel(wall, data) {
  const { a, b } = roomsBeside(wall, data);
  const [[x1, y1], [x2, y2]] = endpoints(wall);
  if (wall.balconyExterior) return html`<section>${statList([["Длина по оси", `${fmt(wall.end - wall.start)} м`]])}<p class="hint">Вид ограждения и остекление выбираются в свойствах балкона.</p>
    ${(a ?? b) && html`<ul class="list">${selectRow({ kind: "room", id: (a ?? b).id, title: (a ?? b).name, meta: "Остекление и ограждение", iconName: "balcony" })}</ul>`}</section>`;
  const finish = (key, room) => room && materialRow(`Со стороны «${room.name}»`, key, wallSlot(wall, key, room));
  const passage = [a, b].some((r) => r?.kind === "balcony") && a && b;
  return html`
    ${passage && openingsSection(wall, data, passage)}
    <section>${statList([["Длина по оси", `${fmt(wall.end - wall.start)} м`], ["Площадь одной стороны", `${fmt((wall.end - wall.start) * data.settings.wallHeight)} м²`]])}
      <p class="hint">Перетащите выбранную стену на плане: соседние помещения изменят размер.</p>
      ${wall.free && html`${fieldPair(numberField("X1, м", "x1", round3(x1)), numberField("Y1, м", "y1", round3(y1)))}
        ${fieldPair(numberField("X2, м", "x2", round3(x2)), numberField("Y2, м", "y2", round3(y2)))}`}
    </section>
    ${!passage && openingsSection(wall, data, passage)}
    <section><h3 class="label">Конструкция</h3>
      ${numberField("Толщина, м", "thickness", round3(wallThickness(wall, data.settings)), { min: 0.03, max: 1 })}
      ${wall.glazed && wall.infill !== "solid" && shellOf(a ?? b).glass !== "none" && actionButton("glazing", "window", wall.glass ? "Изменить остекление" : "Собрать остекление из секций")}
      ${wall.glazed && selectField("Заполнение", "infill", [["", "Остекление"], ["solid", "Глухая стена"]], wall.infill ?? "")}
      ${actionButton("size", "scale", "Точные размеры и масштаб")}
      ${selectField("Материал", "material", WALL_MATERIALS, wall.material ?? "")}
      ${selectField("Несущая", "bearing", BEARING, wall.bearing ?? "")}
      ${selectField("Перепланировка", "status", STATUSES, wall.status ?? "existing")}
      ${wall.bearing === "yes" && wall.status === "demolish" && html`<p class="notice notice--warning">${icon("warning")}<span>Несущую стену нельзя сносить без проекта и обследования конструкций.</span></p>`}
      <p class="hint">Несущая стена или нет, определяет проектировщик по документам на дом, а не редактор.</p>
      ${textField("Заметка", "note", wall.note ?? "", 200)}
    </section>
    ${(a || b) && html`<section><h3 class="label">Отделка</h3><ul class="list">${finish("finishA", a)}${finish("finishB", b)}</ul></section>`}
    ${wall.free && html`<section>${actionButton("remove", "trash", "Удалить перегородку", "btn--danger-quiet")}</section>`}`;
}
const round3 = (v) => Math.round(v * 1000) / 1000;
