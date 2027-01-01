/** Детали окон: стеклопакет с раскладкой, ручка и одна створка с рамой. Из них собраны обычные окна и блоки из секций. */
import { ring } from "./frames.js";

export const MULLION = 0.05;
const BAR = 0.052;

export function pane(k, w, h, y, z, { panes, bars }, grid, inside) {
  for (let i = 0; i <= panes; i++) k.box("glass", [0, y, z + (panes ? (i / panes - 0.5) * 0.012 * panes : 0)], [w, h, 0.004], 0.0004);
  // Дистанционная рамка стеклопакета видна по периметру.
  ring(k, "metal", w, h, y, 0.009, 0.01 * panes, z, 0.0005);
  const kind = grid ? "grid" : bars;
  const rail = (x, from, bw, bh) => {
    k.box("main", [x, from, z], [bw, bh, 0.036], 0.004);
    // Поперечины чуть выше стоек: на перекрестье слои не лежат в одной плоскости.
    skin(k, [x, from + 0.001], [bw - 0.002, bh - 0.002], z - inside * (bw > bh ? 0.0184 : 0.018), inside, bw > bh ? "x" : "y");
  };
  if (kind === "cross") {
    rail(0, y, 0.022, h);
    rail(0, y + h * 0.62, w, 0.022);
  } else if (kind === "top") rail(0, y + h * 0.72, w, 0.022);
  else if (kind === "side") {
    const inset = Math.min(w, h) * 0.16;
    for (const s of [-1, 1]) rail(s * (w / 2 - inset), y, 0.018, h);
    for (const at of [inset, h - inset]) rail(0, y + at - 0.009, w, 0.018);
  } else if (kind === "grid") {
    const [nx, ny] = [Math.max(2, Math.round(w / 0.3)), Math.max(2, Math.round(h / 0.36))];
    for (let i = 1; i < nx; i++) rail(-w / 2 + (w * i) / nx, y, 0.022, h);
    for (let i = 1; i < ny; i++) rail(0, y + (h * i) / ny - 0.011, w, 0.022);
  }
}

export function handle(k, x, y, z, dir, kind, across = 0) {
  if (kind === "none") return k.box("handle", [x, y - 0.03, z + dir * 0.002], [0.028, 0.06, 0.004], 0.001);
  k.box("handle", [x, y - 0.035, z + dir * 0.005], [0.028, 0.07, 0.01], 0.003, { steps: 3 });
  const tip = across ? [x + across * 0.115, y, z + dir * 0.04] : [x, y - 0.115, z + dir * 0.04];
  k.pipe("handle", [[x, y, z + dir * 0.008], [x, y, z + dir * 0.04], tip], 0.0085, 0.012);
  if (kind === "key") k.cyl("handle", [x, y + 0.045, dir > 0 ? z : z - 0.012], 0.009, 0.012, { turn: [90, 0, 0] });
  if (kind === "child") k.cyl("handle", [x, y - 0.35, dir > 0 ? z : z - 0.01], 0.014, 0.01, { turn: [90, 0, 0] });
  return k;
}

/** Движение створки: петли, ось и угол. h — сторона петель по x, dir — куда открывается. */
function motionOf(type, { h, dir, air, w, high, index }) {
  const turn = (angle) => ({ kind: "turn", axis: "y", angle: h * dir * angle, closed: true });
  const lean = (at, angle) => [{ kind: "turn", axis: "x", angle, closed: true }, at];
  if (type === "slide") return [{ kind: "slide", shift: [(index % 2 ? -1 : 1) * h * (w - 0.04), 0, 0], closed: true }, [0, 0, 0]];
  if (type === "tilt" || (air && type.startsWith("tilt"))) return lean([0, 0, 0], dir * 11);
  if (type === "top") return lean([0, high, 0], -dir * 28);
  return [turn(air ? 14 : 78), [h * (w / 2), 0, 0]];
}

/**
 * Одна створка или глухое стекло в готовой раме. x — середина, z — плоскость рамы, y0 — низ просвета, w и h — просвет.
 * low — высота глухой нижней части, fill — чем она закрыта, lever: false — без ручки.
 */
