/** Продолжение моделей мебели: [смещение x, смещение z, ширина, глубина, низ, верх, цвет]. */
import { KITCHEN_MODULES } from "../../data/catalog.js";

const SIDES = [-1, 1];
const pairs = SIDES.flatMap((x) => SIDES.map((z) => [x, z]));
const METAL = "#8b9b9d";
const range = (n) => Array.from({ length: n }, (_, i) => i);
const legs = ({ w, d }, inset, size, top, color) => pairs.map(([x, z]) => [x * (w / 2 - inset), z * (d / 2 - inset), size, size, 0, top, color]);
/** Круг из трёх повёрнутых слоёв параллелепипедов выглядит восьмиугольником. */
const round = (r, y0, y1, color, x = 0, z = 0) => [[x, z, 2 * r, r * 0.83, y0, y1, color], [x, z, r * 0.83, 2 * r, y0, y1, color], [x, z, r * 1.5, r * 1.5, y0, y1 - 0.001, color]];

export const MORE_MODELS = {
  box: ({ w, d, h, base }) => [[0, 0, w, d, 0, h, base]],
  cabinet({ w, d, h, base, dark }) {
    const columns = Math.max(1, Math.round(w / 0.5));
    const rows = h > 0.6 ? 3 : 1;
    const foot = Math.min(0.08, h * 0.15);
    return [
      [0, 0, w, d, foot, h, base],
      [0, -d * 0.02, w * 0.94, d * 0.9, 0, foot, dark],
      ...range(columns - 1).map((i) => [-w / 2 + (w * (i + 1)) / columns, d / 2 + 0.003, 0.01, 0.006, foot + 0.02, h - 0.03, dark]),
      ...range(rows - 1).map((i) => [0, d / 2 + 0.003, w - 0.02, 0.006, foot + ((h - foot) * (i + 1)) / rows - 0.005, foot + ((h - foot) * (i + 1)) / rows + 0.005, dark]),
    ];
  },
  cornersofa({ w, d, h, base, dark, light }) {
    const seat = Math.min(0.9, w * 0.4, d * 0.6);
    const chaise = d - seat;
    return [
      [0, -d / 2 + seat / 2, w, seat, 0.1, 0.42, base],
      [-w / 2 + seat / 2, -d / 2 + seat + chaise / 2, seat, chaise, 0.1, 0.42, base],
      [0, -d / 2 + 0.1, w, 0.2, 0.25, h, dark],
      [-w / 2 + 0.1, 0, 0.2, d, 0.25, h, dark],
      [w / 2 - 0.08, -d / 2 + seat / 2, 0.16, seat, 0.15, 0.62, dark],
      [0.1, -d / 2 + seat / 2 + 0.1, w - 0.4, seat - 0.24, 0.42, 0.5, light],
      [-w / 2 + seat / 2 + 0.1, d / 2 - chaise / 2 - 0.02, seat - 0.24, chaise - 0.04, 0.42, 0.5, light],
    ];
  },
  armchair: ({ w, d, h, base, dark, light }) => [
    [0, 0, w, d, 0.12, 0.38, base],
    [0, -d * 0.4, w, d * 0.2, 0.2, h, dark],
    ...SIDES.map((s) => [s * (w / 2 - 0.08), 0, 0.16, d, 0.15, 0.6, dark]),
    [0, d * 0.08, w - 0.34, d * 0.72, 0.38, 0.47, light],
  ],
  pouf: ({ w, h, base, light }) => [...round(w / 2, 0.03, h - 0.05, base), ...round(w * 0.47, h - 0.05, h, light)],
  tv: ({ w, d, h, base }) => [[0, 0, w, d * 0.6, 0, h, base], [0, d * 0.4, w - 0.03, d * 0.2, 0.015, h - 0.015, "#141a1d"]],
  roundtable: ({ w, h, base, dark }) => [...round(w / 2, h - 0.04, h, base), [0, 0, 0.1, 0.1, 0.03, h - 0.04, dark], ...round(w * 0.26, 0, 0.03, dark)],
  barstool: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0.66, 0.72, base], [0, -d * 0.44, w, 0.04, 0.72, h, base], ...legs({ w, d }, 0.04, 0.035, 0.66, dark), [0, d * 0.42, w * 0.9, 0.025, 0.22, 0.25, dark],
  ],
  washer: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0.02, h, base],
    [0, d / 2 + 0.004, w * 0.98, 0.008, h - 0.13, h - 0.02, dark],
    ...round(w * 0.27, 0, 0.001, dark).map(([x, , rw, rh, , , color]) => [x, d / 2 + 0.006, rw, 0.012, h * 0.42 - rh / 2, h * 0.42 + rh / 2, color]),
    [0, d / 2 + 0.01, w * 0.34, 0.012, h * 0.42 - w * 0.17, h * 0.42 + w * 0.17, "#6f8790"],
  ],
  hood: ({ w, d, h, base, dark }) => [[0, 0, w, d, 0, h * 0.2, base], [0, -d * 0.05, w * 0.7, d * 0.7, h * 0.2, h * 0.35, base], [0, -d * 0.25, w * 0.38, d * 0.45, h * 0.35, h, dark]],
  crib: ({ w, d, h, base, light }) => [
    [0, 0, w, d, 0.28, 0.34, base], [0, 0, w * 0.94, d * 0.9, 0.34, 0.45, "#f4eeea"],
    ...SIDES.map((s) => [s * (w / 2 - 0.02), 0, 0.04, d, 0, h, base]),
    ...SIDES.flatMap((s) => [[0, s * (d / 2 - 0.015), w, 0.03, h - 0.12, h - 0.08, light], ...range(9).map((i) => [(-w * 0.4) + i * w * 0.1, s * (d / 2 - 0.015), 0.018, 0.018, 0.3, h - 0.1, light])]),
  ],
  mirror: ({ w, d, h, base }) => [[0, -d * 0.2, w, d * 0.6, 0, h, "#7d6b58"], [0, d * 0.25, w - 0.05, d * 0.5, 0.025, h - 0.025, base]],
  hanger: ({ w, d, h, base, dark }) => [
    ...SIDES.map((s) => [s * (w / 2 - 0.02), 0, 0.035, 0.035, 0, h, dark]), ...SIDES.map((s) => [s * (w / 2 - 0.02), 0, 0.04, d, 0, 0.035, dark]),
    [0, 0, w, 0.03, h - 0.05, h, dark], [0, 0, w, d * 0.8, 0.16, 0.18, base],
    ...["#7c8d92", "#c5aaa0", "#59636a", "#b5a27f"].map((color, i) => [-w * 0.3 + i * w * 0.17, 0, 0.06, d * 0.8, h * 0.45, h - 0.1, color]),
  ],
  shower: ({ w, d, h, base }) => [
    [0, 0, w, d, 0, 0.12, "#f4f7f5"], ...pairs.filter(([x, z]) => !(x > 0 && z > 0)).map(([x, z]) => [x * (w / 2 - 0.015), z * (d / 2 - 0.015), 0.03, 0.03, 0.12, h, METAL]),
    [0, -d / 2 + 0.01, w, 0.015, 0.12, h, base], [-w / 2 + 0.01, 0, 0.015, d, 0.12, h, base],
    [0, d / 2 - 0.015, w, 0.03, h - 0.03, h, METAL], [w / 2 - 0.015, 0, 0.03, d, h - 0.03, h, METAL],
    [-w * 0.3, -d / 2 + 0.05, 0.03, 0.03, 0.9, h - 0.1, METAL], [-w * 0.3, -d / 2 + 0.17, 0.2, 0.2, h - 0.12, h - 0.1, METAL],
  ],
  bidet: ({ w, d, h, base }) => [
    [0, d * 0.02, w * 0.6, d * 0.8, 0, h * 0.75, base], [0, 0, w, d, h * 0.75, h - 0.01, base], [0, d * 0.05, w * 0.66, d * 0.6, h - 0.01, h, "#a9c0c2"], [0, -d * 0.4, 0.03, 0.03, h, h + 0.1, METAL],
  ],
  cornerbath: ({ w, d, h, base }) => [
    [0, 0, w, d, 0, h - 0.08, base], [0, 0, w * 0.8, d * 0.8, h - 0.08, h - 0.07, "#a9c3c4"],
    ...SIDES.map((s) => [0, s * d * 0.45, w, d * 0.1, h - 0.08, h, "#f4f7f5"]), ...SIDES.map((s) => [s * w * 0.45, 0, w * 0.1, d * 0.8, h - 0.08, h, "#f4f7f5"]),
  ],
  boiler: ({ w, h, base, dark }) => [...round(w / 2, 0.04, h - 0.03, base), ...round(w * 0.35, 0, h, base), [0, w * 0.46, 0.08, 0.04, h * 0.12, h * 0.18, dark]],
  pendant: ({ w, h, base, dark }) => [[0, 0, 0.015, 0.015, h * 0.6, h, dark], ...round(w * 0.3, h * 0.45, h * 0.62, base), ...round(w / 2, h * 0.05, h * 0.45, "#f3dca9")],
  sconce: ({ w, d, h, dark }) => [[0, -d * 0.4, w * 0.6, d * 0.2, h * 0.2, h * 0.8, dark], [0, d * 0.1, w, d * 0.8, 0, h, "#f3dca9"]],
  radiator({ w, d, h, base, dark }) {
    const sections = Math.max(3, Math.round(w / 0.08));
    return [...range(sections).map((i) => [-w / 2 + (w * (i + 0.5)) / sections, 0, (w / sections) * 0.78, d, 0, h, base]), [0, 0, w, d * 0.4, h * 0.08, h * 0.16, dark], [0, 0, w, d * 0.4, h * 0.84, h * 0.92, dark]];
  },
  aircon: ({ w, d, h, base, dark }) => [[0, 0, w, d, 0, h, base], [0, d * 0.42, w * 0.86, d * 0.2, h * 0.04, h * 0.14, dark]],
  piano: ({ w, d, h, base, dark, light }) => [
    [0, -d * 0.2, w, d * 0.6, 0.05, h, base], [0, d * 0.25, w, d * 0.5, 0.58, 0.72, dark], [0, d * 0.28, w * 0.88, d * 0.3, 0.72, 0.735, "#f3f1ea"],
    ...range(12).map((i) => [-w * 0.4 + i * w * 0.073, d * 0.2, w * 0.022, d * 0.17, 0.735, 0.75, "#22292c"]), ...SIDES.map((s) => [s * (w / 2 - 0.04), d * 0.3, 0.07, d * 0.4, 0, 0.6, light]),
  ],
  grandpiano: ({ w, d, h, base, dark }) => [
    [0, d * 0.16, w, d * 0.45, h * 0.6, h * 0.9, base], [-w * 0.24, -d * 0.28, w * 0.52, d * 0.44, h * 0.6, h * 0.9, base], [0, d / 2 - 0.09, w * 0.92, 0.15, h * 0.6, h * 0.66, "#f3f1ea"],
    ...[[-0.4, 0.2], [0.4, 0.2], [-0.24, -0.34]].map(([x, z]) => [w * x, d * z, 0.08, 0.08, 0, h * 0.6, dark]),
  ],
  treadmill: ({ w, d, h, base, dark }) => [
    [0, 0, w, d, 0.02, 0.16, base], [w * 0.05, 0, w * 0.86, d * 0.66, 0.16, 0.175, "#22292c"],
    ...SIDES.map((s) => [-w * 0.42, s * (d / 2 - 0.05), 0.05, 0.05, 0.1, h - 0.08, dark]), [-w * 0.42, 0, 0.14, d, h - 0.14, h, dark],
    ...SIDES.map((s) => [-w * 0.3, s * (d / 2 - 0.05), 0.3, 0.04, h - 0.38, h - 0.34, dark]),
  ],
};

