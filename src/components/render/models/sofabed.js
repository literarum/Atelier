/** Раскладные диваны: каждый механизм двигает свои подушки, внутри — каркас, короб для белья и постель. */
import { sofaFrame } from "../../../services/foldout.js";

const PAD = { r: 0.04, puff: [0.004, 0.02, 0.008], cells: 16 };
const move = (steps) => ({ kind: "steps", group: "bed", steps });

/** Ряд подушек во всю ширину: size — [ширина, толщина, глубина], у вертикальных — [ширина, высота, толщина]. */
function row(k, n, [w, h, d], [x, y, z], own = {}) {
  for (let i = 0; i < n; i++) k.cushion("main", [x - w / 2 + (w * (i + 0.5)) / n, y, z], [w / n - 0.005, h, d], { ...PAD, ...own });
}
/** Спинка из подушек с каркасом внутри: скруглённые низ спинки и край сиденья не оставляют просвета. */
function rest(k, f, n, z, own = { puff: [0.004, 0.012, 0.018] }, thick = f.backD, tall = f.rise, dip = 0.05) {
  row(k, n, [f.inner, tall, thick], [0, f.seat, z], own);
  k.box("main", [0, f.seat - dip, z], [f.inner - 0.004, tall * 0.6, Math.max(0.03, thick > 0.27 ? thick + 0.008 : thick * 0.45)], 0.01);
}
/** Короб для белья: фанерные стенки, дно, одеяло и подушка. */
function linen(k, f, d, top) {
  const [w, z] = [f.inner - 0.03, -d / 2 + f.backD + f.seatD / 2 - 0.02];
  const depth = f.seatD - 0.06;
  const h = top - f.leg;
  if (h < 0.05) return;
  k.box("ply", [0, f.leg, z], [w, 0.01, depth], 0.001);
  for (const s of [-1, 1]) k.box("ply", [s * (w / 2 - 0.009), f.leg, z], [0.018, h, depth], 0.001);
  for (const s of [-1, 1]) k.box("ply", [0, f.leg, z + s * (depth / 2 - 0.009)], [w, h, 0.018], 0.001);
  const soft = Math.min(0.13, h - 0.02);
  if (soft < 0.05) return;
  k.cushion("sheet", [-w * 0.18, f.leg + 0.012, z], [w * 0.5, soft, depth * 0.72], { r: 0.03, puff: [0.01, 0.012, 0.01], wrinkle: 0.004 });
  k.cushion("sheet", [w * 0.3, f.leg + 0.012, z], [Math.min(0.5, w * 0.28), soft, Math.min(0.5, depth * 0.8)], { r: 0.05, puff: [0.01, 0.02, 0.01], wrinkle: 0.003 });
}
const wheels = (k, f, z, y = 0) => {
  for (const s of [-1, 1]) k.cyl("dark", [s * (f.inner / 2 - 0.08) - 0.012, y + 0.022, z], 0.022, 0.024, { turn: [0, 0, -90], sides: 24 });
  for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.08), y + 0.022, z], [0.03, 0.05, 0.02], 0.002);
};
/** Рельсы и рычаги видны в разложенном виде. */
const rails = (k, f, z, len, y) => {
  for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.004), y, z], [0.012, 0.03, len], 0.002);
};

