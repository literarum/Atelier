/** Свойства предметов, групп, проёмов и точек сетей. */
import { DOOR_PRESETS, LIMITS, OPENING_STATUSES } from "../../core/constants.js";
import { html, icon } from "../../core/html.js";
import { fmt, millimetres } from "../../core/utils.js";
import { CATALOG_MAP, KITCHEN_MODULES } from "../../data/catalog.js";
import { DOOR_FIT, WINDOW_FIT } from "../../data/fit-options.js";
import { DOOR_DESIGNS } from "../../data/opening-options.js";
import { kindOf, optionsOf } from "../../data/options.js";
import { POINT_MAP } from "../../data/utilities.js";
import { objectWarnings } from "../../services/diagnostics.js";
import { curtainOf } from "../../services/curtains.js";
import { foldout } from "../../services/foldout.js";
import { furnish, modelOf, takesWorktop } from "../../services/furnish.js";
import { OPENING_KINDS, kindKey } from "../../services/opening-kinds.js";
import { usualValue, windowUsual } from "../../services/fit.js";
import { usualOptions } from "../../services/usual.js";
import { gapsOf } from "../../services/gaps.js";
import { mountOf } from "../../services/mounting.js";
import { moves, objectSlots, openingSlots, pointSlots } from "../../services/slots.js";
import { groupBounds } from "../../services/arrange.js";
import { DOOR_USUAL, doorLeaf, doorPreset, hasLeaf, isSwinging, openingName, sashesOf, standsOpen, styleOf } from "../../services/openings.js";
import { allWalls, onWall, roomsBeside } from "../../services/walls.js";
import { actionButton, checkField, fieldPair, fitSection, groupedField, iconAction, makeField, materialRow, numberField, optionField, selectField, statList, textField } from "./fields.js";

const near = (a, b) => Math.abs(a - b) < 0.001;

