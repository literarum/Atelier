/** Ход долгого дела: карточка с полосой и процентом. Лежит поверх окон, поэтому видна из любого места. */
import { $ } from "../core/dom.js";
import { raise } from "./toast.js";

/** Быстрое дело успевает закончиться раньше, чем карточка появится: лишнего мелькания нет. */
const DELAY_MS = 160;
/** Появившаяся карточка должна успеть прочитаться. */
const HOLD_MS = 700;
/** Кадр на отрисовку процента; в свёрнутой вкладке кадров нет, и дело не должно вставать. */
const frame = () => new Promise((done) => { setTimeout(done, 120); requestAnimationFrame(() => setTimeout(done)); });

export class Progress {
  constructor() {
    this.element = $("progress");
    this.busy = 0;
  }
  /**
   * @param {string} title что происходит
   * @param {(step: (share: number, text?: string) => Promise<void>) => Promise<any>} job
   *   step сообщает долю сделанного от 0 до 1 и даёт странице кадр, чтобы её показать
   * @returns то, что вернула job; её ошибка проходит насквозь
   */
  async run(title, job) {
    this.busy += 1;
    this.value = 0;
    this.#show(0, title);
    let shownAt = 0;
    const timer = setTimeout(() => {
      shownAt = performance.now();
      raise(this.element);
      this.element.classList.add("is-visible");
    }, DELAY_MS);
    try {
      const result = await job(async (share, text) => {
        this.#show(share, text);
        await frame();
      });
      this.#show(1, "Готово");
      return result;
    } finally {
      this.busy -= 1;
      clearTimeout(timer);
      if (!this.busy) setTimeout(() => !this.busy && this.element.classList.remove("is-visible"), shownAt ? Math.max(0, HOLD_MS - (performance.now() - shownAt)) : 0);
    }
  }
  /** Процент только растёт: шаг назад выглядел бы ошибкой. */
  #show(share, text) {
    this.value = Math.max(this.value, Math.min(1, share));
    $("progressBar").value = this.value;
    $("progressPercent").textContent = `${Math.round(this.value * 100)} %`;
    if (text) $("progressText").textContent = text;
  }
}
