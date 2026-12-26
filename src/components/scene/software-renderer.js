/**
 * Запасной рендер без WebGL: растеризация треугольников с попиксельной проверкой глубины.
 * Рисунков материалов, теней и ламп здесь нет.
 */
import { clamp } from "../../core/utils.js";
import { brightness } from "./lighting.js";
import { FLOATS_PER_VERTEX } from "./mesh-builder.js";

const FLOATS_PER_TRIANGLE = 3 * FLOATS_PER_VERTEX;
const NEAR_W = 0.1;
const TOLERANCE = -0.0001;
const CLEAR_ALPHA = 0.3;
const EMPTY = new Float32Array(0);

export class SoftwareRenderer {
  /** Без видеокарты каждый пиксель стоит процессорного времени, поэтому растр ограничен. */
  maxPixelRatio = 1;
  maxPixels = 900_000;
  supportsLight = false;

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    if (!this.ctx) throw new Error("холст недоступен");
    this.meshes = { opaque: EMPTY, clear: EMPTY };
    this.image = null;
  }
  upload(meshes) {
    this.meshes = meshes;
  }

  render({ matrix, background }) {
    const { width, height } = this.canvas;
    if (this.image?.width !== width || this.image.height !== height) {
      this.image = new ImageData(width, height);
      this.depth = new Float32Array(width * height);
    }
    const [r, g, b] = background.map((c) => Math.round(c * 255));
    // Заливка 32-битными словами на порядок быстрее поканальной (порядок байтов ABGR).
    new Uint32Array(this.image.data.buffer).fill(((255 << 24) | (b << 16) | (g << 8) | r) >>> 0);
    this.depth.fill(0);
    for (const [vertices, alpha] of [[this.meshes.opaque, 1], [this.meshes.clear, CLEAR_ALPHA]]) {
      this.vertices = vertices;
      this.alpha = alpha;
      for (let i = 0; i < vertices.length; i += FLOATS_PER_TRIANGLE) this.#triangle(i, matrix, width, height);
    }
    this.ctx.putImageData(this.image, 0, 0);
  }

  /** Координаты вершины до деления на w. */
  #clipSpace(k, m) {
    const [x, y, z] = [this.vertices[k], this.vertices[k + 1], this.vertices[k + 2]];
    return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[3] * x + m[7] * y + m[11] * z + m[15]];
  }

  #triangle(i, matrix, width, height) {
    const points = nearClip([0, 1, 2].map((n) => this.#clipSpace(i + n * FLOATS_PER_VERTEX, matrix)));
    if (points.length < 3) return;
    const v = this.vertices;
    const light = brightness([v[i + 3], v[i + 4], v[i + 5]]);
    const color = [6, 7, 8].map((k) => Math.round(clamp(v[i + k] * light * 255, 0, 255)));
    const screen = points.map(([x, y, w]) => [(x / w + 1) * width * 0.5, (1 - y / w) * height * 0.5, 1 / w]);
    for (let n = 1; n < screen.length - 1; n++) this.#fill(screen[0], screen[n], screen[n + 1], color, width, height);
  }

  #fill(a, b, c, [red, green, blue], width, height) {
    const area = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(area) < 1e-9) return;
    const pixels = this.image.data;
    const { alpha } = this;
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
        const at = index * 4;
        if (alpha === 1) {
          this.depth[index] = depth;
          pixels[at] = red;
          pixels[at + 1] = green;
          pixels[at + 2] = blue;
        } else {
          pixels[at] += (red - pixels[at]) * alpha;
          pixels[at + 1] += (green - pixels[at + 1]) * alpha;
          pixels[at + 2] += (blue - pixels[at + 2]) * alpha;
        }
      }
    }
  }
}

/** Отсекает часть треугольника позади камеры: на прогулке стены подходят вплотную. */
function nearClip(points) {
  if (points.every((p) => p[2] >= NEAR_W)) return points;
  return points.flatMap((a, i) => {
    const b = points[(i + 1) % points.length];
    const out = a[2] >= NEAR_W ? [a] : [];
    if (a[2] >= NEAR_W !== b[2] >= NEAR_W) {
      const t = (NEAR_W - a[2]) / (b[2] - a[2]);
      out.push(a.map((v, k) => v + (b[k] - v) * t));
    }
    return out;
  });
}
