/** Корпусная мебель по расчёту services/cabinet.js: каждая деталь стоит там же, где в деталировке. */
import { buildWorktop } from "./worktop.js";
import { cabinetParts } from "../../../services/cabinet.js";
import { hinge, runners } from "./carcass.js";
import { microwaveFace, ovenFace } from "./cooking.js";
import { hangers } from "./home.js";
import { fill, HABITS, lying } from "./stuff.js";

const SOFT_EDGE = 0.0009;

/** Фасад выбранного стиля; начало координат — середина полотна, лицо смотрит на +z. */
export function facade(k, w, h, t, style, { slot = "front", glass = false, grain = "y" } = {}) {
  const rail = Math.min(0.07, w * 0.2, h * 0.3);
  const frame = (depth, r) => {
    for (const s of [-1, 1]) {
      k.box(slot, [s * (w / 2 - rail / 2), -h / 2, 0], [rail, h, depth], r, { grain: "y" });
      k.box(slot, [0, s * (h / 2 - rail / 2) - rail / 2, 0], [w - 2 * rail, rail, depth], r, { grain: "x" });
    }
  };
  if (glass) {
    frame(t, 0.0015);
    return k.box("glass", [0, -h / 2 + rail - 0.004, 0], [w - 2 * rail + 0.008, h - 2 * rail + 0.008, 0.005], 0.0005);
  }
  if (style === "flat" || h < 0.1) return k.box(slot, [0, -h / 2, 0], [w, h, t], SOFT_EDGE, { grain });
  if (style === "shaker" || style === "cane" || style === "classic") {
    frame(t, style === "classic" ? 0.004 : 0.0015);
    const panel = style === "cane" ? "cane" : slot;
    k.box(panel, [0, -h / 2 + rail - 0.004, -t * 0.22], [w - 2 * rail + 0.008, h - 2 * rail + 0.008, t * 0.5], 0.001, { grain });
    if (style === "classic") {
      const [iw, ih] = [w - 2 * rail - 0.03, h - 2 * rail - 0.03];
      if (iw > 0.04 && ih > 0.04) k.box(slot, [0, -ih / 2, 0.001], [iw, ih, t * 0.9], 0.006, { steps: 3, grain });
    }
    return k;
  }
  k.box(slot, [0, -h / 2, -t * 0.2], [w, h, t * 0.6], SOFT_EDGE, { grain: "y" });
  const pitch = style === "slat" ? 0.03 : 0.022;
  const n = Math.max(2, Math.round(w / pitch));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n;
    if (style === "slat") k.box(slot, [x, -h / 2, t * 0.28], [(w / n) * 0.68, h, t * 0.45], 0.0015, { grain: "y" });
    else k.cyl(slot, [x, -h / 2, t * 0.02], (w / n) * 0.48, h, { sides: 12, bevel: 0.001 });
  }
  return k;
}

