/** Левая панель: вкладки, каталог мебели, слои. */
import { GRID_STEPS, LAYERS, PHASES, SCENE_LAYERS } from "../../core/constants.js";
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { CATALOG, CUSTOM_ITEM } from "../../data/catalog.js";
import { indoorArea, uniqueZones } from "../../services/zones.js";
import { attachCatalogDrag } from "./catalog-drag.js";

const TAB_KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export class Library {
  /** @param actions {{addObject(source), dropObject, showGhost, setSetting(key, value), editCustom(item), customItems()}} */
  constructor(store, actions) {
    this.store = store;
    this.actions = actions;
    this.tabs = [...document.querySelectorAll('#library [role="tab"]')];
    this.tabs.forEach((tab) => tab.addEventListener("click", () => this.#activate(tab)));
    $("libraryTabs").addEventListener("keydown", (event) => this.#onTabKey(event));
    $("catalogSearch").addEventListener("input", () => this.renderCatalog());
    $("customItem").addEventListener("click", () => actions.editCustom(null));
    $("catalogList").addEventListener("click", ({ target }) => {
      const edit = target.closest("[data-edit]");
      const button = target.closest("[data-type]");
      if (edit) actions.editCustom(this.#custom(edit.dataset.edit));
      else if (button) actions.addObject(this.#source(button));
    });
    attachCatalogDrag($("catalogList"), {
      source: (button) => this.#source(button),
      move: (source, x, y) => actions.showGhost(source, x, y),
      drop: (accepted) => actions.dropObject(accepted),
    });
    $("layersPanel").addEventListener("change", ({ target }) => {
      const { setting, number } = target.dataset;
      if (setting) actions.setSetting(setting, target.type === "checkbox" ? target.checked : target.value);
      if (number) actions.setSetting(number, Number(target.value));
    });
    this.renderCatalog();
    this.update();
  }
  #custom(id) {
    return this.actions.customItems().find((item) => item.id === id);
  }
  #source({ dataset }) {
    return dataset.custom ? this.#custom(dataset.custom) : dataset.type;
  }

  #activate(tab) {
    for (const item of this.tabs) {
      const active = item === tab;
      item.setAttribute("aria-selected", active);
      item.tabIndex = active ? 0 : -1;
      $(item.getAttribute("aria-controls")).hidden = !active;
    }
  }
  #onTabKey(event) {
    const index = this.tabs.indexOf(document.activeElement);
    const step = TAB_KEYS[event.key];
    const target = step
      ? this.tabs[(index + step + this.tabs.length) % this.tabs.length]
      : { Home: this.tabs[0], End: this.tabs.at(-1) }[event.key];
    if (!target) return;
    event.preventDefault();
    this.#activate(target);
    target.focus();
  }

  update() {
    const { data } = this.store;
    $("areaNumber").textContent = fmt(indoorArea(data.rooms), 1);
    $("zoneNumber").textContent = uniqueZones(data.rooms);
    $("objectNumber").textContent = data.objects.length;
    this.#renderLayers(data.settings);
  }

  renderCatalog() {
    const query = $("catalogSearch").value.trim().toLocaleLowerCase("ru");
    const matches = (item) => `${item.name} ${item.group}`.toLocaleLowerCase("ru").includes(query);
    const custom = this.actions.customItems().map((item) => ({ ...CUSTOM_ITEM, ...item })).filter(matches);
    const items = CATALOG.filter(matches);
    const groups = [...new Set(items.map((item) => item.group))];
    render($("catalogList"), html`
      ${custom.length > 0 && html`<section><h3 class="label">${CUSTOM_ITEM.group}</h3><ul class="list">${custom.map((item) => catalogRow(item, item.id))}</ul></section>`}
      ${groups.map((group) => html`
      <section><h3 class="label">${group}</h3><ul class="list">
        ${items.filter((item) => item.group === group).map((item) => catalogRow(item))}
      </ul></section>`)}
      ${!items.length && !custom.length && html`<p class="empty">По запросу «${query}» ничего не найдено</p>`}`);
  }

  #renderLayers(settings) {
    const steps = GRID_STEPS.includes(settings.grid) ? GRID_STEPS : [...GRID_STEPS, settings.grid];
    render($("layersPanel"), html`
      <h3 class="label">На плане</h3>
      ${LAYERS.map(([key, title]) => toggle(key, title, settings[key]))}
      <h3 class="label">В 3D</h3>
      ${SCENE_LAYERS.map(([key, title]) => toggle(key, title, settings[key]))}
      <h3 class="label">Перепланировка</h3>
      <div class="field"><label for="phase">Показывать</label>
        <select id="phase" data-setting="phase">${PHASES.map(([key, title]) => html`<option value="${key}" ${key === settings.phase && html`selected`}>${title}</option>`)}</select>
      </div>
      <h3 class="label">Точность</h3>
      ${toggle("snap", "Привязка к сетке и стенам", settings.snap)}
      <div class="field"><label for="gridStep">Шаг сетки</label>
        <select id="gridStep" data-number="grid">${steps.map((step) => html`<option value="${step}" ${step === settings.grid && html`selected`}>${fmt(step, Math.round(step * 1000) % 10 ? 3 : 2)} м</option>`)}</select>
      </div>
      <div class="field"><label for="passage">Ширина прохода для проверки</label>
        <select id="passage" data-number="passage">${[0.5, 0.6, 0.7, 0.8, 0.9].map((v) => html`<option value="${v}" ${v === settings.passage && html`selected`}>${Math.round(v * 100)} см</option>`)}</select>
      </div>`);
  }
}

const catalogRow = (item, customId = "") => html`<li class="catalog-row">
  <button type="button" class="row" data-type="${item.type}" data-custom="${customId}">
    <span class="row__icon">${icon(item.icon ?? item.type)}</span>
    <span class="row__text"><span class="row__title">${item.name}</span><span class="row__meta">${fmt(item.w)} × ${fmt(item.d)} м</span></span>
    <span class="row__action">${icon("plus")}<span class="visually-hidden">Добавить</span></span>
  </button>
  ${customId && html`<button type="button" class="btn btn--icon btn--ghost" data-edit="${customId}" aria-label="Изменить «${item.name}»">${icon("edit")}</button>`}</li>`;

const toggle = (key, title, checked) => html`<label class="switch">
  <input type="checkbox" role="switch" data-setting="${key}" ${checked && html`checked`}><span>${title}</span></label>`;
