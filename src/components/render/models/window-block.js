/** Проём из секций: балконный блок, остекление балкона, сдвижной портал. Каждая группа секций с общим низом — своя рама. */
import { fitOf } from "../../../services/fit.js";
import { runsOf, spanOf } from "../../../services/sections.js";
import { Kit } from "../kit.js";
import { ring } from "./frames.js";
import { MULLION, sash, skin } from "./window-parts.js";
import { reveals } from "./windows.js";

/** Поля стены вокруг проёма в окне настройки. */
const AROUND = 0.22;

/** @param show показать кусок стены вокруг: для предпросмотра */
export function buildBlock(o, thickness, inside, show = false) {
  const k = new Kit();
  const fit = fitOf("window", o.fit);
  const { profile } = fit;
  const z = -inside * thickness * (0.5 - fit.shift / 100);
  const dir = fit.outward ? -inside : inside;
  const top = spanOf(o);
  const runs = runsOf(o);
  for (const run of runs) {
    const slider = run.sections.some((s) => s.open === "slide");
    const depth = slider ? fit.depth + 0.03 : fit.depth;
    const [w, x, h] = [run.to - run.from, (run.from + run.to) / 2, top - run.foot];
    // Низкий порог делают под дверью: переступать через раму не нужно.
    const base = run.foot < 0.02 && fit.lowstep ? 0.02 : profile;
    k.at([x, 0, 0], () => {
      frameOf(k, "main", [w, h, run.foot], profile, base, depth, z, 0.004);
      frameOf(k, "outer", [w - 0.004, h - 0.004, run.foot + 0.002], profile - 0.004, base - 0.004, 0.0024, z - inside * (depth / 2 + 0.0004), 0.0008);
      if (fit.net) nets(k, run, { h, profile, z: z - inside * (depth / 2 + 0.012) });
    });
    if (base < profile) k.box("handle", [x, run.foot + base, z], [w - 2 * profile, 0.002, depth + 0.016], 0.0006);
    run.sections.forEach((s, i) => {
      const last = i === run.sections.length - 1;
      const [a, b] = [s.from + (i ? MULLION / 2 : profile), s.to - (last ? profile : MULLION / 2)];
      const y0 = run.foot + base;
      const y1 = top - profile;
      const face = z - (inside * depth) / 2;
      if (!last && !slider) {
        k.box("main", [s.to, y0 - 0.004, z], [MULLION, y1 - y0 + 0.008, depth], 0.004, { grain: "y" });
        skin(k, [s.to, y0 - 0.002], [MULLION - 0.004, y1 - y0 + 0.004], face, inside);
      }
      const [cw, cx] = [b - a, (a + b) / 2];
      const cut = s.top > 0.12 ? s.top : 0;
      // Номер задаёт рельс: соседние сдвижные створки ходят в разных плоскостях. Счёт идёт из комнаты.
      const index = inside > 0 ? i : run.sections.length - 1 - i;
      const common = { x: cx, z, w: cw, dir, inside, fit, index, slider };
      if (cut) {
        k.box("main", [cx, y1 - cut, z], [cw + 0.008, MULLION, depth], 0.004, { grain: "x" });
        skin(k, [cx, y1 - cut + 0.002], [cw, MULLION - 0.004], face, inside, "x");
        sash(k, s.vent ? "tilt" : "fix", { ...common, y0: y1 - cut + MULLION, h: cut - MULLION });
      }
      sash(k, s.open, { ...common, y0, h: y1 - y0 - cut, low: s.low > 0 ? Math.max(0, s.low - base) : 0, fill: s.fill, door: s.door });
    });
    k.at([x, 0, 0], () => reveals(k, { width: w, height: h, sill: run.foot }, runs.length > 1 ? { ...fit, boardW: 0 } : fit, { thickness, inside, z }));
    if (run.foot < 0.12) threshold(k, x, w, run.foot, thickness, z, depth);
  }
  if (show) around(k, o, runs, thickness, top);
  return k.finish();
}
/** Рама с отдельной толщиной нижнего бруска. */
function frameOf(k, slot, [w, h, y], bar, low, depth, z, r) {
  for (const s of [-1, 1]) k.box(slot, [s * (w / 2 - bar / 2), y, z], [bar, h, depth], r, { grain: "y" });
  k.box(slot, [0, y, z], [w - 2 * bar, low, depth], Math.min(r, low / 3), { grain: "x" });
  k.box(slot, [0, y + h - bar, z], [w - 2 * bar, bar, depth], r, { grain: "x" });
}
/** Порог закрывает толщину стены под дверью по обе стороны от рамы. */
function threshold(k, x, w, y, thickness, z, depth) {
  for (const s of [-1, 1]) {
    const from = z + (s * depth) / 2;
    const long = Math.abs((s * thickness) / 2 - from);
    if (long > 0.02) k.box("sill", [x, y + 0.0006, from + (s * long) / 2], [w, 0.02, long], 0.003, { grain: "x" });
  }
}
function nets(k, run, { h, profile, z }) {
  const middle = (run.from + run.to) / 2;
  const s = run.sections.find((q) => q.open !== "fix") ?? run.sections[0];
  k.at([(s.from + s.to) / 2 - middle, 0, z], () => {
    ring(k, "outer", s.w - 0.02, h - profile, run.foot + profile / 2, 0.02, 0.012, 0, 0.002);
    k.box("net", [0, run.foot + profile / 2, 0], [s.w - 0.04, h - profile, 0.001], 0.0002);
  });
}
function around(k, o, runs, thickness, top) {
  const half = o.width / 2;
  for (const s of [-1, 1]) k.box("reveal", [s * (half + AROUND / 2), 0, 0], [AROUND, top + AROUND, thickness], 0.001);
  k.box("reveal", [0, top, 0], [o.width, AROUND, thickness], 0.001);
  for (const r of runs) if (r.foot > 0.01) k.box("reveal", [(r.from + r.to) / 2, 0, 0], [r.to - r.from, r.foot, thickness], 0.001);
}
