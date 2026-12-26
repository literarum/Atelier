/** Левая панель: вкладки, каталог мебели, слои и действия с проектом. */
import { CATALOG, GRID_STEPS, LAYERS } from "../../core/constants.js";
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { indoorArea, uniqueZones } from "../../services/zones.js";

const TAB_KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export class Library {
  /** @param actions {{addObject(type), setSetting(key, value)}} */
  constructor(store, actions) {
    this.store = store;
    this.tabs = [...document.querySelectorAll('#library [role="tab"]')];
    this.tabs.forEach((tab) => tab.addEventListener("click", () => this.#activate(tab)));
    $("libraryTabs").addEventListener("keydown", (event) => this.#onTabKey(event));
    $("catalogSearch").addEventListener("input", () => this.#renderCatalog());
    $("catalogList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-type]");
      if (button) actions.addObject(button.dataset.type);
    });
    $("layersPanel").addEventListener("change", ({ target }) => {
      if (target.dataset.setting) actions.setSetting(target.dataset.setting, target.checked);
      if (target.id === "gridStep") actions.setSetting("grid", Number(target.value));
    });
    this.#renderCatalog();
    this.update();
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

  #renderCatalog() {
    const query = $("catalogSearch").value.trim().toLocaleLowerCase("ru");
    const items = CATALOG.filter((item) => `${item.name} ${item.group}`.toLocaleLowerCase("ru").includes(query));
    const groups = [...new Set(items.map((item) => item.group))];
    render($("catalogList"), html`${groups.map((group) => html`
      <section><h3 class="label">${group}</h3><ul class="list">
        ${items.filter((item) => item.group === group).map((item) => html`<li>
          <button type="button" class="row" data-type="${item.type}">
            <span class="row__icon">${icon(item.type)}</span>
            <span class="row__text"><span class="row__title">${item.name}</span><span class="row__meta">${fmt(item.w)} × ${fmt(item.d)} м</span></span>
            <span class="row__action">${icon("plus")}<span class="visually-hidden">Добавить</span></span>
          </button></li>`)}
      </ul></section>`)}
      ${!items.length && html`<p class="empty">По запросу «${query}» ничего не найдено</p>`}`);
  }

  #renderLayers(settings) {
    const steps = GRID_STEPS.includes(settings.grid) ? GRID_STEPS : [...GRID_STEPS, settings.grid];
    render($("layersPanel"), html`
      <h3 class="label">Показывать</h3>
      ${LAYERS.map(([key, title]) => toggle(key, title, settings[key]))}
      <h3 class="label">Привязка</h3>
      ${toggle("snap", "Привязка к сетке и стенам", settings.snap)}
      <div class="field"><label for="gridStep">Шаг сетки</label>
        <select id="gridStep">${steps.map((step) => html`<option value="${step}" ${step === settings.grid && html`selected`}>${fmt(step, Math.round(step * 1000) % 10 ? 3 : 2)} м</option>`)}</select>
      </div>`);
  }
}

const toggle = (key, title, checked) => html`<label class="switch">
  <input type="checkbox" role="switch" data-setting="${key}" ${checked && html`checked`}><span>${title}</span></label>`;
