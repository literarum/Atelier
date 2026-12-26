/**
 * Объёмные модели мебели из параллелепипедов: [смещение x, смещение z, ширина, глубина, низ, верх, цвет].
 * Модель описана в каталожных габаритах и затем растягивается под размеры предмета.
 */
import { shade } from "../../core/utils.js";
import { CATALOG_MAP, CUSTOM_SHAPES, shapeOf } from "../../data/catalog.js";
import { topOf } from "../../services/furnish.js";
import { contour, onPlan } from "../../services/worktop.js";
import { MORE_MODELS, kitchenParts } from "./furniture-models-more.js";

const SIDES = [-1, 1];
const pairs = SIDES.flatMap((x) => SIDES.map((z) => [x, z]));

const MODELS = {
  sofa: ({ w, d, h, base, dark, light }) => [
    [0, 0, w, d, 0.12, 0.43, base],
    [0, -d * 0.41, w, d * 0.18, 0.27, h, dark],
    ...SIDES.map((s) => [s * (w / 2 - 0.09), 0, 0.18, d, 0.15, 0.65, dark]),
    ...SIDES.map((s) => [s * w * 0.21, d * 0.08, w * 0.4, d * 0.78, 0.43, 0.51, light]),
  ],
  bed: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0.17, 0.37, dark],
    [0, 0.1, w * 0.96, d * 0.86, 0.37, 0.53, base],
    [0, -d * 0.45, w, 0.13, 0.18, h, dark],
    ...SIDES.map((s) => [s * w * 0.23, -d * 0.29, w * 0.38, d * 0.19, 0.53, 0.61, "#f4eeea"]),
  ],
  singlebed: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0.17, 0.37, dark],
    [0, 0.1, w * 0.94, d * 0.86, 0.37, 0.53, base],
    [0, -d * 0.45, w, 0.13, 0.18, h, dark],
    [0, -d * 0.29, w * 0.66, d * 0.19, 0.53, 0.6, "#f4eeea"],
  ],
  table: ({ w, d, h, base, dark }) => [
    ...pairs.map(([x, z]) => [x * (w / 2 - 0.09), z * (d / 2 - 0.09), 0.065, 0.065, 0.02, h - 0.065, dark]),
    [0, 0, w, d, h - 0.07, h, base],
  ],
  chair: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0.39, 0.47, base],
    [0, -d * 0.4, w, 0.09, 0.45, h, dark],
    ...pairs.map(([x, z]) => [x * w * 0.35, z * d * 0.35, 0.052, 0.052, 0.02, 0.42, dark]),
  ],
  wardrobe: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0, h, base],
    [0, d * 0.505, 0.014, 0.012, 0.06, h - 0.06, dark],
    ...SIDES.map((s) => [s * 0.07, d * 0.515, 0.02, 0.025, h * 0.42, h * 0.56, dark]),
  ],
  shelf: ({ w, d, h, base, dark }) => [
    ...SIDES.map((s) => [s * (w / 2 - 0.015), 0, 0.03, d, 0, h, base]),
    [0, -d / 2 + 0.01, w, 0.02, 0, h, dark],
    ...[0.03, 0.27, 0.51, 0.75, 0.985].map((k) => [0, 0, w - 0.03, d, h * k - 0.025, h * k + 0.01, base]),
  ],
  kitchen: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0.04, h - 0.045, base],
    [0, 0, w + 0.035, d + 0.035, h - 0.045, h, "#dde0d8"],
    ...[1, 2, 3].map((j) => [-w / 2 + (w * j) / 4, d * 0.505, 0.012, 0.012, 0.08, h - 0.08, dark]),
    [w * 0.18, -d * 0.05, w * 0.2, d * 0.55, h, h + 0.004, "#8faaa9"],
  ],
  stove: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0.02, h - 0.06, base],
    [0, 0, w, d, h - 0.07, h, "#555f60"],
    [0, d * 0.505, w * 0.76, 0.012, h * 0.25, h * 0.7, dark],
    ...pairs.map(([x, z]) => [x * w * 0.22, z * d * 0.21, w * 0.26, d * 0.26, h, h + 0.004, "#b7c8c3"]),
  ],
  fridge: ({ w, d, h, base }) => [
    [0, 0, w, d, 0, h, base],
    [0, d * 0.505, w * 0.98, 0.012, h * 0.33, h * 0.34, "#7f9192"],
    [-w * 0.38, d * 0.52, 0.025, 0.03, h * 0.4, h * 0.62, "#7f9192"],
  ],
  rug: ({ w, d, base, light }) => [
    [0, 0, w, d, 0.004, 0.02, base],
    [0, 0, w * 0.87, d * 0.83, 0.02, 0.025, light],
  ],
  plant: ({ w, d, h }) => [
    [0, 0, w * 0.62, d * 0.62, 0, 0.34, "#b88c70"],
    [0, 0, 0.05, 0.05, 0.3, h * 0.7, "#718c60"],
    [0, 0, w * 0.96, d * 0.96, h * 0.5, h * 0.74, "#59886e"],
    [-0.04, 0.03, w * 0.66, d * 0.66, h * 0.7, h, "#709c7e"],
  ],
  bathtub: ({ w, d, h, base }) => [
    [0, 0, w, d, 0, h - 0.02, base],
    [0, 0, w * 0.88, d * 0.78, h - 0.02, h - 0.014, "#a9c3c4"],
    ...SIDES.map((s) => [0, s * d * 0.445, w, d * 0.11, h - 0.02, h, "#f4f7f5"]),
    ...SIDES.map((s) => [s * w * 0.47, 0, w * 0.06, d * 0.78, h - 0.02, h, "#f4f7f5"]),
  ],
  toilet: ({ w, d, h, base }) => [
    [0, d * 0.16, w * 0.62, d * 0.5, 0, 0.36, base],
    [0, d * 0.14, w * 0.9, d * 0.62, 0.36, 0.44, "#ffffff"],
    [0, -d * 0.38, w, d * 0.24, 0.3, h, base],
  ],
  sink: ({ w, d, h, base, dark }) => [
    [0, 0, w * 0.9, d * 0.86, 0.06, h - 0.12, dark],
    [0, 0, w, d, h - 0.12, h, base],
    [0, d * 0.06, w * 0.72, d * 0.62, h, h + 0.004, "#a9c0c2"],
    [0, -d * 0.4, 0.03, 0.03, h, h + 0.16, "#8b9b9d"],
    [0, -d * 0.24, 0.024, d * 0.32, h + 0.14, h + 0.16, "#8b9b9d"],
  ],
  lamp: ({ w, d, h, dark }) => [
    [0, 0, w * 0.75, d * 0.75, 0, 0.035, dark],
    [0, 0, 0.03, 0.03, 0.03, h * 0.78, dark],
    [0, 0, w, d, h * 0.78, h, "#ecd2a2"],
  ],
};
MODELS.desk = MODELS.table;
Object.assign(MODELS, MORE_MODELS);

