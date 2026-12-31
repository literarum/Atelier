/** Двери: коробка с притвором, полотно, наличники, порог и фурнитура. Начало координат — середина проёма на полу, x — вдоль стены, z — поперёк неё. */
import { doorShape, styleOf } from "../../../services/openings.js";
import { Kit } from "../kit.js";
import { facade } from "./cabinet.js";
import { ring } from "./frames.js";
import { buildLever, hingePlates, hinges } from "./hardware.js";

const STOP = 0.012;
const THRESHOLD = { none: 0, flat: 0.004, wood: 0.02, high: 0.06, drop: 0 };

/** Обвязка с филёнками; cuts — на какой доле высоты стоят средники. */
function panels(k, w, h, t, cuts) {
  const rail = 0.11;
  for (const s of [-1, 1]) k.box("main", [s * (w / 2 - rail / 2), 0, 0], [rail, h, t], 0.003, { grain: "y" });
  const bars = [[0, rail * 1.5], ...cuts.map((share) => [h * share, rail]), [h - rail, rail]];
  for (const [y, high] of bars) k.box("main", [0, y, 0], [w - 2 * rail, high, t], 0.003, { grain: "x" });
  for (let i = 1; i < bars.length; i++) {
    const [y0, y1] = [bars[i - 1][0] + bars[i - 1][1], bars[i][0]];
    k.box("main", [0, y0 - 0.005, 0], [w - 2 * rail + 0.01, y1 - y0 + 0.01, t * 0.42], 0.001, { grain: "y" });
    k.box("main", [0, y0 + 0.035, 0], [w - 2 * rail - 0.07, y1 - y0 - 0.07, t * 0.86], 0.011, { grain: "y", steps: 4 });
  }
}
/** Рама с матовым стеклом от высоты y. */
function glazed(k, w, h, y, t, rail) {
  ring(k, "main", w, h, y, rail, t, 0, 0.003);
  k.box("frosted", [0, y + rail - 0.004, 0], [w - 2 * rail + 0.008, h - 2 * rail + 0.008, 0.008], 0.0008);
}
const DESIGNS = {
  flat: (k, w, h, t) => k.box("main", [0, 0, 0], [w, h, t], 0.002, { grain: "y" }),
  panel: (k, w, h, t) => panels(k, w, h, t, [0.42]),
  panel3: (k, w, h, t) => panels(k, w, h, t, [0.36, 0.5]),
  arched(k, w, h, t) {
    panels(k, w, h, t, [0.42]);
    const [half, y] = [w / 2 - 0.11, h - 0.3];
    for (const z of [-1, 1]) k.pipe("main", Array.from({ length: 13 }, (_, i) => [half * Math.cos((i * Math.PI) / 12), y + 0.17 * Math.sin((i * Math.PI) / 12), z * t * 0.36]), 0.009, 0.004);
  },
  mould(k, w, h, t) {
    k.box("main", [0, 0, 0], [w, h, t], 0.002, { grain: "y" });
    for (const s of [-1, 1]) for (const [y, high] of [[0.14, h * 0.3], [0.2 + h * 0.3, h * 0.7 - 0.34]]) ring(k, "main", w - 0.24, high, y, 0.022, 0.012, s * (t / 2 + 0.004), 0.004);
  },
  glasstop(k, w, h, t) {
    panels(k, w, h * 0.5, t, []);
    glazed(k, w, h * 0.5, h * 0.5, t, 0.1);
  },
  glassline(k, w, h, t) {
    const [from, wide] = [w * 0.62, 0.12];
    k.box("main", [-(w - from) / 2, 0, 0], [from, h, t], 0.002, { grain: "y" });
    k.box("main", [(from + wide) / 2, 0, 0], [w - from - wide, h, t], 0.002, { grain: "y" });
    k.at([-w / 2 + from + wide / 2, 0, 0], () => {
      for (const y of [0, h - 0.12]) k.box("main", [0, y, 0], [wide + 0.004, 0.12, t], 0.001);
      k.box("frosted", [0, 0.118, 0], [wide + 0.004, h - 0.236, 0.008], 0.0008);
    });
  },
  allglass(k, w, h) {
    k.box("frosted", [0, 0, 0], [w, h, 0.01], 0.002);
    for (const y of [0, h - 0.05]) k.box("handle", [0, y, 0], [w, 0.05, 0.022], 0.002);
  },
  mirror(k, w, h, t) {
    k.box("main", [0, 0, 0], [w, h, t], 0.002, { grain: "y" });
    k.box("mirror", [0, 0.12, -t / 2], [w - 0.24, h - 0.24, 0.006], 0.002);
  },
  louver(k, w, h, t) {
    const rail = 0.08;
    ring(k, "main", w, h, 0, rail, t, 0, 0.003);
    k.box("main", [0, h * 0.45, 0], [w - 2 * rail, rail, t], 0.003, { grain: "x" });
    for (const [from, to] of [[rail, h * 0.45], [h * 0.45 + rail, h - rail]]) {
      const n = Math.round((to - from) / 0.034);
      for (let i = 0; i < n; i++) k.at([0, from + ((i + 0.5) * (to - from)) / n, 0], () => k.box("main", [0, -0.003, 0], [w - 2 * rail + 0.006, 0.006, 0.038], 0.002, { grain: "x" }), { rx: 40 });
    }
  },
  glass(k, w, h, t) {
    glazed(k, w, h, 0, t, 0.1);
    k.box("main", [0, 0.09, 0], [w - 0.196, 0.11, t], 0.003, { grain: "x" });
  },
  loft(k, w, h) {
    ring(k, "handle", w, h, 0, 0.034, 0.034, 0, 0.002);
    k.box("glass", [0, 0.03, 0], [w - 0.06, h - 0.06, 0.006], 0.0006);
    for (const y of [0.25, 0.5, 0.75]) k.box("handle", [0, h * y, 0], [w - 0.06, 0.018, 0.026], 0.002);
    k.box("handle", [0, 0.03, 0], [0.018, h - 0.06, 0.026], 0.002);
  },
  lines(k, w, h, t) {
    const n = 6;
    for (let i = 0; i < n; i++) k.box("main", [0, (h * i) / n, 0], [w, h / n - 0.003, t], 0.0025, { grain: "x" });
    k.box("main", [0, 0, 0], [w - 0.006, h, t * 0.86], 0.001);
  },
  entry(k, w, h, t) {
    k.box("main", [0, 0, 0], [w, h, t], 0.004, { grain: "y" });
    for (const [x, y, a, b] of [[0, 0.12, 0.74, 0.3], [0, 0.48, 0.74, 0.3]])
      k.box("main", [x, h * y, 0], [w * a, h * b, t + 0.012], 0.006, { steps: 3, grain: "y" });
    k.cyl("handle", [0, 1.52, t / 2], 0.014, 0.008, { turn: [90, 0, 0] });
  },
  vlines(k, w, h, t) {
    const n = Math.max(4, Math.round(w / 0.1));
    for (let i = 0; i < n; i++) k.box("main", [-w / 2 + ((i + 0.5) * w) / n, 0, 0], [w / n - 0.003, h, t], 0.0025, { grain: "y" });
    k.box("main", [0, 0, 0], [w - 0.006, h, t * 0.86], 0.001);
  },
  barn(k, w, h, t) {
    const n = Math.max(4, Math.round(w / 0.14));
    for (let i = 0; i < n; i++) k.box("main", [-w / 2 + ((i + 0.5) * w) / n, 0, 0], [w / n - 0.0015, h, t * 0.6], 0.002, { grain: "y" });
    const slope = Math.atan2(h * 0.5 - 0.12, w);
    for (const s of [-1, 1]) {
      for (const y of [0, h / 2 - 0.06, h - 0.12]) k.box("main", [0, y, s * t * 0.4], [w, 0.12, t * 0.2], 0.002, { grain: "x" });
      for (const y of [h * 0.25 + 0.03, h * 0.75 - 0.03]) k.at([0, y, s * t * 0.395], () => k.box("main", [0, -0.05, 0], [w / Math.cos(slope) - 0.12, 0.1, t * 0.19], 0.002, { grain: "x" }), {
        rz: (slope * 180) / Math.PI });
    }
  },
  slat: (k, w, h, t) => k.at([0, h / 2, 0], () => facade(k, w, h, t, "slat", { slot: "main" })),
};

