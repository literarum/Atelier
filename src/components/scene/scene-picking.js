/** Какой предмет, стена или помещение пересекает луч камеры. */
import { canPick } from "../../services/layers.js";
import { contains } from "../../services/geometry.js";
import { activeWalls, wallBox, wallThickness } from "../../services/walls.js";
import { CUT_HEIGHT, indoorBounds, isCut } from "./scene-walls.js";

/** @param view {{cutSides, hidden, walking}} какие стены сейчас срезаны или прозрачны */
export function pickItem(data, { eye, direction }, { cutSides = [], hidden = new Set(), walking = false } = {}) {
  const objects = data.objects.filter((o) => canPick(data.settings, "object", o, "scene")).map((o) => ({ kind: "object", id: o.id, distance: hitBox(o, eye, direction) }));
  const area = indoorBounds(data);
  const walls = (data.settings.walls && canPick(data.settings, "wall", null, "scene") ? activeWalls(data) : []).filter((w) => !w.balconyExterior && !hidden.has(w.id)).map((w) => {
    const h = isCut(w, area, cutSides) ? CUT_HEIGHT : data.settings.wallHeight;
    return { kind: "wall", id: w.id, distance: hitBox({ ...wallBox(w, w.start, w.end, wallThickness(w, data.settings)), h }, eye, direction) };
  });
  const nearest = (list) => list.filter((i) => i.distance < Infinity).sort((a, b) => a.distance - b.distance)[0];
  const object = nearest(objects);
  const wall = nearest(walls);
  const floor = pickFloor(data.rooms, eye, direction);
  // Снаружи предмет выбирается и сквозь стену: иначе до него не добраться. На прогулке стена — преграда.
  const winner = walking ? nearest([object, wall, floor].filter(Boolean)) : object ?? nearest([wall, floor].filter(Boolean));
  return winner ? { kind: winner.kind, id: winner.id } : null;
}

/** Пересечение с повёрнутым габаритом (метод плит). @returns расстояние или Infinity */
function hitBox(o, eye, direction) {
  const angle = (-o.rotation * Math.PI) / 180;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const toLocal = (x, y, z) => [x * c - z * s, y, x * s + z * c];
  const origin = toLocal(eye[0] - o.x, eye[1], eye[2] - o.y);
  const ray = toLocal(...direction);
  const low = o.z ?? 0;
  const min = [-o.w / 2, low, -o.d / 2];
  const max = [o.w / 2, low + o.h, o.d / 2];
  let near = 0;
  let far = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(ray[i]) < 1e-8) {
      if (origin[i] < min[i] || origin[i] > max[i]) return Infinity;
      continue;
    }
    const a = (min[i] - origin[i]) / ray[i];
    const b = (max[i] - origin[i]) / ray[i];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return far >= near ? near : Infinity;
}

function pickFloor(rooms, eye, direction) {
  const distance = -eye[1] / direction[1];
  if (!Number.isFinite(distance) || distance <= 0) return null;
  const room = rooms.find((r) => contains(r, eye[0] + direction[0] * distance, eye[2] + direction[2] * distance));
  return room ? { kind: "room", id: room.id, distance } : null;
}

/** Перенос устроен так же, как на плане: те же привязки к стенам и соседям. */
export function dragHost({ store, actions, canvas, orbit }) {
  const { grid, snap } = store.data.settings;
  return {
    store, actions, camera: { scale: canvas.clientHeight / Math.max(1, orbit.distance) },
    snap: (v) => (snap ? Math.round(v / grid) * grid : v), clearHints() {}, requestDraw() {},
  };
}
