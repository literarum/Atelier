/** Условные знаки точек электрики и сантехники. Знак стоит на грани стены и обращён в комнату (+Y). */
import { drawText } from "./plan-text.js";
import { POINT_MAP } from "../../data/utilities.js";

const R = 0.075;
const arc = (ctx, y, r, from = 0, to = Math.PI * 2) => {
  ctx.beginPath();
  ctx.arc(0, y, r, from, to);
  ctx.stroke();
};
const strokes = (ctx, ...list) => {
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of list) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
};
function letter(ctx, text, y, radians) {
  ctx.save();
  ctx.translate(0, y);
  ctx.rotate(-radians);
  drawText(ctx, text, 0, 0.005, { size: R * 1.4, weight: 700, color: ctx.fillStyle });
  ctx.restore();
}
const socket = (ctx) => {
  strokes(ctx, [-R, 0, R, 0], [0, R, 0, 2 * R]);
  arc(ctx, 0, R, 0, Math.PI);
};
const switcher = (ctx, keys) => {
  arc(ctx, R * 0.6, R * 0.6);
  strokes(ctx, [R * 0.4, R, R * 1.6, 2.6 * R], [R * 1.6, 2.6 * R, R * 2.1, 2.2 * R], ...(keys > 1 ? [[R * 1.2, 2 * R, R * 1.7, 1.6 * R]] : []));
};
const tagged = (text) => (ctx, radians) => {
  arc(ctx, R, R);
  letter(ctx, text, R, radians);
};
const row = (ctx, n) => {
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.translate(R * 2.2 * (i - (n - 1) / 2), 0);
    socket(ctx);
    ctx.restore();
  }
};
/** Потолочное или напольное устройство: знак в круге без привязки к стене. */
const ceiling = (text) => (ctx, radians) => {
  arc(ctx, 0, R * 1.2);
  letter(ctx, text, 0, radians);
};
const SYMBOLS = {
  socket,
  socket2: (ctx) => row(ctx, 2),
  socketwet(ctx) {
    socket(ctx);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI);
    ctx.fill();
  },
  switch: (ctx) => switcher(ctx, 1),
  switch2: (ctx) => switcher(ctx, 2),
  light(ctx) {
    arc(ctx, 0, R * 1.2);
    const k = R * 0.85;
    strokes(ctx, [-k, -k, k, k], [-k, k, k, -k]);
  },
  panel(ctx) {
    ctx.strokeRect(-2 * R, 0, 4 * R, 1.4 * R);
    strokes(ctx, [-2 * R, 1.4 * R, 2 * R, 0]);
  },
  socket3: (ctx) => row(ctx, 3),
  socket4: (ctx) => row(ctx, 4),
  sockethob(ctx) {
    socket(ctx);
    strokes(ctx, [-R * 0.5, R * 0.45, R * 0.5, R * 0.45]);
  },
  sockettable(ctx) {
    ctx.strokeRect(-1.2 * R, -1.2 * R, 2.4 * R, 2.4 * R);
    ctx.save();
    ctx.translate(0, -R * 0.7);
    ctx.scale(0.7, 0.7);
    socket(ctx);
    ctx.restore();
  },
  socketplinth(ctx) {
    socket(ctx);
    strokes(ctx, [-2 * R, 0, 2 * R, 0]);
  },
  switchpass(ctx) {
    switcher(ctx, 1);
    strokes(ctx, [R * 0.4, R * 0.2, -R * 0.8, -R * 0.1 + R], [-R * 0.8, R * 0.9, -R * 1.2, R * 0.4]);
  },
  dimmer(ctx) {
    switcher(ctx, 1);
    letter(ctx, "~", R * 0.6, 0);
  },
  smoke: ceiling("Д"), leak: ceiling("П"),
  socketusb: tagged("USB"), sockettv: tagged("ТВ"), hdmi: tagged("HD"), thermostat: tagged("t°"), intercom: tagged("ДФ"), doorbell: tagged("З"), camera: tagged("К"), motion: tagged("Дв"),
  exhaust: tagged("ВВ"), meter: tagged("СЧ"), collector: tagged("КШ"),
  internet: tagged("И"), cold: tagged("Х"), hot: tagged("Г"), drain: tagged("К"), gas: tagged("Газ"), vent: tagged("В"),
  riser(ctx) {
    arc(ctx, 0, R * 1.3);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.6, 0, Math.PI * 2);
    ctx.fill();
  },
};

export function drawPoint(ctx, p, { palette, px, selected }) {
  const radians = (p.rotation * Math.PI) / 180;
  const color = selected ? palette.accent : palette.paper === "#fbfcfb" ? POINT_MAP.get(p.kind).color : palette.label;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(radians);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5 * px, 0.012);
  SYMBOLS[p.kind](ctx, radians);
  if (selected) {
    ctx.lineWidth = 1.5 * px;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(0, R, R * 2.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Пунктир от выключателя к светильнику, которым он управляет. */
export function drawLinks(ctx, points, { palette, px }) {
  const byId = new Map(points.map((p) => [p.id, p]));
  ctx.save();
  ctx.strokeStyle = palette.note;
  ctx.lineWidth = px;
  ctx.setLineDash([5 * px, 4 * px]);
  ctx.beginPath();
  for (const p of points) {
    const target = byId.get(p.link);
    if (!target) continue;
    const middle = [(p.x + target.x) / 2, (p.y + target.y) / 2];
    ctx.moveTo(p.x, p.y);
    // Лёгкий изгиб отличает связь от размерной линии.
    ctx.quadraticCurveTo(middle[0] + (target.y - p.y) * 0.15, middle[1] - (target.x - p.x) * 0.15, target.x, target.y);
  }
  ctx.stroke();
  ctx.restore();
}
