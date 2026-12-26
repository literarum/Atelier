/** Запасной рендер без WebGL: растеризация треугольников с попиксельной проверкой глубины. */
import { clamp } from "../../core/utils.js";
import { BACKGROUND, brightness } from "./lighting.js";

const FLOATS_PER_TRIANGLE = 27;
const NEAR_W = 0.1;
const TOLERANCE = -0.0001;

export class SoftwareRenderer {
  /** Без видеокарты каждый пиксель стоит процессорного времени, поэтому растр ограничен. */
  maxPixelRatio = 1;
  maxPixels = 900_000;

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    if (!this.ctx) throw new Error("холст недоступен");
    this.vertices = new Float32Array(0);
    this.image = null;
  }
  upload(vertices) {
    this.vertices = vertices;
  }

  render(matrix) {
    const { width, height } = this.canvas;
    if (this.image?.width !== width || this.image.height !== height) {
      this.image = new ImageData(width, height);
      this.depth = new Float32Array(width * height);
    }
    const [r, g, b] = BACKGROUND.map((c) => Math.round(c * 255));
    // Заливка 32-битными словами на порядок быстрее поканальной (порядок байтов ABGR).
    new Uint32Array(this.image.data.buffer).fill(((255 << 24) | (b << 16) | (g << 8) | r) >>> 0);
    this.depth.fill(0);
    for (let i = 0; i < this.vertices.length; i += FLOATS_PER_TRIANGLE) this.#triangle(i, matrix, width, height);
    this.ctx.putImageData(this.image, 0, 0);
  }

  #project(k, m, width, height) {
    const [x, y, z] = [this.vertices[k], this.vertices[k + 1], this.vertices[k + 2]];
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (w < NEAR_W) return null;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
    return [(cx / w + 1) * width * 0.5, (1 - cy / w) * height * 0.5, 1 / w];
  }

  #triangle(i, matrix, width, height) {
    const a = this.#project(i, matrix, width, height);
    const b = this.#project(i + 9, matrix, width, height);
    const c = this.#project(i + 18, matrix, width, height);
    if (!a || !b || !c) return;
    const area = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(area) < 1e-9) return;
    const v = this.vertices;
    const light = brightness([v[i + 3], v[i + 4], v[i + 5]]);
    const color = [6, 7, 8].map((k) => Math.round(clamp(v[i + k] * light * 255, 0, 255)));
    this.#fill(a, b, c, area, color, width, height);
  }

  #fill(a, b, c, area, [red, green, blue], width, height) {
    const pixels = this.image.data;
    const xMin = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
    const xMax = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const yMin = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
    const yMax = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    const stepA = (b[1] - c[1]) / area;
    const stepB = (c[1] - a[1]) / area;
    for (let y = yMin; y <= yMax; y++) {
      const dy = y + 0.5 - c[1];
      const dx = xMin + 0.5 - c[0];
      let wa = stepA * dx + ((c[0] - b[0]) / area) * dy;
      let wb = stepB * dx + ((a[0] - c[0]) / area) * dy;
      for (let x = xMin; x <= xMax; x++, wa += stepA, wb += stepB) {
        const wc = 1 - wa - wb;
        if (wa < TOLERANCE || wb < TOLERANCE || wc < TOLERANCE) continue;
        const index = y * width + x;
        const depth = wa * a[2] + wb * b[2] + wc * c[2];
        if (depth <= this.depth[index]) continue;
        this.depth[index] = depth;
        pixels[index * 4] = red;
        pixels[index * 4 + 1] = green;
        pixels[index * 4 + 2] = blue;
      }
    }
  }
}
