/** План в виде простых примитивов — общая основа для SVG и DXF. Координаты в метрах, ось Y вниз. */
import { fmt, millimetres, round } from "../core/utils.js";
import { itemName } from "../data/catalog.js";
import { POINT_MAP } from "../data/utilities.js";
import { bounds, corners, outline } from "./geometry.js";
import { pointAt } from "./lines.js";
import { doorLeaf, isSwinging, styleOf } from "./openings.js";
import { activeOpenings, activeWalls, solidSpans, wallBox, wallCorners, wallThickness } from "./walls.js";
import { zoneArea } from "./zones.js";

export const DRAWING_LAYERS = Object.freeze({
  WALLS: { name: "Стены", color: "#2b3d43", dxf: 7 }, DOORS: { name: "Двери", color: "#8f5f41", dxf: 30 }, WINDOWS: { name: "Окна", color: "#3f8b98", dxf: 4 },
  FURNITURE: { name: "Мебель", color: "#6d7f84", dxf: 8 }, UTILITIES: { name: "Сети", color: "#b4560f", dxf: 1 },
  ROOMS: { name: "Помещения", color: "#22343a", dxf: 3 }, DIMENSIONS: { name: "Размеры", color: "#5f7378", dxf: 2 },
});

export function planDrawing(data) {
  const items = [];
  const shape = (layer, points, extra) => items.push({ kind: "polyline", layer, points, closed: true, ...extra });
  const line = (layer, a, b) => items.push({ kind: "polyline", layer, points: [a, b], closed: false });
  const text = (layer, [x, y], value, size, extra) => items.push({ kind: "text", layer, x, y, value, size, rotation: 0, ...extra });
  const { settings } = data;
  const walls = activeWalls(data);
  const openings = activeOpenings(data);

  for (const room of data.rooms) {
    shape("ROOMS", outline(room), { fill: room.color, stroke: false });
    if (room.label === false) continue;
    const [x, y] = [room.x + room.w / 2, room.y + room.d / 2];
    text("ROOMS", [x, y - 0.08], room.name, 0.18);
    text("ROOMS", [x, y + 0.16], `${fmt(zoneArea(data.rooms, room))} м²`, 0.14);
  }
  for (const wall of walls) {
    const thickness = wallThickness(wall, settings);
    for (const [a, b] of solidSpans(wall, openings, 0.001)) shape("WALLS", corners(wallBox(wall, a, b, thickness)), { fill: DRAWING_LAYERS.WALLS.color });
  }
  for (const c of wallCorners(walls, settings)) shape("WALLS", corners({ ...c, rotation: 0 }), { fill: DRAWING_LAYERS.WALLS.color });
  for (const o of openings) drawOpening(o, shape, line, items);
  for (const o of data.objects) {
    const box = corners(o);
    shape("FURNITURE", box);
    // Черта у тыльной стороны показывает, как предмет повёрнут.
    line("FURNITURE", mix(box[0], box[3], 0.12), mix(box[1], box[2], 0.12));
    text("FURNITURE", [o.x, o.y], itemName(o), Math.min(0.1, o.w / 8));
  }
  for (const p of data.points) {
    items.push({ kind: "circle", layer: "UTILITIES", x: p.x, y: p.y, radius: 0.06 });
    text("UTILITIES", [p.x, p.y - 0.12], `${POINT_MAP.get(p.kind).name}, ${fmt(p.height)} м`, 0.08);
  }
  drawDimensions(data, line, text);
  return items;
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function drawOpening(o, shape, line, items) {
  const half = o.width / 2;
  const at = (t, across = 0) => pointAt(o, o.at + t, across);
  if (o.kind === "window") {
    shape("WINDOWS", [at(-half, -0.08), at(half, -0.08), at(half, 0.08), at(-half, 0.08)]);
    line("WINDOWS", at(-half), at(half));
    return;
  }
  for (const side of [-half, half]) line("DOORS", at(side, -0.09), at(side, 0.09));
  if (styleOf(o) === "sliding") line("DOORS", at(-half + doorLeaf(o), 0.12), at(-half, 0.12));
  if (!isSwinging(o)) return;
  const direction = o.flip ? 1 : -1;
  const leaves = styleOf(o) === "double" ? [[1, doorLeaf(o) / 2], [-1, doorLeaf(o) / 2]] : [[o.hinge === "end" ? -1 : 1, doorLeaf(o)]];
  for (const [side, leaf] of leaves) {
    const hinge = -side * half;
    const arc = Array.from({ length: 13 }, (_, i) => {
      const t = (i * Math.PI) / 24;
      return at(hinge + side * leaf * Math.cos(t), direction * leaf * Math.sin(t));
    });
    line("DOORS", at(hinge), arc.at(-1));
    items.push({ kind: "polyline", layer: "DOORS", points: arc, closed: false });
  }
}
function drawDimensions(data, line, text) {
  if (data.rooms.length) {
    const area = bounds(data.rooms);
    const [y, x] = [area.y + area.d + 0.5, area.x - 0.5];
    const tick = 0.06;
    line("DIMENSIONS", [area.x, y], [area.x + area.w, y]);
    line("DIMENSIONS", [x, area.y], [x, area.y + area.d]);
    for (const px of [area.x, area.x + area.w]) line("DIMENSIONS", [px - tick, y + tick], [px + tick, y - tick]);
    for (const py of [area.y, area.y + area.d]) line("DIMENSIONS", [x - tick, py + tick], [x + tick, py - tick]);
    text("DIMENSIONS", [area.x + area.w / 2, y - 0.1], String(millimetres(area.w)), 0.14);
    text("DIMENSIONS", [x - 0.1, area.y + area.d / 2], String(millimetres(area.d)), 0.14, { rotation: -90 });
  }
  for (const a of data.annotations) {
    line("DIMENSIONS", [a.x1, a.y1], [a.x2, a.y2]);
    text("DIMENSIONS", [(a.x1 + a.x2) / 2, (a.y1 + a.y2) / 2 - 0.08], `${fmt(Math.hypot(a.x2 - a.x1, a.y2 - a.y1))} м`, 0.12);
  }
}

const escapeXml = (value) => value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, "");

