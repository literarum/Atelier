/** Столовая посуда поштучно: тарелки, миски, чашки, бокалы, приборы, графины, скатерти. */
import { ellipse, roundedRect } from "../geometry.js";

/** Чем налито: материал напитка. */
const DRINKS = { water: "water", wine: "pipered", coffee: "bark", tea: "firebrick", milk: "ivory" };
const TAU = Math.PI * 2;
/** Замкнутый контур, разбитый на n равных шагов. */
function along(line, n) {
  const far = [0];
  line.forEach(([x, z], i) => { const [a, b] = line[(i + 1) % line.length]; far.push(far[i] + Math.hypot(a - x, b - z)); });
  let i = 0;
  return Array.from({ length: n }, (_, step) => {
    const s = (far.at(-1) * step) / n;
    while (far[i + 1] < s) i++;
    const f = (s - far[i]) / (far[i + 1] - far[i]);
    const [[x, z], [a, b]] = [line[i], line[(i + 1) % line.length]];
    return [x + (a - x) * f, z + (b - z) * f];
  });
}

/** Профиль тарелки от центра наружу и обратно: r — радиус, h — высота борта. */
const PROFILES = {
  flat: (r, h) => [[0, 0.0015], [r * 0.56, 0.0015], [r * 0.56, 0], [r * 0.61, 0], [r * 0.66, 0.004], [r * 0.98, h * 0.94], [r, h * 0.97], [r * 0.985, h], [r * 0.66, 0.0088], [r * 0.6, 0.0062], [0, 0.006]],
  coupe: (r, h) => [[0, 0.0015], [r * 0.5, 0.0015], [r * 0.5, 0], [r * 0.55, 0], [r * 0.8, h * 0.24], [r * 0.97, h * 0.72], [r, h * 0.97], [r * 0.985, h], [r * 0.93, h * 0.72], [r * 0.76, 0.0085], [r * 0.5,
    0.006], [0, 0.0055]],
  deep: (r, h) => [[0, 0.0015], [r * 0.46, 0.0015], [r * 0.46, 0], [r * 0.51, 0], [r * 0.68, h * 0.62], [r * 0.98, h * 0.92], [r, h * 0.97], [r * 0.985, h], [r * 0.68, h * 0.8], [r * 0.6, h * 0.55], [r * 0.46,
    0.0065], [0, 0.006]],
  bowl: (r, h) => [[0, 0.003], [r * 0.4, 0.003], [r * 0.4, 0], [r * 0.48, 0], [r * 0.72, h * 0.2], [r * 0.93, h * 0.56], [r, h * 0.98], [r * 0.985, h], [r * 0.955, h * 0.98], [r * 0.88, h * 0.56], [r * 0.66,
    h * 0.22], [r * 0.4, 0.0085], [0, 0.008]],
};
/** Стопка одинаковых тарелок; у квадратной — ступени из скруглённых плит. */
function dishes(k, { w, d, h }, p, form) {
  const n = p.n ?? 1;
  const r = Math.min(w, d) / 2;
  const gap = form === "bowl" ? 0.018 : 0.0075;
  const own = Math.max(0.008, h - gap * (n - 1));
  for (let i = 0; i < n; i++) k.at([0, i * gap, 0], () => {
    if (form === "square") {
      k.slab("main", [0, 0, 0], roundedRect(w * 0.66, d * 0.66, 0.02), 0.005, { r: 0.0015 });
      k.slab("main", [0, 0.0045, 0], roundedRect(w, d, 0.024), 0.004, { r: 0.0018, steps: 3 });
k.tube("main", roundedRect(w - 0.012, d - 0.012, 0.019).map(([x, z]) => [x, 0.0095, z]), 0.0042, { closed: true, sides: 16 });
      return;
    }
    k.lathe("main", [0, 0, 0], PROFILES[form](r, own), { sides: 96, smooth: 3 });
    if (p.rim) k.tube("metal", ellipse(r * 0.991, r * 0.991, 96).map(([x, z]) => [x, own - 0.0003, z]), 0.0011, { closed: true, sides: 8 });
    if (p.band) k.lathe("accent", [0, 0, 0], [[r * 0.8, own * (form === "bowl" ? 0.36 : 0.6)], [r * 0.93, own * (form === "bowl" ? 0.62 : 0.9)], [r * 0.925, own * (form === "bowl" ? 0.63 : 0.93)], [r * 0.79,
      own * (form === "bowl" ? 0.38 : 0.62)]], { sides: 96 });
  });
  return own;
}
/** Прибор лежит вдоль z, ручкой к себе. Черенок сужается к шейке. */
function utensil(k, kind, long, p) {
  const s = long / 0.2;
  const grip = p.grip ?? "steel";
  const slot = grip === "color" ? "accent" : grip === "wood" ? "legs" : "metal";
  k.at([0, 0, 0], () => {
    k.slab(slot, [0, 0, 0.055], [...ellipse(0.0085, 0.045, 40)], 0.0034, { r: 0.0014, steps: 3 });
    k.box("metal", [0, 0.0006, -0.005], [0.0058, 0.0024, 0.062], 0.001, { steps: 3 });
    if (kind === "fork") {
      k.slab("metal", [0, 0.0006, -0.043], roundedRect(0.024, 0.026, 0.009), 0.0022, { r: 0.0009 });
      for (let i = 0; i < 4; i++) k.box("metal", [-0.0099 + i * 0.0066, 0.0006, -0.071], [0.003, 0.002, 0.044], 0.0009);
    }
    if (kind === "knife") k.slab("metal", [0.002, 0.0008, -0.067], [[-0.0095, 0.045], [0.0055, 0.045], [0.0072, 0], [0.006, -0.042], [0.001, -0.05], [-0.006, -0.046], [-0.0092, -0.034]], 0.0016, { r: 0.0005 });
  }, { s });
}
/** Ложка: чаша вытянута вдоль черенка, поэтому собирается отдельно. */
function spoon(k, long, p) {
  const s = long / 0.2;
  k.at([0, 0, 0], () => utensil(k, "handle", 0.2, p), { s });
  k.at([0, 0, -0.056 * s], () => k.lathe("metal", [0, 0.0066, 0], [[0, -0.0066], [0.009, -0.0058], [0.015, -0.003], [0.018, 0], [0.0172, 0.0005], [0.0142, -0.002], [0.0085, -0.0046], [0, -0.0054]], { sides: 48,
    smooth: 3 }), { s: [s, s, s * 1.55] });
}
const lay = (k, kind, long, p) => (kind === "spoon" ? spoon(k, long, p) : utensil(k, kind, long, p));

