/** Прогулка от первого лица: камера на уровне глаз, стены и мебель не пропускают, шаг набирает и гасит скорость. */
import { clamp } from "../../core/utils.js";
import { shownObjects } from "../../services/layers.js";
import { contains, distanceToBox } from "../../services/geometry.js";
import { blocksDoor, gapTo } from "../../services/occupancy.js";
import { activeWalls, onWall, wallBlocks } from "../../services/walls.js";
import { mainPart } from "../../services/zones.js";
import { lookAt, matMul, perspective, vcross, vnorm } from "./math3d.js";

const [NEAR, FAR] = [0.05, 200];
const BODY = 0.2;
const LOOK_SPEED = 0.005;
const MAX_PITCH = 1.45;
/** Через предмет ниже этого можно перешагнуть. */
const STEP_OVER = 0.15;
/** Под предметом выше головы можно пройти. */
const HEAD = 0.12;
const [WALK, RUN, CROUCH] = [1.5, 3.4, 0.8];
/** Скорость набирается примерно за 0,15 с: сразу, но без рывка. */
const GRIP = 11;
const CROUCH_DROP = 0.62;
/** Пользовательские настройки прогулки: рост глаз, м; угол обзора по вертикали, °; множитель скорости. */
export const WALK_DEFAULTS = Object.freeze({ eye: 1.65, fov: 62, speed: 1, invert: false });
export const WALK_RANGES = Object.freeze({ eye: [1, 1.95], fov: [45, 90], speed: [0.5, 2] });

export class WalkCamera {
  constructor() {
    Object.assign(this, { x: 0, z: 0, yaw: 0, pitch: -0.08, data: null, blocks: [], closed: "", options: { ...WALK_DEFAULTS }, speed: [0, 0], crouch: 0, target: null });
  }
  setOptions(options) {
    for (const [key, [min, max]] of Object.entries(WALK_RANGES)) if (Number.isFinite(options?.[key])) this.options[key] = clamp(options[key], min, max);
    this.options.invert = Boolean(options?.invert);
  }

  /** Обновляет препятствия, если изменился проект или закрылась дверь. @param shut номера закрытых дверей */
  setProject(data, shut = []) {
    const closed = shut.join();
    if (this.data === data && this.closed === closed) return;
    this.data = data;
    this.closed = closed;
    const walls = activeWalls(data);
    const doors = data.openings.filter((o) => shut.includes(o.id));
    this.blocks = [
      ...walls.flatMap((w) => wallBlocks(w, doors.length ? { ...data, openings: data.openings.filter((o) => !(shut.includes(o.id) && onWall(o, w))) } : data, 1.75)),
      ...shownObjects(data, "scene").filter((o) => blocksDoor(o) && (o.z ?? 0) + o.h > STEP_OVER && (o.z ?? 0) < this.options.eye + HEAD),
    ];
  }

  /** Встаёт в выбранное помещение или в самое большое, лицом к его дальней стороне. */
  enter(data, selected) {
    this.setProject(data);
    this.halt();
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
    return this.blocks.some((o) => (o.type ? gapTo(o, x, z) : distanceToBox(o, x, z)) < radius);
  }

  /** Можно ли стоять в точке при открытых дверях: по этому строится маршрут автообзора. */
  isFree(x, z, radius) {
    return this.data.rooms.some((room) => contains(room, x, z)) && !this.#blocked(x, z, radius);
  }

