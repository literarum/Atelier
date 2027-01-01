/** Панель свойств: выбирает содержимое по выделению и переводит события формы в действия. */
import { $ } from "../../core/dom.js";
import { html, render } from "../../core/html.js";
import { costSection } from "./cost-section.js";
import { groupPanel, objectPanel, openingPanel, pointPanel } from "./item-panels.js";
import { annotationPanel, commentPanel, describeSelection, overviewPanel } from "./panels.js";
import { roomPanel, wallPanel } from "./space-panels.js";

const PANELS = { room: roomPanel, object: objectPanel, opening: openingPanel, annotation: annotationPanel, wall: wallPanel, point: pointPanel, comment: commentPanel, group: groupPanel };

export class Inspector {
  /**
   * @param actions {{changeField(field, value), changeControl(name, value), run(action, dataset)}}
   */
  constructor(store, actions) {
    this.store = store;
    this.shownKey = "";
    /** В режиме сметы стоимость стоит первой, при черчении она после свойств. */
    this.costFirst = false;
    this.body = $("inspectorBody");
    this.body.addEventListener("change", ({ target }) => {
      const { field, control } = target.dataset;
      if (field) actions.changeField(field, target.value);
      if (control) actions.changeControl(control, target.type === "checkbox" ? target.checked : target.value);
      // Отклонённое значение нужно вернуть к действующему.
      this.update();
    });
    this.body.addEventListener("click", ({ target }) => {
      const button = target.closest("button[data-action]");
      if (button) actions.run(button.dataset.action, button.dataset);
    });
    $("clearSelection").addEventListener("click", () => {
      actions.run("clearSelection");
      $("inspectorTitle").focus();
    });
    // Раскрытые разделы настройки не схлопываются, когда панель обновляется после правки.
    this.unfolded = new Set(["wall:Балконные двери и блоки"]);
    this.body.addEventListener("toggle", ({ target }) => target.dataset?.fold && this.unfolded[target.open ? "add" : "delete"](target.dataset.fold), true);
    this.update();
  }

  update() {
    const { selection, selected, data } = this.store;
    const { title, description } = describeSelection(selection, selected);
    const hadFocus = this.body.contains(document.activeElement);
    $("inspectorTitle").textContent = title;
    $("inspectorDescription").textContent = description;
    $("clearSelection").hidden = !selected;
    const parts = selected ? [PANELS[selection.kind](selected, data), costSection(selection, selected, data)] : [overviewPanel(data)];
    render(this.body, html`${this.costFirst ? parts.reverse() : parts}`);
    for (const fold of this.body.querySelectorAll("[data-fold]")) fold.open = this.unfolded.has(fold.dataset.fold);
    const key = selected ? `${selection.kind}:${selection.id ?? "group"}` : "";
    if (key !== this.shownKey) $("inspectorScroll").scrollTop = 0;
    this.shownKey = key;
    // Кнопка, на которой стоял фокус, могла исчезнуть вместе с удалённым элементом.
    if (hadFocus && !this.body.contains(document.activeElement)) $("inspectorTitle").focus({ preventScroll: true });
  }
}
