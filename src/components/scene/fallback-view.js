/** Запасной показ без видеокарты: тот же вид сверху и прогулка, но без материалов, теней и ламп. */
import { cssToken } from "../../core/dom.js";
import { BACKGROUND } from "./lighting.js";
import { buildSceneMesh } from "./scene-mesh.js";
import { SoftwareRenderer } from "./software-renderer.js";

export class FallbackView {
  constructor(canvas) {
    this.renderer = new SoftwareRenderer(canvas);
    this.ready = true;
    this.progress = 1;
    this.tierName = "software";
  }
  resize(width, height, ratio) {
    const { maxPixelRatio, maxPixels } = this.renderer;
    const k = Math.min(ratio, maxPixelRatio, Math.sqrt(maxPixels / Math.max(1, width * height)));
    Object.assign(this.renderer.canvas, { width: Math.round(width * k), height: Math.round(height * k) });
  }
  sync(data, view, selection) {
    this.renderer.upload(buildSceneMesh(data, selection, { cutSides: view.cutSides, hidden: view.hidden, accent: cssToken("--accent"), ceiling: view.ceiling }));
  }
  look(pose, matrix) {
    this.matrix = matrix;
  }
  frame({ dark }) {
    this.renderer.render({ matrix: this.matrix, background: dark ? BACKGROUND.dark : BACKGROUND.light });
    return false;
  }
  pickPart() {
    return null;
  }
  dispose() {}
}
