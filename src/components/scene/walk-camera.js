/** Прогулка от первого лица: камера на уровне глаз, стены и мебель не пропускают. */
import { clamp } from "../../core/utils.js";
import { contains } from "../../services/geometry.js";
import { blocksDoor } from "../../services/placement.js";
import { activeWalls, wallBlocks } from "../../services/walls.js";
import { mainPart } from "../../services/zones.js";
import { lookAt, matMul, perspective, vcross, vnorm } from "./math3d.js";

const FOV = 1.15;
const [NEAR, FAR] = [0.05, 200];
const EYE = 1.6;
const BODY = 0.2;
const LOOK_SPEED = 0.005;
const MAX_PITCH = 1.2;
/** Через предмет ниже этого можно перешагнуть. */
const STEP_OVER = 0.15;

export class WalkCamera {
  constructor() {
    Object.assign(this, { x: 0, z: 0, yaw: 0, pitch: -0.08, data: null, blocks: [] });
  }

  /** Обновляет препятствия, если изменился проект. */
  setProject(data) {
    if (this.data === data) return;
    this.data = data;
    this.blocks = [
      ...activeWalls(data).flatMap((w) => wallBlocks(w, data, 1.75)),
      ...(data.settings.furniture ? data.objects.filter((o) => blocksDoor(o) && (o.z ?? 0) + o.h > STEP_OVER) : []),
    ];
  }

  /** Встаёт в выбранное помещение или в самое большое, лицом к его дальней стороне. */
  enter(data, selected) {
    this.setProject(data);
    const room = selected ?? data.rooms.filter((r) => r.kind !== "balcony").sort((a, b) => b.w * b.d - a.w * a.d)[0] ?? data.rooms[0];
    if (!room) return;
    const main = mainPart(data.rooms, room);
    const spot = this.#freeSpot(main) ?? [main.x + main.w / 2, main.y + main.d / 2];
    [this.x, this.z] = spot;
    this.pitch = -0.08;
    const [dx, dz] = [main.x + main.w / 2 - this.x, main.y + main.d / 2 - this.z];
    this.yaw = Math.hypot(dx, dz) > 0.2 ? Math.atan2(dx, -dz) : 0;
  }
  #freeSpot(room) {
    const spots = [];
    for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) spots.push([room.x + (room.w * i) / 10, room.y + (room.d * j) / 10]);
    // Лучший обзор — из угла: сначала пробуем точки, далёкие от центра.
    const [cx, cy] = [room.x + room.w / 2, room.y + room.d / 2];
    const distance = ([x, y]) => Math.hypot(x - cx, y - cy);
    return spots.sort((a, b) => distance(b) - distance(a)).find(([x, z]) => contains(room, x, z) && !this.#blocked(x, z, BODY * 1.6));
  }
  #blocked(x, z, radius = BODY) {
    return this.blocks.some((o) => {
      const angle = (-o.rotation * Math.PI) / 180;
      const [dx, dz] = [x - o.x, z - o.y];
      const lx = Math.max(0, Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle)) - o.w / 2);
      const lz = Math.max(0, Math.abs(dx * Math.sin(angle) + dz * Math.cos(angle)) - o.d / 2);
      return Math.hypot(lx, lz) < radius;
    });
  }

  look(dx, dy) {
    this.yaw -= dx * LOOK_SPEED;
    this.pitch = clamp(this.pitch + dy * LOOK_SPEED, -MAX_PITCH, MAX_PITCH);
  }
  turn(angle) {
    this.yaw += angle;
  }
  /** Шаг вперёд и вбок, метры. Вдоль стены скользит: оси проверяются по отдельности. */
  step(forward, side) {
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const dx = s * forward + c * side;
    const dz = -c * forward + s * side;
    // Если предмет поставили прямо на человека, он может из него выйти.
    const stuck = this.#blocked(this.x, this.z);
    if (stuck || !this.#blocked(this.x + dx, this.z)) this.x += dx;
    if (stuck || !this.#blocked(this.x, this.z + dz)) this.z += dz;
  }

  get eye() {
    return [this.x, EYE, this.z];
  }
  get distance() {
    return 12;
  }
  get forward() {
    const flat = Math.cos(this.pitch);
    return [Math.sin(this.yaw) * flat, Math.sin(this.pitch), -Math.cos(this.yaw) * flat];
  }
  matrix(aspect) {
    const { eye, forward } = this;
    return matMul(perspective(FOV, aspect, NEAR, FAR), lookAt(eye, eye.map((v, i) => v + forward[i])));
  }
  ray(nx, ny, aspect) {
    const { eye, forward } = this;
    const right = vnorm(vcross(forward, [0, 1, 0]));
    const up = vcross(right, forward);
    const tan = Math.tan(FOV / 2);
    return { eye, direction: vnorm(forward.map((v, i) => v + right[i] * nx * aspect * tan + up[i] * ny * tan)) };
  }
  facingSides() {
    return [];
  }
}