/** Профиль стекла: снаружи вверх, внутри вниз. top и low — радиусы. */
const GLASSES = {
  tumbler: (r, h) => ({ outer: [[0, 0], [r * 0.8, 0], [r * 0.84, 0.002], [r, h]], inner: [[r * 0.965, h], [r * 0.8, 0.011], [r * 0.7, 0.008], [0, 0.007]], low: 0.009, wide: (t) => r * (0.8 + 0.165 * t) }),
  highball: (r, h) => ({ outer: [[0, 0], [r * 0.93, 0], [r * 0.96, 0.002], [r, h]], inner: [[r * 0.965, h], [r * 0.92, 0.014], [r * 0.8, 0.01], [0, 0.009]], low: 0.012, wide: (t) => r * (0.92 + 0.045 * t) }),
  wine: (r, h) => stemmed(r, h, 0.46, [[0.3, 0.02], [0.82, 0.16], [1, 0.38], [0.98, 0.58], [0.76, 1]], 0.4),
  flute: (r, h) => stemmed(r, h, 0.4, [[0.34, 0.03], [0.8, 0.22], [1, 0.52], [0.96, 0.75], [0.84, 1]], 0.72),
  martini: (r, h) => stemmed(r, h, 0.58, [[0.08, 0.02], [0.5, 0.5], [1, 1]], 0.72),
  shot: (r, h) => ({ outer: [[0, 0], [r * 0.72, 0], [r * 0.76, 0.002], [r, h]], inner: [[r * 0.94, h], [r * 0.7, h * 0.26], [r * 0.6, h * 0.22], [0, h * 0.21]], low: h * 0.24, wide: (t) => r * (0.7 + 0.24 * t) }),
};
/** Бокал на ножке: stem — доля высоты под чашей, cup — точки чаши [радиус, высота], level — докуда налито. */
function stemmed(r, h, stem, cup, level) {
  const y = h * stem;
  const tall = h - y;
  const at = ([q, t]) => [r * q, y + tall * t];
  const foot = r * 0.92;
  return {
    outer: [[0, 0], [foot, 0], [foot, 0.0016], [foot * 0.5, 0.005], [0.0052, 0.013], [0.0036, y * 0.4], [0.0036, y * 0.86], [0.0065, y], ...cup.map(at)],
    inner: [...cup.toReversed().map(([q, t]) => [Math.max(0.001, r * q - 0.0013), y + tall * t + (t === 1 ? 0 : 0.0016)]), [0, y + tall * cup[0][1] + 0.0014]],
    low: y + tall * cup[0][1] + 0.0024, level,
    wide: (t) => { const i = Math.max(1, cup.findIndex(([, v]) => v >= t * (1 - cup[0][1]) + cup[0][1])); const [a, b] = [cup[i - 1], cup[i]]; const f = Math.min(1, Math.max(0,
      (t * (1 - cup[0][1]) + cup[0][1] - a[1]) / (b[1] - a[1]))); return r * (a[0] + (b[0] - a[0]) * f) - 0.0017; },
  };
}
function glass(k, r, h, form, drink, p) {
  const { outer, inner, low, wide, level = 0.72 } = (GLASSES[form] ?? GLASSES.tumbler)(r, h);
  k.lathe(p.tint ? "smoke" : "clearware", [0, 0, 0], [...outer, ...inner], { sides: 72, smooth: form === "wine" || form === "flute" ? 3 : undefined });
  if (p.rim) k.tube("metal", ellipse(outer.at(-1)[0] - 0.0006, outer.at(-1)[0] - 0.0006, 72).map(([x, z]) => [x, h, z]), 0.0009, { closed: true, sides: 8 });
  const slot = DRINKS[drink];
  if (!slot) return;
  const top = low + (h - low) * level;
  const steps = 20;
  k.lathe(slot, [0, 0, 0], [[0, low], ...Array.from({ length: steps }, (_, i) => [Math.max(0.001, wide((level * (i + 0.4)) / (steps - 0.6))), low + ((top - low) * i) / (steps - 1)]), [0, top]], { sides: 72 });
}
/** Ушко чашки: петля из трубки, приплюснутая у стенки. */
const ear = (k, x, y, tall, out, r = 0.0045, slot = "main") => k.tube(slot, Array.from({ length: 33 }, (_, i) => {
  const a = (0.5 - i / 32) * Math.PI;
  return [x - 0.003 + Math.cos(a) ** 0.7 * out, y + Math.sin(a) * tall * 0.44 + Math.cos(a) * tall * 0.05, 0];
}), r, { sides: 20 });

