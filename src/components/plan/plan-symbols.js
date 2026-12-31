/** Условные обозначения мебели на плане. Начало координат — центр предмета, «спинка» — сверху (−d/2). */
import { shapeOf } from "../../data/catalog.js";
import { CUT_MAP } from "../../data/worktop-options.js";
import { curtainOf } from "../../services/curtains.js";
import { modelOf, topOf } from "../../services/furnish.js";
import { cornerSeat, foldout } from "../../services/foldout.js";
import { PIANO_KEYS, pianoWing } from "../../services/piano.js";
import { contour, cutRing } from "../../services/worktop.js";
import { KITCHEN_SYMBOLS } from "./kitchen-symbols.js";
import { tracePolygon } from "./plan-floors.js";

/** Выше этой отметки предмет висит над головой и на плане рисуется пунктиром. */
const OVERHEAD = 1.2;

function box(ctx, x, y, w, d, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(w, 0), Math.max(d, 0), Math.max(0, Math.min(r, w / 2, d / 2)));
}
function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}
const lines = (ctx, ...segments) => {
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of segments) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
};
let softFill = "#ffffff59";
const soft = (ctx) => {
  ctx.fillStyle = softFill;
  ctx.fill();
  ctx.stroke();
};

const SYMBOLS = {
  sofa(ctx, w, d) {
    const arm = Math.min(0.18, w * 0.12);
    const back = d * 0.24;
    for (const x of [-w / 2 + arm, 0]) {
      box(ctx, x, -d / 2 + back, w / 2 - arm, d - back, 0.05);
      soft(ctx);
    }
    lines(ctx, [-w / 2 + arm, -d / 2 + back, w / 2 - arm, -d / 2 + back]);
  },
  singlebed(ctx, w, d) {
    box(ctx, -w * 0.33, -d * 0.45, w * 0.66, d * 0.18, 0.06);
    soft(ctx);
    lines(ctx, [-w / 2, -d * 0.2, w / 2, -d * 0.2]);
  },
  bed(ctx, w, d) {
    for (const x of [-w * 0.45, w * 0.05]) {
      box(ctx, x, -d * 0.44, w * 0.4, d * 0.2, 0.06);
      soft(ctx);
    }
    lines(ctx, [-w / 2, -d * 0.16, w / 2, -d * 0.16]);
  },
  table(ctx, w, d, round) {
    if (round) ellipse(ctx, 0, 0, Math.max(0.01, w / 2 - 0.06), Math.max(0.01, d / 2 - 0.06));
    else box(ctx, -w / 2 + 0.06, -d / 2 + 0.06, w - 0.12, d - 0.12, 0.04);
    ctx.stroke();
  },
  chair(ctx, w, d) {
    box(ctx, -w / 2, -d / 2, w, d * 0.2, 0.04);
    soft(ctx);
  },
  rug(ctx, w, d, round) {
    ctx.setLineDash([0.06, 0.05]);
    if (round) ellipse(ctx, 0, 0, Math.max(0.01, w / 2 - 0.1), Math.max(0.01, d / 2 - 0.1));
    else box(ctx, -w / 2 + 0.1, -d / 2 + 0.1, w - 0.2, d - 0.2, 0.03);
    ctx.stroke();
    ctx.setLineDash([]);
  },
  plant(ctx, w, d) {
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ellipse(ctx, 0, -d * 0.24, w * 0.11, d * 0.22);
      soft(ctx);
      ctx.restore();
    }
  },
  wardrobe(ctx, w, d) {
    lines(ctx, [-w / 2, -d / 2, w / 2, d / 2], [-w / 2, d / 2, w / 2, -d / 2]);
  },
  shelf(ctx, w, d) {
    lines(ctx, [-w / 6, -d / 2, -w / 6, d / 2], [w / 6, -d / 2, w / 6, d / 2]);
  },
  kitchen(ctx, w, d) {
    lines(ctx, ...[-0.25, 0, 0.25].map((k) => [w * k, d * 0.32, w * k, d / 2]), [-w / 2, d * 0.32, w / 2, d * 0.32]);
    box(ctx, w * 0.08, -d * 0.32, w * 0.2, d * 0.5, 0.04);
    soft(ctx);
  },
  stove(ctx, w, d) {
    for (const x of [-0.23, 0.23]) {
      for (const y of [-0.21, 0.21]) {
        ellipse(ctx, w * x, d * y, w * 0.14, w * 0.14);
        ctx.stroke();
      }
    }
  },
  fridge(ctx, w, d) {
    lines(ctx, [-w / 2, d * 0.36, w / 2, d * 0.36], [-w * 0.3, d * 0.43, -w * 0.1, d * 0.43]);
  },
  sink(ctx, w, d) {
    ellipse(ctx, 0, d * 0.08, w * 0.34, d * 0.32);
    soft(ctx);
    lines(ctx, [0, -d * 0.42, 0, -d * 0.06]);
  },
  bathtub(ctx, w, d) {
    box(ctx, -w / 2 + 0.07, -d / 2 + 0.07, w - 0.14, d - 0.14, d * 0.32);
    soft(ctx);
    ellipse(ctx, w * 0.36, 0, 0.03, 0.03);
    ctx.stroke();
  },
  toilet(ctx, w, d) {
    box(ctx, -w / 2, -d / 2, w, d * 0.26, 0.03);
    soft(ctx);
    ellipse(ctx, 0, d * 0.12, w * 0.42, d * 0.34);
    soft(ctx);
  },
  lamp(ctx, w) {
    ellipse(ctx, 0, 0, w * 0.22, w * 0.22);
    soft(ctx);
    lines(ctx, [-w / 2, 0, -w * 0.22, 0], [w * 0.22, 0, w / 2, 0], [0, -w / 2, 0, -w * 0.22], [0, w * 0.22, 0, w / 2]);
  },
};
Object.assign(SYMBOLS, {
  desk: SYMBOLS.table,
  box(ctx, w, d) {
    lines(ctx, [-w / 2, -d / 2, w / 2, d / 2]);
  },
  cabinet(ctx, w, d) {
    lines(ctx, [-w / 2, d * 0.36, w / 2, d * 0.36], [0, d * 0.36, 0, d / 2]);
  },
  cornersofa(ctx, w, d) {
    const seat = Math.min(0.9, w * 0.4, d * 0.6);
    lines(ctx, [-w / 2 + 0.2, -d / 2 + 0.2, w / 2, -d / 2 + 0.2], [-w / 2 + 0.2, -d / 2 + 0.2, -w / 2 + 0.2, d / 2], [-w / 2 + seat, -d / 2 + seat, w / 2, -d / 2 + seat],
      [-w / 2 + seat, -d / 2 + seat, -w / 2 + seat, d / 2]);
  },
  armchair(ctx, w, d) {
    box(ctx, -w * 0.32, -d * 0.26, w * 0.64, d * 0.76, 0.06);
    soft(ctx);
  },
  pouf(ctx, w, d) {
    ellipse(ctx, 0, 0, w * 0.32, d * 0.32);
    ctx.stroke();
  },
  tv(ctx, w, d) {
    lines(ctx, [-w * 0.3, d / 2 + 0.05, w * 0.3, d / 2 + 0.05]);
  },
  roundtable(ctx, w, d) {
    ellipse(ctx, 0, 0, w * 0.42, d * 0.42);
    ctx.stroke();
  },
  barstool(ctx, w, d) {
    ellipse(ctx, 0, 0, w * 0.3, d * 0.3);
    soft(ctx);
  },
  washer(ctx, w, d) {
    ellipse(ctx, 0, d * 0.05, w * 0.28, w * 0.28);
    ctx.stroke();
    lines(ctx, [-w / 2, -d * 0.34, w / 2, -d * 0.34]);
  },
  hood(ctx, w, d) {
    box(ctx, -w * 0.18, -d / 2, w * 0.36, d * 0.45, 0.02);
    ctx.stroke();
  },
  crib(ctx, w, d) {
    lines(ctx, ...[-0.3, -0.1, 0.1, 0.3].map((k) => [w * k, -d / 2, w * k, d / 2]));
  },
  mirror(ctx, w, d) {
    lines(ctx, [-w / 2, d, w / 2, d]);
  },
  hanger(ctx, w, d) {
    lines(ctx, [-w / 2, 0, w / 2, 0], ...[-0.3, 0, 0.3].map((k) => [w * k, -d * 0.35, w * k, d * 0.35]));
  },
  shower(ctx, w, d) {
    lines(ctx, [-w / 2, -d / 2, w / 2, d / 2], [w / 2, -d / 2, -w / 2, d / 2]);
    ellipse(ctx, 0, 0, 0.06, 0.06);
    soft(ctx);
  },
  cornerbath(ctx, w, d) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 0.1, -d / 2 + 0.1);
    ctx.lineTo(w / 2 - 0.1, -d / 2 + 0.1);
    ctx.quadraticCurveTo(w / 2 - 0.1, d / 2 - 0.1, -w / 2 + 0.1, d / 2 - 0.1);
    ctx.closePath();
    soft(ctx);
  },
  boiler(ctx, w, d) {
    ellipse(ctx, 0, 0, w * 0.3, d * 0.3);
    ctx.stroke();
  },
  pendant(ctx, w, d) {
    ellipse(ctx, 0, 0, w * 0.12, d * 0.12);
    soft(ctx);
    lines(ctx, [-w * 0.35, -d * 0.35, w * 0.35, d * 0.35], [-w * 0.35, d * 0.35, w * 0.35, -d * 0.35]);
  },
  sconce(ctx, w, d) {
    ellipse(ctx, 0, 0, w * 0.3, d * 0.3);
    soft(ctx);
  },
  radiator(ctx, w, d) {
    lines(ctx, ...Array.from({ length: 7 }, (_, i) => [(-w * 3) / 8 + (w * i) / 8, -d / 2, (-w * 3) / 8 + (w * i) / 8, d / 2]));
  },
  aircon(ctx, w, d) {
    lines(ctx, [-w * 0.42, d * 0.25, w * 0.42, d * 0.25]);
  },
  piano(ctx, w, d) {
    box(ctx, -w * 0.46, d * 0.1, w * 0.92, d * 0.32, 0.01);
    soft(ctx);
    lines(ctx, ...Array.from({ length: 11 }, (_, i) => [w * (-0.38 + i * 0.076), d * 0.1, w * (-0.38 + i * 0.076), d * 0.42]));
  },
  grandpiano(ctx, w, d) {
    const front = d / 2 - PIANO_KEYS;
    box(ctx, -w / 2 + 0.06, front + 0.02, w - 0.12, PIANO_KEYS - 0.04, 0.01);
    soft(ctx);
    lines(ctx, [-w / 2, front, w / 2, front], ...Array.from({ length: 15 }, (_, i) => [w * (-0.42 + i * 0.06), front + 0.02, w * (-0.42 + i * 0.06), d / 2 - 0.02]));
  },
  treadmill(ctx, w, d) {
    box(ctx, -w * 0.3, -d * 0.34, w * 0.76, d * 0.68, 0.03);
    soft(ctx);
    lines(ctx, [-w * 0.4, -d / 2, -w * 0.4, d / 2]);
  },
  bidet: SYMBOLS.toilet,
  /** Складки ткани: два полотна у краёв карниза занимают столько, сколько закрывают, и сходятся у задёрнутой шторы. */
  curtain(ctx, w, d, cloth) {
    const own = (w / 2) * (cloth?.covers ?? 1);
    lines(ctx, [-w / 2, 0, w / 2, 0]);
    const n = Math.max(3, Math.round(w / 0.24));
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= n * 6; i++) {
        const [x, y] = [side * (w / 2 - (own * i) / (n * 6)), Math.sin((i / 6) * Math.PI * 2) * d * 0.3];
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  },
});

