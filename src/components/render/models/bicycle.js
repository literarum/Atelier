/** Велосипеды: городской, женский, горный, шоссейный, детский. */
import { run, wireBasket } from "./carcass.js";
import { ellipse } from "../geometry.js";

/** Велосипед собран из узлов: общие точки рамы — в bike. */
const RISE = { city: "swept", lady: "swept", mtb: "flat", road: "drop", kids: "flat" };
const FAT = { mtb: 0.026, road: 0.0125 };
function bikeOf({ w, h, d }, p) {
  const kind = p.frame ?? "city";
  const r = Math.min(kind === "kids" ? 0.24 : 0.35, w * 0.2, h * 0.36);
  const [back, front] = [-w / 2 + r, w / 2 - r];
  const [bb, seat] = [[-w * 0.05, r * 0.92, 0], [-w * 0.15, h * (kind === "lady" ? 0.66 : 0.74), 0]];
  const [head, neck] = [[w * 0.225, h * (kind === "road" ? 0.76 : 0.78), 0], [w * 0.25, h * 0.66, 0]];
  const tube = kind === "mtb" ? 0.02 : 0.0155;
  return { w, h, d, kind, r, back, front, bb, seat, head, neck, tube, fat: FAT[kind] ?? 0.019, hx: head[0] + 0.05, hy: h * 0.95, bar: p.bar ?? RISE[kind] };
}
function bikeWheel(k, { kind, r, fat }, x, steer) {
  k.at([x, r, 0], () => k.moves(run({ kind: "spin", axis: "z", speed: -8 }), [0, 0, 0], () => {
    k.tube("rubber", ellipse(r - fat, r - fat, 88).map(([a, b]) => [a, b, 0]), fat, { closed: true });
    if (kind === "mtb") for (let i = 0; i < 56; i++) k.at([0, 0, 0], () => k.box("rubber", [((i % 3) - 1) * 0, r - 0.004, ((i % 3) - 1) * 0.013], [0.012, 0.006, 0.009], 0.001), { rz: (i * 360) / 56 });
    k.tube("metal", ellipse(r - fat * 2.1, r - fat * 2.1, 80).map(([a, b]) => [a, b, 0]), 0.0085, { closed: true, flat: 1.4 });
    k.cyl("metal", [0, 0, -0.035], 0.017, 0.07, { turn: [90, 0, 0], sides: 28 }); for (const s of [-1, 1]) k.cyl("metal", [0, 0, s * 0.03 - 0.002], 0.027, 0.004, { turn: [90, 0, 0], sides: 32 });
    // Спицы идут от фланцев втулки по касательной, крест-накрест.
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; const b = a + (i % 4 < 2 ? 0.5 : -0.5); const s = i % 2 ? 1 : -1; k.tube("metal", [[Math.cos(b) * 0.024, Math.sin(b) * 0.024, s * 0.03],
      [Math.cos(a) * (r - fat * 2.2), Math.sin(a) * (r - fat * 2.2), 0]], 0.0009, { sides: 4 }); }
    if (steer || kind !== "city") { k.cyl("steel", [0, 0, -0.0445], 0.075, 0.0018, { turn: [90, 0, 0], sides: 48 }); }
    // Катафоты пристёгнуты к двум спицам.
    for (const i of [3, 17]) { const a = (i / 28) * Math.PI * 2; const b = a + (i % 4 < 2 ? 0.5 : -0.5); const at = [Math.cos, Math.sin].map((f) => f(b) * 0.0096 + f(a) * (r - fat * 2.2) * 0.6);
      k.at([...at, 0.012], () => k.box("uiamber", [0, -0.008, 0], [0.036, 0.016, 0.012], 0.003), { rz: (a * 180) / Math.PI - 90 }); }
  }));
}
function bikeFrame(k, { w, h, kind, r, back, front, bb, seat, head, neck, tube }) {
  k.tube("main", [bb, neck], tube * 1.15); k.tube("main", [bb, seat], tube); k.tube("main", [head, neck], tube * 1.25);
  if (kind === "lady") k.curve("main", [[-w * 0.12, h * 0.5, 0], [w * 0.05, h * 0.44, 0], [neck[0] - 0.004, neck[1] + 0.02, 0]], tube); else k.tube("main", [[seat[0] + 0.006, seat[1] - 0.03, 0], [head[0],
    head[1] - 0.02, 0]], tube);
  for (const s of [-1, 1]) {
    k.pipe("main", [[bb[0], bb[1], s * 0.022], [bb[0] - 0.08, bb[1], s * 0.045], [back, r, s * 0.052]], 0.0095, 0.03);
    k.pipe("main", [[seat[0], seat[1] - 0.03, s * 0.014], [seat[0] - 0.05, seat[1] - 0.09, s * 0.046], [back, r, s * 0.052]], 0.008, 0.03);
    k.pipe(kind === "mtb" ? "dark" : "main", [[neck[0] + 0.004, neck[1] - 0.012, s * 0.03], [neck[0] + 0.02, neck[1] - 0.05, s * 0.05], [front, r, s * 0.052]], kind === "mtb" ? 0.016 : 0.011, 0.03);
    k.cyl("steel", [back, r, s * 0.052 - 0.004], 0.009, 0.008, { turn: [90, 0, 0], sides: 6 }); k.cyl("steel", [front, r, s * 0.052 - 0.004], 0.009, 0.008, { turn: [90, 0, 0], sides: 6 });
  }
  k.box(kind === "mtb" ? "dark" : "main", [neck[0] + 0.004, neck[1] - 0.022, 0], [0.03, 0.022, 0.085], 0.008);
}
function bikeDrive(k, { r, back, bb }) {
  // Привод: звёзды, шатуны, педали, цепь поверху и понизу.
  k.moves(run({ kind: "spin", axis: "z", speed: -4 }), [bb[0], bb[1], 0], () => {
    k.cyl("metal", [0, 0, 0.044], 0.085, 0.004, { turn: [90, 0, 0], sides: 60 }); for (let i = 0; i < 32; i++) k.at([0, 0, 0.044], () => k.box("metal", [0, 0.084, 0.002], [0.007, 0.006, 0.003], 0.0006), {
      rz: i * 11.25 });
    k.cyl("dark", [0, 0, -0.06], 0.018, 0.12, { turn: [90, 0, 0], sides: 24 });
    for (const s of [-1, 1]) k.at([0, 0, s * 0.064], () => { k.box("metal", [0, 0, 0], [0.022, 0.17, 0.012], 0.005); k.box("dark", [0, 0.158, s * 0.052], [0.09, 0.02, 0.085], 0.006); for (const x of [-1,
      1]) k.box("uiamber", [x * 0.0452, 0.163, s * 0.052], [0.001, 0.009, 0.05], 0); }, { rz: s > 0 ? 200 : 20 });
  });
  for (let i = 0; i < 5; i++) k.cyl("steel", [back, r, 0.034 + i * 0.0032], 0.045 - i * 0.006, 0.002, { turn: [90, 0, 0], sides: 40 });
  for (const [a, b] of [[0.084, 0.034], [-0.084, -0.034]]) k.tube("dark", [[bb[0], bb[1] + a, 0.046], [back, r + b, 0.044]], 0.0032, { sides: 6, flat: 1.6 });
}
function saddle(k, { w, h, seat }) {
  k.tube("metal", [[seat[0], seat[1] - 0.02, 0], [seat[0] - w * 0.02, h * 0.9, 0]], 0.0125); k.cyl("dark", [seat[0] - 0.001, seat[1] - 0.012, 0], 0.02, 0.018, { sides: 24 });
  // Седло: широкое сзади, узкий нос; рельсы снизу.
  k.at([seat[0] - w * 0.02, h * 0.9, 0], () => { k.box("steel", [0, -0.012, 0], [0.036, 0.016, 0.05], 0.003); k.slab("leather", [0, 0.012, 0], Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2; const x = Math.cos(a) * 0.135; return [x + 0.02,
    Math.sin(a) * (x < 0 ? 0.075 : 0.075 - 0.055 * Math.min(1, (x / 0.135) * 1.5))]; }), 0.036, { r: 0.016, steps: 5 }); for (const s of [-1, 1]) k.pipe("steel", [[-0.07, 0.014, s * 0.02], [-0.03, -0.004,
      s * 0.02], [0.05, -0.004, s * 0.02], [0.1, 0.014, s * 0.012]], 0.0035, 0.02); });
}
/** Ручки руля стороны s: прямой, городской, шоссейный. */
const GRIPS = {
  flat(k, hx, hy, s, d) {
    k.tube("dark", [[hx, hy, 0], [hx - 0.02, hy + 0.004, s * d * 0.34]], 0.0115); k.tube("rubber", [[hx - 0.02, hy + 0.004, s * d * 0.32], [hx - 0.028, hy + 0.005, s * d / 2]], 0.0155);
  },
  swept(k, hx, hy, s, d) {
    k.pipe("metal", [[hx, hy, 0], [hx + 0.01, hy + 0.03, s * d * 0.22], [hx - 0.05, hy + 0.04, s * d * 0.42], [hx - 0.13, hy + 0.035, s * d * 0.47]], 0.0115, 0.05); k.tube("rubber",
        [[hx - 0.09, hy + 0.0375, s * d * 0.448], [hx - 0.19, hy + 0.032, s * d * 0.485]], 0.0155);
  },
  drop(k, hx, hy, s, d) {
    k.pipe("rubber", [[hx, hy, 0], [hx, hy, s * d * 0.4], [hx + 0.08, hy - 0.01, s * d * 0.44], [hx + 0.09, hy - 0.1, s * d * 0.46], [hx - 0.02, hy - 0.13, s * d * 0.48]], 0.014, 0.04);
  },
};
function handlebar(k, { h, d, head, neck, hx, hy, bar }) {
  k.tube("metal", [[head[0], head[1], 0], [head[0] - 0.006, h * 0.93, 0]], 0.0135); k.tube("dark", [[head[0] - 0.006, h * 0.93, 0], [head[0] + 0.05, h * 0.95, 0]], 0.0145);
  for (const s of [-1, 1]) {
    GRIPS[bar](k, hx, hy, s, d);
    k.at([0, bar === "swept" ? 0.034 : 0, 0], () => k.pipe("dark", [[hx + { swept: -0.02, flat: -0.018, drop: -0.006 }[bar], hy, s * d * 0.3], [hx + 0.05, hy - 0.012, s * d * 0.32], [hx + 0.045, hy - 0.02,
      s * d * 0.46]],
      0.0036, 0.014));
    k.curve("cord", [[hx - 0.004, hy + (bar === "swept" ? 0.034 : 0), s * d * 0.28], [hx + 0.07, hy - 0.08, s * 0.04], [neck[0] + 0.01, neck[1] + 0.02, s * 0.022]], 0.0022, { sides: 6 });
  }
}
function bikeBottle(k, { bb, neck, tube }) {
  // Фляга лежит вдоль нижней трубы в держателе.
  const [dx, dy] = [neck[0] - bb[0], neck[1] - bb[1]];
  const long = Math.hypot(dx, dy);
  k.at([bb[0] + dx * 0.34, bb[1] + dy * 0.34, 0], () => {
    const x = -(tube * 1.15 + 0.04);
    k.lathe("accent", [x, 0, 0], [[0, 0], [0.034, 0], [0.035, 0.1], [0.03, 0.115], [0.034, 0.13], [0.034, 0.16], [0.012, 0.175], [0.012, 0.19], [0, 0.19]], { sides: 32 });
    for (const y of [0.02, 0.09]) k.tube("steel", ellipse(0.037, 0.037, 40).map(([a, b]) => [x + a, y, b]), 0.0025, { closed: true, sides: 8 });
    k.box("steel", [x + 0.038, 0.01, 0], [0.006, 0.12, 0.014], 0.002);
  }, { rz: (-Math.asin(dx / long) * 180) / Math.PI });
}
function bikeExtras(k, { w, h, d, kind, r, back, front, seat, hx, hy }, p) {
  if (p.lights !== false) { k.tube("dark", [[hx - 0.004, hy, 0], [hx + 0.024, hy - 0.055, 0]], 0.005, { sides: 12 }); k.lathe("dark", [hx + 0.018, hy - 0.06, 0], [[0.012, 0], [0.022, 0.03]], { sides: 28,
    turn: [0, 0, -90] }); k.cyl("glow", [hx + 0.047, hy - 0.06, 0], 0.02, 0.002, { turn: [0, 0,
    -90], sides: 28 }); k.box("glowred", [seat[0] - w * 0.01 - 0.016, h * 0.82, 0], [0.012, 0.03, 0.022], 0.004); }
  if (p.fenders ?? kind === "city") for (const x of [back, front]) k.tube("main", Array.from({ length: 26 }, (_, i) => {
    const a = (x === back ? 0.55 : 0.35) + (i / 25) * (x === back ? 2.7 : 2); return [x + Math.cos(a) * (r + 0.022), r + Math.sin(a) * (r + 0.022), 0]; }), 0.0055, { flat: 5 });
  if (p.rack) { for (const s of [-1, 1]) { k.tube("dark", [[back - 0.1, r * 2 + 0.06, s * 0.05], [back + 0.24, r * 2 + 0.06, s * 0.05]], 0.0055); k.tube("dark", [[back, r, s * 0.056], [back - 0.02,
    r * 2 + 0.06, s * 0.05]], 0.0045); } for (let i = 0; i < 5; i++) k.tube("dark", [[back - 0.1 + i * 0.08, r * 2 + 0.06, -0.05], [back - 0.1 + i * 0.08, r * 2 + 0.06, 0.05]], 0.0045); }
  if (p.basket) k.at([hx + 0.13, hy - 0.2, 0], () => wireBasket(k, "dark", [0, 0, 0], [0.24, 0.2, Math.min(0.34, d * 0.7)], 0.035));
}
export function bicycle(k, size, p) {
  const bike = bikeOf(size, p);
  const { w, kind, r, back, front } = bike;
  bikeWheel(k, bike, back, false);
  bikeWheel(k, bike, front, true);
  bikeFrame(k, bike);
  bikeDrive(k, bike);
  saddle(k, bike);
  handlebar(k, bike);
  bikeExtras(k, bike, p);
  if (p.bottle) bikeBottle(k, bike);
  k.tube("dark", [[-w * 0.08, r * 0.8, 0.04], [-w * 0.16, 0.012, 0.14]], 0.007);
  if (kind === "kids") for (const s of [-1, 1]) { k.pipe("metal", [[back, r, s * 0.06], [back, r, s * 0.14], [back, 0.06, s * 0.17]], 0.007, 0.02); k.cyl("rubber", [back, 0.055, s * 0.17 - 0.012], 0.055,
    0.024, { turn: [90, 0, 0], sides: 36 }); }
}
