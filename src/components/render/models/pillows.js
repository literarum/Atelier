/** Декоративные и спальные подушки: форма, отделка края и раскладка. Общие для диванов, кроватей и отдельных подушек. */
import { pillowSeam } from "../soft.js";

const TAU = Math.PI * 2;
/** Отношение высоты и толщины к ширине у каждой формы. */
const SHAPES = {
  square: { h: 0.96, t: 0.3 }, lumbar: { h: 0.58, t: 0.26 }, long: { h: 0.32, t: 0.17 }, round: { h: 1, t: 0.3, round: true }, bolster: { h: 0.4, t: 0.4 }, knot: { h: 0.62, t: 0.5 },
};
const EDGES = {
  plain() {},
  piping: (k, seam) => k.tube("accent", seam, 0.0032, { closed: true, sides: 8 }),
  flange(k, seam, outer) {
    const ring = (list) => [...list, list[0]];
    const [a, b] = [ring(seam), ring(outer)];
    k.sheet(k.pillowSlot, [0, 0, 0], (u, v) => {
      const i = Math.round(v * (a.length - 1));
      return [0, 1, 2].map((q) => a[i][q] + (b[i][q] - a[i][q]) * u + (q === 2 ? 0.0025 * Math.sin(i * 0.9) * u : 0));
    }, 2, a.length - 1, [0.05, 1.8]);
  },
  fringe(k, seam, outer) {
    for (const [i, a] of seam.entries()) k.curve("fringe", [a, [(a[0] + outer[i][0]) / 2, (a[1] + outer[i][1]) / 2 - 0.003, 0.002 * Math.sin(i * 2.4)], [outer[i][0], outer[i][1] - 0.012,
      0.004 * Math.sin(i * 1.7)]], 0.0019, { steps: 2, sides: 5 });
  },
  tassels(k, seam) {
    const n = seam.length / 4;
    for (let i = 0; i < 4; i++) k.at(seam[i * n], () => {
      k.ball("accent", [0, -0.006, 0], 0.0085, { sides: 14, rows: 10 });
      k.lathe("accent", [0, -0.055, 0], [[0, 0], [0.011, 0], [0.008, 0.03], [0.0045, 0.045]], { sides: 14 });
    });
  },
  pompoms: (k, seam) => seam.filter((_, i) => i % 3 === 0).forEach((p) => k.ball("accent", p, 0.0105, { sides: 12, rows: 8 })),
};

/** Валик: тело с собранными торцами и пуговицами. */
function bolster(k, slot, w, r) {
  k.lathe(slot, [-w / 2, r, 0], [[0, 0.004], [r * 0.5, 0], [r * 0.9, 0.012], [r, 0.04], [r, w - 0.04], [r * 0.9, w - 0.012], [r * 0.5, w], [0, w - 0.004]], { turn: [0, 0, -90], sides: 40 });
  for (const s of [-1, 1]) {
    k.ball("accent", [(s * w) / 2, r, 0], [0.006, 0.014, 0.014], { sides: 16, rows: 10 });
    k.tube("accent", Array.from({ length: 36 }, (_, i) => [s * (w / 2 - 0.022), r + Math.cos((i / 36) * TAU) * r * 0.985, Math.sin((i / 36) * TAU) * r * 0.985]), 0.003, { closed: true, sides: 8 });
  }
}
/** Подушка-узел: мягкий жгут, завязанный трилистником. */
function knot(k, slot, w) {
  const r = w * 0.115;
  const path = Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * TAU;
    const q = w * 0.24 + w * 0.13 * Math.cos(3 * a);
    return [Math.cos(2 * a) * q, r + w * 0.17 + w * 0.17 * Math.sin(3 * a), Math.sin(2 * a) * q];
  });
  k.tube(slot, path, r, { closed: true, sides: 20 });
}

/**
 * Одна подушка: стоит на нижнем крае, лицом к +z.
 * @param look {{shape, edge, tuft, chop}} форма, край, пуговицы и вмятина сверху
 */
