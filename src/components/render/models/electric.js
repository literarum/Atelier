/** Розетки, выключатели, датчики и щиты. */

/** Накладка электроточки: 80 × 80 мм, стена со стороны −z. count — модулей в рамке. */
export function electric(k, o, p) {
  const n = p.n ?? 1;
  const S = 0.0805;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.071;
    const z = -o.d / 2;
    k.at([x, S / 2, z], () => {
      const face = 0.0115;
      // Вставка с круглым гнездом: лицо натянуто между квадратом и окружностью, чаша утоплена внутрь.
      const socket = () => {
        const edge = 0.0352;
        k.sheet(
          "plate",
          [0, 0, 0],
          (u, v) => {
            const a = v * Math.PI * 2;
            const q = edge / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
            const r = q + (0.0215 - q) * u;
            return [Math.cos(a) * r, Math.sin(a) * r, face - 0.0006];
          },
          1,
          96,
          [0.05, 0.2],
        );
        k.lathe("plate", [0, 0, face], [[0, -0.0098], [0.0204, -0.0092], [0.0215, -0.0006], [0.0228, 0.0004], [0.0242, -0.0006]], { turn: [90, 0, 0], sides: 64 });
      };
      switch (p.kind) {
        case "outlet":
        case "stove":
        case "waterproof":
          socket();
          for (const s of [-1, 1]) {
            k.cyl("dark", [s * 0.0095, 0, face - 0.0094], 0.0026, 0.0009, { turn: [90, 0, 0], sides: 18 });
            k.box("metal", [0, s * 0.0185 - 0.003, face - 0.0076], [0.006, 0.006, 0.005], 0.001);
          }
          break;
        case "switch":
        case "switch2":
        case "pass": {
          const keys = p.kind === "switch2" ? 2 : 1;
          for (let j = 0; j < keys; j++) k.at([(j - (keys - 1) / 2) * 0.0275, 0, face], () => k.box("plate", [0, -0.0275, 0.0006], [0.055 / keys - 0.0008, 0.055, 0.0045], 0.0009), { rx: 2.4 });
          if (p.kind === "pass") for (const s of [-1, 1]) k.at([0, s * 0.012, face + 0.0032], () => k.cyl("print", [0, 0, 0], 0.004, 0.0003, { turn: [90, 0, 0], sides: 3 }), { rz: s > 0 ? 90 : -90 });
          break;
        }
        case "dimmer":
          k.lathe("plate", [0, 0, face], [[0, 0], [0.019, 0], [0.0185, 0.012], [0.0165, 0.0135], [0, 0.0135]], { turn: [90, 0, 0], sides: 56 });
          break;
        case "thermostat":
          k.box("blackglass", [0, -0.026, face], [0.052, 0.052, 0.003], 0.001);
          k.box("screen", [0, -0.006, face + 0.0012], [0.03, 0.014, 0.0009], 0.0002);
          break;
        case "internet":
        case "tv":
        case "usb":
        case "hdmi": {
          const holes = { internet: [[0, 0.012, 0.012]], tv: [[0, 0.011, 0.011]], usb: [[-0.0085, 0.0058, 0.013], [0.0085, 0.0034, 0.009]], hdmi: [[0, 0.0148, 0.0058]] }[p.kind];
          k.box("plate", [0, -0.0225, face - 0.001], [0.045, 0.045, 0.002], 0.0006);
          for (const [hx, a, b] of holes) k.box("dark", [hx, -b / 2, face], [a, b, 0.0012], 0.0005);
          break;
        }
        default:
          k.cyl("plate", [0, 0, face], 0.02, 0.006, { turn: [90, 0, 0], sides: 48 });
      }
    });
  }
  const w = S + (n - 1) * 0.071;
  const round = ["outlet", "stove", "waterproof"].includes(p.kind);
  if (!round) k.box("plate", [0, 0, -o.d / 2 + 0.0045], [w, S, 0.0095], 0.0028, { steps: 4 });
  else {
    const rim = (S - 0.0704) / 2;
    k.box("plate", [0, 0, -o.d / 2 + 0.001], [w - 0.002, S, 0.0012], 0.0003);
    for (const s of [-1, 1]) {
      k.box("plate", [s * (w / 2 - rim / 2), 0, -o.d / 2 + 0.0055], [rim, S, 0.011], 0.0022, { steps: 4 });
      k.box("plate", [0, s > 0 ? S - rim : 0, -o.d / 2 + 0.0055], [w - rim, rim, 0.011], 0.0022, { steps: 4 });
    }
  }
  if (p.kind === "waterproof") k.box("shadeglass", [0, 0.004, -o.d / 2 + 0.017], [w - 0.008, S - 0.008, 0.008], 0.003, { steps: 4 });
}

