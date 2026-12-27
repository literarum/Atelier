/** Вкладка «Ремонт»: инструменты стройки, кисть, готовые стили и ход работ. */
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { PHASES } from "../../core/constants.js";
import { BRUSHES, PARTITIONS, STYLES } from "../../data/repair-options.js";
import { STRUCTURES } from "../../data/structures.js";
import { SURFACE_MAP } from "../../data/surfaces.js";
import { renovationReport } from "../../services/renovation.js";
import { stageRows } from "../../services/stages.js";
import { surfaceThumb } from "../thumbs.js";

const TOOLS = [["demolish", "hammer", "Снести"], ["wall", "wall", "Построить"], ["door", "door", "Проём"], ["paint", "palette", "Отделать"]];

export class RepairPanel {
  /** @param actions {{setTool, setVariant, pickBrush(id), catalog(group), style(id), stage(id), setPhase(value), report(), budget(), cost()}} */
  constructor(store, actions) {
    this.store = store;
    this.actions = actions;
    this.element = $("repairPanel");
    this.state = { tool: "select", brush: "walls", partition: "drywall", brushes: {} };
    this.element.addEventListener("click", ({ target }) => {
      const { act, id } = target.closest("[data-act]")?.dataset ?? {};
      if (act) actions[act](id);
    });
    this.element.addEventListener("change", ({ target }) => {
      if (target.dataset.variant) actions.setVariant(target.dataset.variant, target.value);
      if (target.dataset.stage) actions.stage(target.dataset.stage);
    });
  }
  show(state) {
    Object.assign(this.state, state);
    this.update();
  }
  update() {
    // Скрытая вкладка не считает смету: на большом проекте это заметно.
    if (this.element.hidden) return;
    const { data } = this.store;
    const { tool, brush, partition, brushes } = this.state;
    const report = renovationReport(data);
    const total = (rows) => rows.reduce((v, r) => v + r.area, 0);
    const stages = stageRows(data, this.actions.cost().lines);
    const done = stages.filter((s) => s.done).length;
    render(this.element, html`
      <h3 class="label">Инструменты</h3>
      <div class="repair-tools">${TOOLS.map(([id, name, text]) => html`
        <button type="button" class="repair-tool" data-act="setTool" data-id="${id}" aria-pressed="${String(tool === id)}">${icon(name)}<span>${text}</span></button>`)}</div>
      ${tool === "wall" && html`<div class="field"><label for="partition">Из чего строить</label><select id="partition" data-variant="wall">
        ${PARTITIONS.map(([id, name, t]) => html`<option value="${id}" ${id === partition && html`selected`}>${name}, ${Math.round(t * 1000)} мм</option>`)}</select></div>`}
      ${tool === "paint" && html`<div class="field"><label for="brush">Что отделывать</label><select id="brush" data-variant="paint">
        ${BRUSHES.map(([id, name]) => html`<option value="${id}" ${id === brush && html`selected`}>${name}</option>`)}</select></div>
        <button type="button" class="row" data-act="pickBrush" data-id="${brush}">${surfaceThumb(brushes[brush].id, brushes[brush].color)}<span class="row__text">
          <span class="row__title">${SURFACE_MAP.get(brushes[brush].id).name}</span>
          <span class="row__meta">Нажмите, чтобы выбрать другой материал</span></span><span class="row__action">${icon("chevron")}</span></button>`}
      <p class="hint">${HINTS[tool] ?? STRUCTURES[tool]?.hint ?? "Выберите инструмент и нажимайте прямо на плане или в 3D."}</p>
      <h3 class="label">Конструкции</h3>
      <div class="repair-build">${Object.entries(STRUCTURES).map(([id, { icon: name, name: title }]) => html`
        <button type="button" class="tool-tile" data-act="setTool" data-id="${id}" aria-pressed="${String(tool === id)}">${icon(name)}<span>${title}</span></button>`)}</div>
      <button type="button" class="btn" data-act="catalog">${icon("list")}<span>Все конструкции в каталоге</span></button>
      <h3 class="label">Показать</h3>
      <div class="segment segment--wide" role="group" aria-label="Вид перепланировки">${PHASES.map(([id, name]) => html`
        <button type="button" data-act="setPhase" data-id="${id}" aria-pressed="${String(id === data.settings.phase)}">${SHORT[id] ?? name}</button>`)}</div>
      ${!report.empty && html`<dl class="stats"><div><dt>Снести</dt><dd>${fmt(total(report.demolish), 1)} м²</dd></div><div><dt>Построить</dt><dd>${fmt(total(report.build), 1)} м²</dd></div>
        <div><dt>Площадь пола</dt><dd>${fmt(report.before, 1)} → ${fmt(report.after, 1)} м²</dd></div></dl>`}
      <button type="button" class="btn" data-act="report">${icon("list")}<span>Ведомость работ</span></button>
      <h3 class="label">Готовая отделка</h3>
      <p class="hint">Стиль меняет пол, стены, потолок и плинтус ${this.store.selection?.kind === "room" ? "в выбранном помещении" : "во всей квартире"}. Мебель остаётся.</p>
      <div class="styles">${STYLES.map((s) => html`<button type="button" class="style-card" data-act="style" data-id="${s.id}">
        <span class="style-card__swatches">${[s.wall, s.floor, s.wet.wall].map((id) => surfaceThumb(id))}</span><strong>${s.name}</strong><small>${s.note}</small></button>`)}</div>
      <h3 class="label">Ход работ: ${done} из ${stages.length}</h3>
      <progress class="bar" max="${stages.length}" value="${done}" aria-label="Готово этапов"></progress>
      <div class="stages">${stages.map((s) => html`<label class="stage-row"><input type="checkbox" data-stage="${s.id}" ${s.done && html`checked`}><span class="row__text"><span class="row__title">${s.name}</span>
        <span class="row__meta">${s.note}</span></span>
        <span class="stage-row__sum">${s.sum ? `${fmt(s.sum, 0)} ₽` : "—"}${s.missing > 0 && html`<small>без цены: ${s.missing}</small>`}</span></label>`)}</div>
      <button type="button" class="btn" data-act="budget">${icon("calculator")}<span>Открыть смету</span></button>`);
  }
}
const SHORT = { before: "Было", plan: "Работы", after: "Стало" };
const HINTS = {
  demolish: "Нажмите на стену или проём. Повторное нажатие вернёт как было. Esc — закончить.",
  wall: "Протяните стену на плане. Она попадёт в смету как новая.",
  door: "Нажмите на стену, где нужен проём.",
  paint: "Нажимайте на стены и помещения на плане или в 3D. Можно красить подряд, каждое нажатие отменяется отдельно.",
};
