/** Короткое сообщение о результате действия. Длинные тексты висят дольше, чтобы их успели прочитать. */
const BASE_MS = 2600;
const PER_CHARACTER_MS = 45;
/** До кнопки нужно успеть дотянуться. */
const WITH_ACTION_MS = 15000;

/** Поднимает элемент поверх открытого окна: в верхнем слое браузера главный тот, кого показали последним. */
export function raise(element) {
  if (!element.showPopover) return;
  if (element.matches(":popover-open")) element.hidePopover();
  element.showPopover();
}

export class Toast {
  constructor(element) {
    this.element = element;
    [this.text, this.button] = element.children;
    this.timer = 0;
    this.button.addEventListener("click", () => {
      const { action } = this;
      this.hide();
      action?.run();
    });
  }
  /** @param action {{label: string, run: () => void}} необязательная кнопка */
  show(message, action = null) {
    clearTimeout(this.timer);
    this.action = action;
    this.text.textContent = message;
    this.button.hidden = !action;
    this.button.textContent = action?.label ?? "";
    this.element.classList.toggle("toast--action", Boolean(action));
    raise(this.element);
    this.element.classList.add("is-visible");
    this.timer = setTimeout(() => this.hide(), action ? WITH_ACTION_MS : BASE_MS + message.length * PER_CHARACTER_MS);
  }
  hide() {
    clearTimeout(this.timer);
    this.element.classList.remove("is-visible");
  }
}
