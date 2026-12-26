/** Трёхмерный вид: камеры, выбор рендера, перестроение геометрии по требованию. */
import { canvasBlob, cssToken, fitCanvas, frameScheduler } from "../../core/dom.js";
import { openingCenter } from "../../services/lines.js";
import { attachGestures } from "../pointer-gestures.js";
import { BACKGROUND, sceneLight } from "./lighting.js";
import { ANGLES, OrbitCamera } from "./orbit-camera.js";
import { buildSceneMesh, buildShadowMesh } from "./scene-mesh.js";
import { pickItem } from "./scene-picking.js";
import { obscuringWalls } from "./scene-walls.js";
import { SoftwareRenderer } from "./software-renderer.js";
import { WalkCamera } from "./walk-camera.js";
import { WalkControls } from "./walk-controls.js";
import { WebglRenderer } from "./webgl-renderer.js";

const KEY_ROTATE = 20;
/** Высота, занятая полосой ракурсов: под неё модель не заходит. */
const BAR_HEIGHT = 56;
const SECONDARY_BUTTON = 2;
const RESTORE_TIMEOUT_MS = 4000;

export class SceneView {
  /** @param actions {{select, onStatus, onWalk}} */
  constructor(canvas, store, actions) {
    Object.assign(this, { canvas, store, actions });
    this.orbit = new OrbitCamera();
    this.walk = new WalkCamera();
    this.camera = this.orbit;
    this.angle = "corner";
    this.dark = false;
    this.renderer = null;
    this.stale = true;
    /** Пока пользователь не трогал камеру, сцена сама вписывается в новый размер окна. */
    this.userMoved = false;
    this.shownKey = "";
    this.shadowKey = "";
    this.requestRender = frameScheduler(() => this.render());
    this.controls = new WalkControls(this.walk, () => this.requestRender());
    this.#connect();
    this.#createRenderer();
  }
  get walking() {
    return this.camera === this.walk;
  }

  #connect() {
    let last = null;
    attachGestures(this.canvas, {
      start: () => (last = { dx: 0, dy: 0 }),
      drag: (p) => {
        const [dx, dy] = [p.dx - last.dx, p.dy - last.dy];
        last = p;
        if (this.walking) this.walk.look(dx, dy);
        else if (p.button === SECONDARY_BUTTON || p.shift) this.orbit.pan(dx, dy);
        else this.orbit.rotate(dx, dy);
        this.#moved();
      },
      end: () => {},
      cancel: () => {},
      hover: () => {},
      leave: () => {},
      tap: (p) => p.button === 0 && this.actions.select(this.#pick(p)),
      pinch: ({ dx, dy, scale }) => {
        if (!this.walking) this.orbit.pan(dx, dy);
        this.zoom(1 / scale);
      },
      wheel: ({ scale }) => this.zoom(1 / scale),
    });
    this.canvas.addEventListener("keydown", (event) => this.#onKey(event));
    this.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.renderer = null;
      this.actions.onStatus("3D восстанавливается…");
      this.recovery = setTimeout(() => this.#useSoftware("видеодрайвер не вернул контекст"), RESTORE_TIMEOUT_MS);
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      clearTimeout(this.recovery);
      this.#createRenderer();
      this.invalidate();
    });
  }

