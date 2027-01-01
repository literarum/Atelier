/** Повторяющиеся элементы панели свойств. */
import { html, icon } from "../../core/html.js";
import { WINDOW_MAKES } from "../../data/window-makes.js";
import { surfaceThumb } from "../thumbs.js";

export const numberField = (label, field, value, { min = -200, max = 200, step = 0.001 } = {}) => html`
  <div class="field"><label for="field-${field}">${label}</label>
    <input id="field-${field}" data-field="${field}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${value}">
  </div>`;

export const textField = (label, field, value, maxLength, placeholder = "") => html`
  <div class="field"><label for="field-${field}">${label}</label>
    <input id="field-${field}" data-field="${field}" type="text" maxlength="${maxLength}" placeholder="${placeholder}" value="${value}">
  </div>`;

export const checkField = (label, control, checked) => html`<label class="switch">
  <input type="checkbox" role="switch" data-control="${control}" ${checked && html`checked`}><span>${label}</span></label>`;

export const selectField = (label, control, options, value) => html`
  <div class="field"><label for="control-${control}">${label}</label>
    <select id="control-${control}" data-control="${control}">
      ${options.map(([key, text]) => html`<option value="${key}" ${key === value && html`selected`}>${text}</option>`)}
    </select></div>`;

/** Список с разделами: groups — [название раздела, варианты]; own — вариант вне разделов. */
export const groupedOptions = (groups, value, own = null) => html`${own && html`<option value="${own[0]}" ${own[0] === value && html`selected`}>${own[1]}</option>`}
  ${groups.map(([name, options]) => html`<optgroup label="${name}">${options.map(([key, text]) => html`<option value="${key}" ${key === value && html`selected`}>${text}</option>`)}</optgroup>`)}`;
export const groupedField = (label, control, groups, value, own) => html`
  <div class="field"><label for="control-${control}">${label}</label><select id="control-${control}" data-control="${control}">${groupedOptions(groups, value, own)}</select></div>`;

export const actionButton = (action, iconName, text, modifier = "") => html`
  <button type="button" class="btn ${modifier}" data-action="${action}">${icon(iconName)}<span>${text}</span></button>`;

export const fieldPair = (...fields) => html`<div class="field-pair">${fields}</div>`;

export const statList = (rows) => html`<dl class="stats">
  ${rows.map(([name, value]) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`)}</dl>`;

/** Кнопка списка, которая выделяет элемент проекта. */
export const selectRow = ({ kind, id, title, meta, iconName, color, exact = false, current = false }) => html`<li>
  <button type="button" class="row" data-action="select" data-kind="${kind}" data-id="${id}" data-exact="${exact ? "1" : ""}" ${current && html`aria-current="true"`}>
    ${color ? html`<span class="row__color" data-color="${color}"></span>` : html`<span class="row__icon">${icon(iconName)}</span>`}
    <span class="row__text"><span class="row__title">${title}</span><span class="row__meta">${meta}</span></span>
    <span class="row__action">${icon("chevron")}</span>
  </button></li>`;

/** Строка материала: образец, что красим и чем; нажатие открывает базу материалов. */
export const materialRow = (label, target, { id, color, name }, slot = "") => html`<li><button type="button" class="row" data-action="material" data-target="${target}" data-slot="${slot}">
  <span class="row__sample">${surfaceThumb(id, color)}</span>
  <span class="row__text"><span class="row__title">${label}</span><span class="row__meta">${name}</span></span><span class="row__action">${icon("chevron")}</span></button></li>`;

/** Настройка исполнения по описанию из data/options.js. usual — значение из каталога. */
export function optionField([key, label, spec, , on], value, usual = on, prefix = "param") {
  const control = `${prefix}-${key}`;
  if (!spec) return checkField(label, control, Boolean(value ?? usual));
  const current = value ?? usual;
  if (Array.isArray(spec)) return selectField(label, control, [...(usual === undefined ? [["", "Обычное"]] : []), ...spec], current ?? "");
  const unit = spec.unit ? `, ${spec.unit}` : "";
  return html`<div class="field"><label for="control-${control}">${label}${unit}</label><input id="control-${control}" data-control="${control}" type="number" inputmode="decimal"
    min="${spec.min}" max="${spec.max}" step="${spec.step}" placeholder="по размеру" value="${current ?? ""}"></div>`;
}

/** Материал рамы стоит отдельно от тонкой настройки: с него обычно начинают. */
export const makeField = (fit) => selectField("Из чего рама", "fit-make", WINDOW_MAKES, fit?.make ?? WINDOW_MAKES[0][0]);

/** Свёрнутые разделы тонкой настройки: groups — [название, поля], open — ключи раскрытых. */
export const fitSection = (title, groups, values, usualOf, prefix = "fit") => html`<section><h3 class="label">${title}</h3>
  ${groups.map(([name, fields]) => html`<details class="fold" data-fold="${prefix}:${name}"><summary>${name}${icon("chevron")}</summary><div class="fold__body">
    ${fields.map((option) => optionField(option, values?.[option[0]], usualOf(option), prefix))}</div></details>`)}
  ${values && actionButton(`${prefix}Reset`, "undo", "Как обычно", "btn--ghost")}</section>`;

export const iconAction = (action, iconName, label, data = {}) => html`<button type="button" class="btn btn--icon" data-action="${action}"
  data-value="${data.value ?? ""}" data-index="${data.index ?? ""}" aria-label="${label}" title="${label}" ${data.disabled && html`disabled`}>${icon(iconName)}</button>`;