/** Габариты, в которых описана модель: у своего предмета — габариты каталожного образца этой формы. */
function presetOf(o) {
  const isCustom = CUSTOM_SHAPES.some(([shape]) => shape === o.shape);
  return (isCustom && CATALOG_MAP.get(o.shape)) || (o.type === "custom" ? o : CATALOG_MAP.get(o.type));
}

export function addFurniture(mesh, o) {
  const top = topOf(o);
  if (top) {
    const high = (o.z ?? 0) + o.h;
    mesh.slab(contour(top.points).ring.map((p) => onPlan(o, p)), high - top.t, high, o.color);
    if (shapeOf(o) === "worktop") return;
  }
  const shape = shapeOf(o);
  const { w: pw, d: pd, h: ph } = shape === "box" || shape === "cabinet" ? o : presetOf(o);
  const look = { w: pw, d: pd, h: ph, base: o.color, dark: shade(o.color, 0.83), light: shade(o.color, 1.1) };
  const parts = shape === "kitchenrun" ? kitchenParts(o, look) : (MODELS[shape] ?? MODELS.box)(look);
  const extent = (offset, size) => {
    const min = Math.min(...parts.map((p) => p[offset] - p[size] / 2));
    const max = Math.max(...parts.map((p) => p[offset] + p[size] / 2));
    return { center: (min + max) / 2, length: max - min };
  };
  const x = extent(0, 2);
  const z = extent(1, 3);
  const kx = o.w / x.length;
  const kz = o.d / z.length;
  // Высота кухни — это высота столешницы; пеналы и верхние шкафы выше неё.
  const ky = shape === "kitchenrun" ? 1 : o.h / Math.max(...parts.map((p) => p[5]));
  const lift = o.z ?? 0;
  const angle = (o.rotation * Math.PI) / 180;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (const [dx, dz, w, d, y0, y1, color] of parts) {
    const px = (dx - x.center) * kx;
    const pz = (dz - z.center) * kz;
    mesh.box(o.x + px * c - pz * s, o.y + px * s + pz * c, w * kx, d * kz, lift + y0 * ky, lift + y1 * ky, color, angle);
  }
}

/** Рамка на полу вокруг выделенного предмета. */
export function addSelectionFrame(mesh, o, color) {
  const angle = (o.rotation * Math.PI) / 180;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const a = o.w / 2 + 0.06;
  const b = o.d / 2 + 0.06;
  const line = 0.035;
  for (const [dx, dz, w, d] of [[0, -b, 2 * a + line, line], [0, b, 2 * a + line, line], [-a, 0, line, 2 * b], [a, 0, line, 2 * b]]) {
    mesh.box(o.x + dx * c - dz * s, o.y + dx * s + dz * c, w, d, 0.005, 0.03, color, angle);
  }
}
