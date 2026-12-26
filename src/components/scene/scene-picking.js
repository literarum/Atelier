/** Какой предмет или помещение пересекает луч камеры. */
import { contains } from "../../services/geometry.js";

export function pickItem(data, { eye, direction }) {
  let winner = null;
  let best = Infinity;
  for (const o of data.settings.furniture ? data.objects : []) {
    const distance = hitBox(o, eye, direction);
    if (distance < best) {
      best = distance;
      winner = { kind: "object", id: o.id };
    }
  }
  return winner ?? pickFloor(data.rooms, eye, direction);
}

/** Пересечение с повёрнутым габаритом (метод плит). @returns расстояние или Infinity */
function hitBox(o, eye, direction) {
  const angle = (-o.rotation * Math.PI) / 180;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const toLocal = (x, y, z) => [x * c - z * s, y, x * s + z * c];
  const origin = toLocal(eye[0] - o.x, eye[1], eye[2] - o.y);
  const ray = toLocal(...direction);
  const min = [-o.w / 2, 0, -o.d / 2];
  const max = [o.w / 2, o.h, o.d / 2];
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
  const t = -eye[1] / direction[1];
  if (!Number.isFinite(t) || t <= 0) return null;
  const room = rooms.find((r) => contains(r, eye[0] + direction[0] * t, eye[2] + direction[2] * t));
  return room ? { kind: "room", id: room.id } : null;
}
