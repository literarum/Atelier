/** Стены, ограждение балкона, двери и окна. */
import { COLORS } from "../../core/constants.js";
import { shareOf } from "../../services/layers.js";
import { wallFaces } from "../../services/faces.js";
import { bounds, corners, polysOverlap } from "../../services/geometry.js";
import { frame, pointAt } from "../../services/lines.js";
import { doorFamily, doorLeaf, sashesOf } from "../../services/openings.js";
import { cutouts } from "../../services/sections.js";
import { activeOpenings, activeWalls, allWalls, onWallLine, placeOn, solidSpans, wallBox, wallCorners, wallJoints, wallThickness } from "../../services/walls.js";

export const CUT_HEIGHT = 0.13;
/** Нахлёст соседних участков стены: без него на стыках видны щели в один пиксель. */
const LAP = 0.002;
const FRAME_WIDTH = 0.055;
const FRAME = { door: "#a58b71", window: "#8baeb6" };
const LEAF = "#b99776";
const RAILING = { base: "#6f8e86", rail: "#58736c", post: "#6d8b83", step: 0.36 };
const DEMOLISH = "#d05050";
const BUILD = "#8fc7b0";

/** Наружная стена со стороны камеры срезается, чтобы открыть комнату. */
export function isCut(wall, area, sides) {
  if (!wall.exterior || wall.balconyExterior) return false;
  const near = (value) => Math.abs(wall.coord - value) < 0.001;
  if (wall.axis === "h") return (sides.includes("bottom") && near(area.y + area.d)) || (sides.includes("top") && near(area.y));
  if (wall.axis === "v") return (sides.includes("right") && near(area.x + area.w)) || (sides.includes("left") && near(area.x));
  // Наклонная стена срезается, если её наружная сторона смотрит на камеру.
  const [mx, my] = pointAt(wall, (wall.start + wall.end) / 2);
  const outward = [mx - area.x - area.w / 2, my - area.y - area.d / 2];
  const { across } = frame(wall);
  const sign = Math.sign(across[0] * outward[0] + across[1] * outward[1]);
  const [nx, ny] = across.map((v) => v * sign);
  return (sides.includes("right") && nx > 0.6) || (sides.includes("left") && nx < -0.6) || (sides.includes("bottom") && ny > 0.6) || (sides.includes("top") && ny < -0.6);
}

/** Балкон выступает за наружную стену, поэтому «передняя» линия считается без него. */
export const indoorBounds = (data) => bounds(data.rooms.filter((r) => r.kind !== "balcony"));

/** Стены, которые закрывают от камеры выбранное место. */
export function obscuringWalls(data, target, [eyeX, , eyeZ]) {
  if (!target) return new Set();
  const [dx, dz] = [target.x - eyeX, target.y - eyeZ];
  const length = Math.hypot(dx, dz) || 1;
  const reach = target.reach ?? 0.3;
  const [nx, nz] = [(-dz / length) * reach, (dx / length) * reach];
  const sight = [[eyeX, eyeZ], [target.x + nx, target.y + nz], [target.x - nx, target.y - nz]];
  return new Set(activeWalls(data).filter((w) => !w.balconyExterior && polysOverlap(corners(wallBox(w, w.start, w.end, 0.05)), sight)).map((w) => w.id));
}

/** @param options {{cutSides, hidden: Set<string>, selectedId, accent}} */
export function addWalls(mesh, data, { cutSides, hidden, selectedId, accent }) {
  const { settings } = data;
  const planned = settings.phase === "plan";
  const area = indoorBounds(data);
  const walls = activeWalls(data);
  const openings = activeOpenings(data);
  const finishes = new Map(wallFaces(data).map((f) => [`${f.wall.id}:${f.side}`, f.finish]));
  const heightOf = (wall) => (isCut(wall, area, cutSides) ? CUT_HEIGHT : settings.wallHeight);
  const colorOf = (wall) => (wall.id === selectedId ? accent : planned && wall.status === "new" ? BUILD : COLORS.wall);
  const sidesOf = (wall) => {
    if (wall.id === selectedId || (planned && wall.status === "new")) return undefined;
    const material = (side) => {
      const finish = finishes.get(`${wall.id}:${side}`);
      return finish && { color: finish.color };
    };
    return [material(-1), undefined, material(1), undefined];
  };
  for (const wall of walls) {
    const build = () => addWall(mesh, wall, data, { openings, height: heightOf(wall), color: colorOf(wall), sides: sidesOf(wall) });
    if (wall.balconyExterior) addRailing(mesh, wall);
    else if (hidden.has(wall.id)) mesh.transparent(build);
    else build();
  }
  if (planned) {
    for (const wall of allWalls(data).filter((w) => w.status === "demolish" && !w.balconyExterior)) {
      mesh.transparent(() => addWall(mesh, wall, data, { openings: data.openings, height: settings.wallHeight, color: DEMOLISH, bare: true }));
    }
  }
  const visible = walls.filter((w) => !w.balconyExterior && !hidden.has(w.id));
  const top = (joined) => Math.max(...joined.map(heightOf));
  for (const c of wallCorners(visible, settings)) mesh.box(c.x, c.y, c.w, c.d, 0, top(c.walls), COLORS.wall);
  for (const j of wallJoints(visible, settings)) {
    const ring = Array.from({ length: 10 }, (_, i) => [j.x + Math.cos((i * Math.PI) / 5) * j.radius, j.y + Math.sin((i * Math.PI) / 5) * j.radius]);
    mesh.slab(ring, 0, top(j.walls), COLORS.wall);
  }
}

