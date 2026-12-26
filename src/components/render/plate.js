/** Плита с отверстиями: боковая поверхность по контуру и плоские грани. */
import { ShapeUtils, Vector2 } from "../../../vendor/three.js";
import { signedArea } from "../../services/polygon.js";
import { Quads } from "./quads.js";

/** Боковая поверхность: кольцо × профиль. hold(i) — 0, если край не обрабатывается. */
export function skin(q, ring, levels, { hold = () => 1 } = {}) {
  const n = ring.length;
  const flat = ring.map((a, i) => {
    const b = ring[(i + 1) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, (a[0] - b[0]) / l, l];
  });
  const corner = ring.map((_, i) => {
    const [a, b] = [flat[(i - 1 + n) % n], flat[i]];
    const m = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
    const unit = [(a[0] + b[0]) / m, (a[1] + b[1]) / m];
    const cos = Math.max(0.35, unit[0] * b[0] + unit[1] * b[1]);
    return { move: [unit[0] / cos, unit[1] / cos], unit, smooth: a[0] * b[0] + a[1] * b[1] > 0.9 };
  });
  const place = (i, inset) => [ring[i][0] - corner[i].move[0] * inset * hold(i), ring[i][1] - corner[i].move[1] * inset * hold(i)];
  let run = 0;
  const tilt = levels.slice(1).map(([x, y], i) => {
    const [dx, dy] = [x - levels[i][0], y - levels[i][1]];
    const l = Math.hypot(dx, dy) || 1;
    return [dy / l, dx / l];
  });
  const slope = (row, end) => {
    const [own, other] = [tilt[row], tilt[row + (end ? 1 : -1)]];
    if (!other || own[0] * other[0] + own[1] * other[1] < 0.7) return own;
    const l = Math.hypot(own[0] + other[0], own[1] + other[1]);
    return [(own[0] + other[0]) / l, (own[1] + other[1]) / l];
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let row = 0; row < levels.length - 1; row++) {
      const [low, high] = [levels[row], levels[row + 1]];
      const at = (k, level, u) => {
        const [x, z] = place(k, level[0]);
        return { p: [x, level[1], z], uv: [run + u * flat[i][2], level[1]] };
      };
      const normal = (k, end) => {
        const c = corner[k].smooth ? corner[k].unit : flat[i];
        const s = slope(row, end);
        return [c[0] * s[0], s[1], c[1] * s[0]];
      };
      const four = [at(i, low, 0), at(j, low, 1), at(j, high, 1), at(i, high, 0)];
      q.smooth(four.map((v) => v.p), [normal(i, false), normal(j, false), normal(j, true), normal(i, true)], four.map((v) => v.uv));
    }
    run += flat[i][2];
  }
  return (inset) => ring.map((_, i) => place(i, inset));
}

const vectors = (ring) => ring.map(([x, y]) => new Vector2(x, y));
export function face(q, outer, holes, y, up, turn = (v) => v) {
  const all = [outer, ...holes].flat();
  for (const t of ShapeUtils.triangulateShape(vectors(outer), holes.map(vectors))) {
    q.add(t.map((i) => [all[i][0], y, all[i][1]]), [0, up ? 1 : -1, 0], t.map((i) => turn(all[i])));
  }
}

/** Тонкая плита высотой h с мягким верхним ребром r и сквозными отверстиями. */
export function plate(outline, holes, h, r = 0.001) {
  const q = new Quads();
  const clockwise = (ring, sign) => (signedArea(ring) * sign < 0 ? ring.toReversed() : ring);
  const levels = [[0, 0], [0, h - r], [r * 0.3, h - r * 0.3], [r, h]];
  const outer = skin(q, clockwise(outline, 1), levels);
  const inner = holes.map((hole) => skin(q, clockwise(hole, -1), levels));
  face(q, outer(r), inner.map((ring) => ring(r)), h, true);
  face(q, outer(0), inner.map((ring) => ring(0)), 0, false);
  return q.geometry();
}
