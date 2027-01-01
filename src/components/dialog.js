/**
 * Одно модальное окно на основе <dialog>: браузер сам удерживает фокус, делает фон недоступным,
 * закрывает окно по Esc и возвращает фокус.
 */
import { $ } from "../core/dom.js";
import { html, render } from "../core/html.js";
import { rehome } from "./toast.js";

export class Dialog {
  /** @param id окон два: основное и поверх него — выбор материала */
  constructor(id = "dialog") {
    this.id = id;
    this.element = $(id);
    this.options = null;
    this.#createGuard();
    // Правка узла прямо в наблюдателе зацикливает замер, и Safari считает это ошибкой. Поэтому — в следующем кадре.
    new ResizeObserver(() => requestAnimationFrame(() => this.isOpen && this.#makeScrollable())).observe($(`${id}Body`));
    this.element.addEventListener("click", (event) => {
      if (event.target === this.element && !this.options?.studio) this.#leave();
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
    $(`${id}Body`).addEventListener("change", ({ target }) => {
      this.touched = true;
      this.#run(() => this.options?.onChange?.(target));
    });
    // В мастерской Enter подтверждает поле, а не закрывает окно с сохранением.
    $(`${id}Body`).addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || !event.target.matches("input")) return;
      const taken = this.options?.onEnter?.(event.target);
      if (!taken && !this.options?.studio) return;
      event.preventDefault();
      if (taken) return;
      event.target.blur();
      event.target.focus();
    });
    $(`${id}Body`).addEventListener("input", ({ target }) => {
      this.touched = true;
      this.#run(() => this.options?.onInput?.(target));
    });
  }
  /** Плашка вместо кнопок окна: что делать с несохранённым. */
  #createGuard() {
    this.guard = document.createElement("div");
    Object.assign(this.guard, { className: "dialog__guard", hidden: true });
    this.guard.setAttribute("role", "alert");
    this.element.querySelector("form").append(this.guard);
    this.guard.addEventListener("click", ({ target }) => {
      const { act } = target.closest("button")?.dataset ?? {};
      if (!act) return;
      // Плашка остаётся до самого закрытия: иначе под ней на миг мелькали бы кнопки окна.
      if (act === "drop") this.close();
      else if (act === "save") this.#confirm();
      else this.#ask(false);
    });
  }
  /** Плашка ложится поверх нижних кнопок: окно не меняет ни размера, ни прокрутки. */
  #ask(on) {
    this.guard.hidden = !on;
    const footer = this.element.querySelector(".dialog__actions");
    footer.inert = on;
    if (!on) {
      this.next = null;
      return;
    }
    this.guard.style.minHeight = `${footer.offsetHeight}px`;
    render(this.guard, html`<p><strong>Изменения не сохранены</strong>Если закрыть окно сейчас, они пропадут.</p>
      <div class="dialog__choices"><button type="button" class="btn btn--danger-quiet" data-act="drop">Не сохранять</button>
        <button type="button" class="btn" data-act="stay">Вернуться</button>
        <button type="button" class="btn btn--primary" data-act="save">${$(`${this.id}Confirm`).textContent}</button></div>`);
    this.guard.querySelector('[data-act="save"]').focus({ preventScroll: true });
  }
  get isOpen() {
    return this.element.open;
  }
  /** В окне есть правки, которые ещё никуда не записаны. */
  get isDirty() {
    const { options } = this;
    if (!this.isOpen || !options?.onConfirm || options.draft === false) return false;
    return options.isDirty ? options.isDirty() : this.touched;
  }

  /**
   * @param {{title: string, body: object, action?: string, danger?: boolean, wide?: boolean, bare?: boolean, studio?: boolean,
   *   onConfirm?: () => string | void | Promise<string | void>, onReady?: () => void,
   *   onAct?: (dataset, button) => void, onChange?: (input) => void,
   *   onEnter?: (input) => boolean | void, onInput?: (input) => void, onClose?: () => void, isDirty?: () => boolean, draft?: boolean}} options
   * onConfirm возвращает текст ошибки, если окно нужно оставить открытым.
   * Без onConfirm окно справочное и имеет только кнопку закрытия.
   * bare — у окна свои кнопки в содержимом, нижней полосы нет.
   * studio — большое окно мастерской с рисунком и настройками рядом.
   * draft: false — в окне только параметры разового действия: терять в нём нечего, и вопроса при закрытии нет.
   * onAct получает нажатия кнопок с data-act внутри окна.
   */
  open(options) {
    if (this.options && this.options !== options) this.options.onClose?.();
    this.options = options;
    this.touched = false;
    this.#ask(false);
    const { title, body, action = "Понятно", danger = false, wide = false, studio = false, bare = false, onConfirm, onReady } = options;
    $(`${this.id}Title`).textContent = title;
    // Каждое открытие начинается с чистых узлов: обработчики прошлого окна не должны накапливаться.
    $(`${this.id}Body`).replaceChildren();
    render($(`${this.id}Body`), body);
    this.showError("");
    $(`${this.id}Confirm`).textContent = action;
    $(`${this.id}Confirm`).disabled = false;
    $(`${this.id}Confirm`).classList.toggle("btn--danger", danger);
    // Кнопка, которая только закрывает окно, не должна спорить с действиями внутри него.
    $(`${this.id}Confirm`).classList.toggle("btn--primary", Boolean(onConfirm) || !["Закрыть", "Отмена"].includes(action));
    this.element.classList.toggle("dialog--bare", bare);
    $(`${this.id}Cancel`).hidden = !onConfirm;
    this.element.classList.toggle("dialog--wide", wide);
    this.element.classList.toggle("dialog--studio", studio);
    if (!this.isOpen) this.element.showModal();
    rehome();
    const content = $(`${this.id}Body`);
    content.scrollTop = 0;
    const firstInput = content.querySelector("input:not([type=file]), select, textarea");
    this.#makeScrollable();
    // В больших окнах первое поле не важнее остальных: кольцо фокуса на нём отвлекало бы, а телефон открыл бы клавиатуру.
    (options.studio ? $(`${this.id}Title`) : firstInput ?? (bare ? $(`${this.id}Title`) : danger ? $(`${this.id}Cancel`) : $(`${this.id}Confirm`))).focus({ preventScroll: true });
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
    this.element.classList.toggle("dialog--long", content.scrollHeight > content.clientHeight + 1);
    if (!content.querySelector("input, select, button, textarea") && content.scrollHeight > content.clientHeight) content.tabIndex = 0;
    else content.removeAttribute("tabindex");
  }
  showError(text) {
    $(`${this.id}Error`).textContent = text;
  }
  /** Закрытие без сохранения: если работа пропадёт, окно сначала спрашивает. Повторный Esc возвращает к правке. */
  #leave() {
    if (!this.guard.hidden) this.#ask(false);
    else this.leave();
  }
  /** То же по просьбе со стороны. @param then что сделать, когда окно закроется; если человек вернётся к правке — ничего */
  leave(then = null) {
    if (this.isDirty) this.#ask(true);
    this.next = then;
    if (!this.isDirty) this.close();
  }
  close() {
    if (!this.isOpen) return;
    const { next } = this;
    this.next = null;
    this.element.close();
    rehome();
    next?.();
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
        $(`${this.id}Confirm`).disabled = true;
        error = await error;
      }
    } catch (problem) {
      error = problem.message;
    }
    if (this.options !== options) return;
    $(`${this.id}Confirm`).disabled = false;
    if (error) {
      this.#ask(false);
      this.showError(error);
    } else this.close();
  }
}
