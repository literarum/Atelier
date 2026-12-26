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
    this.element.addEventListener("close", () => {
      this.options?.onClose?.();
      this.options = null;
    });
    $("dialogForm").addEventListener("submit", (event) => {
      event.preventDefault();
      this.#confirm();
    });
    $("dialogCancel").addEventListener("click", () => this.close());
    $("dialogClose").addEventListener("click", () => this.close());
    $("dialogBody").addEventListener("click", ({ target }) => {
      const button = target.closest("button[data-act]");
      if (button) this.#run(() => this.options?.onAct?.(button.dataset, button));
    });
    $("dialogBody").addEventListener("change", ({ target }) => this.#run(() => this.options?.onChange?.(target)));
  }
  get isOpen() {
    return this.element.open;
  }

  /**
   * @param {{title: string, body: object, action?: string, danger?: boolean, wide?: boolean,
   *   onConfirm?: () => string | void | Promise<string | void>, onReady?: () => void,
   *   onAct?: (dataset, button) => void, onChange?: (input) => void, onClose?: () => void}} options
   * onConfirm возвращает текст ошибки, если окно нужно оставить открытым.
   * Без onConfirm окно справочное и имеет только кнопку закрытия.
   * onAct получает нажатия кнопок с data-act внутри окна.
   */
  open(options) {
    if (this.options && this.options !== options) this.options.onClose?.();
    this.options = options;
    const { title, body, action = "Понятно", danger = false, wide = false, onConfirm, onReady } = options;
    $("dialogTitle").textContent = title;
    // Каждое открытие начинается с чистых узлов: обработчики прошлого окна не должны накапливаться.
    $("dialogBody").replaceChildren();
    render($("dialogBody"), body);
    this.showError("");
    $("dialogConfirm").textContent = action;
    $("dialogConfirm").disabled = false;
    $("dialogConfirm").classList.toggle("btn--danger", danger);
    $("dialogCancel").hidden = !onConfirm;
    this.element.classList.toggle("dialog--wide", wide);
    if (!this.isOpen) this.element.showModal();
    const content = $("dialogBody");
    content.scrollTop = 0;
    const firstInput = content.querySelector("input:not([type=file]), select, textarea");
    this.#makeScrollable();
    (firstInput ?? (danger ? $("dialogCancel") : $("dialogConfirm"))).focus({ preventScroll: true });
    onReady?.();
  }
  /** Перерисовывает содержимое открытого окна, сохраняя фокус и введённое. */
  update(body) {
    render($("dialogBody"), body);
    this.#makeScrollable();
  }
  /** Длинный текст без полей и кнопок должен прокручиваться стрелками. */
  #makeScrollable() {
    const content = $("dialogBody");
    if (!content.querySelector("input, select, button, textarea") && content.scrollHeight > content.clientHeight) content.tabIndex = 0;
    else content.removeAttribute("tabindex");
  }
  showError(text) {
    $("dialogError").textContent = text;
  }
  close() {
    if (this.isOpen) this.element.close();
  }

  async #run(action) {
    try {
      this.showError("");
      await action();
    } catch (error) {
      this.showError(error.message);
    }
  }
  async #confirm() {
    const { options } = this;
    let error;
    try {
      error = options?.onConfirm?.();
      if (error instanceof Promise) {
        $("dialogConfirm").disabled = true;
        error = await error;
      }
    } catch (problem) {
      error = problem.message;
    }
    if (this.options !== options) return;
    $("dialogConfirm").disabled = false;
    if (error) this.showError(error);
    else this.close();
  }
}