/** Наличник: планка длиной len вверх от нуля, x — поперёк, z — от стены в комнату. */
const PROFILES = {
  flat: (k, len, w, t) => k.box("casing", [0, 0, t / 2], [w, len, t], 0.0015, { grain: "y" }),
  round: (k, len, w, t) => k.box("casing", [0, 0, t / 2], [w, len, t], t * 0.48, { steps: 5, grain: "y" }),
  step(k, len, w, t) {
    k.box("casing", [0, 0, t * 0.3], [w, len, t * 0.6], 0.0015, { grain: "y" });
    k.box("casing", [0, 0, t / 2], [w * 0.62, len, t], 0.002, { grain: "y" });
  },
  classic(k, len, w, t) {
    k.box("casing", [0, 0, t * 0.32], [w, len, t * 0.64], 0.002, { grain: "y" });
    for (const s of [-1, 1]) k.box("casing", [s * w * 0.36, 0, t * 0.5], [w * 0.18, len, t], w * 0.07, { steps: 4, grain: "y" });
    k.box("casing", [0, 0, t * 0.45], [w * 0.2, len, t * 0.86], w * 0.05, { steps: 4, grain: "y" });
  },
};
/** Наличники вокруг проёма шириной 2a и высотой top на одной стороне стены. */
export function casingAround(k, { form, a, top, w, t, z, turn, foot = 0 }) {
  const face = PROFILES[form === "portal" ? "step" : form] ?? PROFILES.flat;
  const corner = form === "classic" ? 0.006 : 0;
  k.at([0, foot, z], () => {
    for (const s of [-1, 1]) k.at([s * (a + w / 2), 0, 0], () => face(k, top - foot + (corner || form === "portal" ? 0 : w), w, t));
    if (form === "portal") {
      const full = 2 * (a + w);
      k.box("casing", [0, top - foot, t * 0.7], [full, w * 1.5, t * 1.4], 0.002, { grain: "x" });
      for (const [y, h, out] of [[1.5, 0.014, 2.2], [1.7, 0.02, 3.4], [2, 0.012, 4.4]]) k.box("casing", [0, top - foot + w * y, (t * out) / 2], [full + t * out, h, t * out], 0.004, { steps: 3, grain: "x" });
      return;
    }
    k.at([-a, top - foot + w / 2, 0], () => face(k, 2 * a, w, t), { rz: -90 });
    if (!corner) return;
    for (const s of [-1, 1]) {
      k.box("casing", [s * (a + w / 2), top - foot, t * 0.75], [w + corner, w + corner, t * 1.5], 0.002);
      k.cyl("casing", [s * (a + w / 2), top - foot + w / 2, t * 1.4], w * 0.32, t * 0.5, { turn: [90, 0, 0], bevel: 0.003 });
      k.box("casing", [s * (a + w / 2), 0, t * 0.75], [w + corner, 0.16, t * 1.5], 0.002);
    }
  }, { ry: turn });
}