/** Чем и на какой высоте крепить предмет. */
function mountSection(o, data) {
  const mount = mountOf(o, data);
  if (!mount) return null;
  return html`<section><h3 class="label">Крепление</h3>
    ${statList([
      ["Куда", { ceiling: "в плиту перекрытия", wall: "в стену", tip: "в стену, от опрокидывания" }[mount.kind]], ["Вес с содержимым", `≈ ${fmt(mount.mass, 0)} кг`],
      ["Точек", `${mount.points.length}, по ≈ ${fmt(mount.each, 0)} кг`], ["Высота верхней точки", `${fmt(mount.height)} м`], ["Крепёж", mount.fastener],
    ])}
    <p class="hint">${mount.note}${mount.about && ` ${mount.about}`}${mount.proof && ` Крюк перед подвесом проверяют грузом ${fmt(mount.proof,
      0)} кг в течение 10 минут (ПУЭ, п. 6.6.9).`}</p>${actionButton("mountList", "list", "Все крепления")}</section>`;
}
export function objectPanel(o, data) {
  const warnings = objectWarnings(o, data);
  const limits = { min: LIMITS.thinnest, max: LIMITS.maxObjectSide };
  const { variants = [], w, d, h, name } = CATALOG_MAP.get(o.type);
  const sizes = [["Обычный размер", w, d, h], ...variants];
  const current = sizes.findIndex((v) => near(v[1], o.w) && near(v[2], o.d) && near(v[3], o.h));
  const spec = furnish(o);
  const gaps = gapsOf(o, data);
  const bed = foldout(o);
  const curtain = curtainOf(o);
  return html`
    ${warnings.length > 0 && html`<div class="notice notice--warning" role="status">${icon("warning")}<ul>${warnings.map((text) => html`<li>${text}</li>`)}</ul></div>`}
    <section>${textField("Название", "name", o.name ?? name, LIMITS.roomName)}
      ${variants.length > 0 && selectField("Типовой размер", "variant", [
        ...(current < 0 ? [["", "Свой"]] : []), ...sizes.map((v, i) => [String(i), `${v[0]}: ${fmt(v[1])} × ${fmt(v[2])} м`]),
      ], current < 0 ? "" : String(current))}
    </section>
    ${workshopSection(o, spec)}
    ${o.modules && kitchenSection(o)}
    ${curtain && html`<section><h3 class="label">Положение штор</h3>
      <div class="light-panel__range"><label for="control-cover">Закрыто окна: ${Math.round(curtain.covers * 100)} %</label>
        <input id="control-cover" data-control="cover" type="range" min="${Math.round(curtain.least * 100)}" max="${Math.round(curtain.most * 100)}" step="1" value="${Math.round(curtain.covers * 100)}"></div>
      <div class="button-row">${actionButton("curtainsOpen", "spread-x", "Раздвинуть")}${actionButton("curtainsClose", "curtain", "Задёрнуть")}</div>
      <p class="hint">В прогулке штора открывается и закрывается нажатием. Солнце и темнота в комнате меняются вместе с ней.</p></section>`}
    ${slotsSection(objectSlots(o, spec), "slot")}
    ${optionsSection(o, spec)}
    <section><h3 class="label">Сторона и состояние</h3>
      ${checkField("Отразить слева направо", "mirror", Boolean(o.mirror))}
      ${!curtain && (bed || moves(o)) && checkField(bed ? "Показать разложенным" : "Показать открытым", "open", Boolean(o.open))}
      ${bed && html`${statList([["Спальное место", `${fmt(bed.length)} × ${fmt(bed.width)} м`], ["Нужно места спереди", `${fmt(bed.front)} м`],
        ...(bed.back > 0 ? [["Отступ от стены сзади", `${fmt(bed.back)} м`]] : [])])}<p class="hint">${bed.note}</p>`}
    </section>
    ${mountSection(o, data)}
    <section><h3 class="label">Габариты</h3>
      ${o.modules ? statList([["Ширина ряда", `${fmt(o.w)} м`]]) : fieldPair(numberField("Ширина, м", "w", o.w, limits), numberField("Глубина, м", "d", o.d, limits))}
      ${o.modules && numberField("Глубина, м", "d", o.d, limits)}
      ${fieldPair(numberField("Высота, м", "h", o.h, { min: 0.01, max: LIMITS.maxObjectSide }), numberField("Низ над полом, м", "z", o.z ?? 0, { min: 0, max: 4 }))}
      ${actionButton("size", "scale", "Точные размеры и масштаб")}
    </section>
    <section><h3 class="label">Положение центра</h3>
      ${fieldPair(numberField("X, м", "x", o.x), numberField("Y, м", "y", o.y))}
      ${fieldPair(
        numberField("Поворот, °", "rotation", o.rotation, { min: -3600, max: 3600, step: 1 }),
        actionButton("rotate", "rotate", "На 90°", "btn--align-end"))}
      <h3 class="label">Отступы до стен, м</h3>
      ${[0, 2].map((i) => fieldPair(gaps.slice(i, i + 2).map((g) => (g.value === null ? html`<p class="hint">${g.label}: стены нет</p>` : numberField(g.label, g.key, g.value, { min: 0, max: 50 })))))}
      <p class="hint">Alt и стрелка сдвигают предмет на 1 мм, стрелка — на шаг сетки, Shift и стрелка — на пять шагов.</p>
      ${checkField("Закрепить положение", "locked", o.locked)}
    </section>
    <section><div class="stack">${actionButton("duplicate", "copy", "Дублировать")}
      ${actionButton("remove", "trash", "Удалить", "btn--danger-quiet")}</div></section>`;
}

/** Мастерские: конструкция шкафа и форма столешницы. */
function workshopSection(o, { model }) {
  const [cabinet, top, kitchen] = [model[0] === "cabinet", takesWorktop(o, model), Boolean(o.modules)];
  return (cabinet || top) && html`<section><div class="stack">
    ${kitchen && actionButton("kitchen", "kitchen", "Открыть в мастерской кухни")}
    ${cabinet && actionButton("cabinet", "drill", "Открыть в мастерской мебели")}
    ${top && actionButton("worktop", "vector", o.worktop ? "Изменить столешницу" : "Настроить столешницу")}</div>
    ${o.build && html`<p class="hint">Собрано в мастерской: секции, ящики и двери заданы вами.</p>`}</section>`;
}
function slotsSection(rows, target) {
  if (!rows.length) return false;
  const list = (part) => html`<ul class="list">${part.map((row) => materialRow(row.label, target, row, row.slot))}</ul>`;
  const [main, small] = [rows.filter((row) => !row.detail), rows.filter((row) => row.detail)];
  return html`<section><h3 class="label">Материалы</h3>${main.length > 0 && list(main)}
    ${small.length > 0 && (main.length ? html`<details class="fold" data-fold="details"><summary>Мелкие детали: ${small.length}${icon("chevron")}</summary><div class="fold__body">${list(small)}</div>
      </details>` : list(small))}</section>`;
}