/** Отступ середины ручки от края дверцы, если он не обычный: «ракушка» шире других. */
const SIDE_GAP = { edge: 0, cup: 0.06 };
/** Ручка в точке (0, 0) на лице фасада. vertical — вдоль двери. */
export function handle(k, kind, vertical, length = 0.16) {
  const turn = vertical ? 0 : 90;
  k.at(
    [0, 0, 0],
    () => {
      switch (kind) {
        case "bar":
          k.pipe("metal", [[0, -length / 2, 0], [0, -length / 2, 0.032], [0, length / 2, 0.032], [0, length / 2, 0]], 0.005, 0.012);
          break;
        case "slim":
          k.box("metal", [0, -length / 2, 0.026], [0.009, length, 0.009], 0.002);
          for (const y of [-1, 1]) k.box("metal", [0, y * length * 0.36 - 0.005, 0.012], [0.009, 0.01, 0.024], 0.001);
          break;
        case "knob":
          k.lathe(
            "metal",
            [0, 0, 0],
            [[0, 0], [0.009, 0], [0.006, 0.006], [0.0055, 0.014], [0.013, 0.019], [0.0155, 0.024], [0.013, 0.029], [0, 0.031]],
            { sides: 32, turn: [90, 0, 0] },
          );
          break;
        case "ring":
          k.lathe("metal", [0, 0, 0], [[0, 0], [0.011, 0], [0.011, 0.003], [0.006, 0.01], [0, 0.011]], { turn: [90, 0, 0] });
          k.curve(
            "metal",
            Array.from({ length: 16 }, (_, i) => [Math.sin((i / 16) * Math.PI * 2) * 0.02, -0.02 + Math.cos((i / 16) * Math.PI * 2) * 0.02, 0.011]),
            0.0024,
            { closed: true, steps: 3, sides: 10 },
          );
          break;
        case "leather":
          k.curve("leather", [[-0.006, 0.014, 0.002], [-0.004, 0.0, 0.018], [0, -0.03, 0.022], [0.004, 0.0, 0.016], [0.006, 0.014, 0.002]], 0.009, { flat: 0.2, sides: 12 });
          break;
        default:
      }
    },
    { rz: turn },
  );
  if (kind === "cup") k.at([0, 0, 0.002], () => k.ball("metal", [0, 0, 0], [0.045, 0.022, 0.024], { from: 0.42, to: 1, sides: 32 }));
  if (kind === "edge") k.box("metal", [0, vertical ? -length * 0.8 : -0.004, 0.004], vertical ? [0.004, length * 1.6, 0.03] : [length * 1.6, 0.004, 0.03], 0.001);
}