  look(dx, dy) {
    this.yaw -= dx * LOOK_SPEED;
    this.pitch = clamp(this.pitch + dy * LOOK_SPEED * (this.options.invert ? -1 : 1), -MAX_PITCH, MAX_PITCH);
  }
  turn(angle) {
    this.yaw += angle;
  }
  /** Шаг вперёд и вбок, метры. Вдоль стены скользит: оси проверяются по отдельности. */
  step(forward, side) {
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    this.#shift(s * forward + c * side, -c * forward + s * side);
  }
  /** @returns {boolean} удалось ли сдвинуться */
  #shift(dx, dz) {
    // Если предмет поставили прямо на человека, он может из него выйти.
    const stuck = this.#blocked(this.x, this.z);
    const [x, z] = [this.x, this.z];
    if (stuck || !this.#blocked(this.x + dx, this.z)) this.x += dx;
    if (stuck || !this.#blocked(this.x, this.z + dz)) this.z += dz;
    return Math.hypot(this.x - x, this.z - z) > Math.hypot(dx, dz) * 0.15;
  }

  /** Встаёт в точку плана, если там свободно; иначе — рядом. @returns {boolean} */
  teleport(x, z) {
    for (let r = 0; r < 0.9; r += 0.1) {
      for (let i = 0; i < (r ? 12 : 1); i++) {
        const [px, pz] = [x + Math.cos(i * 0.5236) * r, z + Math.sin(i * 0.5236) * r];
        if (!this.data.rooms.some((room) => contains(room, px, pz)) || this.#blocked(px, pz, BODY + 0.02)) continue;
        Object.assign(this, { x: px, z: pz });
        this.halt();
        return true;
      }
    }
    return false;
  }
  /** Идти к точке по прямой, пока не дойдёт или не упрётся. */
  goTo(x, z) {
    this.target = [x, z];
  }
  halt() {
    this.speed = [0, 0];
    this.target = null;
  }

  /**
   * Кадр движения с плавным разгоном. @param input {{forward, side, turn, run, crouch}} оси от −1 до 1
   * @returns {boolean} продолжается ли движение
   */
  glide(seconds, { forward = 0, side = 0, turn = 0, run = false, crouch = false }) {
    this.yaw += turn * seconds;
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const length = Math.max(1, Math.hypot(forward, side));
    const pace = (crouch ? CROUCH : run ? RUN : WALK) * this.options.speed;
    let wanted = [((s * forward + c * side) / length) * pace, ((-c * forward + s * side) / length) * pace];
    if (forward || side) this.target = null;
    else if (this.target) {
      const [dx, dz] = [this.target[0] - this.x, this.target[1] - this.z];
      const rest = Math.hypot(dx, dz);
      if (rest < 0.05) this.target = null;
      else wanted = [dx, dz].map((v) => (v / rest) * Math.min(RUN * 0.75, rest * 4));
    }
    const grip = 1 - Math.exp(-GRIP * seconds);
    this.speed = this.speed.map((v, i) => v + (wanted[i] - v) * grip);
    const low = crouch ? 1 : 0;
    this.crouch += (low - this.crouch) * (1 - Math.exp(-9 * seconds));
    if (Math.abs(this.crouch - low) < 0.004) this.crouch = low;
    const moving = Math.hypot(...this.speed) > 0.02;
    if (!moving) this.speed = [0, 0];
    else if (!this.#shift(this.speed[0] * seconds, this.speed[1] * seconds)) this.target = null;
    return moving || Boolean(turn) || this.crouch !== low;
  }

  get eye() {
    return [this.x, this.options.eye - CROUCH_DROP * this.crouch, this.z];
  }
  get distance() {
    return 12;
  }
  get forward() {
    const flat = Math.cos(this.pitch);
    return [Math.sin(this.yaw) * flat, Math.sin(this.pitch), -Math.cos(this.yaw) * flat];
  }
  /** На вертикальном экране угол по вертикали шире: иначе комната видна, как в замочную скважину. */
  fov(aspect) {
    const tan = Math.tan((this.options.fov * Math.PI) / 360);
    return 2 * Math.atan(Math.min(1.35, tan * Math.max(1, 1.25 / aspect)));
  }
  pose(aspect) {
    const { eye, forward } = this;
    return { eye, target: eye.map((v, i) => v + forward[i]), fov: this.fov(aspect), near: 0.04 };
  }
  matrix(aspect) {
    const { eye, target, fov } = this.pose(aspect);
    return matMul(perspective(fov, aspect, NEAR, FAR), lookAt(eye, target));
  }
  ray(nx, ny, aspect) {
    const { eye, forward } = this;
    const right = vnorm(vcross(forward, [0, 1, 0]));
    const up = vcross(right, forward);
    const tan = Math.tan(this.fov(aspect) / 2);
    return { eye, direction: vnorm(forward.map((v, i) => v + right[i] * nx * aspect * tan + up[i] * ny * tan)) };
  }
  facingSides() {
    return [];
  }
}
