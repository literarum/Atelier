/** Диваны, кресла, пуфы. Подушки — отдельные мягкие тела, а не сплошной блок. */
import { cornerSeat, legOf } from "../../../services/foldout.js";
import { ellipse } from "../geometry.js";
import { lookOf, seatPillows, throwPillow } from "./pillows.js";
import { armMotion, foldingSofa } from "./sofabed.js";

const STYLES = ["plain", "piped", "boho", "hotel", "round", "bolsters"];
/** Набор подушек, пока его не выбрали: у диванов разного размера он разный, чтобы они не выглядели копиями. */
const styleFor = ({ w, d, h }) => STYLES[Math.round((w * 7 + d * 13 + h * 29) * 10) % STYLES.length];
const count = (p) => (p.pillows === true ? 2 : (p.pillows ?? 0));
/** Перед раскладыванием подушки убирают. */
const foldPillows = (k, o, p, at, span) => k.moves({ kind: "away", group: "bed" }, [0, 0, 0], () =>
  seatPillows(k, { at, span, y: (p.seat ?? 0.42) + 0.012, z: -o.d / 2 + (p.backD ?? 0.2) + 0.022, lean: 1, deep: o.d - (p.backD ?? 0.2) }, count(p), p.pillowStyle ?? styleFor(o)));

/** Механизмы, у которых сиденье выезжает по полу: опора посередине перегородила бы ему дорогу. */
const blocked = ({ fold = "none" }) => !["none", "book", "click", "cot"].includes(fold);
/** Опоры дивана: kind — wood, metal, block, none; free — без опор посередине. */
function supports(k, w, d, h, kind, free) {
  if (kind === "none" || h < 0.02) return k.box("dark", [0, 0, 0], [w - 0.08, h, d - 0.1], 0.004);
  const middle =
    w > 1.9 && !free
      ? [
          [0, 0, d / 2 - 0.08],
          [0, 0, -d / 2 + 0.08],
        ]
      : [];
  const foot = (sx, sz) => {
    if (kind === "wood")
      k.at(
        [0, 0, 0],
        () =>
          k.lathe("legs", [0, 0, 0], [[0, 0], [0.011, 0], [0.013, 0.003], [0.022, h], [0, h]], { sides: 28 }),
        { rx: -sz * 7, rz: sx * 7 },
      );
    else if (kind === "metal")
      k.pipe("legs", [[-0.045, h, 0], [-0.045, 0.006, 0], [0.045, 0.006, 0], [0.045, h, 0]], 0.006, 0.012, { sides: 10 });
    else k.box("legs", [0, 0, 0], [0.06, h, 0.06], 0.004);
  };
  k.legs(w, d, (x, z) => foot(x, z), 0.09);
  return k.each(middle, () => foot(0, 0));
}

/** Каретная стяжка: ромбы набивки с заломами между ними, в углах ромбов — пуговицы. h — высота поля, z — уровень заломов. */
export function tufts(k, w, h, z, step = 0.16, slot = "main") {
  const [nx, ny] = [Math.max(2, Math.round(w / step)), Math.max(2, Math.round(h / (step * 0.8)))];
  const puff = Math.min(0.026, step * 0.17);
  const edge = (t) => Math.min(1, Math.min(t, 1 - t) * 14) ** 0.6;
  k.sheet(slot, [0, 0, 0], (u, v) => {
    const [a, b] = [v * nx - 0.5, (u * ny - 0.5) / 2];
    const swell = Math.abs(Math.sin(Math.PI * (a + b)) * Math.sin(Math.PI * (a - b))) ** 0.4;
    return [(v - 0.5) * w, u * h, z - 0.02 + (0.02 + puff * swell) * Math.min(edge(u), edge(v))];
  }, ny * 9, nx * 14, [h, w]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx - (j % 2); i++)
    k.ball(slot, [-w / 2 + (w * (i + 0.5 + (j % 2) * 0.5)) / nx, h * ((j + 0.5) / ny), z + 0.002], [0.013, 0.013, 0.006], { sides: 16, rows: 8 });
}