/** Коробка: стойки до самой стены, притолока, упор и уплотнитель. */
function frame(k, o, thickness, { c, fit, flip, back, top }) {
  const w = o.width;
  const deep = fit.depth === "std" ? Math.min(thickness, 0.07) : thickness;
  const z = flip * (thickness - deep) * 0.5;
  const post = w / 2 - c;
  for (const s of [-1, 1]) k.box("frame", [s * (c + post / 2), 0, z], [post, o.height, deep], 0.0012, { grain: "y" });
  k.box("frame", [0, top, z], [2 * c, o.height - top, deep], 0.0012, { grain: "x" });
  if (thickness - deep > 0.01) {
    const [rest, rz, cover] = [thickness - deep, -flip * (deep / 2), Math.max(0.004, post - 0.02)];
    for (const s of [-1, 1]) k.box("reveal", [s * (w / 2 - cover / 2), 0, rz], [cover, o.height, rest], 0.001);
    k.box("reveal", [0, o.height - cover, rz], [w - 2 * cover, cover, rest], 0.001);
  }
  if (back === undefined) return;
  // Упор закрывает зазор между полотном и коробкой: на просвет щели нет.
  const from = z - (flip * deep) / 2;
  const depth = Math.max(0.012, Math.abs(back - from) - 0.003);
  const sz = from + (flip * depth) / 2;
  for (const s of [-1, 1]) k.box("frame", [s * (c - STOP / 2), 0, sz], [STOP, top, depth], 0.001, { grain: "y" });
  k.box("frame", [0, top - STOP, sz], [2 * (c - STOP), STOP, depth], 0.001, { grain: "x" });
  if (fit.seal === "none") return;
  const [slot, at] = [fit.seal === "dark" ? "dark" : "frame", from + flip * (depth + 0.0014)];
  for (const s of [-1, 1]) k.box(slot, [s * (c - STOP * 0.55), 0, at], [STOP * 0.7, top, 0.0028], 0.0008);
  k.box(slot, [0, top - STOP * 0.9, at], [2 * c - 2 * STOP, STOP * 0.7, 0.0028], 0.0008);
}
function threshold(k, { c, fit }, thickness, wide) {
  const high = THRESHOLD[fit.threshold];
  if (!high) return;
  const slot = fit.threshold === "flat" ? "metal" : "threshold";
  k.box(slot, [0, 0, 0], [2 * c, high, fit.threshold === "flat" ? 0.04 : thickness + (wide ? 0.02 : 0)], fit.threshold === "flat" ? 0.0015 : 0.003, { steps: 1, grain: "x" });
}

