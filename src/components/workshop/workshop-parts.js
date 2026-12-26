/** Общие части мастерских: поля в миллиметрах, кнопки, история правок внутри окна. */
import { html, icon } from "../../core/html.js";
import { finite } from "../../core/utils.js";

export const mm = (v) => Math.round(v * 10000) / 10;
export const mmField = (key, label, value, { min = 0, max = 15000, step = 1, placeholder = "" } = {}) => html`<div class="field"><label for="set-${key}">${label}, мм</label>
  <input id="set-${key}" data-set="${key}" data-unit="mm" type="number" inputmode="decimal"
    min="${min}" max="${max}" step="${step}" placeholder="${placeholder}" value="${value === null || value === undefined ? "" : mm(value)}"></div>`;
export const numField = (key, label, value, { min = -360, max = 360, step = 1 } = {}) => html`<div class="field"><label for="set-${key}">${label}</label>
  <input id="set-${key}" data-set="${key}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
export const pickField = (key, label, options, value) => html`<div class="field"><label for="set-${key}">${label}</label><select id="set-${key}" data-set="${key}">
  ${options.map(([v, name]) => html`<option value="${String(v)}" ${String(v) === String(value) && html`selected`}>${name}</option>`)}</select></div>`;
export const flagField = (key, label, checked) => html`<label class="switch"><input type="checkbox" role="switch" data-set="${key}" ${checked && html`checked`}><span>${label}</span></label>`;
export const textSetting = (key, label, value, placeholder = "") => html`<div class="field"><label for="set-${key}">${label}</label>
  <input id="set-${key}" data-set="${key}" type="text" maxlength="60" placeholder="${placeholder}" value="${value}"></div>`;
export const actButton = (act, iconName, label, data = {}, modifier = "") => html`<button type="button" class="btn ${modifier}" data-act="${act}" data-value="${data.value ?? ""}" ${data.disabled &&
  html`disabled`}>${iconName && icon(iconName)}<span>${label}</span></button>`;
export const actIcon = (act, iconName, label, data = {}) => html`<button type="button" class="btn btn--icon btn--ghost" data-act="${act}" data-value="${data.value ?? ""}" aria-label="${label}" title="${label}"
  ${data.disabled && html`disabled`}>${icon(iconName)}</button>`;
export const tabsRow = (act, tabs, current, label) => html`<div class="segment segment--wide" role="group" aria-label="${label}">${tabs.map(([key,
  name]) => html`<button type="button" data-act="${act}" data-value="${key}" aria-pressed="${String(key === current)}">${name}</button>`)}</div>`;
export const noticeList = (notes) => notes.length > 0 && html`<div class="notice notice--warning" role="status">${icon("warning")}<ul>${notes.map((text) => html`<li>${text}</li>`)}</ul></div>`;

/** Значение поля: миллиметры переводятся в метры. Пустая строка — null. */
export function readSetting(input) {
  const { set: key, unit } = input.dataset;
  if (input.type === "checkbox") return [key, input.checked];
  if (input.type !== "number") return [key, input.value];
  if (input.value.trim() === "") return [key, null];
  const value = Number(input.value.replace(",", "."));
  if (!finite(value)) throw Error("Введите число");
  if (value < Number(input.min) || value > Number(input.max)) throw Error(`Допустимо от ${input.min} до ${input.max}`);
  return [key, unit === "mm" ? Math.round(value * 10) / 10000 : value];
}

/** Отмена и повтор внутри окна: в историю проекта попадает только готовый результат. */
export class Steps {
  constructor(value) {
    this.list = [value];
    this.at = 0;
  }
  get value() {
    return this.list[this.at];
  }
  get canUndo() {
    return this.at > 0;
  }
  get canRedo() {
    return this.at < this.list.length - 1;
  }
  push(value) {
    this.list = [...this.list.slice(Math.max(0, this.at - 60), this.at + 1), value];
    this.at = this.list.length - 1;
  }
  move(step) {
    this.at = Math.max(0, Math.min(this.list.length - 1, this.at + step));
    return this.value;
  }
}
export const stepButtons = (steps) => html`${actIcon("undo", "undo", "Отменить в мастерской", { disabled: !steps.canUndo })}${actIcon("redo", "redo", "Повторить в мастерской", { disabled: !steps.canRedo })}`;
