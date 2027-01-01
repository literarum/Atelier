/** Постель: матрас, подушки, одеяло и плед. Изголовье — со стороны −z. */
import { lookOf, throwPillow } from "./pillows.js";

/** Как лежат спальные подушки: наклон, отступ от изголовья, ряды. */
const LAYS = { flat: { rx: -80, back: 0.5 }, lean: { rx: -24, back: 0.2 }, stack: { rx: -83, back: 0.5, rows: 2 } };
/** Декоративные наборы: [место по ширине в долях, ряд, номер в наборе]. */
const SETS = { none: [], pair: [[-0.24, 0, 0], [0.24, 0, 0]], trio: [[-0.25, 0, 0], [0.25, 0, 0], [0, 1, 1]], five: [[-0.3, 0, 0], [0, 0, 0], [0.3, 0, 0], [-0.15, 1, 1], [0.15, 1, 1]] };

/** Спальные подушки у изголовья. */
function sleepers(k, w, head, top, pillows, lay) {
  const { rx, back, rows = 1 } = LAYS[lay] ?? LAYS.flat;
  const pw = Math.min(0.7, (w - 0.06) / Math.max(1, pillows) - 0.02);
  const thick = 0.15;
  for (let i = 0; i < pillows; i++) for (let row = 0; row < rows; row++) {
    const x = (i - (pillows - 1) / 2) * (pw + 0.02);
    const y = lay === "lean" ? top - 0.008 : top + 0.052 + row * 0.092;
    k.at([x, y, head + back + (row ? -0.02 : 0)], () => {
      k.pillow("sheet", [0, 0, 0], [pw, 0.48, thick], { cells: 24, pinch: 0.035, flat: 0.36 });
      // Клапан наволочки: шов в пяти сантиметрах от края.
      for (const s of [-1, 1]) k.tube("sheet", Array.from({ length: 9 }, (_, j) => [pw / 2 - 0.055, 0.04 + j * 0.05, s * (0.004 + thick * 0.3 * Math.sin(((j + 1) / 10) * Math.PI) ** 0.4)]), 0.0016, { sides: 6 });
    }, { rx: rx - row * 3, ry: (i % 2 ? 1 : -1) * 1.5, order: "YXZ" });
  }
}
/** Одна длинная подушка поперёк кровати: поясничная либо валик. */
const LONG = {
  lumbar: (w) => ({ shape: "long", long: Math.min(1.1, w * 0.72), h: 0.34 }),
  bolster: (w) => ({ shape: "bolster", long: Math.min(0.95, w * 0.62), h: 0.2, round: true }),
};
/** На узкой кровати помещаются одна или две. */
const setFor = (set, w) => (w < 1.25 && set !== "none" ? [[0, 0, 0], [0.16, 1, 1]].slice(0, set === "pair" ? 1 : 2) : (SETS[set] ?? []));

/** Спальные подушки у изголовья и декоративные перед ними. */
function pillowsOf(k, w, head, top, { pillows, lay, set, style }) {
  sleepers(k, w, head, top, pillows, lay);
  const front = head + (pillows ? (lay === "lean" ? 0.34 : 0.6) : 0.14);
  const lean = pillows && lay !== "lean" ? -34 : -18;
  if (LONG[set]) {
    const { shape, long, h, round } = LONG[set](w);
    k.at([0, top + 0.004, front + (round ? 0.02 : 0)], () => throwPillow(k, "accent2", long, { shape, h, edge: lookOf(style, 0).edge }), { rx: round ? 0 : lean });
    return;
  }
  for (const [x, row, look] of setFor(set, w)) {
    const { slot, w: size, ...rest } = lookOf(style, look);
    const low = ["knot", "bolster"].includes(rest.shape);
    k.at([x * Math.min(w, 1.7), top + 0.002, front + row * 0.15 + (low ? 0.03 : 0)], () => throwPillow(k, slot, size - row * 0.03, rest), { rx: low ? 0 : lean - row * 3, ry: -x * 12, rz: x * 6, order: "YXZ" });
  }
}

