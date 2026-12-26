/** Камера, вращающаяся вокруг точки. Высота — ось Y, глубина плана — ось Z. */
import { clamp } from "../../core/utils.js";
import { bounds } from "../../services/geometry.js";
import { lookAt, matMul, perspective, vcross, vdot, vnorm, vsub } from "./math3d.js";

const FOV = 0.85;
/** Доля кадра, которую занимает квартира после «Показать всё». */
const FILL = 0.9;
const [NEAR, FAR] = [0.05, 1800];
const [MIN_DISTANCE, MAX_DISTANCE] = [0.8, 650];
const [MIN_PITCH, MAX_PITCH] = [0.12, 1.53];
const HOME = { yaw: 0.62, pitch: 0.86 };
/** Готовые ракурсы. */
export const ANGLES = Object.freeze({ corner: HOME, top: { yaw: 0, pitch: MAX_PITCH }, room: { yaw: 0.62, pitch: 1.02 } });
const ROTATE_SPEED = 0.007;
const PAN_SPEED = 0.0015;

export class OrbitCamera {
  constructor() {
    Object.assign(this, HOME, { distance: 15, target: [4.2, 0.5, 2.75] });
  }

  /** Подбирает расстояние так, чтобы все углы объёма вписались в кадр, и центрирует его. */
  fit(rooms, wallHeight, aspect, angle = HOME, topShare = 0) {
    const area = bounds(rooms);
    Object.assign(this, angle, { target: [area.x + area.w / 2, wallHeight / 2, area.y + area.d / 2] });
    const { forward, right, up } = this.basis();
    const tan = Math.tan(FOV / 2) * FILL;
    const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) =>
      [(x * area.w) / 2, (y * wallHeight) / 2, (z * area.d) / 2])));
    // В перспективе ближний угол крупнее дальнего, поэтому центр кадра уточняется по проекции.
    let rise = 0;
    for (let step = 0; step < 3; step++) {
      const needed = corners.map((p) =>
        Math.max(Math.abs(vdot(p, right)) / (tan * aspect), Math.abs(vdot(p, up) - rise) / (tan * (1 - topShare))) - vdot(p, forward));
      this.distance = clamp(Math.max(...needed), MIN_DISTANCE, MAX_DISTANCE);
      const heights = corners.map((p) => (vdot(p, up) - rise) / (this.distance + vdot(p, forward)));
      rise += ((Math.max(...heights) + Math.min(...heights)) / 2) * this.distance;
    }
    this.target = this.target.map((v, i) => v + up[i] * (rise + topShare * this.distance * tan));
  }

  zoom(factor) {
    this.distance = clamp(this.distance * factor, MIN_DISTANCE, MAX_DISTANCE);
  }
  rotate(dx, dy) {
    this.yaw -= dx * ROTATE_SPEED;
    this.pitch = clamp(this.pitch + dy * ROTATE_SPEED, MIN_PITCH, MAX_PITCH);
  }
  pan(dx, dy) {
    const { right, up } = this.basis();
    const k = this.distance * PAN_SPEED;
    this.target = this.target.map((v, i) => v - right[i] * dx * k + up[i] * dy * k);
  }

  basis() {
    const { yaw, pitch, distance, target } = this;
    const eye = [
      target[0] + distance * Math.sin(yaw) * Math.cos(pitch),
      target[1] + distance * Math.sin(pitch),
      target[2] + distance * Math.cos(yaw) * Math.cos(pitch),
    ];
    const forward = vnorm(vsub(target, eye));
    const right = vnorm(vcross(forward, [0, 1, 0]));
    return { eye, forward, right, up: vcross(right, forward) };
  }
  pose() {
    // Издалека ближняя плоскость отодвигается: иначе не хватает точности глубины и соседние поверхности мерцают.
    return { eye: this.eye, target: this.target, fov: FOV, near: clamp(this.distance * 0.03, 0.05, 2) };
  }
  /** Снимок положения — для плавного перелёта между ракурсами. */
  get state() {
    return { yaw: this.yaw, pitch: this.pitch, distance: this.distance, target: [...this.target] };
  }
  /** Положение между двумя снимками; поворот идёт короткой дугой. */
  blend(from, to, t) {
    const turn = ((((to.yaw - from.yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    this.yaw = t === 1 ? to.yaw : from.yaw + turn * t;
    this.pitch = from.pitch + (to.pitch - from.pitch) * t;
    this.distance = from.distance * (to.distance / from.distance) ** t;
    this.target = from.target.map((v, i) => v + (to.target[i] - v) * t);
  }
  /** Приближается к точке, сохраняя сторону взгляда. */
  focus(point, reach) {
    this.target = [...point];
    this.distance = clamp((reach * 1.25) / Math.tan(FOV / 2), 1.6, MAX_DISTANCE);
    this.pitch = clamp(this.pitch, 0.35, 1.1);
  }
  matrix(aspect) {
    return matMul(perspective(FOV, aspect, NEAR, FAR), lookAt(this.basis().eye, this.target));
  }

  get eye() {
    return this.basis().eye;
  }

  /** Луч из точки экрана; координаты в диапазоне −1…1. */
  ray(nx, ny, aspect) {
    const { eye, forward, right, up } = this.basis();
    const tan = Math.tan(FOV / 2);
    return { eye, direction: vnorm(forward.map((v, i) => v + right[i] * nx * aspect * tan + up[i] * ny * tan)) };
  }

  /** Стороны плана, обращённые к камере: их стены закрывают обзор и срезаются. */
  facingSides() {
    const threshold = 0.2;
    const [x, z] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    return ["right", "left", "bottom", "top"].filter((_, i) => [x, -x, z, -z][i] > threshold);
  }
}