/** Откидная секция обувницы: два наклонных кармана с парами обуви качаются вместе с фасадом. */
function shoeTray(k, w, h, t) {
  const deep = 0.13;
  for (const s of [-1, 1]) k.box("inner", [s * (w / 2 - 0.03), -h / 2 + 0.02, -t / 2 - deep / 2], [0.012, h - 0.08, deep], 0.002);
  const rows = h > 0.5 ? 2 : 1;
  // Обувь по высоте умещается в свой ряд, иначе она торчала бы сквозь крышку.
  const fit = Math.min(1, ((h - 0.06) / rows - 0.012) / 0.21);
  const pairs = Math.max(1, Math.floor((w - 0.08) / 0.23));
  for (let r = 0; r < rows; r++) {
    const y = -h / 2 + 0.03 + ((h - 0.06) * r) / rows;
    k.box("inner", [0, y, -t / 2 - deep / 2], [w - 0.07, 0.01, deep], 0.001);
    for (let i = 0; i < pairs * 2; i++) {
      const x = -((pairs - 0.5) * 0.23) / 2 + Math.floor(i / 2) * 0.23 + (i % 2 ? 0.1 : 0) - 0.05 + 0.0575;
      const slot = ["leather", "ink", "ceramic", "accent"][(Math.floor(i / 2) + r) % 4];
      // Обувь стоит носком вниз, как и держат её узкие обувницы.
      k.ball(slot, [x, y + 0.075 * fit + 0.005, -t / 2 - 0.055], [0.043, 0.07 * fit, 0.032], { sides: 18, rows: 10 });
      k.lathe(slot, [x, y + 0.1 * fit, -t / 2 - 0.062], [[0, 0], [0.036, 0], [0.038, 0.05 * fit], [0.034, 0.105 * fit], [0.03, 0.105 * fit], [0.03, 0.01], [0, 0.01]], { sides: 24, sz: 1.2 });
    }
  }
}
function door(k, p, b, group) {
  const [w, h, t] = p.size;
  const { kind } = p.door ?? {};
  const [x, y, z] = p.at;
  // У фасада с рамкой середина утоплена: ручка садится на филёнку, а не повисает перед ней.
  const sunk = h >= 0.1 && !p.glass && ["shaker", "cane"].includes(b.style) && b.handle !== "edge" ? t * 0.47 : 0;
  const face = () => {
    facade(k, w, h, t, b.style, { glass: p.glass, grain: p.grain });
    if (p.handle === "drawer") {
      const top = h > 0.24 ? h / 2 - 0.05 : 0;
      k.at([0, b.handle === "edge" ? h / 2 : top, t / 2 - (top ? 0 : sunk)], () => handle(k, b.handle, false, Math.min(0.32, Math.max(0.1, w * 0.34))));
    } else if (kind === "up" || kind === "down") k.at([0, (kind === "up" ? -1 : 1) * (h / 2 - 0.04), t / 2], () => handle(k, b.handle, false, Math.min(0.32, w * 0.34)));
    else if (kind !== "slide") {
      const side = kind === "left" ? 1 : -1;
      // Ручку нижнего шкафа ставят у верха двери, верхнего — у низа, у высокого — на уровне пояса.
      const length = Math.min(0.2, h * 0.4);
      const inset = h / 2 - (b.handle === "edge" ? length * 0.8 + 0.02 : 0.12);
      const above = y + b.floor;
      const reach = h > 1.3 ? Math.max(-h / 2 + 0.2, Math.min(h / 2 - 0.2, 1 - above)) : above > 1.2 ? -inset : inset;
      k.at([side * (w / 2 - (SIDE_GAP[b.handle] ?? 0.035)), reach, t / 2], () => handle(k, b.handle, true, length));
    }
  };
  if (p.drawer) return face;
  const motions = {
    left: [{ kind: "turn", axis: "y", angle: -100 }, [-w / 2, 0, t / 2]],
    right: [{ kind: "turn", axis: "y", angle: 100 }, [w / 2, 0, t / 2]],
    up: [{ kind: "turn", axis: "x", angle: -85 }, [0, h / 2, t / 2]],
    down: [{ kind: "turn", axis: "x", angle: p.tray ? 40 : 85 }, [0, -h / 2, t / 2]],
  };
  const [motion, pivot] = motions[kind];
  const at = [x + pivot[0], y + pivot[1], z + pivot[2]];
  if (kind === "left" || kind === "right") {
    const n = h > 1.6 ? 4 : h > 0.9 ? 3 : 2;
    const s = kind === "left" ? 1 : -1;
    hinge(k, group, at, [0, 0, 0.048], () => { for (let i = 0; i < n; i++) k.box("steel", [s * 0.019, -h / 2 + 0.092 + ((h - 0.2) * i) / (n - 1), -0.066], [0.026, 0.016, 0.09], 0.002); });
  } else hinge(k, group, at, [0, 0, 0.06], () => { for (const s of [-1, 1]) k.box("steel", [s * (w / 2 - 0.021), kind === "up" ? -b.t - 0.005 : b.t - 0.003, -0.06], [0.032, 0.008, 0.08], 0.001); });
  const hinges = () => {
    if (kind !== "left" && kind !== "right") return;
    const s = kind === "left" ? 1 : -1;
    const n = h > 1.6 ? 4 : h > 0.9 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const at = h / 2 + (n === 1 ? 0 : -h / 2 + 0.1 + ((h - 0.2) * i) / (n - 1)) - h / 2;
      k.cyl("steel", [s * 0.036, at, -t - 0.0015], 0.0175, 0.003, { turn: [90, 0, 0], sides: 24 });
      k.box("steel", [s * 0.02, at - 0.008, -t - 0.012], [0.03, 0.016, 0.02], 0.003);
    }
  };
  k.moves({ ...motion, group }, at, () =>
    {
      k.at(pivot.map((v) => -v), face);
      hinges();
    },
  );
  if (p.tray) k.moves({ ...motion, group, inside: true }, at, () => k.at(pivot.map((v) => -v), () => shoeTray(k, w, h, t)));
  return null;
}

/** Куда едет створка купе: первая — вправо, при четырёх последняя — влево; остальные стоят, иначе двери лишь поменялись бы местами. */
const slideTo = (index, count) => (index === 0 ? 1 : index === 3 && count === 4 ? -1 : 0);

