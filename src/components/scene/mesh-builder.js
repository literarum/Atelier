/**
 * Собирает треугольники: позиция, нормаль, цвет, номер рисунка — 10 чисел на вершину.
 * Сплошное и прозрачное копятся отдельно: прозрачное рисуется последним.
 */
import { hexToRgb } from "../../core/utils.js";
import { edgesOf, triangulate } from "../../services/polygon.js";
import { frame, pointAt } from "../../services/lines.js";

export const FLOATS_PER_VERTEX = 10;
const EPSILON = 0.001;

export class MeshBuilder {
  constructor() {
    this.opaque = [];
    this.clear = [];
    this.buffer = this.opaque;
  }
  /** Всё, что добавляет action, попадает в прозрачный слой. */
  transparent(action) {
    this.buffer = this.clear;
    action();
    this.buffer = this.opaque;
  }
  result() {
    return { opaque: new Float32Array(this.opaque), clear: new Float32Array(this.clear) };
  }

  /**
   * Прямоугольный параллелепипед с поворотом вокруг вертикальной оси.
   * @param sides отделка граней [тыл, право, перёд, лево] вида {color, pattern}; по умолчанию — общий цвет
   */
  box(cx, cz, w, d, y0, y1, color, rotation = 0, sides = []) {
    if (w <= 0 || d <= 0 || y1 <= y0) return;
    const c = Math.cos(rotation);
    const s = Math.sin(rotation);
    const rgb = hexToRgb(color);
    const point = (x, z, y) => [cx + x * c - z * s, y, cz + x * s + z * c];
    const ring = (y) => [point(-w / 2, -d / 2, y), point(w / 2, -d / 2, y), point(w / 2, d / 2, y), point(-w / 2, d / 2, y)];
    const low = ring(y0);
    const high = ring(y1);
    this.#quad(high, [0, 1, 0], rgb);
    this.#quad([...low].reverse(), [0, -1, 0], rgb);
    const normals = [[s, 0, -c], [c, 0, s], [-s, 0, c], [-c, 0, -s]];
    normals.forEach((normal, i) => {
      const next = (i + 1) % 4;
      const side = sides[i];
      this.#quad([low[i], low[next], high[next], high[i]], normal, side ? hexToRgb(side.color) : rgb, side?.pattern);
    });
  }
  #quad([a, b, c, d], normal, rgb, pattern = 0) {
    for (const vertex of [a, b, c, a, c, d]) this.buffer.push(...vertex, ...normal, ...rgb, pattern);
  }

  /** Плита по произвольному контуру: пол, потолок. */
  slab(points, y0, y1, color, pattern = 0) {
    const rgb = hexToRgb(color);
    const add = (vertices, normal, p) => {
      for (const vertex of vertices) this.buffer.push(...vertex, ...normal, ...rgb, p);
    };
    for (const triangle of triangulate(points)) {
      add(triangle.map(([x, z]) => [x, y1, z]), [0, 1, 0], pattern);
      add(triangle.map(([x, z]) => [x, y0, z]), [0, -1, 0], 0);
    }
    for (const [[x1, z1], [x2, z2]] of edgesOf(points)) {
      const length = Math.hypot(x2 - x1, z2 - z1) || 1;
      this.#quad([[x1, y0, z1], [x2, y0, z2], [x2, y1, z2], [x1, y1, z1]], [(z2 - z1) / length, 0, (x1 - x2) / length], rgb);
    }
  }

  /** Отрезок стены от a до b вдоль её оси; across — сдвиг поперёк. */
  beam(wall, a, b, y0, y1, thickness, color, { across = 0, sides } = {}) {
    if (b - a <= EPSILON || y1 - y0 <= EPSILON) return;
    const [x, z] = pointAt(wall, (a + b) / 2, across);
    this.box(x, z, b - a, thickness, y0, y1, color, frame(wall).radians, sides);
  }
}
