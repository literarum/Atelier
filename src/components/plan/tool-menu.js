/** Кнопка «Ещё» на панели инструментов: конструкции, которым не хватило места в строке. */
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { STRUCTURES } from "../../data/structures.js";

/** Правка того, что уже начерчено, и конструкции. */
const TILES = {
  comment: { icon: "comment", name: "Заметка" }, scale: { icon: "scale", name: "Масштаб" },
  polygon: { icon: "polygon", name: "По точкам" }, demolish: { icon: "hammer", name: "Снос" }, paint: { icon: "palette", name: "Отделка" },
  ...STRUCTURES,
};

export class ToolMenu {
  constructor(pick) {
    this.button = $("toolMore");
    this.menu = $("toolMenu");
    render(this.menu, html`${Object.entries(TILES).map(([id, { icon: name, name: title }]) => html`
      <button type="button" class="tool-tile" data-build="${id}" aria-pressed="false">${icon(name)}<span>${title}</span></button>`)}`);
    this.button.addEventListener("click", () => this.#toggle(this.menu.hidden));
    this.menu.addEventListener("click", ({ target }) => {
      const id = target.closest("[data-build]")?.dataset.build;
      if (!id) return;
      this.#toggle(false);
      pick(id);
    });
    this.menu.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      this.#toggle(false);
      this.button.focus();
    });
    document.addEventListener("pointerdown", ({ target }) => {
      if (!this.menu.hidden && !this.menu.contains(target) && !this.button.contains(target)) this.#toggle(false);
    });
  }
  #toggle(on) {
    this.menu.hidden = !on;
    this.button.setAttribute("aria-expanded", String(on));
    if (on) this.menu.querySelector("[aria-pressed=true], button").focus({ preventScroll: true });
  }
  /** Кнопка показывает выбранную конструкцию, чтобы было видно, чем сейчас чертят. */
  show(tool) {
    const chosen = TILES[tool];
    this.button.setAttribute("aria-pressed", String(Boolean(chosen)));
    render(this.button, html`${icon(chosen?.icon ?? "more-tools")}<span>${chosen?.name ?? "Ещё"}</span>`);
    for (const tile of this.menu.children) tile.setAttribute("aria-pressed", String(tile.dataset.build === tool));
  }
}