/** На сколько выезжает ящик. За створкой купе, которая осталась стоять, он не выезжает вовсе. */
function reachOf(panels, sliding) {
  const shut = sliding > 1 ? panels.filter((p) => p.door?.kind === "slide" && !slideTo(p.door.index, sliding)) : [];
  return (front) => (shut.some((p) => Math.abs(p.at[0] - front.at[0]) < (p.size[0] + front.size[0]) / 2 - 0.06) ? 0 : Math.min(front.travel, 0.42));
}

function slidingDoor(k, p, count) {
  const [w, h, t] = p.size;
  const shift = slideTo(p.door.index, count) * (w - 0.03);
  k.moves({ kind: "slide", shift: [shift, 0, 0] }, p.at, () => {
    k.box("front", [0, -h / 2 + 0.03, 0], [w - 0.03, h - 0.06, 0.01], 0.001, { grain: "y" });
    for (const s of [-1, 1]) {
      k.box("metal", [s * (w / 2 - 0.012), -h / 2, 0], [0.024, h, t + 0.012], 0.004);
      k.box("metal", [0, s * (h / 2 - 0.018) - 0.018, 0], [w - 0.04, 0.036, t + 0.004], 0.002);
    }
  });
}

/** Что лежит в шкафу, если не выбрано иное: у кухни — посуда, у гардероба — одежда, у книжного — книги. */
const HABIT_OF = [["clothes", /ward|chest|dress|coupe|nightstand/], ["kitchen", /base|wall|^tall|island|buffet|vitrine|^drawers/], ["books", /book|tvstand|open/], ["bath", /vanity|mirror|laundry/], ["shoes", /bench/]];
const usualStuff = ({ auto = "" }, hasRod) => (hasRod ? "clothes" : (HABIT_OF.find(([, names]) => names.test(auto))?.[0] ?? "boxes"));

/** @param o {{w, d, h, build}} @param p исполнение: stuff — содержимое */
export function cabinet(k, o, p = {}) {
  // Высота низа шкафа над полом: от неё зависит, где у двери ручка.
  const b = { ...o.build, floor: o.z ?? 0 };
  const { panels, cells } = cabinetParts(b, o);
  const drawers = new Map();
  if (o.worktop) buildWorktop(k, o.worktop, { y: o.h - o.worktop.t, drop: o.h - o.worktop.t });
  for (const p of panels) {
    if (o.worktop && p.name === "Столешница") continue;
    if (p.tray && !p.facade) continue;
    if (p.drawer) {
      const list = drawers.get(p.drawer) ?? [];
      drawers.set(p.drawer, [...list, p]);
    } else if (p.door?.kind === "slide") slidingDoor(k, p, b.sliding);
    else if (p.facade) door(k, p, b, `door${k.moving.length}`);
    else {
      const [x, y, z] = p.at;
      const turn = p.tilt ? [p.tilt, 0, 0] : undefined;
      k.box(p.slot, [x, y - p.size[1] / 2, z], p.size, p.name === "Столешница" ? 0.003 : SOFT_EDGE, { grain: p.grain, turn });
    }
  }
  let order = 0;
  const reach = reachOf(panels, b.sliding);
  for (const list of drawers.values()) {
    const front = list.find((p) => p.facade);
    k.moves({ kind: "slide", shift: [0, 0, reach(front)], group: `drawer${order++}` }, [0, 0, 0], () => {
      const rail = list.find((p) => p.name === "Дно ящика");
      if (rail) for (const s of [-1, 1]) k.box("metal", [rail.at[0] + s * (rail.size[0] / 2 + 0.004), rail.at[1] + 0.01, rail.at[2]], [0.008, 0.03, rail.size[2]], 0.001);
      for (const p of list) {
        if (p.facade) k.at(p.at, door(k, p, b));
        else k.box(p.slot, [p.at[0], p.at[1] - p.size[1] / 2, p.at[2]], p.size, SOFT_EDGE, { grain: p.grain });
      }
    });
  }
  if (b.sliding > 1) {
    const span = o.w - 2 * (b.top ? b.over : 0) - 2 * b.t;
    const z = o.d / 2 - (b.top ? b.over : 0) - 0.046;
    const low = b.base === "none" ? 0 : b.baseH;
    k.box("metal", [0, low + b.t, z], [span, 0.006, 0.08], 0.001);
    k.box("metal", [0, o.h - b.top - b.t - 0.04, z], [span, 0.04, 0.084], 0.002);
  }
  for (const c of cells) furnish(k, c, b);
  const habit = HABITS[p.stuff ?? usualStuff(p, cells.some((c) => c.fill === "rod"))];
  if (habit) contents(k, b, cells, [...drawers.values()], habit, reach);
  feet(k, o, b);
}

