/** Мягкие игрушки: медведь, заяц, кот, пёс, лиса, панда, слон, утка, динозавр, акула, осьминог, единорог. */
const TAU = Math.PI * 2;
/** Уши: круглые, длинные, острые, висячие, большие. [форма, размеры] */
const LOOKS = {
  bear: { ears: "round" }, panda: { ears: "round", patch: true, limbs: "dark", earSlot: "dark" }, bunny: { ears: "long", tail: "ball" }, cat: { ears: "sharp", tail: "long", whiskers: true }, dog: { ears: "flop",
    tail: "short", long: true },
  fox: { ears: "sharp", tail: "brush", long: true, limbs: "accent2" }, elephant: { ears: "big", trunk: true }, unicorn: { ears: "sharp", horn: true, tail: "brush", long: true },
};
/** Кисти игрушки ростом h: шар, шнур и пара глаз в долях роста. */
function penOf(k, h) {
  const s = h / 0.5;
  const b = (slot, x, y, z, rx, ry = rx, rz = rx) => k.ball(slot, [x * s, y * s, z * s], [rx * s, ry * s, rz * s], { sides: 36, rows: 24 });
  const line = (slot, pts, r, more) => k.curve(slot, pts.map((q) => q.map((v) => v * s)), typeof r === "function" ? (t) => r(t) * s : r * s, { sides: 20, ...more });
  const eyes = (x, y, z, r = 0.0085) => [-1, 1].forEach((q) => { b("dark", q * x, y, z, r, r, r * 0.7); b("ivory", q * x + r * 0.3, y + r * 0.35, z + r * 0.6, r * 0.25); });
  return { k, s, b, line, eyes };
}
/** Гребень динозавра идёт по затылку, спине и хвосту. */
const spine = (t) => { const line = [[0.475, 0.075], [0.4, 0.012], [0.325, -0.018], [0.25, -0.125], [0.13, -0.2], [0.085, -0.28], [0.055, -0.36]]; const i = Math.min(5,
    Math.floor(t * 6)); const f = t * 6 - i; return [0, 1].map((q) => line[i][q] + (line[i + 1][q] - line[i][q]) * f); };
