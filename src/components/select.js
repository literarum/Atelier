/**
 * Свой выпадающий список поверх обычного <select>. Сам элемент остаётся в форме: подпись, значение, событие change
 * и чтение с экрана работают как раньше, меняется только то, что раскрывается по нажатию.
 */
import { html, icon, render } from "../core/html.js";

const GAP = 6;
const SHEET = "(max-width: 600px)";
const TYPING_MS = 700;
/** Палец сдвинулся дальше — это прокрутка, а не нажатие. */
const TAP = 8;

export class SelectMenu {
  constructor(root = document) {
    this.box = document.createElement("div");
    this.box.className = "menu";
    this.box.popover = "manual";
    this.current = null;
    this.typed = "";
    const target = (event) => event.target.closest?.("select:not([multiple]):not(:disabled)");
    root.addEventListener("mousedown", (event) => {
      const select = event.button === 0 && target(event);
      if (!select) return;
      event.preventDefault();
      select.focus({ preventScroll: true });
      this.toggle(select);
    });
    root.addEventListener("touchstart", (event) => (this.touch = event.touches[0]), { passive: true });
    root.addEventListener("touchend", (event) => {
      const select = target(event);
      const [end] = event.changedTouches;
      if (!select || !this.touch || Math.hypot(end.clientX - this.touch.clientX, end.clientY - this.touch.clientY) > TAP) return;
      // Отмена касания не даёт телефону открыть собственный список.
      event.preventDefault();
      this.toggle(select);
    }, { passive: false });
    root.addEventListener("keydown", (event) => this.#key(event, target(event)), true);
    root.addEventListener("pointerdown", (event) => this.current && !this.box.contains(event.target) && event.target !== this.current && this.close(), true);
    addEventListener("resize", () => this.close());
    root.addEventListener("scroll", (event) => this.current && !this.box.contains(event.target) && this.#follow(), true);
    this.box.addEventListener("click", ({ target: node }) => {
      const option = node.closest("[data-index]");
      if (option) this.#pick(Number(option.dataset.index));
    });
    this.box.addEventListener("pointermove", ({ target: node }) => {
      const option = node.closest("[data-index]");
      if (option && Number(option.dataset.index) !== this.at) this.#mark(Number(option.dataset.index), false);
    });
    // Нажатие в списке не должно уводить фокус с поля.
    this.box.addEventListener("mousedown", (event) => event.preventDefault());
  }

  toggle(select) {
    if (this.current === select) this.close();
    else this.open(select);
  }
  open(select) {
    this.close();
    this.current = select;
    const options = [...select.options];
    const label = select.labels?.[0]?.textContent.trim() ?? select.getAttribute("aria-label") ?? "";
    let group = null;
    render(this.box, html`<p class="menu__title">${label}</p><div class="menu__list" aria-hidden="true">${options.map((option, i) => {
      const title = option.parentElement.label ?? null;
      const head = title && title !== group ? html`<p class="menu__group">${title}</p>` : null;
      group = title;
      return html`${head}<div class="menu__item ${option.selected ? "menu__item--on" : ""}" data-index="${i}"><span>${option.textContent}</span>${option.selected && icon("check")}</div>`;
    })}</div>`);
    // Внутри модального окна список лежит в самом окне: всё остальное на странице недоступно.
    (select.closest("dialog[open]") ?? document.body).append(this.box);
    this.box.showPopover();
    this.#place(select);
    select.dataset.open = "";
    this.at = -1;
    this.#mark(Math.max(0, select.selectedIndex));
  }
  close() {
    if (!this.current) return;
    delete this.current.dataset.open;
    this.current = null;
    if (this.box.matches(":popover-open")) this.box.hidePopover();
    this.box.remove();
  }

  /** Панель прокрутили: список едет за полем, а когда поле скрылось — закрывается. */
  #follow() {
    const r = this.current.getBoundingClientRect();
    const under = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (under === this.current || this.box.contains(under)) this.#place(this.current);
    else this.close();
  }
  #place(select) {
    const { style } = this.box;
    this.box.classList.toggle("menu--sheet", matchMedia(SHEET).matches);
    if (matchMedia(SHEET).matches) {
      for (const key of ["left", "top", "min-width", "max-height"]) style.removeProperty(key);
      return;
    }
    const r = select.getBoundingClientRect();
    const [below, above] = [innerHeight - r.bottom - 2 * GAP, r.top - 2 * GAP];
    const up = below < Math.min(280, this.box.scrollHeight) && above > below;
    style.setProperty("min-width", `${r.width}px`);
    style.setProperty("max-height", `${Math.min(420, up ? above : below)}px`);
    const { width, height } = this.box.getBoundingClientRect();
    style.setProperty("left", `${Math.max(GAP, Math.min(r.left, innerWidth - width - GAP))}px`);
    style.setProperty("top", `${up ? r.top - GAP - height : r.bottom + GAP}px`);
    this.box.classList.toggle("menu--up", up);
  }
  #mark(index, scroll = true) {
    const items = this.box.querySelectorAll("[data-index]");
    items[this.at]?.classList.remove("menu__item--at");
    this.at = Math.max(0, Math.min(items.length - 1, index));
    items[this.at]?.classList.add("menu__item--at");
    if (scroll) items[this.at]?.scrollIntoView({ block: "nearest" });
  }
  #pick(index) {
    const select = this.current;
    this.close();
    if (!select?.isConnected || select.selectedIndex === index) return;
    select.selectedIndex = index;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  #key(event, select) {
    const { key } = event;
    if (!this.current) {
      if (!select || !([" ", "Enter", "F4"].includes(key) || (event.altKey && ["ArrowDown", "ArrowUp"].includes(key)))) return;
      event.preventDefault();
      event.stopPropagation();
      this.open(select);
      return;
    }
    if (key === "Tab") {
      this.close();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8, Home: -1e4, End: 1e4 }[key];
    if (step) this.#mark(this.at + step);
    else if (key === "Enter" || (key === " " && !this.typed)) this.#pick(this.at);
    else if (key === "Escape") this.close();
    else if (key.length === 1) this.#find(key);
    event.preventDefault();
    event.stopPropagation();
  }
  /** Набор первых букв ведёт к подходящей строке. */
  #find(letter) {
    clearTimeout(this.timer);
    this.typed += letter.toLowerCase();
    this.timer = setTimeout(() => (this.typed = ""), TYPING_MS);
    const names = [...this.current.options].map((o) => o.textContent.trim().toLowerCase());
    const found = names.findIndex((name) => name.startsWith(this.typed));
    const inside = found < 0 ? names.findIndex((name) => name.includes(this.typed)) : found;
    if (inside >= 0) this.#mark(inside);
  }
}
