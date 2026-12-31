/** Инженерные сети в виде предметов: трубы, узлы учёта, люки, коллекторы, воздуховоды, щиты. Стена — со стороны −z. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";

/** Чем соединяют трубы каждого материала: слот и толщина муфты в долях радиуса. */
const PIPES = {
  pp: { slot: "pipe", joint: "pipe", out: 1.42, long: 2.6 }, steel: { slot: "main", joint: "main", out: 1.3, long: 1.9 }, copper: { slot: "copper", joint: "copper", out: 1.12, long: 1.8 },
  pex: { slot: "main", joint: "metal", out: 1.35, long: 1.7 }, sewer: { slot: "pipegrey", joint: "pipegrey", out: 1.12, long: 1.3 }, inox: { slot: "steel", joint: "metal", out: 1.4, long: 1.6 },
};
/** Хомут: полукольца, винты и шпилька в стену. dir — вдоль чего идёт труба. */
function clamp(k, [x, y, z], r, wall, dir) {
  const loop = ellipse(r + 0.002, r + 0.002, 40);
  const at = ([a, b]) => (dir === "x" ? [x, y + a, z + b] : [x + a, y, z + b]);
  for (const s of [-0.004, 0.004]) k.tube("steel", loop.map(at).map((p) => (dir === "x" ? [p[0] + s, p[1], p[2]] : [p[0], p[1] + s, p[2]])), 0.0022, { closed: true, sides: 8 });
  k.tube("steel", [[x, y, z - r], [x, y, wall]], 0.003, { sides: 8 });
  for (const s of [-1, 1]) k.box("steel", dir === "x" ? [x, y + s * (r + 0.007) - 0.004, z] : [x + s * (r + 0.007), y - 0.006, z], dir === "x" ? [0.012, 0.008, 0.008] : [0.008, 0.012, 0.008], 0.001);
}
/** Муфта на трубе; у стальной — шестигранник с резьбой, у медной — пайка. */
function joint(k, look, [x, y, z], r, dir) {
  const [q, long] = [r * look.out, Math.max(0.016, r * look.long)];
  const hex = look === PIPES.steel || look === PIPES.inox;
  k.cyl(look.joint, dir === "x" ? [x - long / 2, y, z] : [x, y - long / 2, z], q, long, { ...(dir === "x" && { turn: [0, 0, -90] }), sides: hex ? 8 : 32, bevel: q * 0.08 });
}
/** Шаровой кран на горизонтальной (dir x) или вертикальной трубе. color — цвет ручки, kind — lever или wing. */
export function valve(k, [x, y, z], r, dir = "x", color = "pipered", kind = "lever") {
  k.at([x, y, z], () => {
    k.cyl("metal", [-r * 1.7, 0, 0], r * 1.55, r * 3.4, { turn: [0, 0, -90], sides: 28, bevel: r * 0.3 });
    for (const s of [-1, 1]) k.cyl("metal", [s * r * 2.1 - r * 0.6, 0, 0], r * 1.75, r * 1.2, { turn: [0, 0, -90], sides: 6 });
    k.cyl("metal", [0, 0, r * 1.4], r * 0.55, r * 0.9, { turn: [90, 0, 0], sides: 18 });
    if (kind === "wing") for (const s of [-1, 1]) k.box(color, [s * r * 1.1, -r * 0.45, r * 2.4], [r * 2, r * 0.9, r * 0.5], r * 0.2);
    else k.box(color, [r * 2.1, -r * 0.5, r * 2.4], [r * 6, r, r * 0.35], r * 0.16);
    k.cyl("steel", [0, 0, r * 2.6], r * 0.42, r * 0.4, { turn: [90, 0, 0], sides: 6 });
  }, { rz: dir === "x" ? 0 : 90 });
}
/** Цифровой барабан счётчика: окошко с разрядами. */
const digits = (k, [x, y, z], w, n = 8) => {
  k.box("dark", [x, y, z], [w, w * 0.2, 0.0008], 0);
  for (let i = 0; i < n; i++) k.box(i < 5 ? "plate" : "pipered", [x - w * 0.43 + (w * 0.86 * i) / (n - 1), y + w * 0.035, z + 0.0006], [w * 0.075, w * 0.13, 0.0004], 0);
};
/** Квартирный счётчик воды ДУ15: латунный корпус, круглый циферблат лицом к нам, крышка. hot — красное кольцо. */
function waterMeter(k, [x, y, z], hot, long = 0.11) {
  k.at([x, y, z], () => {
    k.cyl("metal", [-long / 2, 0, 0], 0.0105, long, { turn: [0, 0, -90], sides: 24 });
    for (const s of [-1, 1]) k.cyl("metal", [s * (long / 2 - 0.007) - 0.008, 0, 0], 0.0165, 0.016, { turn: [0, 0, -90], sides: 6 });
    k.lathe("metal", [0, 0, -0.004], [[0, 0], [0.03, 0], [0.034, 0.006], [0.034, 0.02]], { turn: [90, 0, 0], sides: 48 });
    k.lathe(hot ? "pipered" : "pipeblue", [0, 0, 0.014], [[0.0355, 0], [0.0365, 0.002], [0.0365, 0.016], [0.034, 0.019]], { turn: [90, 0, 0], sides: 56 });
    k.cyl("plate", [0, 0, 0.0275], 0.033, 0.003, { turn: [90, 0, 0], sides: 48 });
    digits(k, [0, 0.004, 0.0308], 0.042);
    k.tube("dark", ellipse(0.0055, 0.0055, 24).map(([a, b]) => [a - 0.008, b - 0.013, 0.0312]), 0.0004, { closed: true, sides: 4 });
    k.moves(run({ kind: "spin", axis: "z", speed: 2.4 }), [0.01, -0.013, 0.0312], () => { for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.box("dark", [0, -0.005, 0], [0.0018, 0.01, 0.0005], 0), { rz: i * 60 }); });
    k.cyl("clearware", [0, 0, 0.0305], 0.033, 0.002, { turn: [90, 0, 0], sides: 48 });
    // Крышка откинута: видны показания.
    k.at([0, 0.034, 0.033], () => k.moves({ kind: "turn", axis: "x", angle: 112 }, [0, 0, 0], () => k.lathe(hot ? "pipered" : "pipeblue", [0, -0.034, 0], [[0, 0], [0.035, 0], [0.034, 0.003], [0, 0.0035]], {
      turn: [90, 0, 0], sides: 48 })), { rx: -112 });
  });
}
/** Косой фильтр: корпус и стакан вниз. */
const strainer = (k, [x, y, z], r) => {
  k.cyl("metal", [x - r * 1.9, y, z], r * 1.4, r * 3.8, { turn: [0, 0, -90], sides: 6 });
  k.at([x, y, z], () => k.cyl("metal", [0, -r * 4, 0], r * 1.15, r * 3.6, { sides: 24, bevel: r * 0.2 }), { rz: 38 });
  k.at([x, y, z], () => k.cyl("metal", [0, -r * 4.4, 0], r * 1.35, r * 0.9, { sides: 6 }), { rz: 38 });
};
/** Редуктор давления с манометром. */
function reducer(k, [x, y, z], r) {
  k.cyl("metal", [x - r * 1.8, y, z], r * 1.5, r * 3.6, { turn: [0, 0, -90], sides: 28, bevel: r * 0.3 });
  k.lathe("dark", [x, y - r * 5.2, z], [[0, 0], [r * 1.6, 0], [r * 1.75, r * 0.4], [r * 1.75, r * 3], [r * 1.3, r * 4]], { sides: 36 });
  k.cyl("metal", [x, y, z + r], 0.004, 0.012, { turn: [90, 0, 0], sides: 12 });
  k.lathe("dark", [x, y, z + r + 0.01], [[0, 0], [0.019, 0], [0.02, 0.002], [0.02, 0.014], [0.018, 0.015]], { turn: [90, 0, 0], sides: 40 });
  k.cyl("plate", [x, y, z + r + 0.022], 0.018, 0.001, { turn: [90, 0, 0], sides: 36 });
  k.at([x, y, z + r + 0.0235], () => k.box("pipered", [0, 0, 0], [0.0011, 0.014, 0.0005], 0), { rz: 42 });
}