const FIGURES = {
  octopus({ b, line, eyes }) {
    b("main", 0, 0.32, 0, 0.17, 0.17, 0.16); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + 0.2; line("main", [[Math.cos(a) * 0.08, 0.2, Math.sin(a) * 0.08], [Math.cos(a) * 0.17,
    0.08, Math.sin(a) * 0.17], [Math.cos(a) * 0.25, 0.035, Math.sin(a) * 0.25], [Math.cos(a + 0.2) * 0.28, 0.07, Math.sin(a + 0.2) * 0.28]], (t) => 0.036 * (1 - t * 0.5)); } eyes(0.06, 0.33, 0.148,
      0.013); for (const q of [-1, 1]) b("accent", q * 0.095, 0.29, 0.128, 0.018, 0.011, 0.006); line("dark", [[-0.02, 0.285, 0.158], [0, 0.275, 0.16], [0.02, 0.285, 0.158]], 0.0028);
  },
  shark({ k, s, b, line }) {
    k.sheet("main", [0, 0, 0], (u, v) => { const q = Math.sin(Math.PI * Math.min(1, u ** 0.7 * 0.96 + 0.02)) ** 0.75; return [Math.cos(v * TAU) * 0.15 * q * s,
    (0.16 + Math.sin(v * TAU) * 0.13 * q + u * u * 0.05) * s, (0.42 - u * 0.86) * s]; }, 40, 40, [s, s]); b("ivory", 0, 0.11, 0.1, 0.11, 0.075, 0.24); k.at([0, 0.27 * s, -0.03 * s], () => k.lathe("main", [0, 0,
      0], [[0.07 * s, 0], [0.045 * s, 0.09 * s], [0.012 * s, 0.16 * s], [0, 0.165 * s]], { sides: 28, sz: 0.3, turn: [0, 90, 0] }), { rx: -24 }); for (const q of [-1, 1]) { k.at([q * 0.13 * s, 0.1 * s,
        0.06 * s], () => k.ball("main", [q * 0.06 * s, 0, 0], [0.1 * s, 0.016 * s, 0.05 * s]), { rz: q * -24, ry: q * 24 }); k.at([0, 0.21 * s, -0.42 * s], () => k.ball("main", [0, q * 0.07 * s, 0], [0.016 * s,
          0.09 * s, 0.04 * s]), { rx: q * -26 }); b("dark", q * 0.131, 0.2, 0.2, 0.0145); } line("dark", [[-0.062, 0.1, 0.36], [0, 0.1, 0.388], [0.062, 0.1, 0.36]], 0.003);
  },
  dino({ k, s, b, line, eyes }) {
    b("main", 0, 0.19, -0.02, 0.12, 0.14, 0.15); line("main", [[0, 0.25, 0.04], [0, 0.36, 0.07], [0, 0.42, 0.08]], 0.066); b("main", 0, 0.43, 0.12, 0.075, 0.062, 0.095); line("main", [[0,
    0.14, -0.12], [0, 0.07, -0.25], [0, 0.05, -0.38]], (t) => 0.075 * (1 - t * 0.85)); b("accent", 0, 0.18, 0.055, 0.085, 0.11, 0.085); for (const q of [-1, 1]) { b("main", q * 0.09, 0.05, 0.02, 0.045, 0.055,
      0.075); b("main", q * 0.082, 0.26, 0.105, 0.028, 0.026, 0.06); } eyes(0.052, 0.455, 0.16); for (let i = 0; i < 8; i++) { const t = i / 7; const [y, z] = spine(t); k.at([0, y * s, z * s],
        () => k.lathe("accent", [0, 0, 0], [[0.026 * s, 0], [0, 0.05 * s]], { sides: 14, sz: 0.4, turn: [0, 90, 0] }), { rx: -20 - t * 50 }); }
  },
  duck({ k, s, b, eyes }) {
    b("main", 0, 0.15, 0, 0.14, 0.13, 0.18); b("main", 0, 0.36, 0.08, 0.1); k.at([0, 0.345 * s, 0.17 * s], () => k.ball("accent", [0, 0, 0], [0.05 * s, 0.018 * s,
    0.045 * s])); for (const q of [-1, 1]) { k.at([q * 0.13 * s, 0.17 * s, -0.02 * s], () => k.ball("main", [0, 0, 0], [0.03 * s, 0.075 * s, 0.12 * s]), { rx: 14, rz: q * -10 }); b("accent", q * 0.06, 0.032,
      0.09, 0.045, 0.032, 0.06); } eyes(0.055, 0.39, 0.155); k.at([0, 0.23 * s, -0.17 * s], () => k.ball("main", [0, 0, 0], [0.05 * s, 0.025 * s, 0.06 * s]), { rx: 38 });
  },
};
const EARS = {
  round({ b }, q, ear) {
    b(ear, q * 0.088, 0.458, 0, 0.039, 0.039, 0.02); b(ear === "main" ? "accent" : ear, q * 0.088, 0.456, 0.012, 0.024, 0.024, 0.011);
  },
  long({ k, s }, q) {
    k.at([q * 0.045 * s, 0.45 * s, 0], () => { k.ball("main", [0, 0.09 * s, 0], [0.031 * s, 0.11 * s, 0.015 * s]); k.ball("accent", [0, 0.09 * s, 0.009 * s], [0.018 * s, 0.085 * s,
      0.009 * s]); }, { rz: q * -13, rx: -6 });
  },
  sharp({ k, s }, q) {
    k.at([q * 0.068 * s, 0.445 * s, 0], () => { k.lathe("main", [0, 0, 0], [[0.04 * s, 0], [0.024 * s, 0.045 * s], [0.004 * s, 0.085 * s], [0, 0.086 * s]], { sides: 24,
      sz: 0.5 }); k.lathe("accent", [0, 0.006 * s, 0.009 * s], [[0.025 * s, 0], [0.012 * s, 0.035 * s], [0, 0.06 * s]], { sides: 20, sz: 0.5 }); }, { rz: q * -18 });
  },
  flop({ k, s }, q) {
    k.at([q * 0.1 * s, 0.41 * s, 0], () => k.ball("accent2", [q * 0.014 * s, -0.045 * s, 0], [0.018 * s, 0.075 * s, 0.045 * s]), { rz: q * 12 });
  },
  big({ k, s }, q) {
    k.at([q * 0.1 * s, 0.38 * s, 0], () => { k.ball("main", [q * 0.075 * s, 0, 0], [0.092 * s, 0.1 * s, 0.017 * s]); k.ball("accent", [q * 0.078 * s, -0.002 * s, 0.009 * s], [0.068 * s,
      0.076 * s, 0.011 * s]); }, { ry: q * -28 });
  },
};
const TAILS = {
  ball: ({ b }) => { b("ivory", 0, 0.08, -0.115, 0.042); },
  short: ({ line }) => { line("main", [[0, 0.09, -0.1], [0, 0.16, -0.16], [0, 0.22, -0.16]], (t) => 0.02 * (1 - t * 0.4)); },
  long: ({ line }) => { line("main", [[0, 0.06, -0.1], [0.12, 0.04, -0.17], [0.2, 0.06, -0.08], [0.21, 0.11, 0.02]], 0.0165); },
  brush: ({ b, line }) => { line("main", [[0, 0.07, -0.09], [0.1, 0.08, -0.18], [0.19, 0.16, -0.14]], (t) => 0.026 + 0.032 * Math.sin(t * Math.PI * 0.9)); b("accent", 0.2, 0.18, -0.13, 0.034); },
};
function muzzle({ b, line }, kind, long) {
  b("accent", 0, 0.345, long ? 0.115 : 0.097, 0.046, 0.037, long ? 0.052 : 0.034); b(kind === "bunny" || kind === "cat" ? "bloom" : "dark", 0, 0.366, long ? 0.158 : 0.128, 0.013, 0.01,
    0.008); line("dark", [[-0.018, 0.333, long ? 0.153 : 0.124], [0, 0.342, long ? 0.164 : 0.13], [0.018, 0.333, long ? 0.153 : 0.124]], 0.0016, { sides: 6 });
}
/** Рог единорога и грива по шее. */
function hornAndMane({ k, s, b }) {
  k.at([0, 0.46 * s, 0.05 * s], () => k.sheet("uiamber", [0, 0, 0], (u, v) => {
    const a = v * TAU + u * 9; const r = 0.017 * s * (1 - u) * (0.86 + 0.14 * Math.cos(v * TAU * 3)); return [Math.cos(a) * r, u * 0.11 * s, -Math.sin(a) * r]; }, 30, 30, [0.1, 0.1]), {
      rx: 22 }); for (let i = 0; i < 6; i++) b(i % 2 ? "accent2" : "bloom", 0.012 * (i % 2 ? 1 : -1), 0.465 - i * 0.034, -0.045 - 0.052 * Math.sin(i * 0.5), 0.034);
}
/** Бант на шее. */
function ribbon({ k, s, b }) {
  for (const q of [-1, 1]) k.at([0, 0.272 * s, 0.108 * s], () => k.ball("accent2", [q * 0.032 * s, 0, 0], [0.034 * s, 0.022 * s, 0.012 * s]), { rz: q * 14 }); b("accent2", 0, 0.272, 0.114,
    0.0125); k.tube("accent2", Array.from({ length: 40 }, (_, i) => [Math.cos((i / 40) * TAU) * 0.092 * s, 0.28 * s, 0.01 * s + Math.sin((i / 40) * TAU) * 0.085 * s]), 0.0085 * s, { closed: true, sides: 10 });
}
export function plush(k, o, p) {
  const pen = penOf(k, o.h);
  const kind = p.kind ?? "bear";
  if (FIGURES[kind]) FIGURES[kind](pen);
  else animal(pen, kind, p);
  return k;
}
/** Сидящий зверь: туловище, голова, уши, лапы и хвост по LOOKS. */
function animal(pen, kind, p) {
  const { k, s, b, line, eyes } = pen;
  const look = LOOKS[kind] ?? LOOKS.bear;
  const limb = look.limbs ?? "main";
  b("main", 0, 0.16, 0, 0.13, 0.15, 0.115);
  b("accent", 0, 0.155, 0.035, 0.095, 0.115, 0.09);
  b("main", 0, 0.37, 0.01, 0.112, 0.102, 0.1);
  if (look.patch) for (const q of [-1, 1]) k.at([q * 0.044 * s, 0.385 * s, 0.09 * s], () => k.ball("dark", [0, 0, 0], [0.027 * s, 0.034 * s, 0.014 * s]), { rz: q * 22 });
  if (look.trunk) line("main", [[0, 0.35, 0.09], [0, 0.29, 0.15], [0, 0.22, 0.155], [0, 0.18, 0.19]], (t) => 0.034 * (1 - t * 0.45));
  else muzzle(pen, kind, look.long);
  eyes(0.043, 0.392, 0.1);
  for (const q of [-1, 1]) {
    EARS[look.ears]?.(pen, q, look.earSlot ?? "main");
    b(limb, q * 0.13, 0.2, 0.045, 0.042, 0.085, 0.045);
    b(limb, q * 0.085, 0.048, 0.12, 0.052, 0.05, 0.095);
    b("accent", q * 0.085, 0.052, 0.208, 0.034, 0.034, 0.009);
    if (look.whiskers) for (const t of [-1, 0, 1]) line("dark", [[q * 0.03, 0.348, 0.125], [q * 0.1, 0.348 + t * 0.014, 0.12]], 0.0008, { sides: 5 });
  }
  TAILS[look.tail]?.(pen);
  if (look.horn) hornAndMane(pen);
  if (p.bow !== false) ribbon(pen);
}
