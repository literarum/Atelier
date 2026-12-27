/** Левая панель: вкладки, каталог, слои и сведения о проекте. */
import { $ } from "../../core/dom.js";
import { fmt } from "../../core/utils.js";
import { indoorArea, uniqueZones } from "../../services/zones.js";
import { CatalogView } from "./catalog-view.js";
import { LayersPanel } from "./layers-panel.js";

const TAB_KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export class Library {
  /** @param actions {{addObject(source), dropObject, showGhost, setSetting(key, value), changeSettings(change), layerSets(), saveLayerSets(list), notify, editCustom(item), customItems(), workshop(kind), onTab()}} */
  constructor(store, actions, shelf) {
    this.store = store;
    this.actions = actions;
    this.tabs = [...document.querySelectorAll('#library [role="tab"]')];
    this.tabs.forEach((tab) => tab.addEventListener("click", () => this.#activate(tab)));
    $("libraryTabs").addEventListener("keydown", (event) => this.#onTabKey(event));
    this.catalog = new CatalogView(actions, shelf);
    this.layers = new LayersPanel(store, actions);
    this.update();
  }
  /** Подраздел «Стройки» из вкладки «Ремонт». */
  openStructures(sub) {
    this.#activate($("catalogTab"));
    this.catalog.open("Стройка", sub);
  }
  renderCatalog() {
    this.catalog.render();
  }

  #activate(tab) {
    for (const item of this.tabs) {
      const active = item === tab;
      item.setAttribute("aria-selected", active);
      item.tabIndex = active ? 0 : -1;
      $(item.getAttribute("aria-controls")).hidden = !active;
    }
    this.actions.onTab();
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
    this.layers.update();
  }
}