function arm(k, style, x, w, h, d, y) {
  if (style === "roll") {
    k.box("main", [x, y, 0], [w * 0.8, h - w * 0.5, d - 0.04], 0.03, { steps: 5 });
    k.cyl("main", [x, y + h - w * 0.55, -d / 2 + 0.02], w * 0.56, d - 0.04, { turn: [90, 0, 0], bevel: 0.02, sides: 36 });
    return;
  }
  const r = { box: 0.018, slim: 0.02, soft: 0.07, pillow: 0.09 }[style] ?? 0.02;
  k.cushion("main", [x, y, 0], [w, h, d - 0.01], { r, puff: style === "box" || style === "slim" ? [0.004, 0.004, 0.003] : [0.018, 0.02, 0.012], wrinkle: 0.001 });
}

const ARM_WIDTH = { none: 0, slim: 0.09, box: 0.16, soft: 0.2, roll: 0.2, pillow: 0.24 };
/** Основные размеры дивана: подлокотники, сиденье, число мест. */
function sofaOf({ w }, p) {
  const legs = legOf(p);
  const style = p.arm ?? "box";
  const armW = style === "none" ? 0 : (p.armW ?? ARM_WIDTH[style]);
  const armH = (p.armH ?? 0.6) - legs;
  const backD = p.backD ?? 0.2;
  const seatY = p.seat ?? 0.42;
  // side: 1 или −1 — подлокотник только с этой стороны, у секций углового дивана.
  const arms = armW ? (p.side ? [p.side] : [-1, 1]) : [];
  const inner = w - arms.length * armW;
  const mid = arms.length === 1 ? (-arms[0] * armW) / 2 : 0;
  const n = p.n ?? Math.max(1, Math.round(inner / 0.75));
  const deck = Math.max(0.08, seatY - legs - 0.17);
  // У каретной стяжки спинка цельная: подушки закрыли бы её.
  return { legs, style, armW, armH, backD, seatY, arms, inner, mid, n, deck, loose: p.loose ?? !p.tufted, foot: p.legs ?? "wood" };
}
export function sofa(k, o, p) {
  const { w, d, h } = o;
  const { legs, style, armW, armH, backD, seatY, arms, inner, mid, n, deck, loose, foot } = sofaOf(o, p);
  supports(k, w, d, legs, foot, blocked(p));
  const armAt = (s) => arm(k, style, s * (w / 2 - armW / 2), armW, armH, d, legs);
  if (p.fold && p.fold !== "none" && !p.side) {
    for (const s of arms) {
      if (p.fold === "click") k.moves(armMotion(s, s * (w / 2 - armW), seatY), [0, 0, 0], () => armAt(s));
      else armAt(s);
    }
    foldingSofa(k, o, p, n);
    foldPillows(k, o, p, mid, inner);
    return;
  }
  k.cushion("main", [0, legs, 0.005], [w - 0.012, deck, d - 0.02], { r: 0.02, puff: [0.003, 0, 0.004], wrinkle: 0.0008 });
  arms.forEach(armAt);
  k.cushion("main", [mid, legs + 0.02, -d / 2 + backD / 2], [inner + 0.02, h - legs - (loose ? 0.12 : 0.02), backD], { r: 0.045, puff: [0.004, 0.012, 0.01] });
  const cw = inner / n;
  const depth = d - backD - 0.005;
  for (let i = 0; i < n; i++) {
    const x = mid - inner / 2 + cw * (i + 0.5);
    const size = [cw - 0.006, 0.17, depth];
    k.cushion("main", [x, legs + deck - 0.005, backD / 2], size, { r: 0.045, puff: [0.004, 0.03, 0.014], cells: 20, piping: p.piping });
    if (loose) {
      k.at(
        [x, legs + deck + 0.14, -d / 2 + backD + 0.06],
        () => {
          k.cushion("main", [0, 0, 0], [cw - 0.016, h - legs - deck - 0.13, 0.17], { r: 0.06, puff: [0.012, 0.022, 0.045], cells: 20 });
        },
        { rx: -9 },
      );
    }
  }
  if (p.tufted) k.at([0, legs + deck + 0.18, -d / 2 + backD + 0.012], () => tufts(k, inner - 0.02, h - legs - deck - 0.21, 0));
  const back = loose ? { z: -d / 2 + backD + 0.185, lean: 9 } : { z: -d / 2 + backD + 0.012, lean: 1 };
  seatPillows(k, { at: mid, span: inner, y: legs + deck + 0.178, ...back, deep: d - backD }, count(p), p.pillowStyle ?? styleFor(o));
  if (p.throwOver) plaid(k, w / 2 - armW / 2, armW, legs + armH + 0.008);
}
/** Плед, перекинутый через подлокотник. */
function plaid(k, x, armW, top) {
  const long = Math.min(1.1, armW + 0.024 + 2 * (top - 0.04));
  k.sheet(
    "accent",
    [x, 0, 0],
    (u, v) => {
      const t = (u - 0.5) * long;
      const half = armW / 2 + 0.012;
      const over = Math.abs(t) < half ? 0 : Math.abs(t) - half;
      return [Math.max(-half, Math.min(half, t)) + Math.sign(t) * over * 0.05, top - over + 0.004 * Math.sin(v * 40), (v - 0.5) * 0.5 + 0.02 * Math.sin(u * 9)];
    },
    40,
    24,
    [1.1, 0.5],
  );
}

