/** Вкладка «Слои»: что видно на плане и в 3D, насколько плотно и что закрыто от случайных правок. */
import { GRID_STEPS, LAYERS, PHASES, SCENE_LAYERS } from "../../core/constants.js";
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { applyLayers, BASE_LAYERS, furnitureLayers, isLockedLayer, layerSnapshot, LAYER_SETS, seenLayer, setLayer, shareOf, soloLayer, toggleLayer, VIEWS } from "../../services/layers.js";

const PLAN_ONLY = LAYERS.filter(([key]) => !BASE_LAYERS.some(([id]) => id === key));
const MAX_SETS = 12;
const LABEL_SIZES = [[0.8, "Мелкие"], [1, "Обычные"], [1.25, "Крупные"], [1.5, "Очень крупные"]];

export class LayersPanel {
  /** @param actions {{setSetting(key, value), changeSettings(change), layerSets(): object[], saveLayerSets(list), notify}} */
  constructor(store, actions) {
    Object.assign(this, { store, actions, opened: new Set(), element: $("layersPanel") });
    this.element.addEventListener("change", ({ target }) => this.#onChange(target));
    this.element.addEventListener("click", ({ target }) => {
      const { act, id, where } = target.closest("[data-act]")?.dataset ?? {};
      if (act) this.#run(act, id, where);
    });
  }
  #onChange(target) {
    const { setting, number, layer, where } = target.dataset;
    if (setting) this.actions.setSetting(setting, target.type === "checkbox" ? target.checked : target.value);
    else if (number) this.actions.setSetting(number, Number(target.value));
    else if (layer) this.actions.changeSettings((settings) => setLayer(settings, layer, { [where]: Number(target.value) / 100 }));
  }
  #run(act, id, view) {
    const { actions } = this;
    const { settings } = this.store.data;
    const rows = furnitureLayers(this.store.data.objects);
    if (act === "fold") {
      if (!this.opened.delete(id)) this.opened.add(id);
      this.update();
    } else if (act === "see") actions.changeSettings((s) => toggleLayer(s, id, view));
    else if (act === "lock") actions.changeSettings((s) => setLayer(s, id, { lock: !isLockedLayer(settings, id) }));
    else if (act === "solo") actions.changeSettings((s) => soloLayer(s, id, rows));
    else if (act === "set") actions.changeSettings((s) => applyLayers(s, LAYER_SETS.find(([key]) => key === id)[2]));
    else if (act === "own") actions.changeSettings((s) => applyLayers(s, actions.layerSets()[Number(id)]));
    else if (act === "drop") this.#save(actions.layerSets().filter((_, i) => i !== Number(id)));
    else if (act === "keep") this.#keep();
  }
  #keep() {
    const name = $("layerSetName").value.trim().slice(0, 30);
    const sets = this.actions.layerSets().filter((s) => s.name !== name);
    if (!name) this.actions.notify("Назовите набор");
    else if (sets.length >= MAX_SETS) this.actions.notify(`Своих наборов не больше ${MAX_SETS}`);
    else {
      $("layerSetName").value = "";
      this.#save([...sets, { name, ...layerSnapshot(this.store.data.settings) }]);
    }
  }
  #save(list) {
    this.actions.saveLayerSets(list);
    this.update();
  }

  update() {
    const { settings, objects } = this.store.data;
    const steps = GRID_STEPS.includes(settings.grid) ? GRID_STEPS : [...GRID_STEPS, settings.grid];
    const furniture = furnitureLayers(objects);
    const row = (layer) => this.#row(layer, settings, layer.count);
    render(this.element, html`
      <h3 class="label">Наборы</h3>
      <div class="chips">${LAYER_SETS.map(([id, name]) => html`<button type="button" class="chip" data-act="set" data-id="${id}">${name}</button>`)}</div>
      ${this.actions.layerSets().map(({ name }, i) => html`<div class="layer-set"><button type="button" class="chip" data-act="own" data-id="${i}">${name}</button>
        <button type="button" class="btn btn--icon" data-act="drop" data-id="${i}" aria-label="Удалить набор «${name}»">${icon("trash")}</button></div>`)}
      <div class="layer-save"><input id="layerSetName" type="text" maxlength="30" aria-label="Имя набора слоёв" placeholder="Свой набор">
        <button type="button" class="btn" data-act="keep">Сохранить</button></div>
      <h3 class="label">Планировка</h3>
      ${BASE_LAYERS.map(([id, name]) => row({ id, name }))}
      ${furniture.length > 0 && html`<h3 class="label">Мебель по разделам</h3>${furniture.map(row)}`}
      <h3 class="label">На плане</h3>
      ${PLAN_ONLY.map(([key, title]) => toggle(key, title, settings[key]))}
      <div class="field"><label for="labelSize">Подписи</label><select id="labelSize" data-number="labelSize">
        ${LABEL_SIZES.map(([value, name]) => html`<option value="${value}" ${value === (settings.labelSize ?? 1) && html`selected`}>${name}</option>`)}</select></div>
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
  #row({ id, name }, settings, count) {
    const open = this.opened.has(id);
    const locked = isLockedLayer(settings, id);
    const see = ([view, where]) => {
      const on = seenLayer(settings, id, view);
      return html`<button type="button" class="btn btn--icon btn--toggle layer__eye" data-act="see" data-id="${id}" data-where="${view}" aria-pressed="${String(on)}"
        aria-label="${name}: показывать ${where.toLowerCase()}" title="${where}">${icon(on ? (view === "plan" ? "view-top" : "view-corner") : "eye-off")}</button>`;
    };
    return html`<div class="layer">
      <div class="layer__row"><button type="button" class="layer__name" data-act="fold" data-id="${id}" aria-expanded="${String(open)}">${icon("chevron")}<span>${name}</span>${count > 0 &&
        html`<small>${count}</small>`}</button>
        ${VIEWS.map(see)}<button type="button" class="btn btn--icon btn--toggle layer__eye" data-act="lock" data-id="${id}" aria-pressed="${String(locked)}"
          aria-label="${name}: закрыть от правок" title="Замок">${icon(locked ? "lock" : "unlock")}</button></div>
      ${open && html`<div class="layer__more">${VIEWS.map(([view, where]) => {
        const value = Math.round(shareOf(settings, id, view) * 100);
        return html`<label class="layer__share"><span>${where}</span>
          <input type="range" min="0" max="100" step="10" value="${value}" data-layer="${id}" data-where="${view}" aria-label="${name}, плотность ${where.toLowerCase()}"><output>${value} %</output></label>`;
      })}${count > 0 && html`<button type="button" class="btn btn--ghost" data-act="solo" data-id="${id}">Только этот раздел</button>`}</div>`}</div>`;
  }
}
const toggle = (key, title, checked) => html`<label class="switch">
  <input type="checkbox" role="switch" data-setting="${key}" ${checked && html`checked`}><span>${title}</span></label>`;