/** Вещи на полках и петли, которыми двери держатся. Открытые полки видно всегда, остальное — только за открытой дверью. */
function contents(k, b, cells, drawers, habit, reach) {
  cells.forEach((c, seed) => {
    const own = b.columns[c.column].cells[c.index];
    const open = (own.front === "none" && !b.sliding) || own.glass;
    const put = (build) => (open ? build() : k.inside(build));
    const n = Math.max(1, own.n);
    if (c.fill === "rod") put(() => k.at([c.x, c.y + c.h / 2 - 0.06, c.z], () => hangers(k, c.w - 0.12, 0, Math.max(2, Math.round(c.w / 0.09)), c.h - 0.12)));
    else if (c.fill === "wine") put(() => wine(k, c, seed));
    else if (c.fill === "shoes") put(() => {
      if (own.front === "none") for (let i = 0; i < n; i++) k.at([c.x, c.y - c.h / 2 + 0.09 + ((c.h - 0.06) * i) / n, c.z], () => fill(k, "shoes", { x: 0, y: b.t / 2, z: 0, w: c.w - 0.04, h: c.h / n - 0.06,
        d: Math.min(c.d - 0.03, 0.34) - 0.03 },
        seed + i), { rx: 18 });
    });
    else if (c.fill === "shelves" || (c.fill === "empty" && !open)) put(() => {
      const rows = c.fill === "shelves" ? own.n + 1 : 1;
      for (let i = 0; i < rows; i++) fill(k, habit.shelf, { x: c.x, y: c.y - c.h / 2 + (c.h * i) / rows + (i ? b.t / 2 : 0) + 0.0005, z: c.z - 0.01, w: c.w - 0.04, h: c.h / rows - 0.03, d: c.d - 0.05 }, seed + i);
    });
    else if (c.fill === "basket") for (let i = 0; i < n; i++) {
      const y = c.y - c.h / 2 + 0.04 + ((c.h - 0.06) * i) / n;
      k.moves({ kind: "slide", shift: [0, 0, Math.min(0.36, c.d * 0.8)], group: `basket${c.column}-${c.index}-${i}` }, [0, 0, 0], () => fill(k, "clothes", { x: c.x, y: y + 0.003, z: c.z, w: c.w - 0.05,
        h: Math.min(0.2, c.h / n - 0.03), d: c.d - 0.08 }, seed + i));
    }
  });
  drawers.forEach((list, i) => {
    const bottom = list.find((p) => p.name === "Дно ящика");
    const front = list.find((p) => p.facade);
    if (!bottom) return;
    const [x, y, z] = bottom.at;
    const [w, , d] = bottom.size;
    k.moves({ kind: "slide", shift: [0, 0, reach(front)], group: `drawer${i}`, inside: true }, [0, 0, 0], () => fill(k, i === drawers.length - 1 || front.size[1] < 0.16 ? habit.first : habit.drawer, { x,
      y: y + 0.004, z, w: w - 0.02, h: front.size[1] - 0.05, d: d - 0.03 }, i));
  });
}