/** SVG в миллиметрах, масштаб 1:50: при печати 2 см на листе равны метру. */
export function svgFile(data) {
  const items = planDrawing(data);
  const area = bounds(data.rooms);
  const pad = 1;
  const n = (v) => round(v, 4);
  const [w, d] = [area.w + 2 * pad, area.d + 2 * pad];
  const groups = Object.entries(DRAWING_LAYERS).map(([id, { name, color }]) => {
    const body = items.filter((i) => i.layer === id).map((i) => {
      if (i.kind === "text") {
        const turn = i.rotation ? ` transform="rotate(${i.rotation} ${n(i.x)} ${n(i.y)})"` : "";
        return `<text x="${n(i.x)}" y="${n(i.y)}" font-size="${n(i.size)}" fill="${color}" stroke="none"${turn}>${escapeXml(i.value)}</text>`;
      }
      if (i.kind === "circle") return `<circle cx="${n(i.x)}" cy="${n(i.y)}" r="${i.radius}"/>`;
      return `<${i.closed ? "polygon" : "polyline"} points="${i.points.map((p) => p.map(n).join(",")).join(" ")}" fill="${i.fill ?? "none"}"${i.stroke === false ? ' stroke="none"' : ""}/>`;
    });
    return `<g id="${id}" stroke="${color}"><title>${name}</title>${body.join("")}</g>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${n(w * 20)}mm" height="${n(d * 20)}mm" ` +
    `viewBox="${n(area.x - pad)} ${n(area.y - pad)} ${n(w)} ${n(d)}" fill="none" stroke-width="0.015" stroke-linejoin="round" ` +
    `font-family="Inter, Arial, sans-serif" text-anchor="middle"><title>${escapeXml(data.meta?.title ?? "План")}</title>\n${groups.join("\n")}\n</svg>`;
}

/** DXF R12 — самый старый формат, который открывает любая чертёжная программа. Единица — миллиметр. */
export function dxfFile(data) {
  const out = [];
  const group = (...pairs) => {
    for (let i = 0; i < pairs.length; i += 2) out.push(String(pairs[i]), String(pairs[i + 1]));
  };
  const mm = (v) => (v * 1000).toFixed(3);
  // В R12 нет Юникода, кириллица записывается кодами \U+XXXX.
  const ascii = (value) => value.replace(/[\r\n]+/g, " ").replace(/[^\x20-\x7e]/g, (c) => `\\U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  const area = bounds(data.rooms);
  group(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 9, "$INSUNITS", 70, 4,
    9, "$EXTMIN", 10, mm(area.x), 20, mm(-area.y - area.d), 9, "$EXTMAX", 10, mm(area.x + area.w), 20, mm(-area.y), 0, "ENDSEC");
  const layers = Object.entries(DRAWING_LAYERS);
  group(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LTYPE", 70, 1, 0, "LTYPE", 2, "CONTINUOUS", 70, 0, 3, "Solid line", 72, 65, 73, 0, 40, 0, 0, "ENDTAB");
  group(0, "TABLE", 2, "LAYER", 70, layers.length);
  for (const [id, { dxf }] of layers) group(0, "LAYER", 2, id, 70, 0, 62, dxf, 6, "CONTINUOUS");
  group(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");
  for (const i of planDrawing(data)) {
    if (i.kind === "text") {
      group(0, "TEXT", 8, i.layer, 10, mm(i.x), 20, mm(-i.y), 30, 0, 40, mm(i.size), 1, ascii(i.value), 50, -i.rotation, 72, 1, 73, 2, 11, mm(i.x), 21, mm(-i.y), 31, 0);
    } else if (i.kind === "circle") group(0, "CIRCLE", 8, i.layer, 10, mm(i.x), 20, mm(-i.y), 30, 0, 40, mm(i.radius));
    else {
      group(0, "POLYLINE", 8, i.layer, 66, 1, 10, 0, 20, 0, 30, 0, 70, i.closed ? 1 : 0);
      for (const [x, y] of i.points) group(0, "VERTEX", 8, i.layer, 10, mm(x), 20, mm(-y), 30, 0);
      group(0, "SEQEND", 8, i.layer);
    }
  }
  group(0, "ENDSEC", 0, "EOF");
  return `${out.join("\r\n")}\r\n`;
}