export function throwPillow(k, slot, w, { shape = "square", edge = "plain", tuft = false, chop = 0, h, t } = {}) {
  const form = SHAPES[shape] ?? SHAPES.square;
  if (shape === "bolster") return bolster(k, slot, w, (h ?? w * form.h) / 2);
  if (shape === "knot") return knot(k, slot, w);
  const [tall, thick] = [h ?? w * form.h, t ?? Math.min(0.17, w * form.t)];
  const options = { round: form.round, chop };
  k.pillow(slot, [0, 0, 0], [w, tall, thick], { cells: 20, ...options });
  k.pillowSlot = slot;
  k.at([0, tall / 2, 0], () => {
    const seam = (out, per) => pillowSeam(w, tall, thick, options, per, out);
    const per = edge === "fringe" ? Math.round(w / 0.011) : 14;
    EDGES[edge]?.(k, seam(0, per), seam(edge === "flange" ? 0.035 : 0.03, per));
  });
  if (tuft) for (const s of [-1, 1]) k.ball("accent", [0, tall / 2, s * (thick / 2 - 0.004)], [0.012, 0.012, 0.006], { sides: 16, rows: 8 });
  return k;
}

/** Наборы: [форма, ширина, материал, край, пуговица]. Порядок — от задних к передним. */
const LOOKS = {
  plain: [["square", 0.48, "accent2", "plain"], ["square", 0.42, "accent", "plain"], ["lumbar", 0.48, "accent2", "piping"]],
  piped: [["square", 0.48, "accent2", "piping"], ["lumbar", 0.5, "accent", "piping"], ["square", 0.42, "accent2", "piping"]],
  boho: [["square", 0.48, "accent", "fringe"], ["square", 0.42, "accent2", "tassels"], ["round", 0.38, "accent", "pompoms"]],
  hotel: [["square", 0.5, "accent2", "flange"], ["square", 0.42, "accent", "flange"], ["lumbar", 0.46, "accent2", "piping"]],
  round: [["round", 0.42, "accent2", "piping", true], ["square", 0.44, "accent", "plain"], ["knot", 0.3, "accent2", "plain"]],
  bolsters: [["square", 0.46, "accent2", "piping"], ["bolster", 0.48, "accent", "plain"], ["square", 0.42, "accent", "piping"]],
};
export const lookOf = (style, i) => {
  const [shape, w, slot, edge, tuft] = (LOOKS[style] ?? LOOKS.plain)[i % 3];
  return { shape, w, slot, edge, tuft, chop: shape === "square" ? 0.05 + 0.03 * (i % 2) : 0 };
};

/**
 * Подушки в углах сиденья и ближе к середине. at — середина сиденья, span — его ширина, y — верх сиденья,
 * z — лицо спинки у сиденья, lean — её наклон. Крупная стоит в углу, меньшая прислонена к ней спереди.
 */
export function seatPillows(k, { at, span, y, z, lean = 9, deep = 1 }, wanted, style) {
  // На узком сиденье второй ряд подушек не помещается.
  const count = deep < 0.45 ? Math.min(2, wanted) : wanted;
  const places = [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 0], [0, 1]].slice(0, count);
  for (const [i, [side, row]] of places.entries()) {
    const { w, slot, ...look } = lookOf(style, row + (side > 0 && row ? 1 : 0));
    const low = ["knot", "bolster"].includes(look.shape);
    const x = at + side * (span / 2 - w * 0.52 - row * Math.min(0.2, span * 0.12)) + (side ? 0 : (row - 0.5) * 0.36);
    const tilt = low ? 0 : lean + 5 + row * 3;
    k.press([0, -1, 0], () => k.at([x, y, z + (low ? w * 0.34 : 0.095) + row * 0.13], () => throwPillow(k, slot, w, look), { rx: -tilt, ry: low ? 12 : -side * (13 - row * 4),
      rz: (side || (i % 2 ? 1 : -1)) * (row ? -5 : 2), order: "YXZ" }), 0.03);
  }
}