function optionsSection(o, { model: [name] }) {
  const own = modelOf({ ...o, params: undefined })[1];
  const { values, idle } = usualOptions(o);
  // Настройка, которая у этого предмета ничего не меняет, только сбивает с толку.
  const list = optionsOf(name, o.params?.kind ?? kindOf(own)).filter(([key]) => !idle.has(key) || o.params?.[key] !== undefined);
  const field = (option) => optionField(option, o.params?.[option[0]], own[option[0]] ?? option[4] ?? values[option[0]]);
  // У собранного в мастерской шкафа фасады и ручки задаются там же.
  const look = o.build ? [] : list.filter(([, , spec]) => !spec?.light);
  const light = list.filter(([, , spec]) => spec?.light);
  return html`${look.length > 0 && html`<section><h3 class="label">Исполнение</h3>${look.map(field)}
      ${o.params && actionButton("optionsReset", "undo", "Как в каталоге", "btn--ghost")}</section>`}
    ${light.length > 0 && html`<section><h3 class="label">Свет</h3>${checkField("Включён", "lit", !o.off)}${light.map(field)}</section>`}`;
}

function kitchenSection(o) {
  const last = o.modules.length - 1;
  const widths = (kind, w) => [...new Set([...KITCHEN_MODULES[kind].widths, w])].sort((a, b) => a - b);
  return html`<section><h3 class="label">Модули слева направо</h3>
    <ol class="modules">${o.modules.map((m, i) => html`<li>
      <select data-control="moduleKind-${i}" aria-label="Модуль ${i + 1}">
        ${Object.entries(KITCHEN_MODULES).map(([key, { name }]) => html`<option value="${key}" ${key === m.kind && html`selected`}>${name}</option>`)}</select>
      <select data-control="moduleWidth-${i}" aria-label="Ширина модуля ${i + 1}">${widths(m.kind, m.w).map((w) => html`<option value="${w}" ${w === m.w && html`selected`}>${millimetres(w)} мм</option>`)}</select>
      <div class="modules__actions">${iconAction("moduleMove", "arrow-left", `Сдвинуть модуль ${i + 1} влево`, { value: -1, index: i, disabled: i === 0 })}
        ${iconAction("moduleMove", "arrow-right", `Сдвинуть модуль ${i + 1} вправо`, { value: 1, index: i, disabled: i === last })}
        ${iconAction("moduleRemove", "trash", `Удалить модуль ${i + 1}`, { index: i, disabled: last === 0 })}</div></li>`)}</ol>
    ${actionButton("moduleAdd", "plus", "Добавить модуль")}
    ${checkField("Верхние шкафы", "upper", o.upper)}
    <p class="hint">Угловую кухню соберите из двух рядов, поставленных под прямым углом.</p></section>`;
}

const ALIGN = [["left", "align-left", "По левому краю"], ["centerX", "align-center", "По центру по горизонтали"], ["right", "align-right", "По правому краю"],
  ["top", "align-top", "По верхнему краю"], ["centerY", "align-middle", "По центру по вертикали"], ["bottom", "align-bottom", "По нижнему краю"]];
