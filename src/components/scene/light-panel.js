/** Панель света над 3D: видно, как меняется сцена, пока двигаешь ползунок. */
import { $ } from "../../core/dom.js";
import { html, render } from "../../core/html.js";
import { sunPosition } from "../../services/sun.js";

const MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
const clock = (hour) => `${Math.floor(hour)}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;
const toggle = (key, title, on) => html`<label class="switch"><input type="checkbox" role="switch" data-light="${key}" ${on && html`checked`}><span>${title}</span></label>`;

export class LightPanel {
  /** @param change (key, value, final) — final: движение ползунка закончено */
  constructor(store, change) {
    this.store = store;
    this.element = $("lightPanel");
    this.button = $("lightToggle");
    this.button.addEventListener("click", () => this.toggle());
    const read = ({ target }, final) => {
      const { light } = target.dataset;
      if (light) change(light, target.type === "checkbox" ? target.checked : Number(target.value), final);
    };
    this.element.addEventListener("input", (event) => event.target.type === "range" && read(event, false));
    this.element.addEventListener("change", (event) => read(event, true));
    this.element.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      this.toggle(false);
      this.button.focus();
    });
  }
  toggle(open = this.element.hidden) {
    this.element.hidden = !open;
    this.button.setAttribute("aria-expanded", open);
    this.update();
  }
  update() {
    if (this.element.hidden) return;
    const { settings: s } = this.store.data;
    const { altitude } = sunPosition(s);
    const range = (key, label, value, min, max, step) => html`<div class="light-panel__range"><label for="light-${key}">${label}</label>
      <input id="light-${key}" type="range" data-light="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
    render(this.element, html`
      ${toggle("sun", "Солнце", s.sun)}
      ${s.sun && html`<div>
        ${range("hour", `Время: ${clock(s.hour)}`, s.hour, 0, 24, 0.25)}
        <div class="field"><label for="light-month">Месяц</label><select id="light-month" data-light="month">
          ${MONTHS.map((name, i) => html`<option value="${i + 1}" ${i + 1 === s.month && html`selected`}>${name}</option>`)}</select></div>
        ${range("north", `Север на плане: ${Math.round(s.north)}°`, s.north, 0, 360, 5)}
        ${range("latitude", `Широта: ${Math.round(s.latitude)}°`, s.latitude, 0, 66, 1)}
        <p class="hint">${altitude > 0 ? `Солнце на высоте ${Math.round(altitude)}°.` : "Солнце за горизонтом."} Время солнечное: в 12:00 солнце на юге. 0° — север сверху.</p></div>`}
      ${toggle("lamps", "Лампы", s.lamps)}
      ${s.lamps && html`<p class="hint">Светят торшеры, люстры, бра и подвесы из каталога, до восьми сразу.</p>`}`);
  }
}