/** Датчики, щитки, камеры, видеодомофоны. */
export function device(k, o, p) {
  const { w, d, h } = o;
  switch (p.kind) {
    case "panel":
      k.box("plate", [0, 0, 0], [w, h, d], 0.006);
      k.moves({ kind: "turn", axis: "y", angle: -110 }, [-w / 2 + 0.006, 0.012, d / 2], () => {
        k.box("plate", [w / 2 - 0.006, 0, 0.003], [w - 0.024, h - 0.024, 0.006], 0.0025);
        k.box("metal", [w - 0.05, h * 0.46, 0.006], [0.014, 0.05, 0.006], 0.002);
      });
      break;
    case "intercom":
      k.box("main", [0, 0, 0], [w, h, d], 0.008, { steps: 4 });
      k.box("tv", [0, h * 0.24, d / 2 - 0.0005], [w * 0.88, h * 0.66, 0.0014], 0.0004);
      for (let i = -1; i <= 1; i++) k.cyl("metal", [i * w * 0.2, h * 0.11, d / 2 - 0.001], 0.008, 0.002, { turn: [90, 0, 0], sides: 32 });
      break;
    case "camera":
      k.cyl("main", [0, h - 0.02, 0], w * 0.44, 0.02, { sides: 48 });
      k.ball("main", [0, h * 0.42, 0], w * 0.42, { sides: 48 });
      k.ball("blackglass", [0, h * 0.4, w * 0.16], [w * 0.3, w * 0.3, w * 0.28], { sides: 40 });
      break;
    case "smoke":
    case "motion":
    case "leak":
      k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.3, 0.001], [w * 0.42, h * 0.3], [w * 0.5, h * 0.55], [w * 0.5, h]], { sides: 64 });
      if (p.kind === "motion") k.ball("shade", [0, 0.004, 0], [w * 0.3, h * 0.5, w * 0.3], { to: 0.5 });
      else k.cyl("glowred", [w * 0.2, 0.0012, 0], 0.003, 0.002, { sides: 14 });
      break;
    case "vent":
      k.box("plate", [0, 0, 0], [w, h, d], 0.004);
      for (let i = 0; i < Math.round((h - 0.04) / 0.014); i++) k.at([0, 0.026 + i * 0.014, d / 2 + 0.001], () => k.box("plate", [0, -0.004, 0], [w - 0.036, 0.008, 0.0024], 0.0008), { rx: 32 });
      k.box("dark", [0, 0.018, d / 2 - 0.0012], [w - 0.032, h - 0.036, 0.002], 0.0005);
      break;
    case "meter":
      k.box("plate", [0, 0, 0], [w, h, d], 0.006);
      k.box("screen", [0, h * 0.58, d / 2 - 0.0005], [w * 0.68, h * 0.2, 0.002], 0.0006);
      k.box("dark", [0, h * 0.2, d / 2 - 0.0005], [w * 0.68, h * 0.24, 0.0015], 0.0006);
      break;
    case "collector":
      k.box("plate", [0, 0, 0], [w, h, d], 0.004);
      for (const y of [0.35, 0.68]) {
        k.tube(y > 0.5 ? "pipered" : "pipeblue", [[-w * 0.4, h * y, d / 2 + 0.018], [w * 0.4, h * y, d / 2 + 0.018]], 0.015);
        for (let i = 0; i < 6; i++) k.cyl("metal", [-w * 0.33 + i * w * 0.13, h * y - 0.05, d / 2 + 0.018], 0.0085, 0.1, { sides: 18 });
      }
      break;
    case "plinthoutlet":
      k.box("metal", [0, 0, 0], [w, h, d], 0.004);
      for (let i = 0; i < 3; i++) k.cyl("dark", [-w * 0.3 + i * w * 0.3, h * 0.5, d / 2 - 0.0005], 0.02, 0.0015, { turn: [90, 0, 0], sides: 40 });
      break;
    case "outletpop":
      k.cyl("metal", [0, 0, 0], w / 2, 0.006, { sides: 64 });
      k.cyl("dark", [0, 0.006, 0], w * 0.42, h - 0.012, { sides: 64 });
      k.cyl("metal", [0, h - 0.008, 0], w * 0.45, 0.008, { sides: 64 });
      break;
    default:
      k.box("main", [0, 0, 0], [w, h, d], 0.004);
  }
}