function addRailing(mesh, wall) {
  mesh.beam(wall, wall.start, wall.end, -0.05, 0.16, 0.11, RAILING.base);
  mesh.beam(wall, wall.start, wall.end, 0.99, 1.06, 0.075, RAILING.rail);
  for (let at = wall.start + 0.12; at < wall.end - 0.05; at += RAILING.step) {
    mesh.beam(wall, at, Math.min(wall.end, at + 0.035), 0.16, 1.01, 0.055, RAILING.post);
  }
}

function addWall(mesh, wall, data, { openings, height, color, sides, bare }) {
  const thickness = wallThickness(wall, data.settings);
  const cut = height === CUT_HEIGHT;
  const holes = cut ? openings.filter((o) => o.sill < CUT_HEIGHT) : openings;
  for (const [a, b] of solidSpans(wall, holes)) mesh.beam(wall, a - LAP, b + LAP, 0, height, thickness, color, { sides });
  if (cut) return;
  for (const o of openings.filter((item) => onWallLine(item, wall)).flatMap(cutouts)) {
    const at = placeOn(wall, o);
    const a = Math.max(wall.start, at - o.width / 2);
    const b = Math.min(wall.end, at + o.width / 2);
    if (b <= a) continue;
    mesh.beam(wall, a - LAP, b + LAP, 0, o.sill, thickness, color, { sides });
    mesh.beam(wall, a - LAP, b + LAP, o.sill + o.height, height, thickness, color, { sides });
    if (data.settings.openings && shareOf(data.settings, "openings", "scene") && !bare) addOpening(mesh, wall, o, { a, b, thickness, top: Math.min(height, o.sill + o.height) });
  }
}

function addOpening(mesh, wall, o, { a, b, thickness, top }) {
  const color = FRAME[o.kind];
  const arch = doorFamily(o) === "arch";
  const depth = thickness * (arch ? 1.04 : 1.2);
  mesh.beam(wall, a, a + FRAME_WIDTH, o.sill, top, depth, color);
  mesh.beam(wall, b - FRAME_WIDTH, b, o.sill, top, depth, color);
  mesh.beam(wall, a, b, top - FRAME_WIDTH, top, depth - 0.002, color);
  if (o.kind === "door") {
    if (!arch) DOORS[doorFamily(o)](mesh, wall, o, a, b);
    return;
  }
  mesh.transparent(() => mesh.beam(wall, a + FRAME_WIDTH, b - FRAME_WIDTH, o.sill + 0.03, top - 0.065, 0.025, COLORS.glass));
  const sashes = sashesOf(o).length;
  for (let i = 1; i < sashes; i++) {
    const x = a + ((b - a) * i) / sashes;
    mesh.beam(wall, x - 0.025, x + 0.025, o.sill, top, 0.045, "#e8f2ed");
  }
  mesh.beam(wall, a, b, Math.max(0.005, o.sill - 0.04), o.sill + 0.03, depth - 0.002, color);
}

/** Полотно показано открытым на 90°, петли и сторона — как на плане. */
function leaf(mesh, wall, o, hinge, length) {
  const side = o.flip ? 1 : -1;
  const [x, z] = pointAt(wall, hinge, (side * length) / 2);
  mesh.box(x, z, length, 0.045, 0.01, o.height - FRAME_WIDTH, LEAF, frame(wall).radians + Math.PI / 2);
}
const DOORS = {
  swing: (mesh, wall, o, a, b) => leaf(mesh, wall, o, o.hinge === "end" ? b : a, Math.min(doorLeaf(o), b - a - 0.04)),
  double(mesh, wall, o, a, b) {
    for (const hinge of [a, b]) leaf(mesh, wall, o, hinge, Math.min(doorLeaf(o), b - a - 0.04) / 2);
  },
  /** Раздвижное полотно сдвинуто на три четверти вдоль стены. */
  sliding(mesh, wall, o, a, b) {
    const length = doorLeaf(o);
    const from = o.hinge === "end" ? b - length * 0.25 : a - length * 0.75;
    mesh.beam(wall, from, from + length, 0.01, o.height, 0.04, LEAF, { across: (o.flip ? 1 : -1) * 0.13 });
  },
};
