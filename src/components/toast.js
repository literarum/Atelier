/** Короткое сообщение о результате действия. Длинные тексты висят дольше, чтобы их успели прочитать. */
const BASE_MS = 2600;
const PER_CHARACTER_MS = 45;

export class Toast {
  constructor(element) {
    this.element = element;
    this.timer = 0;
  }
  show(message) {
    clearTimeout(this.timer);
    this.element.textContent = message;
    this.element.classList.add("is-visible");
    this.timer = setTimeout(() => this.element.classList.remove("is-visible"), BASE_MS + message.length * PER_CHARACTER_MS);
  }
}