const UPPER = { depth: 0.35, low: 1.42, high: 2.14 };
const TALL = 2.14;
/** Ряд кухни: низ с общей столешницей, пеналы на всю высоту, верхние шкафы. Размеры — настоящие, без растяжения. */
export function kitchenParts(o, { base, dark, light }) {
  const { w, d, h } = o;
  const front = d / 2 - 0.01;
  const parts = [];
  let left = -w / 2;
  for (const { kind, w: size } of o.modules) {
    const x = left + size / 2;
    left += size;
    if (KITCHEN_MODULES[kind].tall) {
      const color = kind === "fridge" ? "#bcc7c5" : base;
      parts.push([x, -0.01, size - 0.004, d - 0.02, 0.05, TALL, color], [x, front, size - 0.02, 0.012, TALL * 0.36, TALL * 0.37, dark], [x - size * 0.38, front + 0.004, 0.02, 0.012, TALL * 0.42, TALL * 0.6, METAL]);
      continue;
    }
    const appliance = { washer: "#e4e8e7", dishwasher: "#d5dbda", hob: "#59636a" }[kind];
    parts.push([x, -0.01, size - 0.004, d - 0.04, 0.1, h - 0.04, appliance ?? base], [x, 0, size, d, h - 0.04, h, "#dde0d8"], [x, -0.04, size, d - 0.12, 0, 0.1, dark]);
    if (kind === "drawers") for (const k of [0.38, 0.68]) parts.push([x, front - 0.008, size - 0.03, 0.012, h * k, h * k + 0.012, dark]);
    if (kind === "washer") parts.push([x, front - 0.008, size * 0.5, 0.012, h * 0.3, h * 0.66, "#6f8790"]);
    if (kind === "hob") {
      parts.push([x, front - 0.008, size * 0.8, 0.012, h * 0.25, h * 0.7, "#22292c"], [x, 0, size * 0.92, d * 0.82, h, h + 0.006, "#22292c"]);
    }
    if (kind === "sink") parts.push([x, 0.02, size * 0.72, d * 0.56, h, h + 0.004, "#8faaa9"], [x, -d * 0.36, 0.03, 0.03, h, h + 0.28, METAL], [x, -d * 0.22, 0.024, d * 0.3, h + 0.26, h + 0.28, METAL]);
    if (o.upper) {
      const z = -d / 2 + UPPER.depth / 2;
      if (kind === "hob") parts.push([x, z, size, UPPER.depth, 1.6, 1.66, METAL], [x, z, size * 0.5, UPPER.depth * 0.7, 1.66, UPPER.high, METAL]);
      else parts.push([x, z, size - 0.004, UPPER.depth, UPPER.low, UPPER.high, light], [x - size * 0.36, z + UPPER.depth / 2 + 0.004, 0.014, 0.008, UPPER.low + 0.03, UPPER.low + 0.16, METAL]);
    }
  }
  return parts;
}
