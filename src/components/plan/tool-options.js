/** Настройки активного инструмента над планом: форма комнаты, вид двери, вид точки. */
import { $ } from "../../core/dom.js";
import { html, render } from "../../core/html.js";
import { BRUSHES, PARTITIONS } from "../../data/repair-options.js";
import { STRUCTURES } from "../../data/structures.js";
import { TOOL_KINDS } from "../../services/opening-kinds.js";
import { groupedOptions } from "../inspector/fields.js";
import { POINT_GROUPS, POINT_KINDS } from "../../data/utilities.js";

const choice = (items, current) => html`<div class="segment">${items.map(([key, text]) => html`
  <button type="button" data-option="${key}" aria-pressed="${String(key === current)}">${text}</button>`)}</div>`;
const list = (label, content) => html`<label class="tool-options__select"><span class="visually-hidden">${label}</span><select data-option-list>${content}</select></label>`;
const options = (items, current) => items.map(([key, text]) => html`<option value="${key}" ${key === current && html`selected`}>${text}</option>`);

export class ToolOptions {
  /** @param actions {{setTool(tool), setVariant(tool, value), setMulti(on), openSize(), closePolygon()}} */
  constructor(actions) {
    this.element = $("toolOptions");
    this.element.addEventListener("click", ({ target }) => {
      const value = target.closest("[data-option]")?.dataset.option;
      if (value === "multi") actions.setMulti();
      else if (value === "keep") actions.setVariant("scale", !this.keeps);
      else if (value === "numbers") actions.openSize();
      else if (value === "close") actions.closePolygon();
      else if (value && value !== this.tool) actions.setTool(value); // повторный выбор сбросил бы начатый контур
    });
    this.element.addEventListener("change", ({ target }) => actions.setVariant(this.tool, target.value));
  }
  /** @param state {{variant, multi, touch}} */
  show(tool, { variant, multi, touch }) {
    this.tool = tool;
    this.keeps = Boolean(variant.scale);
    const content = {
      room: () => choice([["room", "Прямоугольник"], ["polygon", "По точкам"]], tool),
      polygon: () => html`${choice([["room", "Прямоугольник"], ["polygon", "По точкам"]], tool)}<button type="button" class="btn" data-option="close">Замкнуть</button>`,
      door: () => list("Вид двери", groupedOptions(TOOL_KINDS.door, variant.door)),
      window: () => list("Вид окна", groupedOptions(TOOL_KINDS.window, variant.window)),
      wall: () => list("Из чего стена", options([["", "Стена по обмеру"], ...PARTITIONS.map(([id, name]) => [id, `Новая: ${name.toLowerCase()}`])], variant.wall)),
      paint: () => list("Что отделывать", options(BRUSHES, variant.paint)),
      point: () => list("Вид точки", POINT_GROUPS.map((group) => html`<optgroup label="${group}">
        ${options(POINT_KINDS.filter((k) => k.group === group).map((k) => [k.id, k.name]), variant.point)}</optgroup>`)),
      select: () => touch && html`<button type="button" class="btn btn--toggle" data-option="multi" aria-pressed="${String(multi)}">Несколько</button>`,
      scale: () => html`<button type="button" class="btn btn--toggle" data-option="keep" aria-pressed="${String(Boolean(variant.scale))}">Пропорции</button>
        <button type="button" class="btn" data-option="numbers">Числами</button>`,
      balcony: () => list("Что поставить", groupedOptions(TOOL_KINDS.balcony, variant.balcony)),
      ...(tool in STRUCTURES && tool !== "balcony" && { [tool]: () => list(STRUCTURES[tool].name, options(STRUCTURES[tool].variants, variant[tool])) }),
    }[tool]?.();
    this.element.hidden = !content;
    render(this.element, html`${content}`);
  }
}
