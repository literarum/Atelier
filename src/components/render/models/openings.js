/** Окна и двери. Начало координат — середина проёма на полу, x — вдоль стены, z — поперёк неё. */
import { doorLeaf, styleOf } from "../../../services/openings.js";
import { Kit } from "../kit.js";
import { facade } from "./cabinet.js";

const PROFILE = 0.058;
const JAMB = 0.034;
const CASING = 0.07;
/** Полотно показано распахнутым, как на плане. */
export const OPEN_ANGLE = 88;

/** Прямоугольная рама из четырёх брусков; низ — y. */
function ring(k, slot, w, h, y, bar, depth, z, r = 0.004) {
  for (const s of [-1, 1]) k.box(slot, [s * (w / 2 - bar / 2), y, z], [bar, h, depth], r, { grain: "y" });
  k.box(slot, [0, y, z], [w - 2 * bar, bar, depth], r, { grain: "x" });
  k.box(slot, [0, y + h - bar, z], [w - 2 * bar, bar, depth], r, { grain: "x" });
}
function pane(k, w, h, y, z, grid) {
  k.box("glass", [0, y, z], [w, h, 0.022], 0.0006);
  // Дистанционная рамка стеклопакета видна по периметру.
  ring(k, "metal", w, h, y, 0.009, 0.016, z, 0.0005);
  if (!grid) return;
  const [nx, ny] = [Math.max(2, Math.round(w / 0.3)), Math.max(2, Math.round(h / 0.36))];
  for (let i = 1; i < nx; i++) k.box("main", [-w / 2 + (w * i) / nx, y, z], [0.022, h, 0.036], 0.004);
  for (let i = 1; i < ny; i++) k.box("main", [0, y + (h * i) / ny - 0.011, z], [w, 0.022, 0.036], 0.004);
}

/** @param inside +1 или −1 — с какой стороны помещение */
export function buildWindow(o, thickness, inside) {
  const k = new Kit();
  const style = styleOf(o);
  const { width: w, height: h, sill } = o;
  // Рама ближе к улице: внутри остаётся глубокий откос и подоконник.
  const z = -inside * thickness * 0.18;
  const sashes = { casement2: 2, casement3: 3, panoramic: Math.max(1, Math.round(w / 0.9)), french: 2, grid: Math.max(1, Math.round(w / 0.75)) }[style] ?? 1;
  ring(k, "main", w, h, sill, PROFILE, 0.07, z);
  const cell = (w - 2 * PROFILE - (sashes - 1) * 0.05) / sashes;
  for (let i = 0; i < sashes; i++) {
    const x = -w / 2 + PROFILE + cell / 2 + i * (cell + 0.05);
    if (i) k.box("main", [x - cell / 2 - 0.025, sill + PROFILE - 0.004, z], [0.05, h - 2 * PROFILE + 0.008, 0.07], 0.004, { grain: "y" });
    const [ih, y] = [h - 2 * PROFILE, sill + PROFILE];
    const fixed = style === "fixed" || (style === "panoramic" && i % 2 === 1) || (style === "casement3" && i === 1);
    if (fixed) {
      k.at([x, 0, 0], () => pane(k, cell + 0.006, ih + 0.006, y - 0.003, z, style === "grid"));
      continue;
    }
    const side = i < sashes / 2 && sashes > 1 ? -1 : 1;
    const bar = 0.052;
    k.moves({ kind: "turn", axis: "y", angle: side * inside * 70, closed: true }, [x + side * (cell / 2), 0, z + inside * 0.02], () =>
      k.at([-side * (cell / 2), 0, 0], () => {
        ring(k, "main", cell + 0.016, ih + 0.016, y - 0.008, bar + 0.008, 0.066, inside * 0.006);
        pane(k, cell - 2 * bar + 0.012, ih - 2 * bar + 0.012, y + bar - 0.006, 0, style === "grid");
        const hx = -side * (cell / 2 - bar / 2);
        const hy = y + Math.min(ih * 0.5, 1.05);
        k.box("handle", [hx, hy - 0.035, inside * 0.043], [0.028, 0.07, 0.01], 0.003, { steps: 3 });
        k.pipe("handle", [[hx, hy, inside * 0.046], [hx, hy, inside * 0.076], [hx, hy - 0.115, inside * 0.076]], 0.0085, 0.012);
      }),
    );
  }
  if (style === "french")
    for (let i = 0; i <= Math.round(w / 0.11); i++) k.cyl("railing", [-w / 2 + 0.02 + (i * (w - 0.04)) / Math.round(w / 0.11), sill, -inside * (thickness / 2 + 0.05)], 0.007, 1.0, { sides: 14 });
  if (style === "french") k.box("railing", [0, sill + 1, -inside * (thickness / 2 + 0.05)], [w, 0.03, 0.045], 0.005);
  const depth = thickness / 2 + inside * z * 1;
  if (sill > 0.12) {
    const board = thickness / 2 - inside * z - 0.035 + 0.05;
    k.box("sill", [0, sill - 0.022, z + inside * (0.035 + board / 2)], [w + 0.1, 0.026, board], 0.008, { steps: 4, grain: "x" });
  }
  const out = Math.max(0.03, depth - 0.02);
  k.at([0, sill - 0.004, z - inside * (0.035 + out / 2 + 0.015)], () => k.box("drip", [0, -0.004, 0], [w, 0.003, out + 0.05], 0.0008), { rx: inside * 6 });
  return k.finish();
}

