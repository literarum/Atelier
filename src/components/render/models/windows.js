/** Окна: рама, створки по видам открывания, стеклопакет, раскладка, откосы, подоконник и отлив. */
import { fitOf } from "../../../services/fit.js";
import { sashesOf, styleOf } from "../../../services/openings.js";
import { Kit } from "../kit.js";
import { casingAround } from "./doors.js";
import { ring } from "./frames.js";

const MULLION = 0.05;
const BAR = 0.052;

function pane(k, w, h, y, z, { panes, bars }, grid) {
  for (let i = 0; i <= panes; i++) k.box("glass", [0, y, z + (panes ? (i / panes - 0.5) * 0.012 * panes : 0)], [w, h, 0.004], 0.0004);
  // Дистанционная рамка стеклопакета видна по периметру.
  ring(k, "metal", w, h, y, 0.009, 0.01 * panes, z, 0.0005);
  const kind = grid ? "grid" : bars;
  const rail = (x, from, bw, bh) => k.box("main", [x, from, z], [bw, bh, 0.036], 0.004);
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

function handle(k, x, y, z, dir, kind, across = 0) {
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

/** @param inside +1 или −1 — с какой стороны помещение */
export function buildWindow(o, thickness, inside) {
  const k = new Kit();
  const style = styleOf(o);
  const fit = fitOf("window", o.fit);
  const { width: w, height: h, sill } = o;
  const { profile, depth } = fit;
  // Рама ближе к улице: внутри остаётся глубокий откос и подоконник.
  const z = -inside * thickness * (0.5 - fit.shift / 100);
  const sashes = sashesOf(o);
  const n = sashes.length;
  const slider = sashes.includes("slide");
  const gap = slider ? 0 : MULLION;
  const cell = (w - 2 * profile - (n - 1) * gap) / n;
  const [ih, y0] = [h - 2 * profile, sill + profile];
  const dir = fit.outward ? -inside : inside;
  ring(k, "main", w, h, sill, profile, slider ? depth + 0.03 : depth, z);
  sashes.forEach((type, i) => {
    // Створки считаются слева направо из комнаты.
    const x = inside * (-w / 2 + profile + cell / 2 + i * (cell + gap));
    if (i && gap) k.box("main", [x - inside * (cell / 2 + gap / 2), y0 - 0.004, z], [gap, ih + 0.008, depth], 0.004, { grain: "y" });
    const grid = style === "grid";
    if (type === "fix") {
      k.at([x, 0, slider ? z - inside * 0.02 : z], () => {
        pane(k, cell + 0.006, ih + 0.006, y0 - 0.003, 0, fit, grid);
        for (const s of [-1, 1]) ring(k, "main", cell, ih, y0, 0.016, 0.014, s * 0.02, 0.003);
      });
      return;
    }
    const left = type.endsWith("left");
    const slide = type === "slide";
    const hx = slide ? inside : (left ? -1 : 1) * inside;
    const [motion, pivot] = motionOf(type, { h: hx, dir, air: fit.air, w: cell, high: ih, index: i });
    const sz = z + (slide ? (i % 2 ? 1 : -1) * inside * 0.022 : dir * 0.02);
    k.moves(motion, [x + pivot[0], y0 + pivot[1], sz], () =>
      k.at([-pivot[0], -pivot[1], 0], () => {
        const [sw, extra] = [slide ? cell + 0.05 : cell + 0.016, slide ? 0 : 0.008];
        const d = slide ? 0.036 : depth * 0.94;
        ring(k, "main", sw, ih + 2 * extra, -extra, BAR + extra, d, slide ? 0 : dir * 0.006);
        if (!slide) ring(k, "dark", sw - 0.006, ih + 2 * extra - 0.006, -extra + 0.003, 0.006, 0.003, dir * (0.006 - d / 2), 0.0005);
        pane(k, sw - 2 * BAR - 2 * extra + 0.012, ih - 2 * BAR + 0.012, BAR - 0.006, 0, slide ? { ...fit, panes: 1 } : fit, grid);
        const face = slide ? inside * 0.018 : inside * (depth * 0.47 + (dir === inside ? 0.006 : -0.006));
        if (slide) {
          k.box("handle", [-hx * (i % 2 ? -1 : 1) * (sw / 2 - 0.026), Math.min(ih * 0.5, 1) - 0.06, face], [0.02, 0.12, 0.012], 0.004, { steps: 3 });
          return;
        }
        if (type === "tilt") handle(k, 0, ih - BAR / 2, face, inside, fit.lever, 1);
        else if (type === "top") handle(k, 0, BAR / 2, face, inside, fit.lever, 1);
        else handle(k, -hx * (cell / 2 - BAR / 2), Math.min(Math.max(0.2, fit.leverH - y0), ih - 0.15), face, inside, fit.lever);
        if (type === "tilt" || type === "top") return;
        for (const at of [0.07, ih - 0.11]) k.cyl("main", [hx * (sw / 2 + 0.002), at, inside * (depth * 0.5)], 0.007, 0.07, { sides: 16 });
      }),
    );
  });
  if (fit.net)
    k.at([sashes.length > 1 ? (-w / 2 + profile + cell / 2) * inside : 0, 0, z - inside * (depth / 2 + 0.008)], () => {
      ring(k, "main", cell + 0.03, ih + 0.03, y0 - 0.015, 0.02, 0.012, 0, 0.002);
      k.box("net", [0, y0, 0], [cell, ih, 0.001], 0.0002);
    });
  if (fit.valve) k.box("main", [0, sill + h - profile * 0.75, z + inside * (depth / 2 + 0.012)], [Math.min(0.36, cell * 0.7), 0.024, 0.024], 0.005, { steps: 3 });
  if (style === "french") {
    const out = -inside * (thickness / 2 + 0.05);
    for (let i = 0; i <= Math.round(w / 0.11); i++) k.cyl("railing", [-w / 2 + 0.02 + (i * (w - 0.04)) / Math.round(w / 0.11), sill, out], 0.007, 1.0, { sides: 14 });
    k.box("railing", [0, sill + 1, out], [w, 0.03, 0.045], 0.005);
  }
  reveals(k, o, fit, { thickness, inside, z });
  return k.finish();
}

function reveals(k, { width: w, height: h, sill }, fit, { thickness, inside, z }) {
  const half = fit.depth / 2;
  const within = Math.max(0, thickness / 2 - inside * z - half);
  const middle = z + inside * (half + within / 2);
  if (fit.reveal !== "paint" && within > 0.01) {
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.005), sill, middle], [0.01, h, within], 0.001);
    k.box("main", [0, sill + h - 0.01, middle], [w - 0.02, 0.01, within], 0.001);
    casingAround(k, { form: fit.reveal === "wood" ? "step" : "flat", a: w / 2 - 0.008, top: sill + h - 0.008, w: fit.reveal === "wood" ? 0.07 : 0.03, t: fit.reveal === "wood" ? 0.014 : 0.006,
      z: (inside * thickness) / 2, turn: inside > 0 ? 0 : 180, foot: sill });
  }
  if (sill > 0.12) {
    const board = within + fit.board;
    k.box("sill", [0, sill - fit.boardT + 0.004, z + inside * (half + board / 2)], [w + (fit.board > 0.005 ? 2 * fit.boardW : 0), fit.boardT, board], Math.min(0.008, fit.boardT * 0.4), { steps: 4, grain: "x" });
  }
  const out = Math.max(0.03, thickness / 2 + inside * z - 0.02);
  k.at([0, sill - 0.004, z - inside * (half + out / 2 + 0.015)], () => k.box("drip", [0, -0.004, 0], [w, 0.003, out + 0.05], 0.0008), { rx: inside * 6 });
}
