/** Свет помещений: сетка отражённого света, карта отражений и лампы каждой зоны. Считается по упрощённой копии квартиры, порциями между кадрами. */
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CubeCamera,
  DirectionalLight,
  HalfFloatType,
  LightProbeGridWebGL,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLCubeRenderTarget,
  mergeGeometries,
} from "../../../vendor/three.js";
import { clamp } from "../../core/utils.js";
import { bounds, contains, distanceToBox } from "../../services/geometry.js";
import { ROOM_LAMPS, patchMaterial, roomUniforms } from "./material-patch.js";
import { seeAll } from "./stage-parts.js";

const PASSES = 3;
const INSET = 0.16;

/** Ближайшая к точке позиция внутри помещений зоны: иначе датчик окажется в стене или у соседей. */
function insideZone(parts, x, z) {
  if (parts.some((r) => contains({ ...r, x: r.x, y: r.y }, x, z) && x > r.x + INSET && x < r.x + r.w - INSET && z > r.y + INSET && z < r.y + r.d - INSET)) return [x, z];
  let best = [x, z];
  let near = Infinity;
  for (const r of parts) {
    const p = [clamp(x, r.x + Math.min(INSET, r.w / 2), r.x + r.w - Math.min(INSET, r.w / 2)), clamp(z, r.y + Math.min(INSET, r.d / 2), r.y + r.d - Math.min(INSET, r.d / 2))];
    // У комнат сложной формы ближайшая точка габарита может быть снаружи: тянем её к вершинам контура внутрь.
    if (r.points && !contains(r, ...p)) {
      const n = r.points.length;
      const [cx, cz] = r.points.reduce(([a, b], [u, v]) => [a + u / n, b + v / n], [0, 0]);
      for (let i = 1; i <= 10 && !contains(r, ...p); i++) {
        p[0] += (cx - p[0]) * 0.2;
        p[1] += (cz - p[1]) * 0.2;
      }
    }
    const far = Math.hypot(p[0] - x, p[1] - z);
    if (far < near) [near, best] = [far, p];
  }
  return best;
}

/**
 * Откуда снимать отражения: свободное место на высоте eye, ближе к середине зоны. Изнутри шкафа в зеркале были бы одни полки.
 * @param items предметы проекта {x, y, w, d, h, z, rotation}
 */
export function freeSpot(parts, items, eye) {
  const box = bounds(parts);
  const [cx, cz] = insideZone(parts, box.x + box.w / 2, box.y + box.d / 2);
  const near = items.filter((o) => (o.z ?? 0) < eye + 0.3 && (o.z ?? 0) + o.h > eye - 0.3 && distanceToBox(o, box.x + box.w / 2, box.y + box.d / 2) < Math.hypot(box.w, box.d));
  let [best, top] = [[cx, cz], -Infinity];
  const steps = (side) => Math.min(24, Math.max(2, Math.ceil(side / 0.2)));
  const [nx, nz] = [steps(box.w), steps(box.d)];
  for (let i = -1; i < nx * nz; i++) {
    const [x, z] = i < 0 ? [cx, cz] : insideZone(parts, box.x + (((i % nx) + 0.5) * box.w) / nx, box.y + ((Math.floor(i / nx) + 0.5) * box.d) / nz);
    const room = Math.min(0.7, ...near.map((o) => distanceToBox(o, x, z)));
    const score = room - 0.12 * Math.hypot(x - cx, z - cz);
    if (score > top + 1e-6) [best, top] = [[x, z], score];
  }
  return best;
}

