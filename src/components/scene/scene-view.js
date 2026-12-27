/** Трёхмерный вид: движок, камеры, жесты и цикл кадров. */
import { canvasBlob, cssToken } from "../../core/dom.js";
import { openingCenter } from "../../services/lines.js";
import { objectDrag } from "../plan/plan-drags.js";
import { attachGestures } from "../pointer-gestures.js";
import { Engine } from "../render/engine.js";
import { FallbackView } from "./fallback-view.js";
import { ANGLES, OrbitCamera } from "./orbit-camera.js";
import { LOWER_TIER, Pace } from "./pace.js";
import { dragHost, pickItem } from "./scene-picking.js";
import { obscuringWalls } from "./scene-walls.js";
import { WalkMode } from "./walk-mode.js";

const KEY_ROTATE = 20;
/** Высота, занятая полосой ракурсов: под неё модель не заходит. */
const BAR_HEIGHT = 56;
const SECONDARY_BUTTON = 2;
const [RESTORE_TIMEOUT_MS, RETRY_MS] = [4000, 800];
const FLIGHT_MS = 650;
/** Столько камера считается движущейся после последнего жеста: качество кадра возвращается не сразу. */
const CALM_MS = 140;
const DOUBLE_TAP_MS = 350;
const FAR_REACH = 500;
/** Снимок: сколько пикселей и сколько можно ждать чистовой картинки. */
const PHOTO_PIXELS = { low: 2.1e6, mid: 8.3e6, high: 8.3e6 };
const SETTLE_MS = 12000;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export class SceneView {
  /**
   * @param actions {{select, toggle, onStatus, onWalk, onProgress, notify, announce, commit, photo, saveWalk, toggleLamps}}
   * @param options {{quality, walk}}
   */
  constructor(canvas, store, actions, options = {}) {
    Object.assign(this, { canvas, store, actions, quality: options.quality ?? "auto" });
    this.orbit = new OrbitCamera();
    this.angle = "corner";
    this.dark = false;
    this.engine = null;
    this.stale = true;
    /** Пока пользователь не трогал камеру, сцена сама вписывается в новый размер окна. */
    this.userMoved = false;
    Object.assign(this, { frameId: 0, last: 0, touched: 0, shownKey: "", flight: null, lastTap: null, dragging: false });
    this.pace = new Pace();
    this.walk = new WalkMode(this, options.walk);
    this.#connect();
    this.#createEngine();
  }
  get walking() {
    return this.walk.active;
  }
  get camera() {
    return this.walking ? this.walk.camera : this.orbit;
  }
  /** Есть ли у вида полноценный движок или только запасной показ. */
  get simple() {
    return this.engine instanceof FallbackView;
  }

  // --- движок -------------------------------------------------------------

  #createEngine() {
    if (this.quality === "simple") {
      this.engine = new FallbackView(this.canvas);
      this.actions.onStatus("");
      this.stale = true;
      return;
    }
    try {
      this.verified = false;
      this.engine = new Engine(this.canvas, { tier: this.quality === "auto" ? (this.lowered ?? "auto") : this.quality });
      this.actions.onStatus("");
    } catch (error) {
      this.#useSoftware(error.message);
    }
    this.stale = true;
  }
  /** Холст, однажды отданный WebGL, не может рисовать в 2D, поэтому он заменяется чистой копией. */
  #freshCanvas() {
    const fresh = this.canvas.cloneNode();
    this.canvas.replaceWith(fresh);
    this.canvas = fresh;
    this.#connect();
  }
  #useSoftware(reason) {
    this.verified = true;
    console.warn("WebGL2 недоступен, включён программный рендер:", reason);
    this.#freshCanvas();
    this.engine = null;
    try {
      this.engine = new FallbackView(this.canvas);
      this.actions.onStatus("Упрощённый 3D: видеоускорение недоступно");
      this.stale = true;
      this.resize();
    } catch (error) {
      this.actions.onStatus(`3D недоступно (${error.message}). План и сохранение работают`);
    }
  }
  /** Сбой драйвера бывает разовым: полный 3D запускается ещё раз. После второго сбоя рисует процессор, чтобы вид не остался пустым. */
  #revive(reason) {
    clearTimeout(this.recovery);
    if (this.retried) return this.#useSoftware(reason);
    this.retried = true;
    console.warn("Сбой видеодрайвера, 3D запускается заново:", reason);
    this.actions.onStatus("3D восстанавливается…");
    this.recovery = setTimeout(() => this.#rebuild(), RETRY_MS);
  }
  setQuality(quality) {
    if (quality === this.quality) return;
    this.quality = quality;
    this.retried = false;
    this.lowered = null;
    this.#rebuild();
  }
  #rebuild() {
    clearTimeout(this.recovery);
    this.#dropEngine();
    this.#freshCanvas();
    this.#createEngine();
    this.resize();
  }
  /** Устройство не успевает: при подборе качества берётся уровень ниже, а на последнем — подсказка, что можно сделать. */
  #slowDown() {
    if (this.quality !== "auto" || this.simple) return;
    const lower = LOWER_TIER[this.engine.tierName];
    if (lower) {
      this.lowered = lower;
      this.#rebuild();
      this.actions.notify("Качество 3D снижено, чтобы движение было плавным");
    } else if (!this.hinted) {
      this.hinted = true;
      this.actions.notify("3D идёт медленно. Вкладка «Проект» → «Качество 3D» → «Без видеокарты»");
    }
  }
  #dropEngine() {
    try {
      this.engine?.dispose();
    } catch {
      // Контекст уже потерян — освобождать нечего.
    }
    this.engine = null;
  }

  #connect() {
    let last = null;
    let grab = null;
    let mover = null;
    attachGestures(this.canvas, {
      start: (p) => {
        last = { dx: 0, dy: 0 };
        grab = p.button === 0 && !p.shift ? this.#grab(p) : null;
        mover = null;
      },
      drag: (p) => {
        const [dx, dy] = [p.dx - last.dx, p.dy - last.dy];
        last = p;
        if (grab) {
          mover ??= objectDrag(dragHost(this), grab.objects, grab.from);
          const point = this.#onLevel(p, grab.level);
          this.dragging = true;
          if (point) mover.move(point, p);
          this.moved();
          return;
        }
        this.flight = null;
        if (this.walking) {
          this.walk.takeOver();
          this.walk.camera.look(dx, dy);
        }
        else if (p.button === SECONDARY_BUTTON || p.shift) this.orbit.pan(dx, dy);
        else this.orbit.rotate(dx, dy);
        this.#userMove();
      },
      end: () => {
        this.dragging = false;
        mover?.end();
        mover = null;
        this.moved();
      },
      cancel: () => {
        this.dragging = false;
        if (mover) this.store.cancelPreview();
        mover = null;
      },
      hover: (p) => !p.touch && !this.dragging && this.#hover(p),
      leave: () => {},
      tap: (p) => this.#tap(p),
      pinch: ({ dx, dy, scale }) => {
        if (!this.walking) this.orbit.pan(dx, dy);
        this.zoom(1 / scale);
      },
      wheel: ({ scale }) => this.zoom(1 / scale),
    });
    this.canvas.addEventListener("keydown", (event) => this.#onKey(event));
    this.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      if (this.simple) return;
      this.#dropEngine();
      this.actions.onStatus("3D восстанавливается…");
      this.recovery = setTimeout(() => this.#useSoftware("видеодрайвер не вернул контекст"), RESTORE_TIMEOUT_MS);
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      clearTimeout(this.recovery);
      if (this.engine) return;
      this.#createEngine();
      this.resize();
    });
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    // Размер запоминается: спрашивать его каждый кадр — значит каждый раз пересчитывать вёрстку.
    this.size = [width, height];
    if (!this.engine || !width || !height) return;
    this.engine.resize(width, height, devicePixelRatio || 1);
    if (!this.userMoved && !this.walking) this.#frameAngle();
    this.shownKey = "";
    this.requestRender();
  }
  setDark(dark) {
    this.dark = dark;
    this.invalidate();
  }

  // --- камера -------------------------------------------------------------
  fit() {
    this.show("corner");
  }
  /** Готовый ракурс: corner, top, room или walk. */
  show(angle) {
    this.angle = angle;
    const { data, selection, selected } = this.store;
    const wasWalking = this.walking;
    if (angle === "walk") {
      if (!data.rooms.length) {
        this.actions.notify("Сначала создайте помещение");
        return;
      }
      this.flight = null;
      this.walk.enter(data, selection?.kind === "room" ? selected : null);
    } else {
      this.walk.setActive(false);
      const from = this.orbit.state;
      if (this.#frameAngle() && !wasWalking && this.shownKey && !calm.matches) this.#fly(from);
    }
    this.userMoved = false;
    if (wasWalking !== this.walking) this.actions.onWalk(this.walking);
    this.invalidate();
  }
  #frameAngle() {
    if (!this.size[0] || !this.size[1]) return false;
    const { data, selection, selected } = this.store;
    const room = selection?.kind === "room" ? selected : null;
    const largest = data.rooms.toSorted((a, b) => b.w * b.d - a.w * a.d)[0];
    const rooms = this.angle === "room" && largest ? [room ?? largest] : data.rooms;
    this.orbit.fit(rooms, data.settings.wallHeight, this.#aspect, ANGLES[this.angle], Math.min(0.2, BAR_HEIGHT / this.canvas.clientHeight));
    return true;
  }
  /** Плавный перелёт из прежнего положения в нынешнее. */
  #fly(from) {
    this.flight = { from, to: this.orbit.state, start: performance.now() };
    this.orbit.blend(from, this.flight.to, 0);
  }
  /** Приближается к предмету. */
  #focus(selection) {
    const item = this.store.find(selection);
    if (!item || selection.kind !== "object") return;
    const from = this.orbit.state;
    this.orbit.focus([item.x, (item.z ?? 0) + item.h / 2, item.y], Math.hypot(item.w, item.d, item.h) / 2);
    if (!calm.matches) this.#fly(from);
    this.#userMove();
  }
  get #aspect() {
    return this.size[0] / Math.max(1, this.size[1]);
  }
  zoom(factor) {
    this.flight = null;
    if (this.walking) this.walk.camera.step((1 - factor) * 1.5, 0);
    else this.orbit.zoom(factor);
    this.#userMove();
  }
  #userMove() {
    this.userMoved = true;
    this.moved();
  }
  /** Камера или предмет движутся: пока это так, кадры простые и частые. */
  moved() {
    this.touched = performance.now();
    this.requestRender();
  }

  // --- отрисовка ----------------------------------------------------------
  requestRender() {
    this.frameId ||= requestAnimationFrame((now) => this.#tick(now));
  }
  /** Проект или выделение изменились — сцену нужно согласовать с ними в ближайшем кадре. */
  invalidate() {
    this.stale = true;
    this.requestRender();
  }
  /** Что должно быть видно сквозь стены. */
  get #target() {
    const { selection, selected, data } = this.store;
    if (!data.settings.xray || !selected || this.walking) return null;
    if (selection.kind === "object") return { x: selected.x, y: selected.y, reach: selected.w / 2 };
    if (selection.kind === "point") return { x: selected.x, y: selected.y, reach: 0.1 };
    if (selection.kind === "opening") {
      const [x, y] = openingCenter(selected);
      return { x, y, reach: 0.1 };
    }
    return this.angle === "room" && selection.kind === "room" ? { x: selected.x + selected.w / 2, y: selected.y + selected.d / 2, reach: selected.w / 3 } : null;
  }

  #tick(now) {
    this.frameId = 0;
    if (!this.engine || !this.size[0] || !this.size[1]) return;
    if (this.engine.busy) {
      this.requestRender();
      return;
    }
    // После простоя первый кадр не должен перескакивать через накопившееся время.
    const gap = now - this.last;
    const seconds = Math.min(0.15, Math.max(0.001, gap / 1000));
    this.last = now;
    let moving = now - this.touched < CALM_MS || this.dragging;
    if (this.flight) {
      const t = Math.min(1, (now - this.flight.start) / FLIGHT_MS);
      this.orbit.blend(this.flight.from, this.flight.to, ease(Math.max(0, t)));
      if (t === 1) this.flight = null;
      moving = true;
    }
    if (this.walking && this.walk.frame(seconds, now)) moving = true;
    let again = false;
    try {
      again = this.render({ seconds, moving });
      if (this.engine.ready && !this.verified) {
        this.verified = true;
        this.engine.verify?.();
      }
    } catch (error) {
      this.#dropEngine();
      this.#revive(error.message);
      if (this.walking) this.requestRender();
      return;
    }
    if (this.walking && (moving || !this.mapDrawn)) {
      this.walk.drawMap();
      this.mapDrawn = true;
    }
    this.actions.onProgress(this.engine.ready ? 1 : this.engine.progress);
    const slow = this.engine.ready && this.pace.note(moving && this.wasMoving ? gap : 0);
    this.wasMoving = moving;
    // Во время жеста холст не меняется: иначе жест оборвётся.
    if (slow) this.tooSlow = true;
    if (this.tooSlow && !moving) {
      this.tooSlow = false;
      this.#slowDown();
    }
    if (again || moving || (this.walking && this.walk.polling)) this.requestRender();
  }

  /** Один кадр. @returns {boolean} есть ли что доводить дальше */
  render({ seconds = 0.016, moving = false } = {}) {
    const { selection } = this.store;
    const data = this.walk.tour?.shown(this.store.data) ?? this.store.data;
    const cutSides = data.settings.cutaway && !this.walking ? this.orbit.facingSides() : [];
    const hidden = this.walking ? new Set() : obscuringWalls(data, this.#target, this.orbit.eye);
    const key = [cutSides, [...hidden], this.walking].join("|");
    this.visibility = { cutSides, hidden, walking: this.walking };
    const { engine } = this;
    const pose = this.camera.pose(this.#aspect);
    const shown = JSON.stringify(pose);
    if (this.stale || this.shownKey !== key) {
      engine.sync(data, { ...this.visibility, ceiling: data.settings.ceiling || this.walking }, selection);
      this.shownKey = key;
      this.mapDrawn = false;
    }
    if (this.stale || this.shownPose !== shown || moving) {
      engine.look(pose, this.simple ? this.camera.matrix(this.#aspect) : null);
      this.shownPose = shown;
    }
    this.stale = false;
    return engine.frame({
      seconds, moving, covered: this.covered, dark: this.dark, selection: this.walking || this.clean ? null : selection,
      accent: rgb(cssToken("--accent")), back: rgb(cssToken("--scene")), exposure: 0,
    });
  }

  /** Ждёт, пока картинка дойдёт до чистовой. */
  async #settle() {
    const end = performance.now() + SETTLE_MS;
    while (performance.now() < end && this.engine && (this.engine.busy || this.render())) await new Promise((done) => setTimeout(done));
  }
  /**
   * Снимок того, что на экране. Буфер WebGL очищается после показа, поэтому файл снимается сразу после кадра.
   * @param large — для прогулки: крупнее, чем на экране
   */
  async snapshot({ large = false } = {}) {
    if (!this.engine) throw new Error("3D недоступно");
    const { clientWidth: width, clientHeight: height } = this.canvas;
    this.clean = true;
    this.stale = true;
    try {
      if (large && !this.simple) this.engine.resize(width, height, 4, PHOTO_PIXELS[this.engine.tierName]);
      await this.#settle();
      this.render();
      return await canvasBlob(this.canvas);
    } finally {
      this.clean = false;
      this.resize();
      this.invalidate();
    }
  }

  // --- выбор и перенос ----------------------------------------------------

  #point({ x, y }) {
    return [(2 * x) / this.canvas.clientWidth - 1, 1 - (2 * y) / this.canvas.clientHeight];
  }
  /** Сначала точное попадание в модель, затем — по габариту сквозь стены. */
  #pick(p) {
    if (!this.engine) return null;
    const [nx, ny] = this.#point(p);
    const hit = this.engine.pickPart(nx, ny, FAR_REACH);
    if (["object", "opening", "point"].includes(hit?.tag?.kind)) return { kind: hit.tag.kind, id: hit.tag.id };
    return pickItem(this.store.data, this.camera.ray(nx, ny, this.#aspect), this.visibility);
  }
  /** Стену отделывают с той стороны, с которой на неё смотрят. */
  get #eye() {
    const { eye } = this.camera.ray(0, 0, this.#aspect);
    return [eye[0], eye[2]];
  }
  #tap(p) {
    if (this.walking) {
      if (p.button === 0 && this.actions.useTool(this.#pick(p), this.#eye)) return;
      if (p.button === 0) this.walk.tap(...this.#point(p));
      else if (p.button === SECONDARY_BUTTON) this.actions.select(this.#pick(p));
      return;
    }
    if (p.button !== 0) return;
    const found = this.#pick(p);
    if (this.actions.useTool(found, this.#eye)) return;
    const now = performance.now();
    const twice = this.lastTap && now - this.lastTap.time < DOUBLE_TAP_MS && this.lastTap.id === found?.id;
    this.lastTap = { time: now, id: found?.id };
    if (twice) this.#focus(found);
    else if (p.shift && found?.kind === "object") this.actions.toggle(found.id);
    else this.actions.select(found);
  }
  #hover(p) {
    if (this.walking) return;
    const { selection } = this.store;
    const over = selection?.kind === "object" && this.#boxPick(p)?.id === selection.id;
    if (over) this.canvas.dataset.over = "object";
    else delete this.canvas.dataset.over;
  }
  #boxPick(p) {
    return pickItem(this.store.data, this.camera.ray(...this.#point(p), this.#aspect), this.visibility);
  }
  /** Двигается только уже выбранный предмет: иначе протягивание, начатое на мебели, не вращало бы вид. */
  #grab(p) {
    const { selection, selected } = this.store;
    if (this.walking || !selected || !["object", "group"].includes(selection.kind)) return null;
    const objects = selection.kind === "group" ? selected.items : [selected];
    const hit = this.#boxPick(p);
    const item = hit?.kind === "object" && objects.find((o) => o.id === hit.id);
    if (!item || objects.every((o) => o.locked)) return null;
    const level = (item.z ?? 0) + item.h / 2;
    const from = this.#onLevel(p, level);
    return from && { objects, level, from };
  }
  /** Точка на горизонтальной плоскости под указателем. */
  #onLevel(p, level) {
    const { eye, direction } = this.camera.ray(...this.#point(p), this.#aspect);
    const t = (level - eye[1]) / direction[1];
    return Number.isFinite(t) && t > 0 ? { x: eye[0] + direction[0] * t, y: eye[2] + direction[2] * t } : null;
  }

  #onKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (this.walking) {
      const code = /^[a-z]$/i.test(event.key) ? `Key${event.key.toUpperCase()}` : event.code;
      if (this.walk.press(event, code)) event.stopPropagation();
      return;
    }
    const turn = { ArrowLeft: [KEY_ROTATE, 0], ArrowRight: [-KEY_ROTATE, 0], ArrowUp: [0, KEY_ROTATE], ArrowDown: [0, -KEY_ROTATE] }[event.key];
    if (turn) {
      event.preventDefault();
      this.flight = null;
      if (event.shiftKey) this.orbit.pan(...turn);
      else this.orbit.rotate(...turn);
      this.#userMove();
    } else if (event.key === "+" || event.key === "=") this.zoom(1 / 1.2);
    else if (event.key === "-") this.zoom(1.2);
    else if (event.key === "0") this.fit();
  }
}