/** Распашное полотно вместе с петлями и ручкой. */
function swingLeaf(k, { fit, flip, face, t, base, height, gap, casingT, design }, { side, edge, lw, active = true, latch = true, cover = false }) {
  const lip = fit.edge === "rebate" ? STOP : 0;
  const pz = Math.max(face * flip + 0.005, fit.angle > 95 ? face * flip + casingT + 0.004 : 0);
  const px = edge + lip + gap / 2;
  const [x, z] = [-side * (lw / 2 + gap / 2 + lip), -flip * (pz - face * flip + t / 2)];
  if (!lip) hingePlates(k, fit, { x: side * (edge + gap), z: flip * pz, side, flip, base, height });
  k.moves({ kind: "turn", axis: "y", angle: side * flip * fit.angle, door: true, group: "leaf" }, [side * px, base, flip * pz], () =>
    k.at([x, 0, z], () => {
      design(k, lw, height, t);
      if (lip) {
        const lz = flip * (t / 2 - 0.0075);
        for (const s of cover ? [side] : [-1, 1]) k.box("main", [s * (lw / 2 + lip / 2 - 0.0005), 0, lz], [lip, height + lip, 0.015], 0.003, { steps: 3, grain: "y" });
        k.box("main", [0, height - 0.0005, lz], [lw, lip, 0.015], 0.003, { steps: 3, grain: "x" });
      }
      if (cover) k.box("main", [-side * (lw / 2 + 0.004), 0, flip * (t / 2 + 0.003)], [0.034, height, 0.006], 0.002, { grain: "y" });
      if (fit.threshold === "drop") k.box("dark", [0, -fit.under + 0.0008, 0], [lw - 0.01, fit.under, 0.012], 0.0004);
      if (active) buildLever(k, fit, { x: -side * (lw / 2 - 0.055), side, t, y: fit.leverH - base, height, flip }, latch);
      if (fit.eye) for (const s of [-1, 1]) k.cyl("handle", [0, 1.5 - base, s * (t / 2) - (s < 0 ? 0.004 : 0)], 0.013, 0.004, { turn: [90, 0, 0], bevel: 0.001 });
      hinges(k, fit, { x: side * (lw / 2 + lip + gap / 2), z: flip * (t / 2 + pz - face * flip), side, flip, height, t });
      if (fit.stopper === "closer") {
        k.box("handle", [side * (lw / 2 - 0.2), height - 0.075, flip * (t / 2 + 0.022)], [0.24, 0.055, 0.042], 0.006, { steps: 3 });
        k.box("handle", [side * (lw / 2 - 0.29), height - 0.02, flip * (t / 2 + 0.022)], [0.3, 0.008, 0.02], 0.002);
      }
    }),
  );
}

const SWING = new Set(["swing", "double", "entry"]);

