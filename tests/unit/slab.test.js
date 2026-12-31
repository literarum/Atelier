/** Плиты со скруглённой кромкой: замкнутость и нормали. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ellipse, roundedRect, slab } from "../../src/components/render/geometry.js";
import { cushion } from "../../src/components/render/soft.js";

/** Площадь граней, смотрящих вверх: крышка плиты не должна терять треугольники. */
function topArea(geometry) {
  const [p, index] = [geometry.attributes.position, geometry.index];
  let sum = 0;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k)).map((v) => [p.getX(v), p.getZ(v)]);
    sum += Math.max(0, -((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2);
  }
  return sum;
}
const near = (value, target, by) => assert.ok(Math.abs(value - target) < by, `${value} вместо ${target}`);
test("крышка плиты закрыта целиком при любой форме и толстой кромке", () => {
  near(topArea(slab(roundedRect(2, 1, 0.012, 4), 0.04, { r: 0.018 })), 2, 0.04);
  near(topArea(slab(ellipse(1, 1), 0.03)), Math.PI, 0.02);
  const corner = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
  near(topArea(slab(corner, 0.04)), 3, 0.03);
  near(topArea(slab(corner.toReversed(), 0.04)), 3, 0.03);
});
test("грани подушки сходятся на рёбрах без щелей", () => {
  const geometry = cushion(0.6, 0.2, 0.6, { wrinkle: 0.003 });
  const [p, index, open] = [geometry.attributes.position, geometry.index, new Map()];
  const key = (v) => [p.getX(v), p.getY(v), p.getZ(v)].map((x) => Math.round(x * 1e5)).join();
  for (let i = 0; i < index.count; i += 3) {
    const face = [0, 1, 2].map((k) => key(index.getX(i + k)));
    face.forEach((a, k) => {
      const edge = [a, face[(k + 1) % 3]].sort().join("|");
      open.set(edge, (open.get(edge) ?? 0) + 1);
    });
  }
  assert.deepEqual([...open.values()].filter((n) => n !== 2), []);
});