/** Спинка падает вперёд на место сиденья: еврокнижка и пантограф. */
function falls(k, f, n, d, step) {
  const back = -d / 2;
  const shift = f.rise - f.backD;
  const base = f.seat - f.pad;
  k.moves(move([{ shift: [0, 0, shift], from: 0, to: 0.55, arc: step ? 0.09 : 0 }]), [0, 0, 0], () => {
    k.cushion("main", [0, step ? f.leg + 0.02 : 0.05, back + f.backD + f.seatD / 2], [f.inner - 0.006, base - (step ? f.leg + 0.02 : 0.05), f.seatD], { r: 0.015, puff: [0, 0, 0.003] });
    row(k, n, [f.inner, f.pad, f.seatD], [0, base, back + f.backD + f.seatD / 2]);
    if (!step) for (const z of [back + f.backD + 0.08, d / 2 - 0.1]) wheels(k, f, z);
  });
  // Ось падения — у задней стенки на высоте сиденья: тыльная сторона спинки становится спальным местом.
  k.moves(move([{ axis: "x", angle: 90, at: [0, f.seat, back], from: 0.5, to: 1 }]), [0, 0, 0], () => rest(k, f, n, back + f.backD / 2));
  k.box("ply", [0, f.leg, back + 0.01], [f.inner, f.seat - f.leg - f.backD - 0.01, 0.018], 0.001);
  for (const s of [-1, 1]) k.box("ply", [s * (f.inner / 2 - 0.02), f.leg, back + f.backD / 2], [0.03, f.seat - f.leg - f.backD - 0.01, f.backD - 0.03], 0.001);
  rails(k, f, back + d / 2, d - 0.06, f.leg + 0.02);
}
/** Спинка откидывается назад вровень с сиденьем: книжка и клик-кляк. */
function leans(k, f, n, d) {
  const back = -d / 2;
  const hinge = [0, f.seat - f.pad / 2, back + f.backD];
  const base = f.seat - f.pad;
  linen(k, f, d, base);
  k.cushion("main", [0, f.leg, back + d / 2], [f.inner, 0.05, d - 0.02], { r: 0.012, puff: [0, 0, 0] });
  k.box("main", [0, f.leg, d / 2 - 0.02], [f.inner, base - f.leg, 0.03], 0.008);
  k.moves(move([{ axis: "x", angle: -38, at: hinge, from: 0, to: 0.4 }, { axis: "x", angle: 38, at: hinge, from: 0.6, to: 1 }]), [0, 0, 0], () => row(k, n, [f.inner, f.pad, f.seatD], [0, base,
    back + f.backD + f.seatD / 2]));
  k.moves(move([{ axis: "x", angle: -90, at: [0, f.seat, back + f.backD], from: 0.2, to: 0.95 }]), [0, 0, 0], () => rest(k, f, n, back + f.backD / 2));
  for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.025), f.leg + 0.05, hinge[2]], [0.02, base - f.leg - 0.04, 0.09], 0.003);
  // Стойка держит петлю спинки, пластина качается вместе с ней.
  const axis = f.seat - f.backD;
  for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.05), f.leg + 0.05, back + f.backD * 0.6], [0.02, axis - f.leg - 0.045, 0.06], 0.003);
  k.moves(move([{ axis: "x", angle: -90, at: [0, f.seat, back + f.backD], from: 0.2, to: 0.95 }]), [0, 0, 0], () => {
    for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.05), axis, back + f.backD * 0.6], [0.012, f.backD + 0.04, 0.05], 0.002);
  });
}
/** Аккордеон: сиденье уходит вперёд, спинка раскладывается двумя звеньями; оба звена связаны геометрией, а не временем. */
function accordion(k, f, n, d) {
  const back = -d / 2;
  const half = f.backD / 2;
  const base = f.seat - f.pad;
  k.moves(move([{ sway: f.rise * 2 - f.backD, angle: 90 }]), [0, 0, 0], () => {
    k.cushion("main", [0, 0.05, back + f.backD + f.seatD / 2], [f.inner - 0.006, base - 0.05, f.seatD], { r: 0.015, puff: [0, 0, 0.003] });
    row(k, n, [f.inner, f.pad, f.seatD], [0, base, back + f.backD + f.seatD / 2]);
    for (const z of [back + f.backD + 0.08, d / 2 - 0.1]) wheels(k, f, z);
  });
  const own = { puff: [0.003, 0.008, 0.008], r: 0.03 };
  k.moves(move([{ axis: "x", angle: 90, at: [0, f.seat, back] }]), [0, 0, 0], () => rest(k, f, 1, back + half / 2, own, half, f.rise - 0.004, 0.045));
  k.moves(move([{ sway: f.rise * 2 - f.backD, angle: 90 }, { axis: "x", angle: -90, at: [0, f.seat, back + f.backD] }]), [0, 0, 0], () => rest(k, f, 1, back + half * 1.5, own, half, f.rise - 0.004, 0.045));
  for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.014), f.leg, back + 0.05], [0.028, f.seat - f.leg - f.backD, 0.06], 0.002);
  k.box("ply", [0, f.leg, back + 0.014], [f.inner, f.seat - f.leg - f.backD - 0.005, 0.018], 0.001);
  // Пластины петли держат нижнее звено спинки за тыльную сторону.
  for (const s of [-1, 1]) k.box("metal", [s * f.inner * 0.36, f.leg + 0.01, back + half * 0.3], [0.05, f.seat - f.leg - 0.014, half * 0.6], 0.001);
  // Выдвижные направляющие связывают задние опоры с уехавшим вперёд сиденьем.
  const [mid, len] = [back + d / 2, d - 0.08];
  rails(k, f, mid, len, f.leg + 0.02);
  k.moves(move([{ sway: f.rise - f.backD / 2, angle: 90 }]), [0, 0, 0], () => {
    for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.016), f.leg + 0.022, mid], [0.014, 0.026, len], 0.002);
  });
}
/** Второе спальное место спрятано под сиденьем. mode: dolphin — блок выдвигают и поднимают, иначе сиденье уезжает, а блок встаёт на его место. */
function under(k, f, n, d, mode) {
  const back = -d / 2;
  const mid = back + f.backD + f.seatD / 2;
  const base = f.seat - f.pad;
  const thick = Math.max(0.1, Math.min(0.15, base - 0.07));
  const low = base - thick - 0.015;
  rest(k, f, n, back + f.backD / 2);
  // Задняя стенка заходит за подлокотники и держит спинку.
  k.box("ply", [0, f.leg, back + 0.02], [f.inner + 0.05, f.seat - f.leg + 0.02, 0.018], 0.001);
  rails(k, f, mid, f.seatD - 0.04, low - 0.025);
  for (const s of [-1, 1]) k.box("ply", [s * (f.inner / 2 - 0.0055), low - 0.025, mid - 0.02], [0.012, base - low + 0.028, f.seatD - 0.08], 0.001);
  const lift = f.seat - low - thick;
  if (mode === "dolphin") {
    row(k, n, [f.inner, f.pad, f.seatD], [0, base, mid]);
    k.moves(move([{ shift: [0, 0, f.seatD], from: 0, to: 0.6 }, { shift: [0, lift, 0], from: 0.6, to: 1 }]), [0, 0, 0], () => {
      row(k, 1, [f.inner - 0.05, thick, f.seatD - 0.02], [0, low, mid], { puff: [0.003, 0.004, 0.006] });
      k.pipe("accent", [[-0.05, low + thick * 0.5, d / 2 - 0.012], [-0.05, low + thick * 0.2, d / 2 + 0.012], [0.05, low + thick * 0.2, d / 2 + 0.012], [0.05, low + thick * 0.5, d / 2 - 0.012]], 0.006);
    });
    k.moves(move([{ shift: [0, 0, f.seatD], from: 0, to: 0.6 }]), [0, 0, 0], () => {
      for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.07), 0.04, mid], [0.03, 0.03, f.seatD - 0.06], 0.003);
      wheels(k, f, d / 2 - 0.08);
    });
    // Рычаги поднимаются вместе с блоком.
    const [off, arm] = [Math.min(0.18, f.seatD * 0.24), Math.min(0.22, f.seatD * 0.3)];
    for (const z of [mid - off, mid + off]) k.moves(move([{ shift: [0, 0, f.seatD], from: 0, to: 0.6 }, { axis: "x", angle: -62, at: [0, 0.055, z], from: 0.6, to: 1 }]), [0, 0, 0], () => {
      for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.05), 0.05, z + arm / 2 - 0.01], [0.008, 0.02, arm], 0.002);
    });
    return;
  }
  k.moves(move([{ shift: [0, 0, f.seatD], from: 0, to: 0.7, arc: mode === "puma" ? 0.1 : 0 }]), [0, 0, 0], () => {
    row(k, n, [f.inner, f.pad, f.seatD], [0, base, mid]);
    k.box("main", [0, 0.05, d / 2 - 0.02], [f.inner - 0.006, base - 0.05, 0.03], 0.01);
    for (const s of [-1, 1]) k.box("ply", [s * (f.inner / 2 - 0.022), 0.06, mid], [0.022, base - 0.06, f.seatD - 0.05], 0.002);
    if (mode !== "puma") for (const z of [mid - f.seatD * 0.36, mid + f.seatD * 0.36]) wheels(k, f, z);
    for (const s of [-1, 1]) k.box("metal", [s * (f.inner / 2 - 0.016), low - 0.02, mid - f.seatD * 0.35], [0.014, 0.03, f.seatD * 0.5], 0.002);
    if (mode === "puma") k.box("metal", [0, 0.01, d / 2 - 0.07], [f.inner - 0.03, 0.06, 0.03], 0.003);
  });
  k.moves(move([{ shift: [0, lift, 0], from: 0.62, to: 1 }]), [0, 0, 0], () => row(k, n, [f.inner - 0.05, thick, f.seatD - 0.01], [0, low, mid], { puff: [0.004, 0.004, 0.006] }));
}
/** Раскладушка: три звена стального каркаса с тонким матрасом, опоры откидываются сами. */
function cot(k, f, n, d) {
  const back = -d / 2;
  const s = f.seatD - 0.06;
  const [z0, z1] = [back + f.backD + 0.03, back + f.backD + 0.03 + s];
  const w = f.inner - 0.06;
  const base = f.seat - f.pad;
  rest(k, f, n, back + f.backD / 2);
  k.box("ply", [0, f.leg, back + f.backD / 2], [f.inner, 0.018, f.backD], 0.001);
  k.box("ply", [0, f.leg, back + 0.02], [f.inner, f.seat - f.leg + 0.02, 0.018], 0.001);
  // Подушки сиденья снимают и ставят к спинке.
  k.moves(move([{ axis: "x", angle: -78, at: [0, f.seat, back + f.backD + 0.02], from: 0, to: 0.3, arc: 0.12 }, { shift: [0, 0.025, 0], from: 0, to: 0.3 }]), [0, 0, 0], () => row(k, n, [f.inner, f.pad, f.seatD], [0,
    base, back + f.backD + f.seatD / 2]));
  k.box("main", [0, f.leg, d / 2 - 0.02], [f.inner, base - f.leg - 0.02, 0.035], 0.01);
  k.box("ply", [0, f.leg, back + f.backD + f.seatD / 2], [f.inner, 0.008, f.seatD - 0.04], 0.001);
  const pad = 0.045;
  const y0 = Math.max(f.leg + 0.02, base - 3 * pad - 0.04);
  const link = (y, up) => {
    const edge = up ? y : y + pad;
    k.cushion("sheet", [0, y, (z0 + z1) / 2], [w - 0.05, pad, s - 0.01], { r: 0.015, puff: [0.002, 0.003, 0.002] });
    k.tube("metal", [[-w / 2, edge, z0], [w / 2, edge, z0], [w / 2, edge, z1], [-w / 2, edge, z1]], 0.011, { closed: true, sides: 12 });
    for (let i = 1; i < 9; i++) k.tube("metal", [[-w / 2 + (w * i) / 9, edge, z0], [-w / 2 + (w * i) / 9, edge, z1]], 0.0022, { sides: 6 });
  };
  const [ya, yb] = [y0 + pad + 0.006, y0 + 2 * pad + 0.012];
  const second = { axis: "x", angle: 180, at: [0, ya, z1], from: 0.3, to: 0.72 };
  const third = { axis: "x", angle: -180, at: [0, yb, z0], from: 0.62, to: 1 };
  link(y0, true);
  k.moves(move([second]), [0, 0, 0], () => link(ya, false));
  k.moves(move([second, third]), [0, 0, 0], () => link(yb, true));
  const foot = (chain, y, z, up, h) => k.moves(move([...chain, { axis: "x", angle: up ? -90 : 90, at: [0, y, z], from: 0.7, to: 0.95 }]), [0, 0, 0], () => {
    k.tube("metal", [[-w / 2 + 0.03, y, z], [-w / 2 + 0.03, y, z + (up ? -h : h)], [w / 2 - 0.03, y, z + (up ? -h : h)], [w / 2 - 0.03, y, z]], 0.01, { sides: 12 });
  });
  foot([second], ya + pad, z0 + 0.02, false, y0 - 0.004);
  foot([second, third], yb, z1 - 0.02, true, y0 - 0.01);
}
/** Раскладная часть дивана между подлокотниками. */
export function foldingSofa(k, o, p, n) {
  const f = sofaFrame(o, p);
  // Нижняя рама связывает спинку, опоры и направляющие: на ней стоит и диван без подлокотников.
  const [from, to] = [f.inner / 2 - (f.armW ? 0.055 : 0.115), f.inner / 2 + f.armW * 0.5];
  for (const s of [-1, 1]) k.box("ply", [(s * (from + to)) / 2, f.leg - 0.016, 0], [to - from, 0.03, o.d - 0.03], 0.002);
  for (const s of [-1, 1]) k.box("ply", [s * (f.inner / 2 - 0.03), f.leg, -o.d / 2 + 0.035], [0.05, f.seat - f.leg - (["euro", "panto", "accordion"].includes(p.fold) ? f.backD + 0.01 : 0), 0.03], 0.002);
  if (p.fold === "euro" || p.fold === "panto") falls(k, f, n, o.d, p.fold === "panto");
  else if (p.fold === "book" || p.fold === "click") leans(k, f, n, o.d);
  else if (p.fold === "accordion") accordion(k, f, n, o.d);
  else if (p.fold === "cot") cot(k, f, n, o.d);
  else under(k, f, n, o.d, p.fold);
}
/** Подлокотник «клик-кляка» откидывается наружу. */
export const armMotion = (s, x, y) => move([{ axis: "z", angle: s * -70, at: [x, y, 0], from: 0.7, to: 1 }]);