/** Матрас, подушки и одеяло со складками. cover — made (заправлено), turn (отвёрнуто), open (откинут угол), none. */
export function bedding(k, w, d, y, look = {}) {
  const { pillows = w >= 1.2 ? 2 : 1, z = 0, thick = 0.22, tuck = false, cover = "turn", plaid = "foot", lay = "flat", set = "none", style = "plain" } = look;
  k.cushion("sheet", [0, y, z], [w, thick, d], { r: 0.045, puff: [0.003, 0.012, 0.003], wrinkle: 0.0014, cells: 26 });
  const top = y + thick;
  pillowsOf(k, w, z - d / 2, top, { pillows, lay, set, style });
  // Одеяло лежит на матрасе и свисает по бокам; в кровати с высокими бортами оно подоткнуто.
  const drop = tuck ? 0.05 : Math.min(0.24, thick + 0.03);
  const from = { made: -d / 2 + 0.6, turn: -d / 2 + 0.76, open: -d / 2 + 0.76 }[cover] ?? d / 2;
  /** Точка ткани: s — поперёк, t — вдоль кровати; за краями матраса ткань падает вниз. foot — свисает ли в изножье. */
  const drape = (s, t, lift, foot) => {
    const [half, end] = [w / 2 + 0.034 + lift, d / 2 + 0.04 + lift];
    const [over, below] = [Math.max(0, Math.abs(s) - half), foot ? Math.max(0, t - end) : 0];
    const zz = Math.min(t, end);
    const down = Math.max(over, below);
    const fold = 0.008 * Math.sin((over > below ? zz : s) * 19 + Math.sign(s) * 1.7) * Math.min(1, down * 9);
    const soft = (cover === "none" ? 0.014 : 0.026) * Math.max(0, 1 - (s / half) ** 4) ** 0.5 * (foot ? Math.max(0, 1 - Math.max(0, t / end) ** 6) ** 0.5 : 1);
    const wave = down ? 0 : 0.0052 * (Math.sin(s * 11 + zz * 5) + Math.sin(zz * 13 - s * 6)) + 0.0022 * Math.sin(s * 31 - zz * 17);
    return [Math.sign(s) * (Math.min(Math.abs(s), half) + (over ? fold + 0.02 * over : 0)), top + lift + 0.0085 + soft + wave - down, zz + (below ? fold + 0.02 * below : 0)];
  };
  const reach = w / 2 + 0.034;
  // Откинутый угол: край одеяла справа уходит к изножью наискосок.
  const edge = (s) => from + (cover === "open" ? 0.62 * Math.max(0, Math.min(1, (s + w * 0.08) / (w * 0.55))) ** 1.15 : 0);
  if (cover !== "none") {
    const long = d / 2 + 0.04 + drop;
    k.sheet("main2", [0, 0, z], (u, v) => {
      const s = (u - 0.5) * 2 * (reach + 0.012 + drop);
      const p = drape(s, edge(s) + (long - edge(s)) * v, 0.012, true);
      p[1] -= v < 0.03 ? (0.03 - v) * 1.4 : 0;
      return p;
    }, 72, 44, [2 * (reach + drop), long - from]);
    if (cover === "turn") k.sheet("sheet", [0, 0, z], (u, v) => {
      const s = (u - 0.5) * (w + 0.06);
      return [s, top + 0.04 + 0.018 * Math.sin(v * Math.PI) + 0.003 * Math.sin(s * 14), from + 0.26 * (v - 0.18) + 0.001];
    }, 60, 14, [w, 0.27]);
    if (cover === "open") k.sheet("sheet", [0, 0, z], (u, v) => {
      // Отворот шире там, где угол откинут дальше: видна изнанка пододеяльника.
      const s = (u - 0.5) * 2 * (reach + 0.02);
      const wide = 0.13 + 0.42 * ((edge(s) - from) / 0.62);
      const p = drape(s, edge(s) - 0.02 + wide * v, 0.03, false);
      p[1] += 0.012 * Math.sin(v * Math.PI) - (v > 0.94 ? (v - 0.94) * 0.25 : 0);
      return p;
    }, 60, 18, [w, 0.4]);
  }
  if (plaid === "foot") k.sheet("accent", [0, 0, z], (u, v) => {
    const long = Math.min(0.62, d * 0.3);
    const p = drape((u - 0.5) * 2 * (reach + 0.026 + drop * 0.86), d / 2 - long + (long - 0.16) * v, cover === "none" ? -0.001 : 0.026, false);
    p[1] -= (v < 0.03 ? 0.03 - v : v > 0.965 ? v - 0.965 : 0) * 0.42;
    return p;
  }, 72, 20, [2 * (reach + drop), 0.46]);
  if (plaid === "corner") {
    // Плед брошен наискосок через угол изножья, край с бахромой.
    const [cos, sin] = [Math.cos(0.5), Math.sin(0.5)];
    const at = (a, b) => drape(w * 0.2 + a * cos - b * sin, d / 2 - 0.42 + a * sin + b * cos, (cover === "none" ? 0.003 : 0.028) + (cover === "none" ? 0.002 : 0.004) * Math.sin(a * 21) * Math.sin(b * 17), true);
    k.sheet("accent", [0, 0, z], (u, v) => at((u - 0.5) * Math.min(1.5, w), (v - 0.5) * 0.72), 60, 34, [1.4, 0.72]);
  }
  if (plaid === "stack") for (const [i, slot] of ["accent", "accent", "accent2"].entries())
    k.cushion(slot, [(i % 2) * 0.012, top + (cover === "none" ? 0.006 : 0.026) + i * 0.043, z + d / 2 - 0.3], [Math.min(0.62, w * 0.6) - i * 0.03, 0.046, 0.4 - i * 0.02], { r: 0.022, puff: [0.002, 0.004, 0.002],
      wrinkle: 0.0025, cells: 20 });
}
