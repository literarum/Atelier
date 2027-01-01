/** Общие детали дополнений: бирка, шнур и коврик под предметом. */
import { roundedRect } from "../geometry.js";

/** Бирка: место под надпись. Ложится на предмет, какой бы формы он ни был. */
export const tag = (k, at, w = 0.06) => k.press([0, 0, -1], () => label(k, at, w), 0.14);
export const label = (k, [x, y, z], w) => { k.box("wax", [x, y, z], [w, w * 0.62, 0.0014], 0.0005); for (const q of [0.36, 0.24, 0.12]) k.box("print", [x, y + w * q, z + 0.0008], [w * 0.66, 0.0016, 0.0003], 0); };
export const cable = (k, { w, d }, long = 0.8) => k.curve("cord", [[-w * 0.3, 0.03, -d / 2 + 0.01], [-w * 0.35, 0.006, -d / 2 - 0.05], [w * 0.2, 0.004, -d / 2 - long * 0.18], [-w * 0.2, 0.004,
  -d / 2 - long * 0.3], [w * 0.3, 0.004, -d / 2 - long * 0.42]], 0.0036, { sides: 12 });
/** Коврик под предметом: спинка предмета бывает у стены, поэтому весь запас — спереди. */
export const pad = (k, { w, d }, slot = "accent", more = 0.12) => k.slab(slot, [0, -0.0004, Math.max(d * 0.1, more / 2 + 0.002)], roundedRect(w + more, d + more, 0.03), 0.005, { r: 0.002 });
