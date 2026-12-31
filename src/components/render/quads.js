/** Набор прямоугольников одной геометрией: полы, стены, перекрытия. */
import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from "../../../vendor/three.js";

/** Набор плоских четырёхугольников одного материала. */
export class Quads {
  constructor() {
    Object.assign(this, { position: [], normal: [], uv: [], index: [] });
  }
  /** Точки по кругу; нормаль и развёртка задаются явно. */
  add(points, normal, uvs) {
    const base = this.position.length / 3;
    points.forEach((p, i) => {
      this.position.push(...p);
      this.normal.push(...normal);
      this.uv.push(...uvs[i]);
    });
    // Порядок обхода подбирается по нормали, чтобы грань смотрела в нужную сторону.
    const [a, b, c] = points;
    const u = b.map((v, i) => v - a[i]);
    const w = c.map((v, i) => v - a[i]);
    const cross = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const same = cross[0] * normal[0] + cross[1] * normal[1] + cross[2] * normal[2] > 0;
    for (let i = 1; i < points.length - 1; i++) this.index.push(...(same ? [base, base + i, base + i + 1] : [base, base + i + 1, base + i]));
  }
  /** То же, но с отдельной нормалью у каждой вершины: так соседние грани сливаются в гладкую поверхность. */
  smooth(points, normals, uvs) {
    const at = this.normal.length;
    this.add(points, normals[0], uvs);
    normals.forEach((n, i) => n.forEach((v, axis) => (this.normal[at + i * 3 + axis] = v)));
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    g.setIndex(new BufferAttribute(this.position.length > 196605 ? new Uint32Array(this.index) : new Uint16Array(this.index), 1));
    return g;
  }
}
