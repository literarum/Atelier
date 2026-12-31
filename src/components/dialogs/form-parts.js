/** Общие части окон с полями. */
import { $ } from "../../core/dom.js";
import { html, icon } from "../../core/html.js";
import { finite } from "../../core/utils.js";

export const number = (id, label, value = "", { min = -200, placeholder = "", step = 0.001 } = {}) => html`
  <div class="field"><label for="${id}">${label}</label>
    <input id="${id}" type="number" inputmode="decimal" step="${step}" min="${min}" placeholder="${placeholder}" value="${value}"></div>`;
export const text = (id, label, value = "", maxLength = 120, placeholder = "") => html`
  <div class="field"><label for="${id}">${label}</label><input id="${id}" type="text" maxlength="${maxLength}" placeholder="${placeholder}" value="${value}"></div>`;
export const select = (id, label, options, value) => html`
  <div class="field"><label for="${id}">${label}</label><select id="${id}">
    ${options.map(([key, name]) => html`<option value="${key}" ${String(key) === String(value) && html`selected`}>${name}</option>`)}</select></div>`;
export const check = (id, label, checked = false) => html`<label class="switch"><input id="${id}" type="checkbox" role="switch" ${checked && html`checked`}><span>${label}</span></label>`;
/** Кнопка внутри окна; нажатие приходит в onAct. */
export const act = (name, iconName, label, { id = "", modifier = "", disabled = false } = {}) => html`
  <button type="button" class="btn ${modifier}" data-act="${name}" data-id="${id}" ${disabled && html`disabled`}>${iconName && icon(iconName)}<span>${label}</span></button>`;
export const table = (label, head, rows) => html`<div class="table-scroll" tabindex="0" role="region" aria-label="${label}"><table>
  <thead><tr>${head.map((name) => html`<th scope="col">${name || html`<span class="visually-hidden">Показатель</span>`}</th>`)}</tr></thead>
  <tbody>${rows.map((row) => html`<tr>${row.map((cell) => html`<td>${cell}</td>`)}</tr>`)}</tbody></table></div>`;

export function read(id, label) {
  const raw = $(id).value.trim();
  const value = Number(raw.replace(",", "."));
  if (!raw || !finite(value)) throw Error(`Заполните поле «${label}»`);
  return value;
}
export const formatDate = (at) => new Date(at).toLocaleString("ru", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
