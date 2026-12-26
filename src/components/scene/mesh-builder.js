/** Собирает треугольники в один буфер: позиция, нормаль, цвет — 9 чисел на вершину. */
import { hexToRgb } from "../../core/utils.js";

const EPSILON = 0.001;

export class MeshBuilder {
  constructor() {
    this.buffer = [];
  }

  /** Прямоугольный параллелепипед с поворотом вокруг вертикальной оси. */
  box(cx, cz, w, d, y0, y1, color, rotation = 0) {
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
      this.#quad([low[i], low[next], high[next], high[i]], normal, rgb);
    });
  }
  #quad([a, b, c, d], normal, rgb) {
    for (const vertex of [a, b, c, a, c, d]) this.buffer.push(...vertex, ...normal, ...rgb);
  }

  /** Отрезок стены от a до b вдоль её оси. */
  beam(wall, a, b, y0, y1, thickness, color) {
    if (b - a <= EPSILON || y1 - y0 <= EPSILON) return;
    const middle = (a + b) / 2;
    if (wall.axis === "h") this.box(middle, wall.coord, b - a, thickness, y0, y1, color);
    else this.box(wall.coord, middle, thickness, b - a, y0, y1, color);
  }
}
