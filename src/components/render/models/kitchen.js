/** Кухонный гарнитур: ряд модулей с общей столешницей, цоколем и верхними шкафами. */
import { cabinet } from "./cabinet.js";
import { hood, ovenFace } from "./cooking.js";
import { dishwasher, fridge, washer } from "./cooling.js";
import { buildWorktop } from "./worktop.js";
import { kitchenWorktops } from "../../../services/worktop.js";

const [TOP, OVER, PLINTH] = [0.038, 0.02, 0.1];
const cell = (fill, front = "none", n = 1, h = null) => ({ fill, front, n, h });
const AUTO = ["fridge", "sink", "drawers", "hob", "base", "tall"];

/** Модули для гарнитура без явного состава: подбираются по ширине. */
function autoModules(w) {
  const n = Math.max(2, Math.round(w / 0.6));
  const kinds = n < 3 ? ["sink", "hob"] : n === 3 ? ["sink", "drawers", "hob"] : ["sink", "dishwasher", "drawers", "hob", "base", "drawers", "base"];
  return Array.from({ length: n }, (_, i) => ({ kind: kinds[i % kinds.length], w: w / n }));
}

export function kitchenrun(k, o, p = {}) {
  const modules = o.modules ?? (p.full ? AUTO.map((kind) => ({ kind, w: o.w / AUTO.length })) : autoModules(o.w));
  const scale = o.w / modules.reduce((s, m) => s + m.w, 0);
  const upper = o.upper ?? p.upper ?? false;
  const style = p.style ?? "flat";
  const handle = p.handle ?? "slim";
  const spec = (columns, extra = {}) => ({ t: 0.016, back: true, base: "none", baseH: 0, top: 0, over: 0, style, handle, edge: 1, sliding: 0, gap: 0.003, rails: true, columns, ...extra });
  const single = (cells) => [{ w: null, cells }];
  const [bodyD, bodyH] = [o.d - OVER, o.h - (o.worktop?.t ?? TOP)];
  const stuff = { stuff: p.stuff ?? "kitchen" };
  let x = -o.w / 2;
  let run = null;
  const flush = () => {
    if (run) k.box("main", [(run[0] + run[1]) / 2, 0, -0.03], [run[1] - run[0] - 0.004, PLINTH, bodyD - 0.09], 0.001, { grain: "x" });
    run = null;
  };
  const tops = kitchenWorktops(modules.map((m) => ({ ...m, w: m.w * scale })), o.d);
  if (o.worktop) tops[0] = o.worktop;
  for (const spec of tops) buildWorktop(k, spec, { y: o.h - spec.t, drop: o.h - spec.t, gas: Boolean(p.gas) });
  for (const m of modules) {
    const w = m.w * scale;
    const cx = x + w / 2;
    if (m.kind === "tall" || m.kind === "fridge") {
      flush();
      const H = 2.17;
      if (m.kind === "fridge" && !p.builtin) k.at([cx, 0, 0], () => k.as({ main: "unit" }, () => fridge(k, { w: w - 0.01, d: Math.max(0.6, o.d), h: 1.95 }, { kind: "combi" })));
      else
        k.at([cx, 0, -OVER / 2], () =>
          cabinet(k, {
            w,
            d: bodyD,
            h: H,
            build: spec(single(m.kind === "fridge" ? [cell("empty", "left", 1, 0.8), cell("empty", "left")] : [cell("shelves", "left", 1), cell("oven", "none", 1, 0.6), cell("drawers", "none", 2, 0.6)]), {
              base: "plinth",
              baseH: PLINTH,
              rails: false,
            }),
          }),
        );
    } else {
      run ??= [x, x];
      run[1] = x + w;
      k.at([cx, PLINTH, -OVER / 2], () => {
        const size = { w, d: bodyD, h: bodyH - PLINTH };
        if (m.kind === "dishwasher") k.at([0, -PLINTH, 0], () => k.as({ main: "unit" }, () => dishwasher(k, { w: w - 0.004, d: bodyD, h: bodyH })));
        else if (m.kind === "washer") k.at([0, -PLINTH, 0], () => k.as({ main: "unit" }, () => washer(k, { w: w - 0.004, d: bodyD, h: bodyH - 0.004 }, {})));
        else if (m.kind === "hob") {
          cabinet(k, { ...size, build: { ...spec(single([cell("empty")])), back: true } });
          k.at([0, size.h / 2, size.d / 2 + 0.001], () => ovenFace(k, w - 0.006, size.h - 0.004, size.d - 0.07));
        } else cabinet(k, { ...size, build: spec(single(m.kind === "drawers" ? [cell("drawers", "none", 3)] : [cell("shelves", w > 0.5 ? "pair" : "left", 1)])) }, stuff);
      });
    }
    x += w;
  }
  flush();
  if (!upper) return;
  x = -o.w / 2;
  for (const m of modules) {
    const w = m.w * scale;
    const cx = x + w / 2;
    if (m.kind === "hob") k.at([cx, 1.5, -o.d / 2 + 0.17], () => k.as({ main: "front" }, () => hood(k, { w: w - 0.006, d: 0.34, h: 0.72 }, { kind: "built" })));
    else if (m.kind !== "tall" && m.kind !== "fridge")
      k.at([cx, 1.45, -o.d / 2 + 0.175], () => cabinet(k, { w, d: 0.35, h: 0.72, z: 1.45, build: spec(single([{ ...cell("shelves", w > 0.5 ? "pair" : "left", 2), glass: Boolean(p.glass) }]), { rails: false }) }, stuff));
    x += w;
  }
}