/** Цвет трубы i: в паре вторая — холодная, если труба не металлическая. */
const pipeSlot = (p, look, n, i) => (p.wrap ? "insulation" : n > 1 && !["copper", "inox"].includes(p.pipe) && i % 2 ? "pipeblue" : look.slot);
/** Голая труба: полоса и соединения через шаг. */
function bareLine(k, look, at, own, i, { long, axis, step = 1.2 }) {
  // Полоса на полипропилене отмечает армированную трубу для горячей воды.
  if (look === PIPES.pp) k.tube(i % 2 ? "plate" : "pipered", [at(0), at(1)].map(([x, y, z]) => [x, y, z + own * 0.985]), own * 0.09, { sides: 6 });
  for (let j = 1; j * step < long; j++) joint(k, look, at((j * step) / long), own, axis);
}

const KINDS = {
  /** Прямая труба с муфтами, хомутами и краном. Идёт по длинной стороне. */
  pipe(k, { w, d, h }, p) {
    const look = PIPES[p.pipe] ?? PIPES.pp;
    const flat = w >= h;
    const axis = flat ? "x" : "y";
    const [long, r] = flat ? [w, Math.min(h, d) / 2] : [h, Math.min(w, d) / 2];
    const n = Math.max(1, p.n ?? 1);
    const own = (r / n) * (n > 1 ? 0.62 : 0.72);
    const bore = p.wrap ? own * 1.5 : own;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : (i - (n - 1) / 2) * ((2 * r) / n) * 1;
      const at = (t) => (flat ? [-long / 2 + long * t, h / 2 + off, 0] : [off, long * t, 0]);
      k.tube(pipeSlot(p, look, n, i), [at(0), at(1)], bore, { sides: 32 });
      if (!p.wrap) bareLine(k, look, at, own, i, { long, axis, step: p.step });
      const every = Math.max(2, Math.round(long / 0.8) + 1);
      if (p.clamps !== false) for (let j = 0; j < every; j++) clamp(k, at((j + 0.5) / every), bore, -d / 2, axis);
      if (p.valve) valve(k, at(0.5), own * 0.9, axis, i % 2 ? "pipeblue" : "pipered");
    }
  },
  /** Поворот на 90°: труба выходит снизу и уходит вбок. */
  elbow(k, { w, d, h }, p) {
    const look = PIPES[p.pipe] ?? PIPES.pp;
    const r = d * 0.36;
    k.pipe(look.slot, [[-w / 2 + r, 0, 0], [-w / 2 + r, h - r, 0], [w / 2, h - r, 0]], r, look === PIPES.pex || look === PIPES.copper ? 0.08 : r * 1.4, { sides: 32 });
    joint(k, look, [-w / 2 + r, h - r * 3.6, 0], r, "y");
    joint(k, look, [-w / 2 + r * 3.6, h - r, 0], r, "x");
  },
  /** Стояк: канализация с тройником и ревизией, рядом вода. */
  riser(k, { w, d, h }, p) {
    const r = Math.min(0.055, w * 0.2);
    const x = -w / 2 + r + 0.01;
    const slot = p.pipe === "steel" ? "main" : "pipegrey";
    k.cyl(slot, [x, 0, 0], r, h, { sides: 48 });
    for (const y of [0.32, h * 0.55, h - 0.25]) k.lathe(slot, [x, y, 0], [[r, 0], [r + 0.006, 0.002], [r + 0.007, 0.06], [r + 0.011, 0.062], [r + 0.011, 0.074], [r, 0.076]], { sides: 48 });
    k.at([x, 0.24, 0], () => k.cyl(slot, [0, 0, 0], r * 0.92, 0.2, { sides: 40 }), { rz: -45 });
    k.cyl(slot, [x + 0.12, 0.4, 0], r * 1.08, 0.03, { sides: 40 });
    // Ревизия: крышка на резьбе для прочистки.
    k.lathe(slot, [x, h * 0.42, r * 0.7], [[r * 0.72, 0], [r * 0.72, r * 0.5], [r * 0.6, r * 0.55], [0, r * 0.55]], { turn: [90, 0, 0], sides: 40 });
    k.box(slot, [x, h * 0.42 - 0.005, r * 1.26], [r * 1.1, 0.01, 0.01], 0.002);
    for (const y of [0.9, h - 0.45]) clamp(k, [x, y, 0], r, -d / 2, "y");
    for (const [i, c] of ["pipeblue", "pipered"].entries()) {
      const at = x + r + 0.05 + i * 0.055;
      k.cyl("pipe", [at, 0, -d * 0.12], 0.0165, h, { sides: 28 });
      k.tube(c, [[at, 0, -d * 0.12 + 0.0162], [at, h, -d * 0.12 + 0.0162]], 0.0016, { sides: 6 });
      joint(k, PIPES.pp, [at, 1.05, -d * 0.12], 0.0165, "y");
      k.tube("pipe", [[at, 1.05, -d * 0.12], [at, 1.05, d * 0.3]], 0.0125, { sides: 24 });
      k.at([at, 1.05, d * 0.3], () => valve(k, [0, 0, 0], 0.0095, "x", c), { ry: -90 });
      for (const y of [0.5, h - 0.5]) clamp(k, [at, y, -d * 0.12], 0.0165, -d / 2, "y");
    }
  },
  /** Узел учёта воды: краны, фильтры, редукторы, счётчики и обратные клапаны на холодной и горячей. */
  waternode(k, { w, d, h }, p) {
    const lines = p.lines ?? 2;
    const r = 0.0095;
    for (let i = 0; i < lines; i++) {
      const hot = i % 2 === 1;
      const y = h * (lines === 1 ? 0.55 : 0.74 - i * (0.48 / Math.max(1, lines - 1)));
      k.tube(p.pipe === "copper" ? "copper" : "pipe", [[-w / 2, y, 0], [w / 2, y, 0]], p.pipe === "copper" ? 0.0075 : 0.011, { sides: 24 });
      const parts = [[0.1, "valve"], [0.24, "strainer"], ...(p.reducer === false ? [] : [[0.42, "reducer"]]), [0.66, "meter"], [0.86, "check"]];
      for (const [t, what] of parts) {
        const at = [-w / 2 + w * t, y, 0];
        if (what === "valve") valve(k, at, r, "x", hot ? "pipered" : "pipeblue", p.handle);
        if (what === "strainer") strainer(k, at, r);
        if (what === "reducer") reducer(k, at, r);
        if (what === "meter") waterMeter(k, at, hot, p.long ?? 0.11);
        if (what === "check") k.cyl("metal", [at[0] - 0.02, y, 0], r * 1.7, 0.04, { turn: [0, 0, -90], sides: 6 });
      }
      for (const t of [0.02, 0.97]) clamp(k, [-w / 2 + w * t, y, 0], 0.011, -d / 2, "x");
    }
  },
  watermeter(k, { w, h, d }, p) {
    k.at([0, h * 0.44, -d / 2 + 0.04], () => waterMeter(k, [0, 0, 0], p.hot, w), { s: 1 });
  },
  /** Газовый счётчик: окрашенный кожух с закатанным швом. */
  gasmeter(k, { w, d, h }, p) {
    k.box("uiamber", [w * 0.3, h * 0.24, d * 0.49], [w * 0.16, h * 0.09, 0.0012], 0.0004); k.box("ink", [w * 0.3, h * 0.28, d * 0.49 + 0.0012], [w * 0.09, h * 0.012, 0.0003], 0);
    for (let i = 0; i < 3; i++) k.box("print", [-w * 0.18, h * (0.2 + i * 0.045), d * 0.4902], [w * 0.4, 0.0022, 0.0012], 0);
    if (p.valve !== false) valve(k, [-w * 0.29, h * 0.9, 0], 0.0095, "y", "uiamber", "lever");
    if (p.box) { for (const s of [-1, 1]) k.box("plate", [s * (w / 2 + 0.03), -0.03, 0], [0.004, h + 0.05, d + 0.03], 0.001); k.box("plate", [0, -0.03, -d / 2 - 0.012], [w + 0.06, h + 0.05, 0.004],
      0.001); for (const y of [-0.034, h + 0.02]) k.box("plate", [0, y, 0], [w + 0.064, 0.004, d + 0.03], 0.001); k.moves({ kind: "turn", axis: "y", angle: -110 }, [-w / 2 - 0.03, -0.03, d / 2 + 0.016], () => {
        k.box("plate", [w / 2 + 0.03, 0, 0], [w + 0.06, h + 0.05, 0.004], 0.001); for (let i = 0; i < 5; i++) k.box("dark", [w / 2 + 0.03, 0.03 + i * 0.014, 0.0022], [w * 0.5, 0.006, 0.0006], 0); k.cyl("steel",
          [w + 0.02, h * 0.5, 0.002], 0.009, 0.006, { turn: [90, 0, 0], sides: 24 }); }); }
    k.box("main", [0, 0, d * 0.02], [w, h * 0.78, d * 0.94], 0.028, { steps: 6 });
    k.slab("main", [0, h * 0.4, d * 0.02], roundedRect(w + 0.012, d * 0.94 + 0.012, 0.034), 0.008, { r: 0.002 });
    k.box("plate", [0, h * 0.5, d / 2 - 0.004], [w * 0.62, h * 0.17, 0.012], 0.003);
    digits(k, [0, h * 0.56, d / 2 + 0.0024], w * 0.44);
    for (const s of [-1, 1]) {
      k.cyl("metal", [s * w * 0.29, h * 0.76, 0], 0.0165, 0.03, { sides: 6 });
      if (p.pipes !== false) k.tube("accent", [[s * w * 0.29, h * 0.8, 0], [s * w * 0.29, h, 0]], 0.0115, { sides: 22 });
    }
    k.box("steel", [0, h * 0.7, -d / 2 + 0.004], [w * 0.8, 0.03, 0.008], 0.001);
  },
  /** Газовый кран с трубой и датчиком утечки. */
  gasvalve(k, { w, d, h }, p) {
    k.tube("accent", [[0, 0, 0], [0, h, 0]], 0.0108, { sides: 24 });
    valve(k, [0, h * 0.5, 0], 0.0095, "y", "uiamber", p.handle);
    k.cyl("dark", [0, h * 0.3, 0], 0.0175, 0.05, { sides: 6 });
    clamp(k, [0, h * 0.85, 0], 0.0108, -d / 2, "y");
    if (p.sensor !== false) { k.box("plate", [w * 0.32, h * 0.62, -d / 2 + 0.014], [0.07, 0.1, 0.028], 0.006); k.cyl("leaf", [w * 0.32, h * 0.62 + 0.08, -d / 2 + 0.028], 0.0025, 0.002, { turn: [90, 0, 0], sides: 12 }); }
  },
  /** Ревизионный люк: под плитку, под покраску, металлический с замком, пластиковый. */
  hatch(k, { w, d, h }, p) {
    const kind = p.door ?? "tile";
    const rim = kind === "plastic" ? 0.018 : 0.012;
    const slot = kind === "plastic" ? "plate" : kind === "metal" ? "main" : "steel";
    for (const s of [-1, 1]) {
      k.box(slot, [s * (w / 2 - rim / 2), 0, 0], [rim, h, d], 0.001);
      k.box(slot, [0, s > 0 ? h - rim : 0, 0], [w - rim * 2, rim, d], 0.001);
    }
    k.box("dark", [0, rim, -d / 2 + 0.002], [w - rim * 2, h - rim * 2, 0.003], 0);
    const [dw, dh] = [w - (kind === "tile" ? 0.003 : rim * 1.4), h - (kind === "tile" ? 0.003 : rim * 1.4)];
    const x0 = -dw / 2;
    k.moves(kind === "lift" ? { kind: "slide", shift: [0, 0.02, 0.14] } : { kind: "turn", axis: "y", angle: -108 }, [x0, (h - dh) / 2, d / 2 - 0.002], () => {
      k.box(kind === "plastic" ? "plate" : kind === "metal" ? "main" : "front", [dw / 2, 0, 0.003], [dw, dh, kind === "tile" ? 0.012 : 0.006], kind === "plastic" ? 0.003 : 0.0008);
      if (kind === "tile") {
        k.box("steel", [dw / 2, 0.02, -0.012], [dw - 0.05, dh - 0.04, 0.012], 0.001);
        // Швы раскладки: люк попадает в сетку плитки.
        const nx = Math.max(1, p.tiles ?? 2);
        for (let i = 1; i < nx; i++) k.box("print", [(dw * i) / nx, 0, 0.0088], [0.002, dh, 0.0008], 0);
        for (let i = 1; i < Math.max(1, Math.round((nx * h) / w)); i++) k.box("print", [dw / 2, (dh * i) / Math.max(1, Math.round((nx * h) / w)), 0.0088], [dw, 0.002, 0.0008], 0);
      } else if (kind === "metal") {
        k.cyl("steel", [dw - 0.03, dh / 2, 0.006], 0.011, 0.004, { turn: [90, 0, 0], sides: 30 });
        k.box("dark", [dw - 0.03, dh / 2 - 0.004, 0.0102], [0.002, 0.008, 0.0006], 0);
        k.tube("main", [[0.02, 0.02, 0.006], [dw - 0.02, 0.02, 0.006], [dw - 0.02, dh - 0.02, 0.006], [0.02, dh - 0.02, 0.006]], 0.0018, { closed: true, sides: 8 });
      } else k.box("plate", [dw - 0.022, dh / 2 - 0.02, 0.006], [0.01, 0.04, 0.005], 0.002);
    });
  },
  /** Коллекторный шкаф тёплого пола или воды: гребёнки, расходомеры, насос. */
  manifold(k, { w, d, h }, p) {
    const n = p.n ?? 6;
    const open = p.door === "none";
    k.box("plate", [0, 0, -d / 2 + 0.002], [w, h, 0.004], 0.001);
    for (const s of [-1, 1]) k.box("plate", [s * (w / 2 - 0.002), 0, 0], [0.004, h, d], 0.001);
    for (const y of [0, h - 0.004]) k.box("plate", [0, y, 0], [w - 0.008, 0.004, d], 0.001);
    const content = () => {
      // Кронштейны держат обе гребёнки на задней стенке.
      for (const s of [-1, 1]) k.box("steel", [-w * 0.06 + (s < 0 ? -0.02 : Math.min(0.05, (w * 0.6) / n) * (n - 0.6)), h * 0.3, -d / 2 + 0.012], [0.026, h * 0.4, 0.02], 0.002);
      for (const y of [0.62, 0.36]) for (const s of [-1, 1]) k.box("steel", [-w * 0.06 + (s < 0 ? -0.02 : Math.min(0.05, (w * 0.6) / n) * (n - 0.6)), h * y - 0.008, -d / 4], [0.016, 0.016, d / 2], 0.002);
      const pitch = Math.min(0.05, (w * 0.6) / n);
      const x0 = -w * 0.06;
      for (const [y, c] of [[0.62, "pipered"], [0.36, "pipeblue"]]) {
        k.tube("metal", [[x0 - pitch, h * y, 0], [x0 + pitch * n, h * y, 0]], 0.0155, { sides: 28 });
        valve(k, [x0 - pitch * 1.6, h * y, 0], 0.011, "x", c, "wing");
        for (let i = 0; i < n; i++) {
          const x = x0 + pitch * i;
          if (c === "pipered") {
            k.cyl("clearware", [x, h * y + 0.014, 0], 0.0075, 0.045, { sides: 20 });
            k.cyl("pipered", [x, h * y + 0.03, 0], 0.0045, 0.004, { sides: 14 });
          } else k.lathe("plate", [x, h * y + 0.014, 0], [[0.008, 0], [0.0145, 0.006], [0.0135, 0.03], [0, 0.032]], { sides: 24 });
          k.cyl("metal", [x, h * y - 0.045, 0.006], 0.0095, 0.026, { sides: 6 });
          k.curve("copper", [[x, h * y - 0.04, 0.006], [x + (c === "pipered" ? 0.012 : 0), h * y - 0.12, 0.012], [x + (c === "pipered" ? 0.012 : 0), 0.01, 0.012]], 0.008, { sides: 14 });
        }
        k.cyl("metal", [x0 + pitch * (n + 0.2), h * y + 0.01, 0], 0.008, 0.035, { sides: 18 });
      }
      if (p.pump !== false) {
        k.pipe("metal", [[-w * 0.34, h * 0.36, 0], [-w * 0.34, h * 0.62, 0]], 0.0125, 0.01); for (const y of [0.36, 0.62]) k.tube("metal", [[-w * 0.34, h * y, 0], [-w * 0.06 - Math.min(0.05, (w * 0.6) / n),
          h * y, 0]], 0.0125);
        k.cyl("pipered", [-w * 0.34, h * 0.49, 0], 0.045, 0.07, { turn: [90, 0, 0], sides: 40, bevel: 0.006 });
        k.box("dark", [-w * 0.34, h * 0.49 - 0.03, 0.062], [0.075, 0.06, 0.02], 0.004);
      }
    };
    if (open) return content();
    k.inside(content);
    return k.moves({ kind: "turn", axis: "y", angle: -112 }, [-w / 2, 0, d / 2], () => {
      k.box("main", [w / 2, 0, 0.002], [w, h, 0.004], 0.0015);
      k.cyl("steel", [w - 0.03, h / 2, 0.003], 0.01, 0.003, { turn: [90, 0, 0], sides: 26 });
    });
  },
  /** Щиток: рейки с автоматами, счётчик, УЗО и шины. */
  shield(k, { w, d, h }, p) {
    const rows = p.rows ?? Math.max(1, Math.round(h / 0.15) - 1);
    const per = Math.max(4, Math.floor((w - 0.07) / 0.0175));
    k.box("main", [0, 0, -0.004], [w, h, d - 0.008], 0.004);
    const front = d / 2 - 0.008;
    k.inside(() => {
      k.box("plate", [0, 0.012, front - 0.001], [w - 0.03, h - 0.024, 0.003], 0.001);
      for (let r = 0; r < rows; r++) {
        const y = h - 0.05 - (h - 0.06) * ((r + 0.5) / rows) + 0.02;
        for (let i = 0; i < per; i++) {
          const x = -((per - 1) * 0.0175) / 2 + i * 0.0175;
          if (p.meter && r === 0 && i < 6) { if (i === 0) { k.box("print", [x + 0.0437, y - 0.045, front + 0.012], [0.104, 0.09, 0.022], 0.003); k.box("screen", [x + 0.0437, y - 0.005, front + 0.0235], [0.05,
            0.02, 0.001], 0); } continue; }
          const wide = i % 7 === 6 && i + 1 < per;
          k.box("plate", [x, y - 0.04, front + 0.01], [0.0168, 0.08, 0.018], 0.001);
          k.box("plate", [x, y - 0.0225, front + 0.021], [0.0164, 0.045, 0.012], 0.0015);
          k.box(wide ? "pipeblue" : i % 5 === 0 ? "pipered" : "dark", [x, y - 0.002, front + 0.029], [0.009, 0.014, 0.009], 0.002);
        }
        k.box("print", [0, y - 0.052, front + 0.002], [w * 0.8, 0.006, 0.0012], 0);
      }
    });
    if (p.door === "none") return;
    k.moves({ kind: "turn", axis: "y", angle: -115 }, [-w / 2 + 0.004, 0.004, front + 0.004], () => {
      k.box(p.door === "smoke" ? "smoke" : "main", [w / 2 - 0.004, 0, 0.034], [w - 0.008, h - 0.008, 0.005], 0.002);
      for (const x of [0.004, w - 0.012]) k.box("main", [x, 0, 0.016], [0.007, h - 0.008, 0.034], 0.001);
      for (const y of [0, h - 0.015]) k.box("main", [w / 2 - 0.004, y, 0.016], [w - 0.022, 0.007, 0.034], 0.001);
      k.cyl("steel", [w - 0.03, h / 2, 0.036], 0.009, 0.004, { turn: [90, 0, 0], sides: 24 });
      if (p.door !== "smoke") k.sheet("uiamber", [w / 2 - 0.004, h * 0.74, 0.0372], (u, v) => [(v - 0.5) * 0.05 * (1 - u), u * 0.043, 0], 1, 2, [0.04, 0.05]);
    });
  },
  /** Электросчётчик на рейку или в корпусе. */
  powermeter(k, { w, d, h }, p) {
    if (p.rail) k.box("steel", [0, h * 0.42, -d / 2 - 0.001], [w * 1.5, 0.035, 0.002], 0.0004);
    if (p.seal !== false) for (const s of [-1, 1]) { k.curve("steel", [[s * w * 0.4, h * 0.28, d * 0.22], [s * w * 0.42, h * 0.23, d * 0.36], [s * w * 0.39, h * 0.19, d * 0.3]], 0.0005, {
      sides: 5 }); k.cyl("pipeblue", [s * w * 0.39, h * 0.16, d * 0.3], 0.005, 0.003, { turn: [90, 0, 0], sides: 18 }); }
    for (let i = 0; i < 24; i++) k.box("ink", [w * (-0.3 + i * 0.013), h * 0.385, d * 0.39 + 0.0002], [i % 3 ? 0.0006 : 0.0012, h * 0.045, 0.0003], 0);
    for (let i = 0; i < 3; i++) k.box("dark", [w * 0.22, h * (0.38 + i * 0.022), d * 0.39 + 0.0002], [w * 0.26, 0.0012, 0.0003], 0);
    k.box("plate", [0, 0, -d * 0.14], [w, h, d * 0.72], 0.006);
    k.box("print", [0, h * 0.34, d * 0.24], [w * 0.92, h * 0.58, d * 0.3], 0.006);
    k.box("blackglass", [0, h * 0.62, d * 0.39], [w * 0.7, h * 0.2, 0.002], 0.0005);
    k.box("screen", [0, h * 0.655, d * 0.392], [w * 0.56, h * 0.12, 0.0016], 0);
    for (const s of [-1, 1]) k.cyl("plate", [s * w * 0.22, h * 0.47, d * 0.39], 0.007, 0.003, { turn: [90, 0, 0], sides: 24 });
    k.cyl("glowred", [w * 0.36, h * 0.82, d * 0.39], 0.002, 0.0015, { turn: [90, 0, 0], sides: 10 });
    for (let i = 0; i < 4; i++) k.cyl("steel", [-w * 0.33 + i * w * 0.22, h * 0.14, d * 0.22], 0.005, 0.002, { turn: [90, 0, 0], sides: 16 });
  },
  /** Кабель-канал: крышка на защёлке, внутри провода. */
  cableduct(k, { w, d, h }, p) {
    const flat = w >= h;
    const [long, wide] = flat ? [w, h] : [h, w];
    k.at(flat ? [0, 0, 0] : [w / 2, h / 2, 0], () => {
      const y0 = 0;
      if (p.round) k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * long, wide * u, -d / 2 + Math.sin(u * Math.PI) ** 0.6 * d], 14, 1, [wide, long]);
      else {
        k.box("main", [0, y0, -d / 2 + 0.001], [long, wide, 0.002], 0.0003);
        for (const y of [y0, wide - 0.0015]) k.box("main", [0, y, 0], [long, 0.0015, d], 0.0003);
        for (let i = 0; i < 3; i++) k.tube(["cord", "pipeblue", "plate"][i], [[-long / 2, wide * (0.3 + i * 0.2), 0], [long / 2, wide * (0.3 + i * 0.2), 0]], Math.min(0.004, wide * 0.09), { sides: 10 });
        for (const x of [-0.36, 0, 0.36]) k.box("plate", [x * long, wide * 0.2, 0], [0.012, wide * 0.6, d - 0.003], 0);
        k.moves({ kind: "slide", shift: [0, 0, 0.08] }, [0, 0, 0], () => k.box("main", [0, y0 - 0.0008, d / 2], [long, wide + 0.0016, 0.0018], 0.0006));
      }
      const n = p.corners === false ? 0 : 2;
      for (let i = 0; i < n; i++) k.box("main", [(i ? 1 : -1) * (long / 2 - 0.012), -0.0014, 0.0008], [0.024, wide + 0.0028, d + 0.003], 0.0012);
    }, { rz: flat ? 0 : 90 });
  },
  /** Вентиляционная решётка: жалюзи, перфорация или анемостат. */
  grille(k, { w, d, h }, p) {
    if (p.face === "disc") {
      const r = Math.min(w, h) / 2;
      k.lathe("main", [0, h / 2, -d / 2], [[r * 0.64, 0.0005], [r, 0.0005], [r, 0.006], [r * 0.8, 0.014], [r * 0.68, 0.012]], { turn: [90, 0, 0], sides: 64 });
      k.moves(run({ kind: "slide", shift: [0, 0, 0.012] }), [0, h / 2, -d / 2], () => { k.cyl("steel", [0, 0, -0.02], 0.004, 0.03, { turn: [90, 0, 0], sides: 14 }); k.lathe("main", [0, 0, 0.004], [[0, 0],
        [r * 0.4, 0.002], [r * 0.6, 0.012], [r * 0.56, 0.016], [0, 0.017]], { turn: [90, 0,
        0], sides: 64 }); });
      return k.cyl("dark", [0, h / 2, -d / 2], r * 0.66, 0.002, { turn: [90, 0, 0], sides: 48 });
    }
    k.box("dark", [0, 0.012, -d / 2 + 0.001], [w - 0.024, h - 0.024, 0.0015], 0);
    for (const s of [-1, 1]) { k.box("main", [s * (w / 2 - 0.008), 0, 0], [0.016, h, d], 0.0025); k.box("main", [0, s > 0 ? h - 0.016 : 0, 0], [w - 0.032, 0.016, d], 0.0025); }
    const n = Math.max(3, Math.round((h - 0.032) / 0.013));
    if (p.face === "mesh") {
      for (let i = 1; i < (w - 0.032) / 0.009; i++) k.box("main", [-w / 2 + 0.016 + i * 0.009, 0.016, 0], [0.002, h - 0.032, 0.0014], 0);
      for (let i = 1; i < (h - 0.032) / 0.009; i++) k.box("main", [0, 0.016 + i * 0.009, 0], [w - 0.032, 0.002, 0.0012], 0);
    } else for (let i = 0; i < n; i++) k.at([0, 0.016 + ((h - 0.032) * (i + 0.5)) / n, 0], () => k.box("main", [0, -0.0055, 0], [w - 0.03, 0.011, 0.0018], 0.0005), { rx: 34 });
  },
  /** Вытяжной вентилятор: крыльчатка за крышкой, обратный клапан, датчик. */
  fan(k, { w, d, h }, p) {
    const r = Math.min(w, h) / 2;
    k.box("main", [0, 0, -d / 2 + 0.008], [w, h, 0.016], 0.006, { steps: 4 });
    k.cyl("dark", [0, h / 2, -d / 2 + 0.0155], r * 0.72, 0.0012, { turn: [90, 0, 0], sides: 48 });
    k.moves(run({ kind: "spin", axis: "z", speed: 22 }), [0, h / 2, -d / 2 + 0.019], () => { for (let i = 0; i < 7; i++) k.at([0, 0, 0], () => k.box("plate", [0, r * 0.12, 0], [r * 0.26, r * 0.54, 0.0018],
      0.0006, { turn: [0, 26, 0] }), { rz: (i * 360) / 7 }); k.cyl("plate", [0, 0, -0.002], r * 0.17, 0.008, { turn: [90, 0, 0], sides: 28 }); });
    if (p.face === "flat") for (const x of [-1, 1]) for (const y of [0.12, 0.88]) k.cyl("main", [x * w * 0.38, h * y, -d / 2 + 0.014], 0.005, d - 0.022, { turn: [90, 0, 0], sides: 14 });
    if (p.face === "flat") k.box("main", [0, h * 0.05, d / 2 - 0.006], [w * 0.9, h * 0.9, 0.008], 0.003);
    else {
      k.lathe("main", [0, h / 2, -d / 2 + 0.014], [[r * 0.74, 0], [r * 0.86, 0.002], [r * 0.84, d - 0.02], [r * 0.74, d - 0.018]], { turn: [90, 0, 0], sides: 64 });
      for (let i = 1; i < 5; i++) k.tube("main", ellipse((r * 0.76 * i) / 5, (r * 0.76 * i) / 5, 48).map(([a, b]) => [a, h / 2 + b, d / 2 - 0.008]), 0.0016, { closed: true, sides: 7 });
      for (let i = 0; i < 3; i++) k.at([0, h / 2, d / 2 - 0.0085], () => k.box("main", [0, -r * 0.76, 0], [0.004, r * 1.52, 0.0024], 0.0006), { rz: i * 60 });
    }
    k.cyl("glowblue", [w * 0.38, h * 0.08, -d / 2 + 0.0165], 0.0022, 0.001, { turn: [90, 0, 0], sides: 10 });
  },
  /** Воздуховод: круглый спирально-навивной, прямоугольный или гофра. */
  duct(k, { w, d, h }, p) {
    const [r, y] = [Math.min(d, h) / 2, h / 2];
    if (p.face === "rect") {
      k.box("main", [0, 0, 0], [w, h, d], 0.002);
      for (const s of [-1, 0, 1]) k.box("main", [s * (w / 2 - 0.012), -0.004, 0], [0.024, h + 0.008, d + 0.008], 0.001);
    } else if (p.face === "flex") k.tube("steel", Array.from({ length: Math.round(w / 0.006) }, (_, i) => [-w / 2 + i * 0.006, y + 0.02 * Math.sin(i * 0.05), 0]),
      (t) => r * (0.94 + 0.05 * Math.sin(t * Math.round(w / 0.012) * 6.283)), { sides: 32 });
    else {
      k.tube("main", [[-w / 2, y, 0], [w / 2, y, 0]], r, { sides: 48 });
      const n = Math.round(w / 0.1);
      k.tube("main", Array.from({ length: n * 20 + 1 }, (_, i) => [-w / 2 + (w * i) / (n * 20), y + Math.cos((i / 20) * 6.283) * r, Math.sin((i / 20) * 6.283) * r]), 0.0022, { sides: 6 });
    }
    const every = Math.max(2, Math.round(w / 1.2) + 1);
    for (let i = 0; i < every; i++) { const x = -w / 2 + 0.1 + ((w - 0.2) * i) / (every - 1); for (const s of [-1, 1]) k.tube("steel", [[x, y, s * (d / 2 + 0.006)], [x, h + 0.18, s * (d / 2 + 0.006)]], 0.003, {
      sides: 8 }); k.box("steel", [x, p.face === "flex" ? h * 0.03 : -0.008, 0], [0.03, 0.003, d + 0.03], 0.0005); k.tube("steel", [[x, -0.008, -d / 2 - 0.006], [x, y, -d / 2 - 0.006]], 0.003, {
        sides: 8 }); k.tube("steel", [[x, -0.008, d / 2 + 0.006], [x, y, d / 2 + 0.006]], 0.003, { sides: 8 }); }
  },
  /** Сифон: бутылочный, трубный или гофра. */
  siphon(k, { w, d, h }, p) {
    const metal = p.face === "chrome" ? "metal" : "plate";
    k.lathe("steel", [0, h - 0.012, 0], [[0.012, 0.004], [0.033, 0.004], [0.035, 0.01], [0.03, 0.012], [0.012, 0.006]], { sides: 48 });
    k.cyl(metal, [0, h * 0.5, 0], 0.017, h * 0.5 - 0.01, { sides: 32 });
    for (const y of [h * 0.88, h * 0.52]) k.cyl(metal, [0, y, 0], 0.025, 0.02, { sides: 12, bevel: 0.002 });
    if (p.face === "pipe") k.pipe(metal, [[0, h * 0.5, 0], [0, h * 0.1, 0], [w * 0.28, h * 0.1, 0], [w * 0.28, h * 0.42, 0], [w * 0.28, h * 0.42, -d / 2]], 0.0165, 0.045, { sides: 28 });
    else {
      k.lathe(metal, [0, h * 0.08, 0], [[0, 0], [0.024, 0], [0.034, 0.01], [0.036, 0.03], [0.036, h * 0.42], [0.024, h * 0.46]], { sides: 48 });
      k.lathe(metal, [0, h * 0.08, 0], [[0.0365, 0.022], [0.039, 0.024], [0.039, 0.036], [0.0365, 0.038]], { sides: 24 });
      k.pipe(metal, [[0.03, h * 0.44, 0], [w * 0.3, h * 0.44, 0], [w * 0.3, h * 0.44, -d / 2]], 0.0155, 0.04, { sides: 28 });
    }
    k.lathe(metal, [p.face === "pipe" ? w * 0.28 : w * 0.3, h * (p.face === "pipe" ? 0.42 : 0.44), -d / 2], [[0.017, 0], [0.038, 0], [0.037, 0.005], [0.018, 0.012]], { turn: [90, 0, 0], sides: 40 });
  },
  /** Магистральный фильтр: колбы с картриджами. */
  filter(k, { w, h }, p) {
    const n = p.n ?? 3;
    k.box("steel", [0, h * 0.84, -0.066], [w, h * 0.12, 0.004], 0.001); for (let i = 0; i < n; i++) k.box("steel", [-w / 2 + (w * (i + 0.5)) / n, h * 0.85, -0.05], [0.03, h * 0.05, 0.032], 0.002);
    for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, 0], () => {
      const r = Math.min(0.06, (w / n) * 0.44);
      k.lathe(p.face === "steel" ? "steel" : "clearware", [0, 0, 0], [[0, 0], [r * 0.8, 0], [r * 0.92, 0.02], [r, h * 0.72], [r * 1.04, h * 0.74], [0, h * 0.745]], { sides: 44 });
      if (p.face !== "steel") k.cyl("paper", [0, 0.004, 0], r * 0.55, h * 0.74, { sides: 36 });
      k.lathe(["pipeblue", "dark", "plate"][i % 3], [0, h * 0.73, 0], [[r * 1.06, 0], [r * 1.12, 0.006], [r * 1.12, h * 0.1], [r * 0.7, h * 0.15], [0, h * 0.15]], { sides: 44 });
      k.cyl("metal", [-(w / n) / 2, h * 0.82, 0], 0.011, w / n, { turn: [0, 0, -90], sides: 20 });
    });
  },
};
/** kind — ключ KINDS. */
export function pipework(k, o, p) {
  (KINDS[p.kind] ?? KINDS.pipe)(k, o, p);
}