function lever(k, side, h) {
  for (const z of [-1, 1]) {
    k.cyl("handle", [0, h, z > 0 ? 0.0205 : -0.0285], 0.026, 0.008, { turn: [90, 0, 0], bevel: 0.002 });
    k.pipe("handle", [[0, h, z * 0.026], [0, h, z * 0.062], [side * 0.115, h, z * 0.062]], 0.0088, 0.014);
  }
  for (const z of [-1, 1]) k.cyl("handle", [0, h - 0.075, z > 0 ? 0.0205 : -0.0265], 0.0175, 0.006, { turn: [90, 0, 0] });
}

const DESIGNS = {
  flat: (k, w, h, t) => k.box("main", [0, 0, 0], [w, h, t], 0.002, { grain: "y" }),
  panel(k, w, h, t) {
    const rail = 0.11;
    const mid = h * 0.42;
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - rail / 2), 0, 0], [rail, h, t], 0.003, { grain: "y" });
    for (const [y, r] of [[0, rail * 1.5], [mid, rail], [h - rail, rail]])
      k.box("main", [0, y, 0], [w - 2 * rail, r, t], 0.003, { grain: "x" });
    for (const [y0, y1] of [[rail * 1.5, mid], [mid + rail, h - rail]]) {
      k.box("main", [0, y0 - 0.005, 0], [w - 2 * rail + 0.01, y1 - y0 + 0.01, t * 0.42], 0.001, { grain: "y" });
      k.box("main", [0, y0 + 0.035, 0], [w - 2 * rail - 0.07, y1 - y0 - 0.07, t * 0.86], 0.011, { grain: "y", steps: 4 });
    }
  },
  glass(k, w, h, t) {
    const rail = 0.1;
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - rail / 2), 0, 0], [rail, h, t], 0.003, { grain: "y" });
    k.box("main", [0, 0, 0], [w - 2 * rail, rail * 2, t], 0.003, { grain: "x" });
    k.box("main", [0, h - rail, 0], [w - 2 * rail, rail, t], 0.003, { grain: "x" });
    k.box("frosted", [0, rail * 2 - 0.004, 0], [w - 2 * rail + 0.008, h - 3 * rail + 0.008, 0.008], 0.0008);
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
  slat: (k, w, h, t) => k.at([0, h / 2, 0], () => facade(k, w, h, t, "slat", { slot: "main" })),
};
export const DOOR_DESIGNS = Object.freeze([
  ["flat", "Гладкая"],
  ["panel", "Филёнчатая"],
  ["glass", "С матовым стеклом"],
  ["loft", "Лофт, стекло в металле"],
  ["lines", "С горизонтальными линиями"],
  ["slat", "Реечная"],
  ["entry", "Входная металлическая"],
]);

