/** Повторяющиеся элементы панели свойств. */
import { html, icon } from "../../core/html.js";

export const numberField = (label, field, value, { min = -200, max = 200, step = 0.001 } = {}) => html`
  <div class="field"><label for="field-${field}">${label}</label>
    <input id="field-${field}" data-field="${field}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${value}">
  </div>`;

export const textField = (label, field, value, maxLength, placeholder = "") => html`
  <div class="field"><label for="field-${field}">${label}</label>
    <input id="field-${field}" data-field="${field}" type="text" maxlength="${maxLength}" placeholder="${placeholder}" value="${value}">
  </div>`;

export const colorField = (label, value, swatches) => html`
  <fieldset class="colors"><legend class="label">${label}</legend>
    <div class="swatches">
      ${swatches.map(([color, name]) => html`<button type="button" class="swatch" data-color="${color}" data-action="color"
        aria-label="Цвет: ${name}" aria-pressed="${String(color === value)}"></button>`)}
      <label class="swatch swatch--custom" data-color="${value}"><span class="visually-hidden">Свой цвет</span>
        <input type="color" data-field="color" value="${value}">${icon("plus")}</label>
    </div>
  </fieldset>`;

export const checkField = (label, control, checked) => html`<label class="switch">
  <input type="checkbox" role="switch" data-control="${control}" ${checked && html`checked`}><span>${label}</span></label>`;

export const selectField = (label, control, options, value) => html`
  <div class="field"><label for="control-${control}">${label}</label>
    <select id="control-${control}" data-control="${control}">
      ${options.map(([key, text]) => html`<option value="${key}" ${key === value && html`selected`}>${text}</option>`)}
    </select></div>`;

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

/** Отделка: материал и цвет. key — имя поля (finish, finishA, finishB). */
export const finishFields = (label, key, finish, options) => html`<div class="finish">
  <div class="field"><label for="control-${key}">${label}</label><select id="control-${key}" data-control="${key}">
    ${options.map(({ id, name }) => html`<option value="${id}" ${id === finish.type && html`selected`}>${name}</option>`)}</select></div>
  <label class="finish__color"><span class="visually-hidden">${label}: цвет</span><input type="color" data-control="${key}Color" value="${finish.color}"></label></div>`;

export const iconAction = (action, iconName, label, data = {}) => html`<button type="button" class="btn btn--icon" data-action="${action}"
  data-value="${data.value ?? ""}" data-index="${data.index ?? ""}" aria-label="${label}" title="${label}" ${data.disabled && html`disabled`}>${icon(iconName)}</button>`;