const ROUND = new Set(["lamp", "plant", "roundtable", "barstool", "pouf", "pendant", "boiler", "sconce"]);
const TANK = new Set(["toilet", "bidet"]);

/** Столешница: настоящий контур и вырезы с тем, что в них стоит. */
function worktopPath(ctx, { points }) {
  tracePolygon(ctx, contour(points).ring);
}
function drawCuts(ctx, { cuts }) {
  for (const c of cuts) {
    tracePolygon(ctx, cutRing(c));
    soft(ctx);
    const { device } = CUT_MAP.get(c.kind);
    if (c.bare || !["hob", "hob2", "sink", "sink2", "bowl"].includes(device)) continue;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(((c.angle ?? 0) * Math.PI) / 180);
    const spots = { hob: [[-0.25, -0.22], [0.25, -0.22], [0.25, 0.22], [-0.25, 0.22]], hob2: [[0, -0.22], [0, 0.22]], sink: [[0, 0]], sink2: [[-0.25, 0], [0.25, 0]], bowl: [[0, 0]] }[device];
    for (const [x, y] of spots) {
      ellipse(ctx, x * c.w, y * c.d, device.startsWith("hob") ? 0.08 : 0.025, device.startsWith("hob") ? 0.08 : 0.025);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Угловой диван занимает не весь габарит, поэтому его контур — буква «Г». */
function cornerSofaPath(ctx, o) {
  const { w, d } = o;
  const seat = cornerSeat(o);
  ctx.beginPath();
  [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, -d / 2 + seat], [-w / 2 + seat, -d / 2 + seat], [-w / 2 + seat, d / 2], [-w / 2, d / 2]]
    .forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Разложенный диван — пунктиром: сразу видно, помещается ли спальное место. */
function drawUnfolded(ctx, o, { palette, px }) {
  const bed = foldout(o);
  if (!bed) return;
  ctx.save();
  ctx.setLineDash([4 * px, 4 * px]);
  ctx.lineWidth = px;
  ctx.globalAlpha *= 0.6;
  ctx.strokeStyle = palette.ink;
  box(ctx, -o.w / 2 - bed.side, -o.d / 2 - bed.back, o.w + bed.side * 2, o.d + bed.back + bed.front, 0.05);
  ctx.stroke();
  ctx.restore();
}
/** @param look {{palette, px, selected}} */
export function drawFurniture(ctx, o, { palette, px, selected }) {
  const shape = shapeOf(o);
  const overhead = (o.z ?? 0) >= OVERHEAD;
  softFill = palette.soft;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate((o.rotation * Math.PI) / 180);
  drawUnfolded(ctx, o, { palette, px });
  if (o.mirror) ctx.scale(-1, 1);
  const top = topOf(o);
  const round = ROUND.has(shape) || (["table", "rug"].includes(shape) && ["round", "oval", "blob"].includes(modelOf(o)[1].shape));
  if (top && ["worktop", "table", "desk", "roundtable"].includes(shape)) worktopPath(ctx, top);
  else if (round) ellipse(ctx, 0, 0, o.w / 2, o.d / 2);
  else if (shape === "cornersofa") cornerSofaPath(ctx, o);
  else if (shape === "grandpiano") tracePolygon(ctx, [[-o.w / 2, o.d / 2], [o.w / 2, o.d / 2], ...pianoWing(o.w, o.d).slice(1), [-o.w / 2, o.d / 2 - PIANO_KEYS]]);
  else if (TANK.has(shape)) box(ctx, -o.w / 2, -o.d / 2, o.w, o.d * 0.26, 0.03);
  else box(ctx, -o.w / 2, -o.d / 2, o.w, o.d, Math.min(0.08, o.w / 7, o.d / 7));
  if (overhead) ctx.globalAlpha *= 0.35;
  ctx.fillStyle = palette.tone(o.color);
  ctx.fill();
  if (overhead) ctx.globalAlpha /= 0.35;
  ctx.lineWidth = px;
  ctx.strokeStyle = palette.ink;
  if (overhead) ctx.setLineDash([5 * px, 3 * px]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = px * 0.8;
  if (shape === "kitchenrun") KITCHEN_SYMBOLS.run(ctx, o, { px, soft });
  else if (!top) SYMBOLS[shape]?.(ctx, o.w, o.d, shape === "curtain" ? curtainOf(o) : round);
  if (top) {
    if (shape === "kitchenrun" || shape === "cabinet") {
      worktopPath(ctx, top);
      ctx.stroke();
    }
    if (shape !== "kitchenrun") drawCuts(ctx, top);
  }
  if (selected) {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = px * 2;
    box(ctx, -o.w / 2 - 0.05, -o.d / 2 - 0.05, o.w + 0.1, o.d + 0.1, 0.06);
    ctx.stroke();
  }
  ctx.restore();
}