const KINDS = {
  plate: (k, o, p) => { const own = dishes(k, o, p, p.form ?? "flat"); if (p.napkin) k.box("accent2", [0, (p.form === "deep" ? own * 0.8 : 0.0088) + 0.0075 * ((p.n ?? 1) - 1), 0], [o.w * 0.2, 0.005, o.d * 0.62],
    0.002, { steps: 3 }); },
  bowl(k, o, p) {
    dishes(k, o, p, "bowl");
    const y = 0.018 * ((p.n ?? 1) - 1);
    const h = o.h - y;
    if (p.food === "salad") for (let i = 0; i < 26; i++) {
      const [a, q] = [i * 2.4, Math.sqrt((i + 0.5) / 26) * 0.66];
      k.ball(["leaf", "leaf", "pipered", "stem", "ivory"][i % 5], [Math.cos(a) * q * o.w * 0.5, y + h * (0.68 + 0.18 * (1 - q)), Math.sin(a) * q * o.w * 0.5], [o.w * 0.11, h * 0.16, o.w * 0.09], { sides: 18, rows: 12 });
    }
    if (p.food === "salad") k.lathe("leaf", [0, y, 0], [[0, h * 0.12], [o.w * 0.3, h * 0.26], [o.w * 0.432, h * 0.6], [o.w * 0.3, h * 0.72], [0, h * 0.8]], { sides: 40 });
    if (p.food === "soup") k.lathe("firebrick", [0, y, 0], [[0, h * 0.14], [o.w * 0.3, h * 0.26], [o.w * 0.432, h * 0.62], [0, h * 0.622]], { sides: 64 });
    if (p.food === "soup") for (let i = 0; i < 9; i++) k.cyl(i % 2 ? "leaf" : "stem", [Math.cos(i * 2.2) * o.w * 0.045 * Math.sqrt(i + 1) * 0.9, y + h * 0.62,
      Math.sin(i * 2.2) * o.w * 0.045 * Math.sqrt(i + 1) * 0.9], 0.004, 0.0012, { sides: 14 });
  },
  cup(k, { w, d, h }, p) {
    const saucer = p.saucer !== false;
    const straight = p.form === "straight" || p.form === "mug";
    const base = saucer ? 0.0075 : 0;
    const tall = h - base;
    const r = saucer ? Math.min(w, d) * (p.form === "espresso" ? 0.25 : 0.29) : Math.min(d / 2, w * 0.36);
    const x = saucer ? 0 : -(w / 2 - r);
    if (saucer) k.lathe("main", [0, 0, 0], PROFILES.coupe(Math.min(w, d) / 2, 0.018), { sides: 88, smooth: 3 });
    const wall = straight ? [[0, 0.002], [r * 0.86, 0.002], [r * 0.86, 0], [r * 0.93, 0], [r, 0.006], [r, tall - 0.001], [r - 0.0015, tall], [r - 0.0035, tall - 0.001], [r - 0.004, 0.012], [r * 0.8, 0.0075], [0, 0.007]]
      : [[0, 0.002], [r * 0.5, 0.002], [r * 0.5, 0], [r * 0.58, 0], [r * 0.68, tall * 0.12], [r * 0.92, tall * 0.44], [r, tall * 0.98], [r * 0.985, tall], [r * 0.94, tall * 0.96], [r * 0.86, tall * 0.44],
        [r * 0.6, tall * 0.15], [0, tall * 0.12]];
    k.at([x, base, 0], () => {
      k.lathe("main", [0, 0, 0], wall, { sides: 80, smooth: straight ? undefined : 3 });
      if (p.handle !== false) ear(k, r * (straight ? 1 : 0.93), tall * 0.56, tall * 0.72, straight ? Math.min(0.03, w - r * 2 + 0.002) : r * 0.52, straight ? 0.0052 : 0.0036);
      if (p.rim) k.tube("metal", ellipse(r * 0.985, r * 0.985, 80).map(([a, b]) => [a, tall - 0.0002, b]), 0.001, { closed: true, sides: 8 });
      if (p.band) k.lathe("accent", [0, 0, 0], [[r * (straight ? 1 : 0.86), tall * 0.34], [r * (straight ? 1.004 : 0.965), tall * 0.64], [r * 0.95, tall * 0.62], [r * 0.85, tall * 0.36]], { sides: 80 });
      const drink = DRINKS[p.drink];
      if (drink) k.lathe(drink, [0, 0, 0], straight ? [[0, 0.01], [r - 0.0044, 0.0125], [r - 0.004, tall * 0.8], [0, tall * 0.8]] : [[0, tall * 0.14], [r * 0.62, tall * 0.18], [r * 0.87, tall * 0.46],
        [r * 0.922, tall * 0.82], [0, tall * 0.82]], { sides: 64 });
    });
    if (p.spoon && saucer) k.at([-r * 1.28, 0.0172, 0.006], () => spoon(k, 0.12, p), { ry: 8 });
  },
  glass(k, { w, d, h }, p) {
    const n = p.n ?? 1;
    const rows = n > 3 ? 2 : 1;
    const cols = Math.ceil(n / rows);
    const r = Math.min(w / cols, d / rows) / 2 - (n > 1 ? 0.003 : 0);
    for (let i = 0; i < n; i++) {
      const [c, q] = [i % cols, Math.floor(i / cols)];
      k.at([(c - (cols - 1) / 2) * (w / cols), 0, rows > 1 ? (q - 0.5) * (d / rows) : 0], () => glass(k, r, h, p.form ?? "tumbler", p.drink ?? "none", p));
    }
  },
  cutlery(k, { w, d }, p) {
    const n = p.n ?? 1;
    const sets = p.form === "set" || !p.form ? ["fork", "knife", "spoon"] : [p.form];
    const all = Array.from({ length: n }, () => sets).flat();
    if (p.napkin) k.box("accent", [0, 0, 0], [w, 0.0035, d], 0.0015, { steps: 3 });
    all.forEach((kind, i) => k.at([all.length > 1 ? -w / 2 + (w * (i + 0.5)) / all.length : 0, p.napkin ? 0.0033 : 0, 0], () => lay(k, kind, d * (p.napkin ? 0.92 : 1) * 0.985, p)));
  },
  jug(k, { w, d, h }, p) {
    const r = Math.min(d / 2, w * 0.42);
    const slot = p.solid ? "main" : "clearware";
    const x = p.form === "pitcher" ? -(w / 2 - r) : 0;
    const shape = p.form === "pitcher" ? [[r * 0.82, 0], [r * 0.9, 0.004], [r, h * 0.3], [r * 0.9, h * 0.62], [r * 0.72, h * 0.8], [r * 0.8, h]]
      : [[r * 0.94, 0], [r, 0.006], [r * 0.96, h * 0.22], [r * 0.5, h * 0.52], [r * 0.32, h * 0.72], [r * 0.34, h * 0.86], [r * 0.46, h * (p.lid ? 0.93 : 1)]];
    k.at([x, 0, 0], () => {
      k.lathe(slot, [0, 0, 0], [[0, 0], ...shape, ...shape.slice(1).toReversed().map(([q, y]) => [q - 0.0025, y + (y === shape.at(-1)[1] ? 0 : 0.002)]), [0, 0.0065]], { sides: 80, smooth: 3 });
      if (p.form === "pitcher") ear(k, r * 0.86, h * 0.56, h * 0.62, w - r * 1.86 - 0.004, 0.0065, slot);
      const slotOf = DRINKS[p.drink ?? "water"];
      if (slotOf && !p.solid) {
        const wet = p.form === "pitcher" ? [[0.8, 0.02], [0.96, 0.3], [0.875, 0.58]] : [[0.93, 0.03], [0.93, 0.2], [0.72, 0.36]];
        k.lathe(slotOf, [0, 0, 0], [[0, 0.0075], ...wet.map(([q, t], i) => [r * q, i ? h * t : 0.0085]), [0, h * wet.at(-1)[1]]], { sides: 64, smooth: 3 });
      }
      if (p.lid && p.form !== "pitcher") { k.cyl("legs", [0, h * 0.9, 0], r * 0.33, h * 0.035, { sides: 36 }); k.lathe("legs", [0, h * 0.93, 0], [[0, 0], [r * 0.46, 0], [r * 0.46, h * 0.015], [r * 0.2,
        h * 0.025], [r * 0.24, h * 0.055], [0, h * 0.07]], { sides: 40, smooth: 3 }); }
    });
  },
  /** Сахарница, супница, маслёнка: корпус со съёмной крышкой. */
  pot(k, { w, d, h }, p) {
    if (p.form === "butter") {
      k.slab("legs", [0, 0, 0], roundedRect(w, d, 0.012), 0.014, { r: 0.004, steps: 3 });
      k.box("inside", [0, 0.014, 0], [w * 0.56, h * 0.42, d * 0.5], 0.004, { steps: 3 });
      return k.moves({ kind: "slide", shift: [0, 0.09, 0] }, [0, 0.014, 0], () => { k.box("main", [0, 0, 0], [w * 0.86, h - 0.034, d * 0.82], 0.014, { steps: 5 }); k.cyl("metal", [0, h - 0.035, 0], 0.006, 0.012,
        { sides: 20 }); k.ball("metal", [0, h - 0.02, 0], [0.008, 0.006, 0.008], { sides: 24 }); });
    }
    const r = d / 2;
    const body = h * 0.62;
    k.lathe("main", [0, 0, 0], [[0, 0.003], [r * 0.5, 0.003], [r * 0.52, 0], [r * 0.58, 0], [r * 0.62, h * 0.05], [r * 0.94, h * 0.26], [r, h * 0.42], [r * 0.93, body], [r * 0.89, body], [r * 0.94, h * 0.42],
      [r * 0.88, h * 0.27], [0, h * 0.1]], { sides: 88, smooth: 3 });
    if (p.food !== "none") k.lathe(p.form === "tureen" ? "firebrick" : "ivory", [0, 0, 0], [[0, h * 0.12], [r * 0.86, h * 0.29], [r * 0.92, h * 0.43], [0, h * 0.5]], { sides: 48 });
    if (p.handles !== false) for (const s of [-1, 1]) k.curve("main", [[s * r * 0.95, h * 0.52, 0], [s * (w / 2 - 0.004), h * 0.56, 0], [s * (w / 2 - 0.004), h * 0.4, 0], [s * r * 0.97, h * 0.36, 0]],
      Math.min(0.006, h * 0.03), { sides: 16 });
    k.moves({ kind: "slide", shift: [0, h * 0.7, 0] }, [0, body - 0.001, 0], () => {
      k.lathe("main", [0, 0, 0], [[0, 0.004], [r * 0.88, 0], [r * 0.97, 0], [r * 0.96, h * 0.02], [r * 0.7, h * 0.16], [r * 0.24, h * 0.24], [0, h * 0.25]], { sides: 88, smooth: 3 });
      k.lathe("metal", [0, h * 0.24, 0], [[0, 0], [r * 0.09, 0], [r * 0.07, h * 0.04], [r * 0.16, h * 0.09], [r * 0.1, h * 0.13], [0, h * 0.138]], { sides: 40, smooth: 3 });
    });
    return undefined;
  },
  shakers(k, { w, d, h }, p) {
    for (const s of [-1, 1]) k.at([s * w * 0.25, 0, 0], () => {
      const r = Math.min(w / 4, d / 2) * 0.96;
      const slot = s < 0 ? "main" : "accent";
      if (p.form === "mill") {
        k.lathe(slot, [0, 0, 0], [[0, 0], [r, 0], [r, h * 0.05], [r * 0.72, h * 0.16], [r * 0.6, h * 0.36], [r * 0.82, h * 0.56], [r * 0.8, h * 0.62], [0, h * 0.63]], { sides: 56, smooth: 3 });
        return k.moves({ kind: "turn", axis: "y", angle: 180 }, [0, h * 0.62, 0], () => { k.lathe(slot, [0, 0, 0], [[0, 0], [r * 0.82, 0.001], [r * 0.95, h * 0.14], [r * 0.7, h * 0.28], [0, h * 0.32]], {
          sides: 56, smooth: 3 }); k.ball("metal", [0, h * 0.33, 0], h * 0.045, { sides: 28 }); });
      }
      k.lathe(slot, [0, 0, 0], [[0, 0], [r * 0.9, 0], [r, h * 0.05], [r * 0.92, h * 0.6], [r * 0.72, h * 0.78], [0, h * 0.78]], { sides: 56, smooth: 3 });
      k.lathe("metal", [0, h * 0.77, 0], [[0, 0], [r * 0.75, 0], [r * 0.73, h * 0.1], [r * 0.4, h * 0.21], [0, h * 0.226]], { sides: 56, smooth: 3 });
      for (let i = 0; i < (s < 0 ? 5 : 3); i++) k.cyl("black", [Math.cos(i * 2.1) * r * 0.26 * (i ? 1 : 0), h * 0.984, Math.sin(i * 2.1) * r * 0.26 * (i ? 1 : 0)], 0.0012, 0.0016, { sides: 10 });
      return undefined;
    });
  },
  thermos(k, { w, h }, p) {
    const r = p.handle ? w * 0.36 : w / 2;
    k.at([p.handle ? r - w / 2 : 0, 0, 0], () => {
      k.lathe("main", [0, 0, 0], [[0, 0], [r * 0.96, 0], [r, 0.004], [r, h * 0.68], [r * 0.82, h * 0.76], [0, h * 0.76]], { sides: 72 });
      k.lathe("metal", [0, 0.012, 0], [[r * 0.99, 0], [r * 1.012, 0], [r * 1.012, 0.012], [r * 0.99, 0.012]], { sides: 72 });
      if (p.handle) k.pipe("dark", [[r - 0.003, h * 0.62, 0], [w - r - 0.008, h * 0.62, 0], [w - r - 0.008, h * 0.24, 0], [r - 0.003, h * 0.24, 0]], 0.008, 0.018, { sides: 18 });
      k.inside(() => k.lathe("steel", [0, h * 0.76, 0], [[0, 0], [r * 0.5, 0], [r * 0.5, h * 0.05], [0, h * 0.06]], { sides: 40 }));
      k.moves({ kind: "slide", shift: [0, h * 0.4, 0] }, [0, h * 0.76, 0], () => k.lathe("metal", [0, 0, 0], [[0, 0], [r * 0.84, 0], [r * 0.86, 0.003], [r * 0.8, h * 0.225], [r * 0.74, h * 0.24], [0, h * 0.24]],
        { sides: 72 }));
    });
  },
  /** Салфетка, продетая в кольцо: складки расходятся веером. */
  napkin(k, { w, d, h }, p) {
    const n = 7;
    for (let i = 0; i < n; i++) k.at([0, 0.003 + (i % 2) * 0.004, 0], () => k.sheet("accent", [0, 0, 0], (u, v) => [(u - 0.5) * w, 0.004 + Math.sin(v * Math.PI) * h * 0.24,
      (v - 0.5) * d * 0.34 * (0.35 + 1.3 * Math.abs(u - 0.5))], 20, 10, [w, d]), { ry: (i - 3) * 2.4 });
    if (p.ring !== false) k.lathe("metal", [-0.011, h / 2, 0], [[h * 0.42, 0], [h / 2, 0.001], [h / 2, 0.021], [h * 0.42, 0.022]], { sides: 56, turn: [0, 0, -90] });
  },
  /** Скатерть: верх лежит на столе, свес идёт волнами. o.h — длина свеса. */
  cloth(k, { w, d, h }, p) {
    const round = p.form === "round";
    const drop = Math.min(h, 0.6);
    const flare = 0.02;
    const [a, b] = [w / 2 - flare * 2, d / 2 - flare * 2];
    // Край обходится с равным шагом, а нормаль к нему раздвигает складки.
    const rim = round ? ellipse(a, b, 320) : along(roundedRect(a * 2, b * 2, 0.05), 320);
    const edge = (q) => {
      const i = Math.round(q * 320);
      const [[x, z], [x1, z1], [x2, z2]] = [rim[i % 320], rim[(i + 319) % 320], rim[(i + 1) % 320]];
      const far = Math.hypot(x2 - x1, z2 - z1);
      return [x, z, (z2 - z1) / far, (x1 - x2) / far];
    };
    k.slab("main", [0, h - 0.003, 0], rim, 0.003, { r: 0.001 });
    const waves = Math.round((w + d) * 7);
    const hang = (u, v) => {
      const [x, z, nx, nz] = edge(v);
      const out = flare * u * (1 + Math.sin(v * TAU * waves)) + 0.002;
      return [x + nx * out, h - 0.0015 - u * drop, z + nz * out];
    };
    k.sheet("main", [0, 0, 0], hang, 18, 320, [drop, (w + d) * 2]);
    if (p.border) k.tube("accent", Array.from({ length: 320 }, (_, i) => hang(0.99, i / 320).map((v, q) => (q === 1 ? Math.max(v, h - drop + 0.0045) : v))), 0.005, { closed: true, sides: 8 });
    if (p.runner) k.box("accent2", [0, h, 0], [a * 2, 0.0025, Math.min(0.36, b)], 0.001);
  },
};
export function tableware(k, o, p) {
  (KINDS[p.kind] ?? KINDS.plate)(k, o, p);
}