/** Ячейки для вина и бутылки в них. */
const grid = (c) => [Math.max(1, Math.round(c.w / 0.11)), Math.max(1, Math.round(c.h / 0.11))];
function wine(k, c, seed) {
  const [nx, ny] = grid(c);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i * 3 + j * 5 + seed) % 4) lying(k, [c.x - c.w / 2 + (c.w * (i + 0.5)) / nx, c.y - c.h / 2 + (c.h * j) / ny + (j ? 0.004 : 0) + 0.037, c.z],
    c.d - 0.06, i + j);
}
function furnish(k, c, b) {
  const [left, right, bottom, top] = [c.x - c.w / 2, c.x + c.w / 2, c.y - c.h / 2, c.y + c.h / 2];
  if (c.fill === "rod") {
    const y = top - 0.06;
    k.tube("metal", [[left, y, c.z], [right, y, c.z]], 0.0125, { sides: 20 });
    for (const [x, s] of [[left, 1], [right, -1]])
      k.cyl("metal", [x, y, c.z], 0.024, 0.008, { turn: [0, 0, -90 * s] });
  } else if (c.fill === "basket") {
    const n = Math.max(1, b.columns[c.column].cells[c.index].n);
    for (let i = 0; i < n; i++) {
      const y = bottom + 0.04 + ((c.h - 0.06) * i) / n;
      const [w, d, h] = [c.w - 0.03, c.d - 0.05, Math.min(0.16, (c.h / n) * 0.6)];
      runners(k, "metal", [c.x, y + h - 0.012, c.z], w + 0.004, d, 0.013);
      k.moves({ kind: "slide", shift: [0, 0, Math.min(0.36, c.d * 0.8)], group: `basket${c.column}-${c.index}-${i}` }, [c.x, y, c.z], () => {
        for (const level of [0, h])
          k.pipe("metal", [[-w / 2, level, -d / 2], [w / 2, level, -d / 2], [w / 2, level, d / 2], [-w / 2, level, d / 2], [-w / 2, level, -d / 2]], 0.003, 0.02, { sides: 8 });
        for (let j = 0; j <= 10; j++)
          k.pipe(
            "metal",
            [[-w / 2 + (w * j) / 10, h, -d / 2], [-w / 2 + (w * j) / 10, 0, -d / 2], [-w / 2 + (w * j) / 10, 0, d / 2], [-w / 2 + (w * j) / 10, h, d / 2]],
            0.0016,
            0.015,
            { sides: 6 },
          );
      });
    }
  } else if (c.fill === "wine") {
    const [nx, ny] = grid(c);
    for (let i = 1; i < nx; i++) k.box("inner", [left + (c.w * i) / nx, bottom, c.z], [0.008, c.h, c.d - 0.02], 0.0006);
    for (let i = 1; i < ny; i++) k.box("inner", [c.x, bottom + (c.h * i) / ny - 0.004, c.z], [c.w, 0.008, c.d - 0.02], 0.0006);
  } else if (c.fill === "oven" || c.fill === "microwave") {
    const { left: l, right: r, top: t, bottom: b0 } = c.front;
    k.at([(l + r) / 2, (t + b0) / 2, c.zFront], () => (c.fill === "oven" ? ovenFace : microwaveFace)(k, r - l, t - b0));
  }
}

function feet(k, o, b) {
  if (b.base === "none" || b.base === "plinth" || !b.baseH) return;
  const n = o.w > 1.3 ? 3 : 2;
  const [w, d, h] = [o.w - 0.16, o.d - 0.14, b.baseH];
  for (let i = 0; i < n; i++) {
    for (const z of [-1, 1]) {
      const x = -w / 2 + (w * i) / (n - 1);
      if (b.base === "legs")
        k.at(
          [x, 0, (z * d) / 2],
          () =>
            k.lathe("legs", [0, 0, 0], [[0, 0], [0.012, 0], [0.013, 0.003], [0.02, h - 0.004], [0.02, h], [0, h]], { sides: 28 }),
          { rx: -z * 5, rz: i === 0 ? 5 : i === n - 1 ? -5 : 0 },
        );
      else k.box("metal", [x, 0, (z * d) / 2], [0.025, h, 0.025], 0.002);
    }
  }
  if (b.base === "metal") for (const z of [-1, 1]) k.box("metal", [0, h - 0.02, (z * d) / 2], [w, 0.02, 0.025], 0.002);
}
