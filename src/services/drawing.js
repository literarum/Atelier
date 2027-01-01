/** План в виде простых примитивов — основа для DXF. Координаты в метрах, ось Y вниз. */
import { fmt, millimetres } from "../core/utils.js";
import { itemName, shapeOf } from "../data/catalog.js";
import { POINT_MAP } from "../data/utilities.js";
import { dxfOf } from "./cad.js";
import { topOf } from "./furnish.js";
import { bounds, corners, outline } from "./geometry.js";
import { pointAt } from "./lines.js";
import { doorLeaf, doorFamily, isSwinging, styleOf } from "./openings.js";
import { blockSweeps, sectionsOf } from "./sections.js";
import { activeOpenings, insideOf, activeWalls, solidSpans, wallBox, wallThickness } from "./walls.js";
import { wallJunctions } from "./junctions.js";
import { contour, cutRing, onPlan } from "./worktop.js";
import { zoneArea } from "./zones.js";

const DRAWING_LAYERS = Object.freeze({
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
  for (const { points } of wallJunctions(walls, settings).flatMap((j) => j.fills)) shape("WALLS", points, { fill: DRAWING_LAYERS.WALLS.color });
  for (const o of openings) drawOpening(o, shape, line, items, insideOf(o, data));
  for (const o of data.objects) {
    const box = corners(o);
    const top = topOf(o);
    if (top) for (const ring of [contour(top.points).ring, ...top.cuts.map(cutRing)]) shape("FURNITURE", ring.map((p) => onPlan(o, p)));
    if (shapeOf(o) !== "worktop") {
      shape("FURNITURE", box);
      // Черта у тыльной стороны показывает, как предмет повёрнут.
      line("FURNITURE", mix(box[0], box[3], 0.12), mix(box[1], box[2], 0.12));
    }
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

function drawOpening(o, shape, line, items, inside) {
  const half = o.width / 2;
  const at = (t, across = 0) => pointAt(o, o.at + t, across);
  if (o.sections) {
    for (const s of sectionsOf(o)) shape(s.door ? "DOORS" : "WINDOWS", [at(s.from, -0.08), at(s.to, -0.08), at(s.to, 0.08), at(s.from, 0.08)]);
    for (const [hinge, ...arc] of blockSweeps(o, inside)) {
      line("DOORS", hinge, arc.at(-1));
      items.push({ kind: "polyline", layer: "DOORS", points: arc, closed: false });
    }
    return;
  }
  if (o.kind === "window") {
    shape("WINDOWS", [at(-half, -0.08), at(half, -0.08), at(half, 0.08), at(-half, 0.08)]);
    line("WINDOWS", at(-half), at(half));
    return;
  }
  for (const side of [-half, half]) line("DOORS", at(side, -0.09), at(side, 0.09));
  if (doorFamily(o) === "sliding") line("DOORS", at(-half + doorLeaf(o), 0.12), at(-half, 0.12));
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

export const dxfFile = (data) => dxfOf(planDrawing(data), DRAWING_LAYERS, bounds(data.rooms));
