/** Окна: рама, створки по видам открывания, стеклопакет, раскладка, откосы, подоконник и отлив. */
import { fitOf } from "../../../services/fit.js";
import { sashesOf, styleOf } from "../../../services/openings.js";
import { Kit } from "../kit.js";
import { casingAround } from "./doors.js";
import { ring } from "./frames.js";
import { MULLION, sash, skin } from "./window-parts.js";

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
  // Раздвижным створкам нужны два ряда полозьев: рама глубже.
  const deep = slider ? Math.max(depth, 0.058) + 0.03 : depth;
  ring(k, "main", w, h, sill, profile, deep, z);
  ring(k, "outer", w - 0.004, h - 0.004, sill + 0.002, profile - 0.004, 0.0024, z - inside * (deep / 2 + 0.0004), 0.0008);
  sashes.forEach((type, i) => {
    // Створки считаются слева направо из комнаты.
    const x = inside * (-w / 2 + profile + cell / 2 + i * (cell + gap));
    if (i && gap) {
      const post = x - inside * (cell / 2 + gap / 2);
      k.box("main", [post, y0 - 0.004, z], [gap, ih + 0.008, depth], 0.004, { grain: "y" });
      skin(k, [post, y0 - 0.002], [gap - 0.004, ih + 0.004], z - (inside * depth) / 2, inside);
    }
    sash(k, type, { x, z, y0, w: cell, h: ih, dir, inside, fit, grid: style === "grid", index: i, slider });
  });
  if (fit.net)
    k.at([sashes.length > 1 ? (-w / 2 + profile + cell / 2) * inside : 0, 0, z - inside * (depth / 2 + 0.012)], () => {
      ring(k, "outer", cell + 0.03, ih + 0.03, y0 - 0.015, 0.02, 0.012, 0, 0.002);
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

export function reveals(k, { width: w, height: h, sill }, fit, { thickness, inside, z }) {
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
    const board = within + Math.max(0.002, fit.board);
    k.box("sill", [0, sill - fit.boardT + 0.004, z + inside * (half + board / 2)], [w + (fit.board > 0.005 ? 2 * fit.boardW : 0), fit.boardT, board], Math.min(0.008, fit.boardT * 0.4), { steps: 4, grain: "x" });
  }
  const out = Math.max(0.03, thickness / 2 + inside * z - 0.02);
  k.at([0, sill - 0.004, z - inside * (half + out / 2 + 0.015)], () => k.box("drip", [0, -0.004, 0], [w, 0.003, out + 0.05], 0.0008), { rx: inside * 6 });
}
