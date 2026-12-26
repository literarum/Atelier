/** Экран прогулки: прицел с подсказкой, мини-карта с переходом, настройки обзора. */
import { $ } from "../../core/dom.js";
import { html, render } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { bounds, contains, outline } from "../../services/geometry.js";
import { pointAt } from "../../services/lines.js";
import { activeOpenings, activeWalls } from "../../services/walls.js";
import { WALK_DEFAULTS, WALK_RANGES } from "./walk-camera.js";

const MAP_SIDE = 148;
const MARGIN = 10;

export class WalkHud {
  /** @param actions {{teleport(x, z), change(options), photo(), interact(), select(), lock()}} */
  constructor(actions) {
    Object.assign(this, {
      actions,
      root: $("walkHud"),
      map: $("walkMap"),
      prompt: $("walkPrompt"),
      use: $("walkUse"),
      pick: $("walkPick"),
      lockButton: $("walkLock"),
      panel: $("walkSettings"),
      toggleButton: $("walkSettingsToggle"),
    });
    this.map.addEventListener("click", (event) => {
      const box = this.map.getBoundingClientRect();
      const { scale, x, y } = this.view;
      const k = this.map.clientWidth / this.width;
      actions.teleport((event.clientX - box.left) / k / scale + x, (event.clientY - box.top) / k / scale + y);
    });
    for (const [button, run] of [[this.use, actions.interact], [this.pick, actions.select], [this.lockButton, actions.lock], [$("walkPhoto"), actions.photo]]) {
      button.addEventListener("click", () => run());
    }
    this.toggleButton.addEventListener("click", () => this.toggleSettings());
    this.panel.addEventListener("input", ({ target }) => this.#change(target));
    this.panel.addEventListener("change", ({ target }) => this.#change(target));
    this.panel.addEventListener("click", ({ target }) => {
      if (!target.closest("[data-reset]")) return;
      actions.change({ ...WALK_DEFAULTS });
      this.showSettings({ ...WALK_DEFAULTS });
    });
    this.panel.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      this.toggleSettings(false);
      this.toggleButton.focus();
    });
  }
  #change({ dataset, type, checked, value }) {
    const { walk } = dataset;
    if (!walk) return;
    this.options = { ...this.options, [walk]: type === "checkbox" ? checked : Number(value) };
    this.actions.change(this.options);
    const label = this.panel.querySelector(`output[for="walk-${walk}"]`);
    if (label) label.textContent = LABELS[walk](this.options[walk]);
  }

  setActive(active, options) {
    this.root.hidden = !active;
    this.root.classList.remove("is-clean");
    this.options = { ...options };
    if (!active) this.toggleSettings(false);
  }
  toggleSettings(open = this.panel.hidden) {
    this.panel.hidden = !open;
    this.toggleButton.setAttribute("aria-expanded", open);
    if (open) this.showSettings(this.options);
  }
  showSettings(options) {
    this.options = options;
    const range = (key, title, step) =>
      html`<div class="light-panel__range">
        <div class="light-panel__line"><label for="walk-${key}">${title}</label><output for="walk-${key}">${LABELS[key](options[key])}</output></div>
        <input id="walk-${key}" type="range" data-walk="${key}" min="${WALK_RANGES[key][0]}" max="${WALK_RANGES[key][1]}" step="${step}" value="${options[key]}" />
      </div>`;
    render(
      this.panel,
      html` ${range("eye", "Высота глаз", 0.01)}${range("fov", "Угол обзора", 1)}${range("speed", "Скорость шага", 0.1)}
        <label class="switch"><input type="checkbox" role="switch" data-walk="invert" ${options.invert && html`checked`} /><span>Обратная вертикаль мыши</span></label>
        <button type="button" class="btn btn--small" data-reset>Вернуть как было</button>
        <dl class="walk-keys">
          ${KEYS.map(
            ([key, text]) =>
              html`<div>
                <dt>${key.split(" ").map((k) => html`<kbd>${k}</kbd>`)}</dt>
                <dd>${text}</dd>
              </div>`,
          )}
        </dl>`,
    );
  }

  /** @param text что можно сделать с тем, на что смотрит человек; @param selectable можно ли это выбрать */
  showPrompt(text, selectable = false) {
    const shown = `${text}|${selectable}`;
    if (shown === this.shown) return;
    this.shown = shown;
    this.prompt.hidden = !text && !selectable;
    this.use.hidden = !text;
    this.pick.hidden = !selectable;
    this.use.lastElementChild.textContent = text || "";
    this.root.classList.toggle("is-aimed", Boolean(text));
  }
  showLock(locked) {
    this.lockButton.setAttribute("aria-pressed", locked);
    this.root.classList.toggle("is-locked", locked);
  }
  toggleMap() {
    this.map.hidden = !this.map.hidden;
  }
  /** Чистый кадр без подсказок. */
  toggleAll() {
    this.root.classList.toggle("is-clean");
  }

  /** План с положением человека и направлением взгляда. */
  drawMap(data, { x, z, yaw }, colors) {
    const area = bounds(data.rooms);
    if (!data.rooms.length || !this.map.clientWidth) return;
    const scale = (MAP_SIDE - 2 * MARGIN) / Math.max(area.w, area.d);
    const [w, h] = [area.w * scale + 2 * MARGIN, area.d * scale + 2 * MARGIN];
    const ratio = Math.min(3, devicePixelRatio || 1);
    this.view = { scale, x: area.x - MARGIN / scale, y: area.y - MARGIN / scale };
    this.width = w;
    if (this.map.width !== Math.round(w * ratio) || this.map.height !== Math.round(h * ratio)) {
      this.map.width = Math.round(w * ratio);
      this.map.height = Math.round(h * ratio);
    }
    const ctx = this.map.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, -this.view.x * scale * ratio, -this.view.y * scale * ratio);
    const here = data.rooms.find((r) => contains(r, x, z));
    for (const room of data.rooms) {
      ctx.beginPath();
      outline(room).forEach(([px, py], i) => ctx[i ? "lineTo" : "moveTo"](px, py));
      ctx.closePath();
      ctx.fillStyle = room === here ? colors.soft : colors.room;
      ctx.fill();
    }
    const line = (item, a, b, color, width) => {
      ctx.beginPath();
      ctx.moveTo(...pointAt(item, a));
      ctx.lineTo(...pointAt(item, b));
      ctx.strokeStyle = color;
      ctx.lineWidth = width / scale;
      ctx.stroke();
    };
    for (const wall of activeWalls(data)) line(wall, wall.start, wall.end, colors.ink, wall.balconyExterior ? 0.8 : 1.8);
    for (const o of activeOpenings(data)) line(o, o.at - o.width / 2, o.at + o.width / 2, o.kind === "door" ? colors.room : colors.glass, 2.2);
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(yaw);
    ctx.fillStyle = colors.cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 26 / scale, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 4.5 / scale, 0, 2 * Math.PI);
    ctx.fillStyle = colors.accent;
    ctx.fill();
    ctx.lineWidth = 1.6 / scale;
    ctx.strokeStyle = colors.surface;
    ctx.stroke();
    ctx.restore();
    this.map.setAttribute("aria-label", here ? `Мини-карта. Вы здесь: ${here.name}. Нажмите, чтобы перейти` : "Мини-карта. Нажмите, чтобы перейти");
  }
}

const LABELS = { eye: (v) => `${fmt(v)} м`, fov: (v) => `${Math.round(v)}°`, speed: (v) => `×${fmt(v, 1)}` };
const KEYS = [
  ["W A S D", "идти"],
  ["Shift", "быстрее"],
  ["C", "присесть"],
  ["E", "открыть, включить"],
  ["Enter", "свойства"],
  ["F", "захватить мышь"],
  ["M", "карта"],
  ["L", "лампы"],
  ["1 – 9", "в помещение"],
  ["P", "снимок"],
  ["H", "спрятать всё"],
  ["Esc", "выйти"],
];