export function buildDoor(o, thickness) {
  const k = new Kit();
  const style = styleOf(o);
  const { width: w, height: h } = o;
  const arch = style === "arch" || style === "empty";
  const depth = thickness + 0.004;
  if (style === "empty") return k.finish();
  // Коробка и наличники с обеих сторон.
  for (const s of [-1, 1]) k.box("frame", [s * (w / 2 - JAMB / 2), 0, 0], [JAMB, h, depth], 0.002, { grain: "y" });
  k.box("frame", [0, h - JAMB, 0], [w - 2 * JAMB, JAMB, depth], 0.002, { grain: "x" });
  for (const z of [-1, 1]) {
    for (const s of [-1, 1]) k.box("frame", [s * (w / 2 + CASING / 2 - 0.018), 0, z * (thickness / 2 + 0.006)], [CASING, h + CASING - 0.018, 0.014], 0.004, { steps: 3, grain: "y" });
    k.box("frame", [0, h - 0.018, z * (thickness / 2 + 0.0055)], [w - 0.03, CASING, 0.013], 0.004, { steps: 3, grain: "x" });
  }
  if (arch) return k.finish();
  const design = DESIGNS[o.design] ?? (style === "entry" ? DESIGNS.entry : DESIGNS.flat);
  const t = style === "entry" ? 0.07 : 0.04;
  const flip = o.flip ? 1 : -1;
  const height = h - JAMB - 0.012;
  const clear = w - 2 * JAMB - 0.006;
  if (["swing", "double", "entry"].includes(style)) {
    const pair = style === "double";
    const leafs = pair ? [-1, 1] : [o.hinge === "end" ? 1 : -1];
    const lw = pair ? clear / 2 - 0.0015 : clear;
    for (const side of leafs) {
      // side — с какой стороны петли; полотно распахивается в сторону flip.
      const at = [side * (w / 2 - JAMB - 0.003), 0.008, flip * (thickness / 2 - t / 2)];
      k.moves({ kind: "turn", axis: "y", angle: side * flip * OPEN_ANGLE, door: true }, at, () =>
        k.at([-side * (lw / 2), 0, 0], () => {
          design(k, lw, height, t);
          k.at([-side * (lw / 2 - 0.055), 0, 0], () => lever(k, side, 1.0), { s: [1, 1, t / 0.04] });
          for (const y of [0.22, height - 0.22]) k.cyl("handle", [side * (lw / 2 + 0.002), y - 0.05, flip * (t / 2)], 0.0075, 0.1, { sides: 18 });
        }),
      );
    }
  } else if (style === "folding") {
    const n = Math.max(4, Math.round(clear / 0.12));
    const from = o.hinge === "end" ? 1 : -1;
    for (let i = 0; i < n; i++) k.at([from * (w / 2 - JAMB - 0.02 - i * 0.026), 0.01, 0], () => k.box("main", [0, 0, 0], [0.1, height, 0.01], 0.002, { grain: "y" }), { ry: i % 2 ? 72 : -72 });
    k.box("handle", [0, h - JAMB - 0.02, 0], [clear, 0.02, 0.03], 0.002);
  } else {
    const side = o.hinge === "end" ? 1 : -1;
    const lw = doorLeaf(o) + 0.06;
    const pocket = style === "pocket";
    const z = pocket ? 0 : flip * (thickness / 2 + 0.045);
    k.moves({ kind: "slide", shift: [side * lw * (pocket ? 0.86 : 0.8), 0, 0], door: true }, [0, 0.008, z], () => {
      design(k, lw, height + (pocket ? 0 : 0.02), 0.038);
      for (const s of [-1, 1]) k.box("handle", [-side * (lw / 2 - 0.06), 0.92, s * 0.021], [0.026, 0.2, 0.008], 0.004, { steps: 3 });
    });
    if (!pocket) k.box("handle", [side * lw * 0.42, h + 0.02, flip * (thickness / 2 + 0.035)], [lw * 2, 0.045, 0.05], 0.004);
  }
  return k.finish();
}

/** Ограждение балкона вдоль отрезка длины w. */
export function buildRailing(w, kind = "bars") {
  const k = new Kit();
  k.box("plinth", [0, -0.05, 0], [w, 0.21, 0.11], 0.004);
  k.box("railing", [0, 1.0, 0], [w + 0.04, 0.045, 0.07], 0.012, { steps: 4 });
  if (kind === "glass") k.box("glass", [0, 0.18, 0], [w - 0.03, 0.8, 0.012], 0.001);
  const n = Math.max(1, Math.round(w / (kind === "glass" ? 1.1 : 0.11)));
  for (let i = 0; i <= n; i++) k.box("railing", [-w / 2 + (w * i) / n, 0.16, 0], [i % 8 && kind !== "glass" ? 0.014 : 0.034, 0.85, i % 8 && kind !== "glass" ? 0.014 : 0.034], 0.002);
  return k.finish();
}
