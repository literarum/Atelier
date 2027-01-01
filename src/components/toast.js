/** Короткое сообщение о результате действия. Длинные тексты висят дольше, чтобы их успели прочитать. */
const BASE_MS = 2600;
const PER_CHARACTER_MS = 45;
/** До кнопки нужно успеть дотянуться. */
const WITH_ACTION_MS = 15000;

/** Верхнее открытое окно: окна стоят в разметке в том порядке, в каком открываются друг над другом. */
const topDialog = () => [...document.querySelectorAll("dialog[open]")].at(-1);
/**
 * Поднимает элемент поверх открытого окна. Окно делает недоступной всю страницу, кроме самого себя, поэтому элемент
 * переезжает внутрь него: иначе сообщение видно, но кнопка на нём не нажимается.
 */
export function raise(element) {
  const host = topDialog() ?? document.body;
  if (element.parentElement !== host) host.append(element);
  if (!element.showPopover) return;
  if (element.matches(":popover-open")) element.hidePopover();
  element.showPopover();
}
/** Окно открылось или закрылось: то, что сейчас показано, переходит к новому верхнему окну. */
export function rehome() {
  for (const element of document.querySelectorAll("#toast.is-visible, #progress.is-visible")) raise(element);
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
    raise(this.element);
    // Текст меняется после переезда: чтение с экрана замечает изменение, а не сам элемент.
    this.text.textContent = message;
    this.button.hidden = !action;
    this.button.textContent = action?.label ?? "";
    this.element.classList.toggle("toast--action", Boolean(action));
    this.element.classList.add("is-visible");
    this.timer = setTimeout(() => this.hide(), action ? WITH_ACTION_MS : BASE_MS + message.length * PER_CHARACTER_MS);
  }
  hide() {
    clearTimeout(this.timer);
    this.element.classList.remove("is-visible");
  }
}