/** Угловой диван: длинная часть вдоль спинки и оттоманка слева. */
export function cornersofa(k, o, p) {
  const seat = cornerSeat({ ...o, params: p });
  const long = { w: o.w - seat, d: seat, h: o.h };
  if (p.fold && p.fold !== "none") {
    // Механизм работает в длинной части: условный левый подлокотник скрыт под оттоманкой.
    const w = p.armW ?? 0.16;
    k.at([seat / 2 - w / 2, 0, -o.d / 2 + seat / 2], () => foldingSofa(k, { ...long, w: long.w + w }, { ...p, armW: w }, Math.max(1, Math.round((long.w - w) / 0.75))));
    k.at([seat / 2, 0, -o.d / 2 + seat / 2], () => {
      supports(k, long.w, seat, legOf(p), p.legs ?? "wood", blocked(p));
      arm(k, "box", long.w / 2 - w / 2, w, (p.armH ?? 0.6) - legOf(p), seat, legOf(p));
    });
  } else k.at([seat / 2, 0, -o.d / 2 + seat / 2], () => sofa(k, long, { ...p, side: 1, pillows: Math.max(0, count(p) - 2), pillowStyle: p.pillowStyle ?? styleFor(o) }));
  k.at([-o.w / 2 + seat / 2, 0, 0], () => {
    const legs = legOf(p);
    const backD = p.backD ?? 0.2;
    const deck = Math.max(0.08, (p.seat ?? 0.42) - legs - 0.17);
    supports(k, seat, o.d, legs, p.legs ?? "wood");
    k.cushion("main", [0, legs, 0], [seat - 0.004, deck, o.d - 0.012], { r: 0.02, puff: [0.003, 0, 0.004] });
    k.cushion("main", [0, legs + 0.02, -o.d / 2 + backD / 2], [seat, o.h - legs - 0.12, backD], { r: 0.045, puff: [0.004, 0.012, 0.01] });
    k.cushion("main", [-seat / 2 + backD / 2, legs + 0.02, -o.d * 0.13], [backD, o.h - legs - 0.12, o.d * 0.74], { r: 0.045, puff: [0.01, 0.012, 0.004] });
    k.cushion("main", [backD / 2 - 0.0, legs + deck - 0.005, backD / 2], [seat - backD, 0.17, o.d - backD - 0.01], { r: 0.045, puff: [0.004, 0.03, 0.012], cells: 26 });
    k.at([backD / 2, legs + deck + 0.14, -o.d / 2 + backD + 0.06], () => k.cushion("main", [0, 0, 0], [seat - backD - 0.02, o.h - legs - deck - 0.13, 0.17], { r: 0.06, puff: [0.012, 0.022, 0.045] }), { rx: -9 });
    k.at([-seat / 2 + backD + 0.06, legs + deck + 0.14, 0.02], () => k.cushion("main", [0, 0, 0], [0.17, o.h - legs - deck - 0.13, Math.min(0.75, o.d * 0.42)], { r: 0.06, puff: [0.045, 0.022, 0.012] }), { rz: 9 });
const total = count(p);
    const y = legs + deck + 0.178;
    const style = p.pillowStyle ?? styleFor(o);
    // Одна подушка в углу, вторая у бокового борта оттоманки, остальные — на длинной части.
    if (total) k.at([-seat / 2 + backD + 0.4, y, -o.d / 2 + backD + 0.33], () => throwPillow(k, "accent2", 0.5, { chop: 0.06, edge: lookOf(style, 0).edge }), { rx: -14, ry: 38 });
    if (total > 1) k.at([-seat / 2 + backD + 0.25, y, Math.min(0.3, o.d * 0.14)], () => throwPillow(k, "accent", 0.44, lookOf(style, 1)), { rx: -14, ry: 84, order: "YXZ" });
  });
}