/** @param thickness толщина стены, м */
export function buildDoor(o, thickness) {
  const k = new Kit();
  const style = styleOf(o);
  if (style === "empty") return k.finish();
  const shape = doorShape(o);
  if (style === "round") spandrel(k, shape.c, shape.top, thickness);
  else {
    doorway(k, o, shape, thickness, style);
    if (style !== "arch") leaves(k, o, shape, thickness, style);
  }
  return k.finish();
}
/** Коробка, наличники и порог. */
function doorway(k, o, shape, thickness, style) {
  const { c, fit, flip, top, edge, sides } = shape;
  frame(k, o, thickness, { c, fit, flip, top, back: SWING.has(style) ? faceOf(shape, thickness, style) - flip * fit.leafT : undefined });
  for (const z of sides) casingAround(k, { form: fit.casing, a: edge, top: top + (edge - c), w: fit.casingW, t: fit.casingT, z: (z * thickness) / 2, turn: z > 0 ? 0 : 180 });
  threshold(k, shape, thickness, style === "entry");
}
const faceOf = ({ fit, flip }, thickness, style) => flip * (thickness / 2 + (fit.edge === "rebate" && SWING.has(style) ? 0.012 : -0.0005));

/** Полотна с фурнитурой и фрамуга над ними. */
function leaves(k, o, shape, thickness, style) {
  const { c, fit, flip, top } = shape;
  const { gap } = fit;
  const doorTop = fit.transom > 0.08 ? top - fit.transom - 0.03 : top;
  if (doorTop < top) transom(k, c, doorTop, top, thickness);
  const design = DESIGNS[o.design] ?? (style === "entry" ? DESIGNS.entry : DESIGNS.flat);
  const high = THRESHOLD[fit.threshold];
  const base = high > 0.01 ? high + gap : Math.max(fit.under, high + 0.002);
  const context = { fit, flip, face: faceOf(shape, thickness, style), t: fit.leafT, base, height: doorTop - gap - base, gap, casingT: fit.casingT, design, c, thickness, top: doorTop, style,
    side: o.hinge === "end" ? 1 : -1 };
  (LEAVES[style] ?? slidingLeaf)(k, context);
  if (fit.stopper === "floor" && SWING.has(style)) {
    const [reach, turn] = [2 * c - 0.12, ((fit.angle + 3) * Math.PI) / 180];
    k.lathe("handle", [context.side * (c - reach * Math.cos(turn)), 0, flip * (thickness / 2 + reach * Math.sin(turn))], [[0.021, 0], [0.021, 0.006], [0.012, 0.014], [0.012, 0.03], [0.009, 0.036], [0, 0.037]]);
  }
}
function transom(k, c, low, top, thickness) {
  k.box("frame", [0, low, 0], [2 * c, 0.03, thickness], 0.0012, { grain: "x" });
  k.box("glass", [0, low + 0.03, 0], [2 * c, top - low - 0.03, 0.01], 0.0006);
  for (const s of [-1, 1]) ring(k, "frame", 2 * c, top - low - 0.03, low + 0.03, 0.014, 0.012, s * 0.012, 0.002);
}
const oneLeaf = (k, context) => swingLeaf(k, context, { side: context.side, edge: context.c - context.gap, lw: 2 * (context.c - context.gap) });
const LEAVES = {
  swing: oneLeaf,
  entry: oneLeaf,
  double(k, context) {
    const { c, gap, fit, side } = context;
    const whole = 2 * c - 3 * gap;
    const left = (whole * fit.split) / 100;
    for (const s of [-1, 1]) {
      const lw = s < 0 ? left : whole - left;
      swingLeaf(k, context, { side: s, edge: c - gap, lw, active: Math.abs(fit.split - 50) < 3 || lw > whole / 2, latch: s === side, cover: s === side });
    }
  },
  folding: (k, context) => foldingLeaf(k, context, Math.max(4, Math.round((2 * context.c) / 0.13)), 0),
  bifold: (k, context) => foldingLeaf(k, context, 2, context.flip * (context.thickness / 2 - context.t / 2)),
};
/** Гармошка из узких планок либо складная дверь из двух половин. */
function foldingLeaf(k, { side, c, gap, flip, base, height, t, fit, design, top }, n, z) {
  const slim = n > 2;
  const depth = slim ? 0.01 : t;
  const size = (2 * (c - gap)) / n;
  for (let index = 0; index < n; index++)
    k.moves({ kind: "fold", index, size, dir: -side, out: flip, angle: 84, from: slim ? 10 : 0, thick: depth, door: true, group: "leaf" }, [side * (c - gap), base, z], () => {
      k.at([(-side * size) / 2, 0, 0], () => (slim ? k.box("main", [0, 0, 0], [size - 0.001, height - 0.02, depth], 0.002, { grain: "y" }) : design(k, size - 0.002, height - 0.02, t)));
      if (index === n - 1) k.box("handle", [-side * (size - 0.03), fit.leverH - base - 0.07, flip * (depth / 2 + 0.006)], [0.014, 0.14, 0.012], 0.004, { steps: 3 });
      for (const y of slim ? [] : [0.25, height / 2, height - 0.3]) k.cyl("handle", [0, y - 0.03, (index ? -1 : 1) * flip * (t / 2)], 0.005, 0.06, { sides: 14 });
    });
  k.box("handle", [0, top - 0.022, z], [2 * c, 0.022, 0.03], 0.002);
}
function slidingLeaf(k, { style, side, c, flip, base, height, t, thickness, top, fit, design }) {
  const pocket = style === "pocket";
  const lw = 2 * c + (pocket ? 0.02 : 0.08);
  const z = pocket ? 0 : flip * (thickness / 2 + fit.casingT + 0.014 + t / 2);
  const high = pocket ? height : height + 0.05;
  k.moves({ kind: "slide", shift: [side * (lw - (pocket ? 0.07 : 0.04)), 0, 0], door: true }, [side * (pocket ? 0.01 : 0), base, z], () => {
    design(k, lw, high, t);
    if (fit.lever !== "none") {
      const long = fit.lever === "long" ? 1.2 : 0.2;
      for (const s of [-1, 1]) {
        const x = -side * (lw / 2 - 0.07);
        if (pocket || s === -flip || fit.lever === "flush") {
          k.box("handle", [x, fit.leverH - base - 0.08, s * (t / 2)], [0.05, 0.16, 0.004], 0.0015);
          k.box("dark", [x, fit.leverH - base - 0.065, s * (t / 2 + 0.0012)], [0.03, 0.13, 0.003], 0.001);
        } else {
          k.box("handle", [x, fit.leverH - base - long / 2, s * (t / 2 + 0.034)], [0.022, long, 0.014], 0.005, { steps: 3 });
          for (const y of [0.12, 0.88]) k.cyl("handle", [x, fit.leverH - base - long / 2 + long * y, s * (t / 2 + 0.015) - 0.015], 0.006, 0.03, { turn: [90, 0, 0] });
        }
      }
    }
    if (!pocket) for (const s of [-1, 1]) {
      k.box("handle", [s * (lw / 2 - 0.12), high, 0], [0.09, 0.03, 0.012], 0.002);
      k.cyl("handle", [s * (lw / 2 - 0.12), high + 0.036, -0.008], 0.019, 0.016, { turn: [90, 0, 0] });
    }
  });
  if (pocket) return k.box("dark", [0, top - 0.004, 0], [2 * c, 0.004, t + 0.012], 0.001);
  k.box("handle", [(side * lw) / 2, base + high + 0.016, z], [lw * 2 + 0.04, 0.045, 0.034], 0.004);
  return k.box("handle", [side * (c + 0.02), 0, z], [0.03, 0.012, t + 0.016], 0.003);
}
/** Полукруглый верх арки: проём остаётся прямоугольным, углы заполнены. */
function spandrel(k, c, top, thickness) {
  const r = Math.min(c, top * 0.6);
  const arc = (a, z) => [c * Math.cos(a), top - r + r * Math.sin(a), z];
  for (const z of [-1, 1]) k.sheet("reveal", [0, 0, 0], (u, v) => {
    const [x, y] = arc(z * (v - 0.5) * Math.PI + Math.PI / 2, 0);
    return [x, y + (top - y) * u, z * (thickness / 2 + 0.0004)];
  }, 1, 48, [r, 2 * c]);
  k.sheet("reveal", [0, 0, 0], (u, v) => arc(Math.PI * v, (0.5 - u) * thickness), 1, 48, [thickness, Math.PI * r]);
}
