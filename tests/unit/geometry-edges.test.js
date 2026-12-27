/** Рёбра без пунктира: соседние грани сходятся побитно, смотрят наружу, а у открытых поверхностей есть изнанка. */
import assert from "node:assert/strict";
import { test } from "node:test";
import * as G from "../../src/components/render/geometry.js";
import { cushion } from "../../src/components/render/soft.js";
import { Kit } from "../../src/components/render/kit.js";
import { stripDown } from "../../src/components/render/trims.js";

const at = (g, i) => [0, 1, 2].map((q) => g.attributes.position.array[i * 3 + q]);
/** Рёбра, у которых нет соседней грани с обратным обходом. */
function openEdges(g) {
  const edges = new Map();
  const { array } = g.index;
  for (let i = 0; i < array.length; i += 3) {
    const points = [0, 1, 2].map((k) => at(g, array[i + k]).join());
    if (new Set(points).size < 3) continue;
    points.forEach((a, k) => {
      const b = points[(k + 1) % 3];
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
    });
  }
  return [...edges.values()].filter(Boolean).length;
}
/** Объём тела: положителен, когда все грани смотрят наружу. */
function volume(g) {
  const { array } = g.index;
  let sum = 0;
  for (let i = 0; i < array.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(g, array[i + k]));
    sum += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return sum;
}

test("замкнутые детали не имеют щелей и смотрят наружу", () => {
  const solids = {
    брусок: G.roundedBox(0.613, 2.017, 0.037, 0.003), острый: G.roundedBox(0.3, 0.1, 0.2, 0), мягкий: G.roundedBox(0.7, 0.3, 0.41, 0.03, { steps: 4 }),
    подушка: cushion(0.6, 0.15, 0.55), цилиндр: G.cylinder(0.021, 0.7), плита: G.slab(G.roundedRect(1.2, 0.61, 0.05), 0.038),
  };
  for (const [name, g] of Object.entries(solids)) {
    const merged = G.merge([{ geometry: g, matrix: new Kit().matrix.clone().makeTranslation(1.234567, 0.7654321, -2.3456789), shift: [0, 0] }]);
    assert.equal(openEdges(merged), 0, `${name}: грани расходятся`);
    assert.ok(volume(merged) > 0, `${name}: вывернут наизнанку`);
  }
});

test("у ткани и чаш есть изнанка, у прозрачных частей её нет", () => {
  const bowl = () => ({ geometry: G.lathe([[0.1, 0], [0.2, 0.1]]), matrix: new Kit().matrix.clone(), shift: [0, 0] });
  const single = G.merge([bowl()], false).index.count;
  assert.equal(G.merge([bowl()]).index.count, single * 2);
});

test("подробность круга зависит от размера", () => {
  const count = (r) => G.cylinder(r, 0.1).index.count;
  assert.ok(count(0.004) < count(0.05) && count(0.05) <= count(0.5));
});

test("световая полоса потолка — одна грань лицом вниз, без тонких торцов", () => {
  const k = new Kit();
  stripDown(k, "glow", [0, 2.4, 0], 4, 0.05);
  const g = k.finish().still.get("glow");
  assert.equal(g.index.count, 6);
  assert.ok(g.attributes.normal.array.every((v, i) => (i % 3 === 1 ? v === -1 : v === 0)));
});
