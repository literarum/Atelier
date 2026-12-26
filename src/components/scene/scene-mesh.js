/** Превращает проект в треугольники: полы, стены с проёмами, мебель, точки сетей. */
import { FLOOR_MAP } from "../../data/materials.js";
import { POINT_MAP } from "../../data/utilities.js";
import { outline } from "../../services/geometry.js";
import { openingCenter } from "../../services/lines.js";
import { zoneKey } from "../../services/zones.js";
import { addFurniture, addSelectionFrame } from "./furniture-models.js";
import { MeshBuilder } from "./mesh-builder.js";
import { addWalls } from "./scene-walls.js";

const SELECTED_FLOOR = "#c0d1ed";
const CEILING = "#e8e9e4";
const NOTHING = new Set();

/** @param view {{cutSides, hidden, accent, ceiling}} @returns {{opaque, clear}} буферы вершин */
export function buildSceneMesh(data, selection, { cutSides = [], hidden = NOTHING, accent, ceiling = data.settings.ceiling }) {
  const mesh = new MeshBuilder();
  const { settings } = data;
  const selected = selection?.kind === "room" ? data.rooms.find((r) => r.id === selection.id) : null;
  for (const r of data.rooms) {
    const balcony = r.kind === "balcony";
    const top = balcony ? -0.05 : 0;
    const highlighted = selected && zoneKey(selected) === zoneKey(r);
    mesh.slab(outline(r), top - 0.12, top, highlighted ? SELECTED_FLOOR : r.color, settings.materials ? FLOOR_MAP.get(r.floor)?.pattern : 0);
    if (ceiling && !balcony) mesh.slab(outline(r), settings.wallHeight, settings.wallHeight + 0.06, CEILING);
  }
  if (settings.walls) addWalls(mesh, data, { cutSides, hidden, accent, selectedId: selection?.kind === "wall" ? selection.id : null });
  if (settings.furniture) {
    const chosen = new Set(selection?.kind === "group" ? selection.ids : selection?.kind === "object" ? [selection.id] : []);
    for (const o of data.objects) {
      addFurniture(mesh, o);
      if (chosen.has(o.id)) addSelectionFrame(mesh, o, accent);
    }
  }
  if (settings.utilities) addPoints(mesh, data, selection, accent);
  if (selection?.kind === "opening") markOpening(mesh, data.openings.find((o) => o.id === selection.id), accent);
  return mesh.result();
}

/** Запас высоты: иначе солнце зажигает торцы стен тонкой полосой. */
const SHADOW_RISE = 0.08;
/** Тень отбрасывают целые стены и потолок, даже если на экране они срезаны. */
export function buildShadowMesh(data) {
  const settings = { ...data.settings, wallHeight: data.settings.wallHeight + SHADOW_RISE };
  return buildSceneMesh({ ...data, settings }, null, { accent: "#000000", ceiling: true }).opaque;
}

function addPoints(mesh, data, selection, accent) {
  for (const p of data.points) {
    const color = selection?.kind === "point" && selection.id === p.id ? accent : POINT_MAP.get(p.kind).color;
    const y = Math.min(p.height, data.settings.wallHeight - 0.04);
    mesh.box(p.x, p.y, 0.08, p.kind === "light" ? 0.08 : 0.03, Math.max(0, y - 0.04), y + 0.04, color, (p.rotation * Math.PI) / 180);
  }
}
/** Выбранный проём отмечен полоской на полу под ним. */
function markOpening(mesh, o, accent) {
  if (!o) return;
  const [x, z] = openingCenter(o);
  mesh.box(x, z, 0.5, 0.5, 0.003, 0.012, accent, Math.PI / 4);
}
