/** Превращает проект в треугольники: полы, стены с проёмами, балкон, мебель. */
import { COLORS } from "../../core/constants.js";
import { bounds } from "../../services/geometry.js";
import { doorLeaf } from "../../services/openings.js";
import { onWallLine, solidSpans, wallCorners, wallThickness, wallsOf } from "../../services/walls.js";
import { zoneKey } from "../../services/zones.js";
import { addFurniture, addSelectionFrame } from "./furniture-models.js";
import { MeshBuilder } from "./mesh-builder.js";

const CUT_HEIGHT = 0.13;
/** Нахлёст соседних участков стены: без него на стыках видны щели в один пиксель. */
const LAP = 0.002;
const FRAME_WIDTH = 0.055;
const FRAME = { door: "#a58b71", window: "#8baeb6" };
const RAILING = { base: "#6f8e86", rail: "#58736c", post: "#6d8b83", step: 0.36 };
const SELECTED_FLOOR = "#c0d1ed";

/** @param cutSides стороны плана, обращённые к камере */
export function buildSceneMesh(data, selection, cutSides, accent) {
  const mesh = new MeshBuilder();
  const { settings } = data;
  addFloors(mesh, data, selection);
  if (settings.walls) addWalls(mesh, data, settings.cutaway ? cutSides : []);
  if (settings.furniture) {
    for (const o of data.objects) {
      addFurniture(mesh, o);
      if (selection?.kind === "object" && selection.id === o.id) addSelectionFrame(mesh, o, accent);
    }
  }
  return new Float32Array(mesh.buffer);
}

function addFloors(mesh, data, selection) {
  const selected = selection?.kind === "room" ? data.rooms.find((r) => r.id === selection.id) : null;
  const { wallHeight, ceiling } = data.settings;
  for (const r of data.rooms) {
    const balcony = r.kind === "balcony";
    const top = balcony ? -0.05 : 0;
    const color = selected && zoneKey(selected) === zoneKey(r) ? SELECTED_FLOOR : r.color;
    const slab = (y0, y1, tone) => mesh.box(r.x + r.w / 2, r.y + r.d / 2, r.w, r.d, y0, y1, tone);
    slab(top - 0.12, top, color);
    if (ceiling && !balcony) slab(wallHeight, wallHeight + 0.06, "#e8e9e4");
  }
}

function isCut(wall, area, sides) {
  if (!wall.exterior || wall.balconyExterior) return false;
  const near = (value) => Math.abs(wall.coord - value) < 0.001;
  return wall.axis === "h"
    ? (sides.includes("bottom") && near(area.y + area.d)) || (sides.includes("top") && near(area.y))
    : (sides.includes("right") && near(area.x + area.w)) || (sides.includes("left") && near(area.x));
}

function addWalls(mesh, data, cutSides) {
  const { settings } = data;
  // Балкон выступает за наружную стену, поэтому «передняя» линия считается без него.
  const area = bounds(data.rooms.filter((r) => r.kind !== "balcony"));
  const walls = wallsOf(data.rooms);
  const heightOf = (wall) => (isCut(wall, area, cutSides) ? CUT_HEIGHT : settings.wallHeight);
  for (const wall of walls) {
    if (wall.balconyExterior) addRailing(mesh, wall);
    else if (heightOf(wall) === CUT_HEIGHT) addCutWall(mesh, wall, data);
    else addFullWall(mesh, wall, data);
  }
  for (const corner of wallCorners(walls, settings)) {
    if (corner.walls.some((w) => w.balconyExterior)) continue;
    mesh.box(corner.x, corner.y, corner.w, corner.d, 0, Math.max(...corner.walls.map(heightOf)), COLORS.wall);
  }
}

function addRailing(mesh, wall) {
  mesh.beam(wall, wall.start, wall.end, -0.05, 0.16, 0.11, RAILING.base);
  mesh.beam(wall, wall.start, wall.end, 0.99, 1.06, 0.075, RAILING.rail);
  for (let at = wall.start + 0.12; at < wall.end - 0.05; at += RAILING.step) {
    mesh.beam(wall, at, Math.min(wall.end, at + 0.035), 0.16, 1.01, 0.055, RAILING.post);
  }
}

function addCutWall(mesh, wall, data) {
  const thickness = wallThickness(wall, data.settings);
  const doors = data.openings.filter((o) => o.kind === "door");
  for (const [a, b] of solidSpans(wall, doors)) mesh.beam(wall, a - LAP, b + LAP, 0, CUT_HEIGHT, thickness, COLORS.wall);
}

function addFullWall(mesh, wall, data) {
  const { wallHeight, openings: showOpenings } = data.settings;
  const thickness = wallThickness(wall, data.settings);
  for (const [a, b] of solidSpans(wall, data.openings)) mesh.beam(wall, a - LAP, b + LAP, 0, wallHeight, thickness, COLORS.wall);
  for (const o of data.openings) {
    const a = Math.max(wall.start, o.at - o.width / 2);
    const b = Math.min(wall.end, o.at + o.width / 2);
    if (!onWallLine(o, wall) || b <= a) continue;
    mesh.beam(wall, a - LAP, b + LAP, 0, o.sill, thickness, COLORS.wall);
    mesh.beam(wall, a - LAP, b + LAP, o.sill + o.height, wallHeight, thickness, COLORS.wall);
    if (showOpenings) addOpening(mesh, wall, o, a, b, thickness, wallHeight);
  }
}

function addOpening(mesh, wall, o, a, b, thickness, wallHeight) {
  const top = Math.min(wallHeight, o.sill + o.height);
  const frame = FRAME[o.kind];
  mesh.beam(wall, a, a + FRAME_WIDTH, o.sill, top, thickness * 1.2, frame);
  mesh.beam(wall, b - FRAME_WIDTH, b, o.sill, top, thickness * 1.2, frame);
  mesh.beam(wall, a, b, top - FRAME_WIDTH, top, thickness * 1.18, frame);
  if (o.kind === "door") {
    addDoorLeaf(mesh, wall, o, a, b);
    return;
  }
  mesh.beam(wall, a + FRAME_WIDTH, b - FRAME_WIDTH, o.sill + 0.03, top - 0.065, 0.025, COLORS.glass);
  mesh.beam(wall, o.at - 0.025, o.at + 0.025, o.sill, top, 0.045, "#e8f2ed");
  mesh.beam(wall, a, b, o.sill - 0.04, o.sill + 0.03, thickness * 1.18, frame);
}

/** Полотно показано открытым на 90°, петли и сторона — как на плане. */
function addDoorLeaf(mesh, wall, o, a, b) {
  const length = Math.min(doorLeaf(o), b - a - 0.04);
  const hinge = o.hinge === "end" ? b : a;
  const side = o.flip ? 1 : -1;
  const [x, z, dx, dz] = wall.axis === "h" ? [hinge, wall.coord, 0, side] : [wall.coord, hinge, -side, 0];
  mesh.box(x + (dx * length) / 2, z + (dz * length) / 2, length, 0.045, 0.01, o.height - FRAME_WIDTH, "#b99776", Math.atan2(dz, dx));
}