/** Кресло-бочонок: оболочка охватывает сиденье, верхний край плавно опускается от спинки к подлокотникам. */
export function barrel(k, w, d, h, low, thick, arms) {
  const at = (inset) => (u, v) => {
    const a = (v - 0.5) * Math.PI * 1.3;
    const wall = Math.cos(a) * 0.5 + 0.5;
    const top = low + 0.1 + (h - low - 0.1) * (arms + (1 - arms) * wall ** 1.6);
    const spread = Math.sin((u * Math.PI) / 2) ** 0.55;
    return [Math.sin(a) * (w / 2 - inset) * spread, low + inset * 0.7 + (top - low - inset * 0.7) * u ** 2, -Math.cos(a) * (d / 2 - inset) * spread];
  };
  const [outer, inner] = [at(0), at(thick)];
  k.sheet("main", [0, 0, 0], outer, 32, 48, [0.9, 1.6]);
  k.sheet("main", [0, 0, 0], inner, 32, 48, [0.9, 1.6]);
  const side = Array.from({ length: 25 }, (_, i) => i / 24);
  const rim = [...side.map((t) => [t, 0]), ...Array.from({ length: 47 }, (_, i) => [1, (i + 1) / 48]), ...side.toReversed().map((t) => [t, 1])].slice(1, -1);
  k.tube("main", rim.map(([u, v]) => outer(u, v).map((q, i) => (q + inner(u, v)[i]) / 2)), thick * 0.52, { sides: 14 });
}