/** Ламп больше, чем мест: соседние складываются в одну с общим центром. Свет комнаты при этом не теряется. */
function gather(lamps) {
  const list = lamps.map((l) => ({ ...l, weight: l.color.r + l.color.g + l.color.b + 1e-6 }));
  while (list.length > ROOM_LAMPS) {
    let [near, a, b] = [Infinity, 0, 1];
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const far = Math.hypot(...list[i].position.map((v, k) => v - list[j].position[k])) + (list[i].down === list[j].down ? 0 : 5);
        if (far < near) [near, a, b] = [far, i, j];
      }
    const [p, q] = [list[a], list.splice(b, 1)[0]];
    const weight = p.weight + q.weight;
    list[a] = { ...p, weight, color: p.color.clone().add(q.color), position: p.position.map((v, k) => (v * p.weight + q.position[k] * q.weight) / weight) };
  }
  return list;
}

export class RoomLight {
  constructor(key, parts, height, wall) {
    this.id = key;
    this.uniforms = roomUniforms();
    this.env = null;
    this.lamps = [];
    this.update(parts, height, wall);
  }
  update(parts, height, wall) {
    const box = bounds(parts);
    const shape = JSON.stringify([parts.map((p) => p.points ?? [p.x, p.y, p.w, p.d]), height]);
    if (shape === this.shape) return;
    this.spare?.dispose();
    this.spare = null;
    Object.assign(this, { shape, parts, height, box });
    const u = this.uniforms;
    u.boxMin.value.set(box.x + wall, 0, box.y + wall);
    u.boxMax.value.set(box.x + box.w - wall, height, box.y + box.d - wall);
    const [x, z] = insideZone(parts, box.x + box.w / 2, box.y + box.d / 2);
    u.boxPos.value.set(x, Math.min(1.35, height * 0.55), z);
    u.boxOn.value = 1;
    this.grid?.dispose();
    const [w, h, d] = [box.w, height, box.d];
    const n = (side, step) => clamp(Math.round(side / step), 2, 16);
    this.grid = new LightProbeGridWebGL(w, h, d, n(w, 0.75), 4, n(d, 0.75));
    this.grid.position.set(box.x + w / 2, h / 2, box.y + d / 2);
    const place = this.grid.getProbePosition.bind(this.grid);
    this.grid.getProbePosition = (ix, iy, iz, target) => {
      place(ix, iy, iz, target);
      const [px, pz] = insideZone(parts, target.x, target.z);
      return target.set(px, target.y, pz);
    };
    this.grid.updateBoundingBox();
    const r = this.grid.resolution;
    this.count = r.x * r.y * r.z;
    u.probeMin.value.copy(this.grid.boundingBox.min);
    u.probeMax.value.copy(this.grid.boundingBox.max);
    u.probeRes.value.copy(r);
    this.ready = false;
    // Пока новая сетка не посчитана, комнату освещает небо: прежние данные уже освобождены.
    Object.assign(u.probeMap, { value: null });
    u.probeGain.value = 0;
    u.skyGain.value = 1;
  }
  /** Лампы, у которых нет собственной тени, светят через параметры материалов. */
  setLamps(target, all) {
    const lamps = gather(all);
    for (let i = 0; i < ROOM_LAMPS; i++) {
      const lamp = lamps[i];
      target.lampAt.value[i].set(...(lamp ? [...lamp.position, lamp.down ? 2 : 1] : [0, 0, 0, 0]));
      target.lampColor.value[i].copy(lamp?.color ?? new Color(0, 0, 0));
    }
  }
  /** Новый расчёт пишется во вторую сетку: прежний свет остаётся на экране, пока новый не готов. */
  flip() {
    const { grid } = this;
    if (!grid._renderTarget || grid._renderTarget.texture !== this.uniforms.probeMap.value) return;
    [grid._renderTarget, this.spare] = [this.spare, grid._renderTarget];
  }
  dispose() {
    this.spare?.dispose();
    this.grid.dispose();
    this.target?.dispose();
  }
}

