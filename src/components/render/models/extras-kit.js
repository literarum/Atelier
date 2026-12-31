/** Общие детали дополнений: бирка, шнур и коврик под предметом. */
import { roundedRect } from "../geometry.js";

/** Бирка на бечёвке: место под надпись. */
export const tag = (k, [x, y, z], w = 0.06) => { k.box("wax", [x, y, z], [w, w * 0.62, 0.0014], 0.0005); for (const q of [0.36, 0.24, 0.12]) k.box("print", [x, y + w * q, z + 0.0008], [w * 0.66, 0.0016, 0.0003], 0); };
export const cable = (k, { w, d }, long = 0.8) => k.curve("cord", [[-w * 0.3, 0.03, -d / 2 + 0.01], [-w * 0.35, 0.006, -d / 2 - 0.05], [w * 0.2, 0.004, -d / 2 - long * 0.18], [-w * 0.2, 0.004,
  -d / 2 - long * 0.3], [w * 0.3, 0.004, -d / 2 - long * 0.42]], 0.0036, { sides: 12 });
export const pad = (k, { w, d }, slot = "accent", more = 0.12) => k.slab(slot, [0, -0.0004, d * 0.1], roundedRect(w + more, d + more, 0.03), 0.005, { r: 0.002 });
