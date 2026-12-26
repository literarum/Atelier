/** Условные обозначения мебели на плане. Начало координат — центр предмета, «спинка» — сверху (−d/2). */

const INK = "#4d6166";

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
const soft = (ctx) => {
  ctx.fillStyle = "#ffffff59";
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
  bed(ctx, w, d) {
    for (const x of [-w * 0.45, w * 0.05]) {
      box(ctx, x, -d * 0.44, w * 0.4, d * 0.2, 0.06);
      soft(ctx);
    }
    lines(ctx, [-w / 2, -d * 0.16, w / 2, -d * 0.16]);
  },
  table(ctx, w, d) {
    box(ctx, -w / 2 + 0.06, -d / 2 + 0.06, w - 0.12, d - 0.12, 0.04);
    ctx.stroke();
  },
  chair(ctx, w, d) {
    box(ctx, -w / 2, -d / 2, w, d * 0.2, 0.04);
    soft(ctx);
  },
  rug(ctx, w, d) {
    ctx.setLineDash([0.06, 0.05]);
    box(ctx, -w / 2 + 0.1, -d / 2 + 0.1, w - 0.2, d - 0.2, 0.03);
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
SYMBOLS.desk = SYMBOLS.table;

const ROUND = new Set(["lamp", "plant"]);

export function drawFurniture(ctx, o, { fill, px, selected, accent }) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate((o.rotation * Math.PI) / 180);
  if (ROUND.has(o.type)) ellipse(ctx, 0, 0, o.w / 2, o.d / 2);
  else if (o.type === "toilet") box(ctx, -o.w / 2, -o.d / 2, o.w, o.d * 0.26, 0.03);
  else box(ctx, -o.w / 2, -o.d / 2, o.w, o.d, Math.min(0.08, o.w / 7, o.d / 7));
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = px;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = px * 0.8;
  SYMBOLS[o.type]?.(ctx, o.w, o.d);
  if (selected) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = px * 2;
    box(ctx, -o.w / 2 - 0.05, -o.d / 2 - 0.05, o.w + 0.1, o.d + 0.1, 0.06);
    ctx.stroke();
  }
  ctx.restore();
}