function tinted(geometry, color, power = 1) {
  const c = new Color(color).multiplyScalar(power);
  const n = geometry.attributes.position.count;
  const values = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) values.set([c.r, c.g, c.b], i * 3);
  geometry.setAttribute("color", new BufferAttribute(values, 3));
  return geometry;
}
/** Упрощённый предмет: сплошной блок либо крышка стола. */
export function boxProxy(o, color, kind) {
  if (kind === "none") return null;
  const thin = kind === "top" ? 0.05 : o.h;
  const g = new BoxGeometry(o.w * 0.98, thin, o.d * 0.98);
  g.applyMatrix4(new Matrix4().makeRotationY((-o.rotation * Math.PI) / 180).setPosition(o.x, (o.z ?? 0) + o.h - thin / 2 + 0.002, o.y));
  return tinted(g, color, 0.85);
}

/** Очередь расчёта: сначала прямой свет, затем отражения от стен, затем карты отражений. */
export class Baker {
  constructor(renderer, sky, { size = 8, budget = 24, reflect = 128 } = {}) {
    Object.assign(this, { renderer, sky, size, budget, scene: new Scene(), queue: [], meshes: [], jobs: 0, done: 0 });
    this.sun = new DirectionalLight(0xffffff, 0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.normalBias = 0.03;
    this.dome = sky.mesh();
    this.scene.add(this.sun, this.sun.target, this.dome);
    this.cube = new WebGLCubeRenderTarget(reflect, { type: HalfFloatType });
    this.camera = new CubeCamera(0.05, 200, this.cube);
    // Снимок комнаты видит и то, что от зрителя закрыто стеной.
    seeAll(this.camera);
    this.pmrem = new PMREMGenerator(renderer);
    this.reflect = reflect;
    this.dark = null;
  }
  /** Чёрная карта отражений: с ней снимается комната, пока её собственный свет ещё не известен. */
  get night() {
    if (this.dark) return this.dark.texture;
    const cube = new WebGLCubeRenderTarget(this.reflect, { type: HalfFloatType });
    this.#shoot(new Scene(), cube);
    this.dark = this.pmrem.fromCubemap(cube.texture);
    cube.dispose();
    return this.dark.texture;
  }
  get busy() {
    return this.queue.length > 0;
  }
  get progress() {
    return this.jobs ? this.done / this.jobs : 1;
  }
  /** @param shells Map: свет комнаты → список раскрашенных геометрий */
  start(shells, { sun, passes = PASSES, area }) {
    this.clear();
    for (const [room, list] of shells) {
      const clean = list.filter(Boolean).map((g) => {
        const flat = g.index ? g.toNonIndexed() : g;
        for (const name of Object.keys(flat.attributes)) if (!["position", "normal", "color"].includes(name)) flat.deleteAttribute(name);
        return flat;
      });
      if (!clean.length) continue;
      const uniforms = { ...roomUniforms(), probeMin: room.uniforms.probeMin, probeMax: room.uniforms.probeMax, probeRes: room.uniforms.probeRes, skyGain: { value: room.outside ? 1 : 0 } };
      room.setLamps?.(uniforms, room.lamps);
      const mesh = new Mesh(mergeGeometries(clean), patchMaterial(new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), uniforms));
      // Блеск неба в комнату попадает только через окна, иначе запертая ванная светилась бы днём.
      if (room.grid) mesh.material.envMap = this.night;
      clean.forEach((g) => g.dispose());
      mesh.castShadow = mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.meshes.push({ room, mesh, uniforms });
    }
    this.scene.environment = this.sky.env;
    this.sun.intensity = sun?.intensity ?? 0;
    if (sun) {
      this.sun.color.copy(sun.color);
      aim(this.sun, sun.direction, area);
    }
    const rooms = this.meshes.filter((m) => m.room.grid);
    for (const m of rooms) {
      m.room.flip();
      m.room.grid._ensureTextures();
      m.room.grid._bounceTarget ??= m.room.grid._renderTarget.clone();
    }
    for (let pass = 0; pass < passes; pass++)
      for (const m of rooms) for (let start = 0; start < m.room.count; start += this.budget) this.queue.push({ m, pass, start, count: Math.min(this.budget, m.room.count - start) });
    this.rooms = rooms;
    this.jobs = this.queue.length + rooms.length;
    this.done = 0;
  }
  /** Одна порция расчёта. @returns {"probes" | "ready" | null} */
  step() {
    const job = this.queue.shift();
    if (!job) return null;
    this.done++;
    const { m, pass, start, count } = job;
    for (const other of this.rooms) {
      other.uniforms.probeGain.value = pass ? 1 : 0;
      const { grid } = other.room;
      other.uniforms.probeMap.value = (other === m ? grid._bounceTarget : grid._renderTarget).texture;
    }
    m.room.grid.bake(this.renderer, this.scene, { cubemapSize: this.size, near: 0.03, far: 300, start, count, pass });
    if (this.queue.length) return "probes";
    for (const { room } of this.rooms) {
      room.uniforms.probeMap.value = room.grid._renderTarget.texture;
      room.uniforms.probeGain.value = 1;
      room.uniforms.skyGain.value = 0;
      room.ready = true;
    }
    return "ready";
  }
  /** Шесть граней вокруг точки. Каждая сначала очищается: без этого в снимке комнаты остаётся предыдущая. */
  #shoot(scene, cube = this.cube) {
    const { renderer, camera } = this;
    renderer.setClearColor(0x000000, 1);
    renderer.autoClear = true;
    camera.renderTarget = cube;
    camera.update(renderer, scene);
    camera.renderTarget = this.cube;
    renderer.autoClear = false;
  }
  /** Снимок настоящей комнаты для отражений. @param fresh первый снимок после смены света: прежние отражения в него попасть не должны */
  capture(room, scene, items, library, fresh) {
    this.done++;
    if (room.parts) {
      const { value: at } = room.uniforms.boxPos;
      [at.x, at.z] = freeSpot(room.parts, items, at.y);
    }
    this.camera.position.copy(room.uniforms.boxPos.value);
    this.camera.updateMatrixWorld();
    // В картинке зеркала прошлый кадр: на снимке комнаты он лёг бы посторонним пятном.
    library.blind();
    if (fresh) library.reflect(() => this.night);
    this.#shoot(scene);
    if (fresh) library.reflect((r) => r.env);
    const old = room.target;
    room.target = this.pmrem.fromCubemap(this.cube.texture);
    room.env = room.target.texture;
    old?.dispose();
  }
  clear() {
    this.queue = [];
    for (const { mesh } of this.meshes) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.meshes = [];
  }
  dispose() {
    this.clear();
    this.cube.dispose();
    this.pmrem.dispose();
    this.sun.dispose();
    this.dark?.dispose();
  }
}
export const tint = tinted;