/** Реклайнер: спинка отклоняется, сиденье подаётся вперёд, подставка поднимается на рычагах. */
function recliner(k, { w, d, h }) {
  const [arm, seat, seatH] = [0.17, w - 0.36, 0.46];
  for (const s of [-1, 1]) {
    k.cushion("main", [s * (w / 2 - arm / 2), 0.05, 0.02], [arm, 0.56, d - 0.1], { r: 0.06, puff: [0.012, 0.02, 0.016], cells: 22 });
    k.box("dark", [s * (w / 2 - arm / 2), 0.02, 0.02], [arm - 0.05, 0.04, d - 0.2], 0.004);
  }
  k.box("dark", [0, 0.08, -0.04], [seat + 0.025, 0.14, d - 0.34], 0.006);
  k.box("metal", [w / 2 + 0.004, 0.4, 0.12], [0.008, 0.022, 0.12], 0.003);
  const move = (steps) => ({ kind: "steps", group: "recline", steps });
  k.moves(move([{ shift: [0, 0.03, 0.09] }]), [0, 0, 0], () => k.cushion("main", [0, 0.24, 0.05], [seat, seatH - 0.24, d - 0.26], { r: 0.06, puff: [0.004, 0.03, 0.03], cells: 24 }));
  k.moves(move([{ shift: [0, 0.02, 0.06], axis: "x", angle: -34 }]), [0, 0.42, -d / 2 + 0.24], () =>
    k.at([0, 0, 0], () => {
      k.cushion("main", [0, 0, -0.03], [seat, (h - 0.44) * 0.66, 0.19], { r: 0.07, puff: [0.004, 0.02, 0.04], cells: 24 });
      k.cushion("main", [0, (h - 0.44) * 0.62, -0.02], [seat, (h - 0.44) * 0.4, 0.2], { r: 0.08, puff: [0.006, 0.02, 0.045], cells: 24 });
    }, { rx: -10 }));
  k.moves(move([{ shift: [0, 0.05, 0.13], axis: "x", angle: -82 }]), [0, 0.4, d / 2 - 0.06], () => {
    k.cushion("main", [0, -0.32, 0], [seat, 0.32, 0.09], { r: 0.035, puff: [0.004, 0.01, 0.018], cells: 22 });
    for (const s of [-1, 1]) k.box("steel", [s * seat * 0.32, -0.26, -0.05], [0.012, 0.3, 0.02], 0.002);
  });
  return k;
}
export function armchair(k, o, p) {
  const { w, d, h } = o;
  if (!p.kind || p.kind === "classic") return sofa(k, o, { n: 1, arm: "soft", backD: 0.18, ...p });
  if (p.kind === "wing") {
    sofa(k, { w, d, h: h * 0.94 }, { n: 1, arm: "roll", armW: 0.14, backD: 0.15, loose: false, leg: 0.16, ...p, kind: undefined });
    for (const s of [-1, 1]) k.at([s * (w / 2 - 0.1), 0.6, -d / 2 + 0.2], () => k.cushion("main", [0, 0, 0], [0.075, h - 0.66, 0.3], { r: 0.035, puff: [0.012, 0.01, 0.01] }), { ry: s * 12 });
    if (p.tufted) k.at([0, 0.56, -d / 2 + 0.165], () => tufts(k, w - 0.3, h - 0.68, 0, 0.12));
    return k;
  }
  if (p.kind === "egg" || p.kind === "shell") {
    const shell = () => {
      barrel(k, w, d, p.kind === "egg" ? h : h * 0.94, 0.34, 0.045, 0.36);
      k.cushion("main", [0, 0.36, 0.04], [w * 0.72, 0.13, d * 0.72], { r: 0.06, puff: [0.02, 0.03, 0.03], cells: 22 });
    };
    // Поворотное кресло крутится на опоре.
    if (p.swivel) k.moves({ kind: "turn", axis: "y", angle: 100 }, [0, 0, 0], shell);
    else shell();
    if (p.swivel) {
      k.cyl("metal", [0, 0.05, 0], 0.03, 0.32);
      k.lathe("metal", [0, 0, 0], [[0, 0], [w * 0.34, 0], [w * 0.345, 0.004], [w * 0.33, 0.012], [0.05, 0.03], [0.032, 0.06]], { sides: 64 });
    } else
      k.legs(
        w * 0.8,
        d * 0.8,
        (x, z) =>
          k.at(
            [0, 0, 0],
            () =>
              k.lathe("legs", [0, 0, 0], [[0, 0], [0.01, 0], [0.013, 0.003], [0.02, 0.36], [0, 0.36]], { sides: 24 }),
            { rx: -z * 10, rz: x * 10 },
          ),
        0.05,
      );
    return k;
  }
  if (p.kind === "rocker" && !p.still) return k.moves({ kind: "turn", axis: "x", angle: -9 }, [0, 0.022, 0], () => armchair(k, o, { ...p, still: true }));
  if (p.kind === "lounge" || p.kind === "rocker") {
    const rail = (s) => {
      const x = s * (w / 2 - 0.03);
      k.curve(
        "legs",
        [[x, p.kind === "rocker" ? 0.05 : 0.0, d / 2 - 0.1], [x, 0.32, d / 2 - 0.06], [x, 0.56, d / 2 - 0.1], [x, 0.57, 0], [x, 0.54, -d / 2 + 0.16]],
        0.019,
        { flat: 0.8 },
      );
      k.curve("legs", [[x, p.kind === "rocker" ? 0.05 : 0.0, -d / 2 + 0.08], [x, 0.3, -d / 2 + 0.16], [x, 0.54, -d / 2 + 0.17]], 0.018, { flat: 0.8 });
      if (p.kind === "rocker")
        k.curve("legs", [[x, 0.11, -d / 2 - 0.06], [x, 0.02, -d * 0.15], [x, 0.0, d * 0.1], [x, 0.06, d / 2 + 0.06]], 0.017, { flat: 1.2 });
      k.box("legs", [x, 0.27, 0], [0.024, 0.05, d - 0.2], 0.006, { steps: 3 });
    };
    rail(-1);
    rail(1);
    k.box("legs", [0, 0.27, d / 2 - 0.13], [w - 0.06, 0.05, 0.022], 0.005);
    k.at([0, 0.3, 0.02], () => k.cushion("main", [0, 0, 0], [w - 0.1, 0.13, d - 0.24], { r: 0.045, puff: [0.006, 0.026, 0.012], cells: 22 }), { rx: 5 });
    k.at(
      [0, 0.38, -d / 2 + 0.2],
      () => {
        for (let i = -3; i <= 3; i++) k.cyl("legs", [(i * (w - 0.2)) / 7, 0, -0.075], 0.008, h - 0.44, { sides: 14 });
        k.box("legs", [0, h - 0.46, -0.075], [w - 0.09, 0.05, 0.02], 0.006, { steps: 3 });
        k.cushion("main", [0, 0.03, 0], [w - 0.1, h - 0.46, 0.13], { r: 0.045, puff: [0.006, 0.012, 0.03], cells: 22 });
      },
      { rx: -16 },
    );
    return k;
  }
  if (p.kind === "recliner") return recliner(k, o);
  if (p.kind === "bag")
    return k.sheet(
      "main",
      [0, 0, 0],
      (u, v) => {
        const a = v * Math.PI * 2;
        const r = Math.sin(Math.PI * Math.min(1, u * 0.99 + 0.0099)) ** 0.52;
        const y = ((h * (1 - Math.cos(Math.PI * u))) / 2) * (0.74 + 0.26 * u);
        return [Math.cos(a) * r * w * 0.5 * (1 - 0.22 * u), Math.max(0, y - 0.01), Math.sin(a) * r * d * 0.5 * (1 - 0.2 * u) - 0.12 * u * u + 0.006 * Math.sin(a * 6) * r];
      },
      40,
      56,
      [1.6, 2.6],
    );
  return k;
}

