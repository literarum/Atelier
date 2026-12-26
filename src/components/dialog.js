/**
 * Одно модальное окно на основе <dialog>: браузер сам удерживает фокус, делает фон недоступным,
 * закрывает окно по Esc и возвращает фокус.
 */
import { $ } from "../core/dom.js";
import { render } from "../core/html.js";

export class Dialog {
  constructor() {
    this.element = $("dialog");
    this.options = null;
    this.element.addEventListener("click", (event) => {
      if (event.target === this.element) this.close();
    });
    this.element.addEventListener("close", () => (this.options = null));
    $("dialogForm").addEventListener("submit", (event) => {
      event.preventDefault();
      this.#confirm();
    });
    $("dialogCancel").addEventListener("click", () => this.close());
    $("dialogClose").addEventListener("click", () => this.close());
  }
  get isOpen() {
    return this.element.open;
  }

  /**
   * @param {{title: string, body: object, action?: string, danger?: boolean, wide?: boolean,
   *   onConfirm?: () => string | void, onReady?: () => void}} options
   * onConfirm возвращает текст ошибки, если окно нужно оставить открытым.
   * Без onConfirm окно справочное и имеет только кнопку закрытия.
   */
  open(options) {
    this.options = options;
    const { title, body, action = "Понятно", danger = false, wide = false, onConfirm, onReady } = options;
    $("dialogTitle").textContent = title;
    // Каждое открытие начинается с чистых узлов: обработчики прошлого окна не должны накапливаться.
    $("dialogBody").replaceChildren();
    render($("dialogBody"), body);
    $("dialogError").textContent = "";
    $("dialogConfirm").textContent = action;
    $("dialogConfirm").classList.toggle("btn--danger", danger);
    $("dialogCancel").hidden = !onConfirm;
    this.element.classList.toggle("dialog--wide", wide);
    if (!this.isOpen) this.element.showModal();
    const content = $("dialogBody");
    content.scrollTop = 0;
    const firstInput = content.querySelector("input, select");
    // Длинный текст без полей должен прокручиваться стрелками.
    if (!firstInput && content.scrollHeight > content.clientHeight) content.tabIndex = 0;
    else content.removeAttribute("tabindex");
    (firstInput ?? (danger ? $("dialogCancel") : $("dialogConfirm"))).focus({ preventScroll: true });
    onReady?.();
  }
  close() {
    if (this.isOpen) this.element.close();
  }

  #confirm() {
    const error = this.options?.onConfirm?.();
    if (error) $("dialogError").textContent = error;
    else this.close();
  }
}
