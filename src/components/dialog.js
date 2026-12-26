/**
 * Одно модальное окно на основе <dialog>: браузер сам удерживает фокус, делает фон недоступным,
 * закрывает окно по Esc и возвращает фокус.
 */
import { $ } from "../core/dom.js";
import { render } from "../core/html.js";

export class Dialog {
  /** @param id окон два: основное и поверх него — выбор материала */
  constructor(id = "dialog") {
    this.id = id;
    this.element = $(id);
    this.options = null;
    this.element.addEventListener("click", (event) => {
      if (event.target === this.element && !this.options?.studio) this.close();
    });
    this.element.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.#leave();
    });
    this.element.addEventListener("close", () => {
      // Событие приходит с задержкой: за это время могло открыться следующее окно, и его настройки трогать нельзя.
      if (this.isOpen) return;
      this.options?.onClose?.();
      this.options = null;
    });
    $(`${id}Form`).addEventListener("submit", (event) => {
      event.preventDefault();
      this.#confirm();
    });
    $(`${id}Cancel`).addEventListener("click", () => this.#leave());
    $(`${id}Close`).addEventListener("click", () => this.#leave());
    $(`${id}Body`).addEventListener("click", ({ target }) => {
      const button = target.closest("button[data-act], button[data-action]");
      // Строка материала общая с панелью свойств, там действие записано в data-action.
      if (button) this.#run(() => this.options?.onAct?.({ act: button.dataset.action, ...button.dataset }, button));
    });
    $(`${id}Body`).addEventListener("change", ({ target }) => this.#run(() => this.options?.onChange?.(target)));
    // В мастерской Enter подтверждает поле, а не закрывает окно с сохранением.
    $(`${id}Body`).addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || !this.options?.studio || !event.target.matches("input")) return;
      event.preventDefault();
      event.target.blur();
      event.target.focus();
    });
    $(`${id}Body`).addEventListener("input", ({ target }) => this.#run(() => this.options?.onInput?.(target)));
  }
  get isOpen() {
    return this.element.open;
  }

  /**
   * @param {{title: string, body: object, action?: string, danger?: boolean, wide?: boolean, studio?: boolean,
   *   onConfirm?: () => string | void | Promise<string | void>, onReady?: () => void,
   *   onAct?: (dataset, button) => void, onChange?: (input) => void,
   *   onInput?: (input) => void, onClose?: () => void, isDirty?: () => boolean}} options
   * onConfirm возвращает текст ошибки, если окно нужно оставить открытым.
   * Без onConfirm окно справочное и имеет только кнопку закрытия.
   * studio — большое окно мастерской с рисунком и настройками рядом.
   * onAct получает нажатия кнопок с data-act внутри окна.
   */
  open(options) {
    if (this.options && this.options !== options) this.options.onClose?.();
    this.options = options;
    this.warned = false;
    const { title, body, action = "Понятно", danger = false, wide = false, studio = false, onConfirm, onReady } = options;
    $(`${this.id}Title`).textContent = title;
    // Каждое открытие начинается с чистых узлов: обработчики прошлого окна не должны накапливаться.
    $(`${this.id}Body`).replaceChildren();
    render($(`${this.id}Body`), body);
    this.showError("");
    $(`${this.id}Confirm`).textContent = action;
    $(`${this.id}Confirm`).disabled = false;
    $(`${this.id}Confirm`).classList.toggle("btn--danger", danger);
    $(`${this.id}Cancel`).hidden = !onConfirm;
    this.element.classList.toggle("dialog--wide", wide);
    this.element.classList.toggle("dialog--studio", studio);
    if (!this.isOpen) this.element.showModal();
    const content = $(`${this.id}Body`);
    content.scrollTop = 0;
    const firstInput = content.querySelector("input:not([type=file]), select, textarea");
    this.#makeScrollable();
    // В больших окнах первое поле не важнее остальных: кольцо фокуса на нём отвлекало бы, а телефон открыл бы клавиатуру.
    (options.studio ? $(`${this.id}Title`) : firstInput ?? (danger ? $(`${this.id}Cancel`) : $(`${this.id}Confirm`))).focus({ preventScroll: true });
    onReady?.();
  }
  /** Перерисовывает содержимое открытого окна, сохраняя фокус и введённое. */
  update(body) {
    render($(`${this.id}Body`), body);
    this.#makeScrollable();
  }
  /** Длинный текст без полей и кнопок должен прокручиваться стрелками. */
  #makeScrollable() {
    const content = $(`${this.id}Body`);
    if (!content.querySelector("input, select, button, textarea") && content.scrollHeight > content.clientHeight) content.tabIndex = 0;
    else content.removeAttribute("tabindex");
  }
  showError(text) {
    $(`${this.id}Error`).textContent = text;
  }
  /** Закрытие без сохранения: если работа пропадёт, первое нажатие только предупреждает. */
  #leave() {
    if (this.options?.isDirty?.() && !this.warned) {
      this.warned = true;
      this.showError("Изменения не сохранены. Нажмите ещё раз, чтобы закрыть без них");
    } else this.close();
  }
  close() {
    if (this.isOpen) this.element.close();
  }

  async #run(action) {
    this.warned = false;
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
        $(`${this.id}Confirm`).disabled = true;
        error = await error;
      }
    } catch (problem) {
      error = problem.message;
    }
    if (this.options !== options) return;
    $(`${this.id}Confirm`).disabled = false;
    if (error) this.showError(error);
    else this.close();
  }
}
