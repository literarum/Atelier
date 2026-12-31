/** Экран загрузки: честный процент от первых файлов до готового света в 3D. */
import { $ } from "../core/dom.js";

/** Ожидание затянулось — человек вправе войти раньше и смотреть, как сцена дорисовывается. */
const PATIENCE_MS = 12000;
/** Небольшой проект открывается сразу: ради четверти секунды экран не закрывается. */
const GRACE_MS = 350;
const FADE_MS = 500;

export class Loader {
  constructor() {
    this.screen = $("boot");
    this.active = !this.screen.hidden;
    this.value = $("bootBar").value;
    /** Первая загрузка закончена: до этого окна поверх экрана не открываются. */
    this.opened = new Promise((resolve) => (this.open = resolve));
    this.screen.dataset.owner = "app";
    $("bootSkip").addEventListener("click", () => this.finish({ skipped: true }));
    this.#patience();
  }
  /** Открывается другой проект: экран появится, если он не успеет подготовиться сразу. */
  start(text) {
    clearTimeout(this.timer);
    this.value = 0;
    this.active = true;
    this.grace = setTimeout(() => {
      if (!this.active) return;
      this.screen.hidden = false;
      this.screen.dataset.state = "on";
      this.set(this.value, text);
      this.#patience();
    }, GRACE_MS);
  }
  /** Процент только растёт: свет может пересчитываться, а ожидание — нет. */
  set(value, text) {
    if (!this.active) return;
    this.value = Math.max(this.value, Math.min(1, value));
    $("bootBar").value = this.value;
    $("bootPercent").textContent = `${Math.round(this.value * 100)} %`;
    if (text) $("bootText").textContent = text;
    this.screen.style.setProperty("--done", String(this.value));
  }
  finish({ skipped = false } = {}) {
    if (!this.active) return;
    if (!skipped) this.set(1, "Готово");
    this.active = false;
    this.open();
    clearTimeout(this.grace);
    clearTimeout(this.slow);
    this.screen.dataset.state = "off";
    this.timer = setTimeout(() => {
      this.screen.hidden = true;
      $("bootSkip").hidden = true;
    }, FADE_MS);
  }
  #patience() {
    clearTimeout(this.slow);
    this.slow = setTimeout(() => ($("bootSkip").hidden = !this.active), PATIENCE_MS);
  }
}