export function groupPanel({ items }) {
  const area = groupBounds(items);
  return html`
    <section>${statList([["Общий габарит", `${fmt(area.w)} × ${fmt(area.d)} м`]])}
      <p class="hint">Shift и нажатие добавляет или убирает предмет. Shift и протягивание по пустому месту выделяет рамкой.</p></section>
    <section>${actionButton("size", "scale", "Точные размеры и масштаб")}</section>
    <section><h3 class="label">Выровнять</h3><div class="icon-row icon-row--even">${ALIGN.map(([value, iconName, label]) => iconAction("align", iconName, label, { value }))}</div>
      <h3 class="label">Равные промежутки</h3><div class="icon-row">
        ${iconAction("distribute", "spread-x", "По горизонтали", { value: "x", disabled: items.length < 3 })}
        ${iconAction("distribute", "spread-y", "По вертикали", { value: "y", disabled: items.length < 3 })}</div></section>
    <section><div class="stack">${actionButton("rotate", "rotate", "Повернуть всё на 90°")}
      ${actionButton("duplicate", "copy", "Дублировать")}
      ${actionButton("remove", "trash", "Удалить", "btn--danger-quiet")}</div></section>`;
}

function opened(o, data) {
  const wall = allWalls(data).find((w) => onWall(o, w));
  return standsOpen(o, wall ? roomsBeside(wall, data) : {});
}
export function openingPanel(o, data) {
  const isDoor = o.kind === "door";
  return html`
    ${openingKind(o, isDoor)}
    ${slotsSection(openingSlots(o), "slot")}
    ${openingSize(o, isDoor)}
    ${openingPlace(o, data, isDoor)}
    ${isDoor ? styleOf(o) !== "empty" && doorFit(o, hasLeaf(o)) : windowFit(o)}
    <section>${actionButton("remove", "trash", isDoor ? "Удалить дверь" : "Удалить окно", "btn--danger-quiet")}</section>`;
}
const openingKind = (o, isDoor) => html`<section>${groupedField("Вид", "style", OPENING_KINDS, kindKey(o), kindKey(o) === "block" && ["block", `${openingName(o)}: своя схема`])}
    ${!isDoor && makeField(o.fit)}
    ${selectField("Перепланировка", "status", OPENING_STATUSES, o.status ?? "existing")}
    ${isDoor && hasLeaf(o) && styleOf(o) !== "folding" && selectField("Рисунок полотна", "design", DOOR_DESIGNS, o.design ?? (styleOf(o) === "entry" ? "entry" : "flat"))}</section>
  ${!isDoor && html`<section>${actionButton("glazing", "window", o.sections ? "Конструктор блока" : "Собрать из секций")}
    <p class="hint">${o.sections ? "Ширина секций, открывание, низ окна, панели, цвет рамы с двух сторон и модель." : "Дверь, окна разной высоты, фрамуги и панели в одной раме."}</p></section>`}`;

const openingSize = (o, isDoor) => html`<section><h3 class="label">Размеры</h3>
  ${isDoor && styleOf(o) === "swing" && doorFields(o)}
  ${fieldPair(numberField("Ширина проёма, м", "width", o.width, { min: 0.35, max: 6 }), numberField("Высота, м", "height", o.height, { min: 0.5, max: 3.6 }))}
  ${actionButton("size", "scale", "Точные размеры и масштаб")}
  ${isDoor && hasLeaf(o) && numberField(styleOf(o) === "double" ? "Ширина обоих полотен, м" : "Ширина полотна, м", "leafWidth", doorLeaf(o), { min: 0.35, max: 5.95 })}
  ${!isDoor && !o.sections && numberField("Низ над полом, м", "sill", o.sill, { min: 0, max: 3 })}
</section>`;