  #createRenderer() {
    this.renderer = null;
    try {
      this.renderer = new WebglRenderer(this.canvas);
      this.shadowKey = "";
      this.actions.onStatus("");
    } catch (error) {
      this.#useSoftware(error.message);
    }
  }
  /** Холст, однажды отданный WebGL, не может рисовать в 2D, поэтому он заменяется чистой копией. */
  #useSoftware(reason) {
    console.warn("WebGL2 недоступен, включён программный рендер:", reason);
    const fresh = this.canvas.cloneNode();
    this.canvas.replaceWith(fresh);
    this.canvas = fresh;
    this.#connect();
    try {
      this.renderer = new SoftwareRenderer(fresh);
      this.actions.onStatus("Упрощённый 3D: видеоускорение недоступно");
      this.stale = true;
      this.resize();
    } catch (error) {
      this.actions.onStatus(`3D недоступно (${error.message}). План и сохранение работают`);
    }
  }

  resize() {
    if (!this.renderer) return;
    const { maxPixelRatio, maxPixels = Infinity } = this.renderer;
    const area = this.canvas.clientWidth * this.canvas.clientHeight || 1;
    const ratio = Math.min(devicePixelRatio || 1, maxPixelRatio, Math.sqrt(maxPixels / area));
    if (!fitCanvas(this.canvas, ratio)) return;
    if (!this.userMoved && !this.walking) this.show(this.angle);
    this.render();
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
    const room = selection?.kind === "room" ? selected : null;
    const wasWalking = this.walking;
    this.camera = angle === "walk" ? this.walk : this.orbit;
    if (angle === "walk") {
      this.walk.enter(data, room);
      if (data.settings.lamps || data.settings.sun) this.invalidate();
    } else if (this.canvas.clientWidth && this.canvas.clientHeight) {
      const largest = data.rooms.toSorted((a, b) => b.w * b.d - a.w * a.d)[0];
      const rooms = angle === "room" && largest ? [room ?? largest] : data.rooms;
      this.orbit.fit(rooms, data.settings.wallHeight, this.#aspect, ANGLES[angle], Math.min(0.2, BAR_HEIGHT / this.canvas.clientHeight));
    }
    this.userMoved = false;
    if (wasWalking !== this.walking) this.actions.onWalk(this.walking);
    this.controls.setActive(this.walking);
    this.requestRender();
  }
  get #aspect() {
    return this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
  }
  zoom(factor) {
    if (this.walking) this.walk.step((1 - factor) * 1.5, 0);
    else this.orbit.zoom(factor);
    this.#moved();
  }
  #moved() {
    this.userMoved = true;
    this.requestRender();
  }

  // --- отрисовка ----------------------------------------------------------

  /** Проект или выделение изменились — геометрию нужно собрать заново в ближайшем кадре. */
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

  render() {
    if (!this.renderer || !this.canvas.clientWidth || !this.canvas.clientHeight) return;
    const { data, selection } = this.store;
    this.walk.setProject(data);
    const cutSides = data.settings.cutaway ? this.camera.facingSides() : [];
    const hidden = obscuringWalls(data, this.#target, this.camera.eye);
    const key = [cutSides, [...hidden], this.walking].join("|");
    this.visibility = { cutSides, hidden, walking: this.walking };
    if (this.stale || this.shownKey !== key) {
      const ceiling = data.settings.ceiling || this.walking;
      this.renderer.upload(buildSceneMesh(data, selection, { cutSides, hidden, accent: cssToken("--accent"), ceiling }));
      this.shownKey = key;
    }
    const light = sceneLight(data);
    if (this.renderer.supportsLight) this.#updateShadow(data, light);
    this.stale = false;
    this.renderer.render({ matrix: this.camera.matrix(this.#aspect), distance: this.camera.distance, light, background: this.dark ? BACKGROUND.dark : BACKGROUND.light });
  }
  #updateShadow(data, { sun }) {
    const key = sun ? sun.direction.join() : "";
    if (!this.stale && key === this.shadowKey) return;
    this.renderer.castShadow(sun ? buildShadowMesh(data) : null, sun?.direction);
    this.shadowKey = key;
  }

  /** Буфер WebGL очищается после показа кадра, поэтому снимок делается сразу после отрисовки. */
  snapshot() {
    if (!this.renderer) return Promise.reject(new Error("3D недоступно"));
    this.render();
    return canvasBlob(this.canvas);
  }

  #pick({ x, y }) {
    const nx = (2 * x) / this.canvas.clientWidth - 1;
    const ny = 1 - (2 * y) / this.canvas.clientHeight;
    return pickItem(this.store.data, this.camera.ray(nx, ny, this.#aspect), this.visibility);
  }

  #onKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (this.walking) {
      if (this.controls.press(event)) event.stopPropagation();
      return;
    }
    const turn = { ArrowLeft: [KEY_ROTATE, 0], ArrowRight: [-KEY_ROTATE, 0], ArrowUp: [0, KEY_ROTATE], ArrowDown: [0, -KEY_ROTATE] }[event.key];
    if (turn) {
      event.preventDefault();
      if (event.shiftKey) this.orbit.pan(...turn);
      else this.orbit.rotate(...turn);
      this.#moved();
    } else if (event.key === "+" || event.key === "=") this.zoom(1 / 1.2);
    else if (event.key === "-") this.zoom(1.2);
    else if (event.key === "0") this.fit();
  }
}