export function pouf(k, o, p) {
  const { w, d, h } = o;
  if (p.round) {
    const r = w / 2;
    k.lathe(
      "main",
      [0, p.legs ? 0.12 : 0, 0],
      [
        [0, 0],
        [r * 0.93, 0],
        [r * 0.985, 0.02],
        [r, 0.06],
        [r, h - (p.legs ? 0.12 : 0) - 0.08],
        [r * 0.985, h - (p.legs ? 0.12 : 0) - 0.03],
        [r * 0.9, h - (p.legs ? 0.12 : 0) - 0.006],
        [0, h - (p.legs ? 0.12 : 0) + 0.004],
      ],
      { sides: 64, sz: d / w },
    );
    for (const y of [0.05, h - 0.06])
      if (!p.legs)
        k.tube("main", ellipse(r * 1.002, (r * d) / w, 64).map(([x, z]) => [x, y, z]), 0.0035, { closed: true, sides: 6 });
    if (p.legs)
      k.legs(
        w * 0.8,
        d * 0.8,
        (x, z) =>
          k.at(
            [0, 0, 0],
            () =>
              k.lathe("legs", [0, 0, 0], [[0, 0], [0.01, 0], [0.018, 0.13], [0, 0.13]], { sides: 24 }),
            { rx: -z * 9, rz: x * 9 },
          ),
        0.04,
      );
    return;
  }
  supports(k, w, d, 0.1, p.legs ? "wood" : "none");
  k.cushion("main", [0, 0.1, 0], [w, h - 0.1, d], { r: 0.05, puff: [0.006, 0.022, 0.006], cells: 22 });
  if (p.tufted)
    for (let i = 0; i < Math.round(w / 0.2); i++) for (const z of [-0.22, 0.22]) k.ball("main", [-w / 2 + (w * (i + 0.5)) / Math.round(w / 0.2), h + 0.014, z * d], [0.012, 0.006, 0.012], { sides: 16, rows: 8 });
}