/** Солнечная камера теней охватывает квартиру целиком и не больше, чем нужно: так тени остаются резкими. */
export function aim(light, direction, { x, y, w, d, h }) {
  const center = new Vector3(x + w / 2, h / 2, y + d / 2);
  const dir = new Vector3(...direction).normalize();
  light.target.position.copy(center);
  light.position.copy(center).addScaledVector(dir, 60);
  light.target.updateMatrixWorld();
  light.updateMatrixWorld();
  const view = new Matrix4()
    .lookAt(light.position, center, new Vector3(0, 1, 0))
    .setPosition(light.position)
    .invert();
  const size = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const cx of [x - 0.4, x + w + 0.4])
    for (const cy of [-0.1, h + 0.1])
      for (const cz of [y - 0.4, y + d + 0.4]) {
        const p = new Vector3(cx, cy, cz).applyMatrix4(view);
        [p.x, p.y, -p.z].forEach((v, i) => {
          size[i * 2] = Math.min(size[i * 2], v);
          size[i * 2 + 1] = Math.max(size[i * 2 + 1], v);
        });
      }
  Object.assign(light.shadow.camera, { left: size[0], right: size[1], bottom: size[2], top: size[3], near: Math.max(0.1, size[4] - 1), far: size[5] + 1 });
  light.shadow.camera.updateProjectionMatrix();
}