function openingPlace(o, data, isDoor) {
  const axis = { h: " (X)", v: " (Y)" }[o.axis] ?? "";
  const opens = isDoor ? hasLeaf(o) : styleOf(o) !== "fixed";
  return html`<section><h3 class="label">Положение</h3>
    ${numberField(`Центр вдоль стены${axis}, м`, "at", o.at)}
    <p class="hint">${wallNote(o)} Проём можно перетаскивать по этой стене; для другой стены поставьте новый.</p>
    ${isDoor && opens && doorDirection(o)}
    ${opens && checkField(isDoor ? "Открыта в 3D" : "Открыто в 3D", "open", opened(o, data))}
    ${checkField("Размеры сверены мной на месте", "measured", o.confidence === "measured")}
    <p class="hint">Ваша отметка, а не независимая проверка. Изменение геометрии её снимает.</p>
  </section>`;
}
const SWING_ONLY = new Set(["edge", "split", "angle", "hinges", "hingeN", "stopper", "eye"]);
function doorFit(o, leaf) {
  const own = DOOR_USUAL[styleOf(o)];
  const shown = ([key]) => (key !== "split" || styleOf(o) === "double") && (isSwinging(o) || !SWING_ONLY.has(key));
  const groups = DOOR_FIT.filter(([name]) => leaf || ["Коробка", "Наличник"].includes(name)).map(([name, list]) => [name, list.filter(shown)]);
  return fitSection("Точная настройка двери", groups, o.fit, (option) => own?.[option[0]] ?? usualValue(option));
}
function windowFit(o) {
  const n = sashesOf(o).length;
  // У блока створки описаны в секциях, число и вид створок окна к нему не относятся.
  const groups = WINDOW_FIT.map(([name, list]) => [name, list.filter(([key]) => key !== "make" && !(o.sections &&
    (key === "n" || key.startsWith("sash")))).filter(([key]) => !key.startsWith("sash") || Number(key.slice(4)) <= n)]);
  return fitSection("Точная настройка окна", groups, o.fit, (option) => (option[0] === "n" ? n : windowUsual(o.fit, option)));
}
const wallNote = (o) => (o.axis === "s" ? "Наклонная стена."
  : `${o.axis === "h" ? "Горизонтальная" : "Вертикальная"} стена, ${o.axis === "h" ? "Y" : "X"} = ${fmt(o.coord)} м.`);

const doorFields = (o) => html`${selectField("Типоразмер", "doorPreset", [
  ["custom", "Нестандартный"],
  ...DOOR_PRESETS.map((p) => [p.id, `${p.label} ${millimetres(p.leaf)}, проём ${millimetres(p.opening)}`]),
], doorPreset(o)?.id ?? "custom")}
  <p class="hint">Проёмы 710/810/910 мм — справочные значения приложения Б ГОСТ 475-2016. Новую дверь подбирайте по обмеру и документации изготовителя.</p>`;

const doorDirection = (o) => html`${styleOf(o) !== "double" && selectField(isSwinging(o) ? "Петли" : "Полотно уходит", "hinge", o.axis === "v"
  ? [["start", isSwinging(o) ? "Сверху" : "Вверх"], ["end", isSwinging(o) ? "Снизу" : "Вниз"]]
  : [["start", isSwinging(o) ? "Слева" : "Влево"], ["end", isSwinging(o) ? "Справа" : "Вправо"]], o.hinge ?? "start")}
  ${checkField(isSwinging(o) ? "Открывать в другую сторону" : "Полотно с другой стороны стены", "flip", o.flip)}`;

export function pointPanel(p, data) {
  const kind = POINT_MAP.get(p.kind);
  const lights = data.points.filter((q) => q.kind === "light");
  return html`
    <section>${numberField("Высота от пола, м", "height", p.height, { min: 0, max: 4 })}
      ${fieldPair(numberField("X, м", "x", p.x), numberField("Y, м", "y", p.y))}
      ${!kind.wall && numberField("Поворот, °", "rotation", p.rotation, { min: 0, max: 360, step: 1 })}
      ${p.kind.startsWith("switch") && selectField("Чем управляет", "link", [["", "Не указано"], ...lights.map((l, i) => [l.id, l.note || `Светильник ${i + 1}`])], p.link ?? "")}
      ${textField("Заметка", "note", p.note ?? "", 200, p.kind === "light" ? "Например, люстра в гостиной" : "")}
      ${p.kind === "light" && checkField("Включён", "lit", !p.off)}
      <p class="hint">Высота по умолчанию — обычная, а не нормативная. Проект электрики и сантехники составляет специалист.</p>
    </section>
    ${slotsSection(pointSlots(p), "slot")}
    <section>${actionButton("remove", "trash", "Удалить точку", "btn--danger-quiet")}</section>`;
}
