/** Экран автообзора: подпись к тому, на что смотрит камера, и управление. */
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { TOUR_RATES } from "../../data/tour-options.js";

export class TourHud {
  /** @param actions {{pause(), next(), back(), room(), stop(), rate(value)}} */
  constructor(actions) {
    this.root = $("tourHud");
    this.card = $("tourCard");
    this.root.addEventListener("click", ({ target }) => {
      const act = target.closest("[data-tour]")?.dataset.tour;
      if (act) actions[act]();
    });
    this.root.addEventListener("change", ({ target }) => target.id === "tourRate" && actions.rate(Number(target.value)));
  }
  show(tour) {
    this.root.hidden = !tour;
    $("walkHud").classList.toggle("is-touring", Boolean(tour));
    if (!tour) return;
    $("walkHud").classList.toggle("is-mapless", !tour.options.map);
    render($("tourBar"), html`
      <button type="button" class="btn btn--icon btn--ghost" data-tour="back" aria-label="Предыдущая остановка" title="Назад (←)">${icon("skip-back")}</button>
      <button type="button" class="btn btn--icon" data-tour="pause" id="tourPause" aria-label="Пауза" title="Пауза (пробел)">${icon("pause")}</button>
      <button type="button" class="btn btn--icon btn--ghost" data-tour="next" aria-label="Следующая остановка" title="Дальше (→)">${icon("skip")}</button>
      <button type="button" class="btn btn--ghost tour__room" data-tour="room" title="К следующей комнате (R)">Комната</button>
      <label class="tour__rate"><span class="visually-hidden">Скорость</span><select id="tourRate">${TOUR_RATES.map((v) => html`
        <option value="${v}" ${v === tour.rate && html`selected`}>${String(v).replace(".", ",")}×</option>`)}</select></label>
      <button type="button" class="btn btn--icon btn--ghost" data-tour="stop" aria-label="Закончить автообзор" title="Закончить (Esc)">${icon("close")}</button>`);
  }
  caption(stop, index, total, shown) {
    $("tourProgress").value = (index + 1) / total;
    this.card.hidden = !shown;
    if (!shown) return;
    // Новый узел — чтобы подпись мягко появилась заново.
    render(this.card, html`<div class="tour__text"><strong>${stop.title}</strong>${stop.meta && html`<span>${stop.meta}</span>`}</div><small>${index + 1} из ${total}</small>`);
  }
  paused(paused) {
    const button = $("tourPause");
    button.setAttribute("aria-label", paused ? "Продолжить" : "Пауза");
    render(button, icon(paused ? "play" : "pause"));
    this.root.classList.toggle("is-paused", paused);
  }
}