export function sash(k, type, { x, z, y0, w, h, dir, inside, fit, grid = false, index = 0, slider = false, low = 0, fill = "panel", door = false }) {
  const { depth } = fit;
  if (type === "fix") {
    k.at([x, 0, slider ? z - inside * 0.02 : z], () => {
      filled(k, w + 0.006, h + 0.006, y0 - 0.003, fit, grid, low, fill, 0.04, inside);
      for (const s of [-1, 1]) ring(k, s === inside ? "main" : "outer", w, h, y0, 0.016, 0.014, s * 0.02, 0.003);
    });
    return;
  }
  const slide = type === "slide";
  const hx = slide ? inside : (type.endsWith("left") ? -1 : 1) * inside;
  const [motion, pivot] = motionOf(type, { h: hx, dir, air: fit.air && !door, w, high: h, index });
  const sz = z + (slide ? (index % 2 ? 1 : -1) * inside * 0.022 : dir * 0.02);
  k.moves(door ? { ...motion, door: true } : motion, [x + pivot[0], y0 + pivot[1], sz], () =>
    k.at([-pivot[0], -pivot[1], 0], () => {
      const [sw, extra] = [slide ? w + 0.05 : w + 0.016, slide ? 0 : 0.008];
      const d = slide ? 0.036 : depth * 0.94;
      const middle = slide ? 0 : dir * 0.006;
      ring(k, "main", sw, h + 2 * extra, -extra, BAR + extra, d, middle);
      // Снаружи профиль бывает другого цвета: ламинация лежит отдельным слоем.
      ring(k, "outer", sw - 0.004, h + 2 * extra - 0.004, -extra + 0.002, BAR + extra - 0.004, 0.0024, middle - inside * (d / 2 + 0.0004), 0.0008);
      if (!slide) ring(k, "dark", sw - 0.006, h + 2 * extra - 0.006, -extra + 0.003, 0.006, 0.003, middle - dir * (d / 2 + (dir === inside ? 0.0024 : 0.0004)), 0.0005);
      k.at([0, 0, 0], () => filled(k, sw - 2 * BAR - 2 * extra + 0.012, h - 2 * BAR + 0.012, BAR - 0.006, slide ? { ...fit, panes: 1 } : fit, grid, Math.max(0, low - BAR), fill, BAR, inside));
      const face = slide ? inside * 0.018 : inside * (depth * 0.47 + (dir === inside ? 0.006 : -0.006));
      if (slide) {
        const [long, at] = door ? [0.24, 1] : [0.12, Math.min(h * 0.5, 1)];
        k.box("handle", [-hx * (index % 2 ? -1 : 1) * (sw / 2 - 0.026), Math.min(h * 0.6, at) - long / 2, face], [0.02, long, 0.012], 0.004, { steps: 3 });
        return;
      }
      if (type === "tilt") handle(k, 0, h - BAR / 2, face, inside, fit.lever, 1);
      else if (type === "top") handle(k, 0, BAR / 2, face, inside, fit.lever, 1);
      else {
        const at = Math.min(Math.max(0.2, (door ? Math.min(1.05, fit.leverH) : fit.leverH) - y0), h - 0.15);
        const side = -hx * (w / 2 - BAR / 2);
        handle(k, side, at, face, inside, fit.lever);
        if (door) outside(k, side, at, middle - inside * (d / 2 + 0.0016), -inside, fit.pull);
      }
      if (type === "tilt" || type === "top") return;
      for (const at of h > 1.8 ? [0.07, h / 2, h - 0.11] : [0.07, h - 0.11]) k.cyl("main", [hx * (sw / 2 + 0.002), at, inside * (depth * 0.5)], 0.007, 0.07, { sides: 16 });
    }),
  );
}
/** Ручка балконной двери со стороны балкона: плоская ракушка или рычаг. */
function outside(k, x, y, z, dir, kind) {
  if (kind === "lever") handle(k, x, y, z, dir, "usual");
  else if (kind === "shell") {
    k.box("handle", [x, y - 0.05, z + dir * 0.004], [0.034, 0.1, 0.008], 0.0036, { steps: 4 });
    k.box("handle", [x, y - 0.034, z + dir * 0.013], [0.026, 0.012, 0.014], 0.004, { steps: 4 });
  }
}
/** Слой рамы со стороны улицы: он бывает другого цвета. [x, низ], [ширина, высота], face — наружная грань бруска, inside — с какой стороны комната. */
export const skin = (k, [x, y], [w, h], face, inside, grain = "y") => k.box("outer", [x, y, face - inside * 0.0004], [w, h, 0.0024], 0.0008, { grain });
/** Стекло на всю створку или стекло над глухой панелью с поперечиной между ними. */
function filled(k, w, h, y, fit, grid, low, fill, bar, inside) {
  if (low < 0.06) return pane(k, w, h, y, 0, fit, grid, inside);
  k.box("main", [0, y + low - bar / 2, 0], [w, bar, 0.05], 0.004, { grain: "x" });
  skin(k, [0, y + low - bar / 2 + 0.002], [w, bar - 0.004], -inside * 0.025, inside, "x");
  const under = low - bar / 2 + 0.006;
  if (fill === "glass") pane(k, w, under, y, 0, fit, false, inside);
  else {
    k.box("main", [0, y, 0], [w, under, 0.024], 0.001);
    skin(k, [0, y], [w, under], -inside * 0.012, inside);
    ring(k, "main", w - 0.05, under - 0.05, y + 0.025, 0.014, 0.03, 0, 0.003);
    ring(k, "outer", w - 0.052, under - 0.052, y + 0.026, 0.012, 0.0024, -inside * 0.0154, 0.0008);
  }
  return pane(k, w, h - low - bar / 2 + 0.006, y + low + bar / 2 - 0.006, 0, fit, grid, inside);
}
