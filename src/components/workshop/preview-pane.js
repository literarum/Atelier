/** Живой 3D-предпросмотр внутри окна: загружает движок, крутится мышью, пальцем и стрелками. */
import { html, icon } from "../../core/html.js";
import { clamp } from "../../core/utils.js";

export const previewPane = (label, { opens = "" } = {}) => html`<div class="preview" data-preview>
  <canvas data-live class="preview__canvas" tabindex="0" role="img" aria-label="${label}"></canvas>
  <p data-live class="preview__status" role="status">Готовлю предпросмотр</p>
  ${opens && html`<button data-live type="button" class="btn btn--small preview__doors" data-act="doors" aria-pressed="false">${icon("door")}<span>Открыть</span><span class="preview__what">${opens}</span>
    </button>`}</div>`;

/** Сторона картинки в карточке каталога, пикселей. */
const CARD = 224;
const KEYS = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] };

export class PreviewPane {
  /** @param root элемент, внутри которого лежит разметка previewPane() */
  constructor(root) {
    this.box = root.querySelector("[data-preview]");
    this.canvas = this.box.querySelector("canvas");
    this.status = this.box.querySelector(".preview__status");
    this.job = null;
    this.opened = 0;
    this.closed = false;
    this.#connect();
    this.#load();
  }
  async #load() {
    try {
      const { Preview } = await import("../render/preview.js");
      if (this.closed) return;
      this.engine = new Preview(this.canvas);
      this.status.hidden = true;
      this.#resize();
      this.job?.(this.engine);
      this.#request();
    } catch (error) {
      console.warn("Предпросмотр не запустился:", error);
      this.status.textContent = "Предпросмотр недоступен: браузер не дал включить 3D";
    }
  }
  /** Показывает предмет, собранный furnish(). */
  show(spec) {
    this.#do((engine) => engine.show(spec));
  }
  showSurface(id, options) {
    this.#do((engine) => engine.showSurface(id, options));
  }
  /** Сборка модели откладывается до кадра: при вводе размеров подряд считается только последняя. */
  #do(job) {
    this.job = job;
    this.stale = true;
    this.#request();
  }
  /** Плавно поворачивает модель к углу yaw. */
  turnTo(yaw) {
    this.yaw = yaw;
    this.#request();
  }
  toggleDoors() {
    this.target = this.target ? 0 : 1;
    this.#request();
    const button = this.box.querySelector("[data-act=doors]");
    button.setAttribute("aria-pressed", String(Boolean(this.target)));
    button.querySelector("span").textContent = this.target ? "Закрыть" : "Открыть";
  }
  /** Снимок модели для карточки каталога. @returns {string | undefined} картинка data: или undefined, если 3D нет */
  snapshot() {
    if (!this.engine) return undefined;
    const { width, height } = this.canvas;
    const side = Math.min(width, height);
    const copy = Object.assign(document.createElement("canvas"), { width: CARD, height: CARD });
    this.engine.draw();
    copy.getContext("2d").drawImage(this.canvas, (width - side) / 2, (height - side) / 2, side, side, 0, 0, CARD, CARD);
    return copy.toDataURL("image/webp", 0.86);
  }
  #request() {
    if (!this.engine || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (this.closed) return;
      if (this.stale) {
        this.stale = false;
        this.job(this.engine);
      }
      const gap = (this.target ?? 0) - this.opened;
      if (Math.abs(gap) > 0.002) {
        const step = matchMedia("(prefers-reduced-motion: reduce)").matches ? gap : gap * 0.16;
        this.opened = Math.abs(gap - step) < 0.002 ? this.target : this.opened + step;
        this.engine.open(this.opened);
        this.#request();
      }
      if (this.yaw !== undefined) {
        const { view } = this.engine;
        const rest = ((this.yaw - view.yaw + 540) % 360) - 180;
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        view.yaw += calm || Math.abs(rest) < 0.5 ? rest : rest * 0.14;
        if (calm || Math.abs(rest) < 0.5) this.yaw = undefined;
        this.#request();
      }
      this.engine.draw();
    });
  }
  #resize() {
    const { clientWidth, clientHeight } = this.canvas;
    if (!this.engine || !clientWidth) return;
    this.engine.resize(clientWidth, clientHeight);
    this.#request();
  }
  #turn(dx, dy) {
    if (!this.engine) return;
    const { view } = this.engine;
    this.yaw = undefined;
    view.yaw = (view.yaw + dx) % 360;
    view.pitch = clamp(view.pitch + dy, -12, 88);
    this.#request();
  }
  #zoom(k) {
    if (!this.engine) return;
    this.engine.view.zoom = clamp(this.engine.view.zoom * k, 0.6, 5);
    this.#request();
  }
  #connect() {
    const { canvas } = this;
    const fingers = new Map();
    canvas.addEventListener("pointerdown", (event) => {
      canvas.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, [event.clientX, event.clientY]);
    });
    canvas.addEventListener("pointermove", (event) => {
      const before = fingers.get(event.pointerId);
      if (!before) return;
      const now = [event.clientX, event.clientY];
      if (fingers.size === 1) this.#turn((before[0] - now[0]) * 0.45, (now[1] - before[1]) * 0.35);
      else {
        const [other] = [...fingers].filter(([id]) => id !== event.pointerId).map(([, p]) => p);
        const reach = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]);
        this.#zoom(reach(now) / Math.max(1, reach(before)));
      }
      fingers.set(event.pointerId, now);
    });
    for (const name of ["pointerup", "pointercancel"]) canvas.addEventListener(name, (event) => fingers.delete(event.pointerId));
    canvas.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.#zoom(Math.exp(-event.deltaY * 0.0012));
    }, { passive: false });
    canvas.addEventListener("keydown", (event) => {
      if (KEYS[event.key]) this.#turn(...KEYS[event.key]);
      else if (event.key === "+" || event.key === "=") this.#zoom(1.15);
      else if (event.key === "-") this.#zoom(1 / 1.15);
      else return;
      event.preventDefault();
    });
    this.observer = new ResizeObserver(() => this.#resize());
    this.observer.observe(canvas);
  }
  close() {
    this.closed = true;
    this.observer.disconnect();
    cancelAnimationFrame(this.frame);
    this.engine?.dispose();
    this.engine = null;
  }
}
