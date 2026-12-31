/** Превращает проект в треугольники: полы, стены с проёмами, мебель, точки сетей. */
import { POINT_MAP } from "../../data/utilities.js";
import { outline } from "../../services/geometry.js";
import { shareOf, shownObjects } from "../../services/layers.js";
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
  const chosen = (kind) => (selection?.kind === kind ? selection.id : null);
  const shown = (layer) => settings[layer] && shareOf(settings, layer, "scene");
  addRooms(mesh, data, data.rooms.find((r) => r.id === chosen("room")), ceiling);
  if (shown("walls")) addWalls(mesh, data, { cutSides, hidden, accent, selectedId: chosen("wall") });
  if (settings.furniture) {
    const marked = new Set(selection?.kind === "group" ? selection.ids : [chosen("object")]);
    for (const o of shownObjects(data, "scene")) {
      addFurniture(mesh, o);
      if (marked.has(o.id)) addSelectionFrame(mesh, o, accent);
    }
  }
  if (shown("utilities")) addPoints(mesh, data, selection, accent);
  markOpening(mesh, data.openings.find((o) => o.id === chosen("opening")), accent);
  return mesh.result();
}
function addRooms(mesh, { rooms, settings }, selected, ceiling) {
  for (const r of rooms) {
    const balcony = r.kind === "balcony";
    const top = balcony ? -0.05 : 0;
    const highlighted = selected && zoneKey(selected) === zoneKey(r);
    mesh.slab(outline(r), top - 0.12, top, highlighted ? SELECTED_FLOOR : r.color);
    if (ceiling && !balcony) mesh.slab(outline(r), settings.wallHeight, settings.wallHeight + 0.06, CEILING);
  }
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
