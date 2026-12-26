/** Боковые панели. На широком экране закреплены, на узком — выезжают поверх плана. */
import { $ } from "../core/dom.js";

const DOCKED = {
  library: matchMedia("(min-width: 1280px)"),
  inspector: matchMedia("(min-width: 1000px)"),
};
const BOTTOM_SHEET = matchMedia("(max-width: 999px) and (orientation: portrait)");

export class Panels {
  constructor() {
    for (const name of Object.keys(DOCKED)) {
      $(`${name}Toggle`).addEventListener("click", () => this.toggle(name));
      $(`${name}Close`).addEventListener("click", () => {
        this.close(name);
        $(`${name}Toggle`).focus();
      });
      DOCKED[name].addEventListener("change", () => this.close(name));
    }
  }
  isDocked(name) {
    return DOCKED[name].matches;
  }
  isOpen(name) {
    return $(name).classList.contains("is-open");
  }
  toggle(name) {
    if (this.isOpen(name)) this.close(name);
    else {
      this.open(name);
      $(`${name}Close`).focus({ preventScroll: true });
    }
  }
  open(name) {
    if (this.isDocked(name)) return;
    for (const other of Object.keys(DOCKED)) if (other !== name) this.close(other);
    this.#set(name, true);
  }
  close(name) {
    this.#set(name, false);
  }
  /** @returns {boolean} была ли открыта хоть одна панель */
  closeAll() {
    const open = Object.keys(DOCKED).filter((name) => this.isOpen(name));
    open.forEach((name) => this.close(name));
    return open.length > 0;
  }
  #set(name, open) {
    $(name).classList.toggle("is-open", open);
    $(`${name}Toggle`).setAttribute("aria-expanded", open);
  }

  /** Сколько пикселей плана закрывает панель свойств. */
  coveredBy(canvas) {
    if (this.isDocked("inspector") || !this.isOpen("inspector")) return { right: 0, bottom: 0 };
    // Размеры, а не координаты: во время анимации панель ещё не на своём месте.
    const box = canvas.getBoundingClientRect();
    const panel = $("inspector");
    return BOTTOM_SHEET.matches
      ? { right: 0, bottom: Math.max(0, box.bottom - (innerHeight - panel.offsetHeight)) }
      : { right: Math.max(0, box.right - (innerWidth - panel.offsetWidth)), bottom: 0 };
  }
}
