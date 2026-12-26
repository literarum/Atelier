/** Трёхмерный вид: камера, выбор рендера, перестроение геометрии по требованию. */
import { canvasBlob, cssToken, fitCanvas, frameScheduler } from "../../core/dom.js";
import { attachGestures } from "../pointer-gestures.js";
import { OrbitCamera } from "./orbit-camera.js";
import { buildSceneMesh } from "./scene-mesh.js";
import { pickItem } from "./scene-picking.js";
import { SoftwareRenderer } from "./software-renderer.js";
import { WebglRenderer } from "./webgl-renderer.js";

const KEY_ROTATE = 20;
const SECONDARY_BUTTON = 2;

export class SceneView {
  /** @param actions {{select, notify, onStatus}} */
  constructor(canvas, store, actions) {
    Object.assign(this, { canvas, store, actions });
    this.camera = new OrbitCamera();
    this.renderer = null;
    this.stale = true;
    /** Пока пользователь не трогал камеру, сцена сама вписывается в новый размер окна. */
    this.userMoved = false;
    this.cutSides = "";
    this.requestRender = frameScheduler(() => this.render());
    this.#connect();
    this.#createRenderer();
  }

  #connect() {
    let last = null;
    attachGestures(this.canvas, {
      start: () => (last = { dx: 0, dy: 0 }),
      drag: (p) => {
        const [dx, dy] = [p.dx - last.dx, p.dy - last.dy];
        last = p;
        if (p.button === SECONDARY_BUTTON || p.shift) this.camera.pan(dx, dy);
        else this.camera.rotate(dx, dy);
        this.#moved();
      },
      end: () => {},
      cancel: () => {},
      hover: () => {},
      leave: () => {},
      tap: (p) => p.button === 0 && this.actions.select(this.#pick(p)),
      pinch: ({ dx, dy, scale }) => {
        this.camera.pan(dx, dy);
        this.zoom(1 / scale);
      },
      wheel: ({ scale }) => this.zoom(1 / scale),
    });
    this.canvas.addEventListener("keydown", (event) => this.#onKey(event));
    this.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.renderer = null;
      this.actions.onStatus("3D восстанавливается…");
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.#createRenderer();
      this.invalidate();
    });
  }

  #createRenderer() {
    this.renderer = null;
    try {
      this.renderer = new WebglRenderer(this.canvas);
      this.actions.onStatus("");
      return;
    } catch (error) {
      console.warn("WebGL2 недоступен, включён программный рендер:", error.message);
    }
    try {
      this.renderer = new SoftwareRenderer(this.canvas);
      this.actions.onStatus("Упрощённый 3D: видеоускорение недоступно");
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
    if (!this.userMoved) this.fit();
    this.render();
  }

  fit() {
    if (!this.canvas.clientWidth || !this.canvas.clientHeight) return;
    const { rooms, settings } = this.store.data;
    this.camera.fit(rooms, settings.wallHeight, this.#aspect);
    this.userMoved = false;
    this.requestRender();
  }
  get #aspect() {
    return this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
  }
  zoom(factor) {
    this.camera.zoom(factor);
    this.#moved();
  }
  #moved() {
    this.userMoved = true;
    this.requestRender();
  }

  /** Проект или выделение изменились — геометрию нужно собрать заново в ближайшем кадре. */
  invalidate() {
    this.stale = true;
    this.requestRender();
  }

  render() {
    if (!this.renderer || !this.canvas.clientWidth || !this.canvas.clientHeight) return;
    const sides = this.camera.facingSides();
    if (this.stale || this.cutSides !== sides.join()) {
      this.renderer.upload(buildSceneMesh(this.store.data, this.store.selection, sides, cssToken("--accent")));
      this.cutSides = sides.join();
      this.stale = false;
    }
    this.renderer.render(this.camera.matrix(this.#aspect), this.camera.distance);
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
    return pickItem(this.store.data, this.camera.ray(nx, ny, this.#aspect));
  }

  #onKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const turn = { ArrowLeft: [KEY_ROTATE, 0], ArrowRight: [-KEY_ROTATE, 0], ArrowUp: [0, KEY_ROTATE], ArrowDown: [0, -KEY_ROTATE] }[event.key];
    if (turn) {
      event.preventDefault();
      if (event.shiftKey) this.camera.pan(...turn);
      else this.camera.rotate(...turn);
      this.#moved();
    } else if (event.key === "+" || event.key === "=") this.zoom(1 / 1.2);
    else if (event.key === "-") this.zoom(1.2);
    else if (event.key === "0") this.fit();
  }
}
