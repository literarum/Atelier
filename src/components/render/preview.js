/** Предмет или образец материала крупным планом: мастерские, браузер материалов и картинки каталога. */
import {
  Box3, BoxGeometry, Color, DirectionalLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial,
  Vector3, WebGLRenderer,
} from "../../../vendor/three.js";
import { clamp } from "../../core/utils.js";
import { SURFACE_MAP } from "../../data/surfaces.js";
import { roundedRect, slab, sphere } from "./geometry.js";
import { MaterialLibrary } from "./material-library.js";
import { roomUniforms } from "./material-patch.js";
import { buildModel } from "./models/index.js";
import { poseMatrix, shownAt } from "./pose.js";

const FOV = 24;
const RAD = Math.PI / 180;
const GLASS_SHINE = 0.22;
/** Вид спереди-сверху: видно и фасад, и столешницу. */
export const FRONT_VIEW = Object.freeze({ yaw: 28, pitch: 16, zoom: 1 });

/** Небольшая фотостудия: два больших мягких окна, тёмная стена позади и светлый потолок. */
function studio(renderer) {
  const scene = new Scene();
  const add = (color, at, size) => {
    const mesh = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(...color) }));
    mesh.position.set(...at);
    scene.add(mesh);
    return mesh;
  };
  scene.background = new Color(0.85, 0.87, 0.9);
  const list = [add([6, 6, 6], [-6, 5, 3], [0.2, 5, 5]), add([3, 3, 3], [6, 4, 4], [0.2, 4, 3]), add([0.35, 0.3, 0.26], [0, -5, 0], [30, 0.2, 30]), add([0.12, 0.12, 0.13], [0, 2, -9], [14, 5, 0.2])];
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(scene, 0.02);
  generator.dispose();
  for (const mesh of list) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  return texture;
}

export class Preview {
  constructor(canvas, { texture = 512, ratio = Math.min(2, globalThis.devicePixelRatio ?? 1), exposure = 0.82 } = {}) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    const { renderer } = this;
    renderer.setPixelRatio(ratio);
    renderer.setClearColor(0, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = exposure;
    renderer.debug.checkShaderErrors = false;
    this.library = new MaterialLibrary(renderer, { texture, large: texture, keep: 24, memory: 1.2e8 });
    this.scene = new Scene();
    this.env = studio(renderer);
    this.room = { id: "preview", uniforms: roomUniforms(), env: this.env };
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.68;
    this.sun = new DirectionalLight(0xfff4e6, 1.9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow, { radius: 5, normalBias: 0.01, bias: -0.0003 });
    this.floor = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.2, transparent: true, depthWrite: false }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.sun, this.sun.target, this.floor);
    this.camera = new PerspectiveCamera(FOV, 1, 0.01, 80);
    this.view = { ...FRONT_VIEW };
    this.opened = 0;
    this.nodes = [];
  }

  /** Показывает предмет. @param spec {{model, mats, size}} результат furnish() либо {build, mats} для дверей и окон */
  show(spec) {
    this.#clear();
    const model = spec.build ? spec.build() : buildModel({ ...spec.size, mirror: false }, spec.model);
    const add = (parts, part = null) => {
      for (const [slot, geometry] of parts) this.#mesh(geometry, this.library.part(this.room, slot, spec.mats[slot]), { slot, part });
    };
    add(model.still);
    model.moving.forEach((part) => add(part.parts, part));
    const glow = model.lights.length > 0;
    for (const { mesh } of this.nodes) if (mesh.material.userData.glow) mesh.material.emissiveIntensity = (glow ? 1.6 : 0.8) * mesh.material.userData.glow;
    this.bounds = this.#measure();
    this.#light(this.bounds, spec.floor ?? 0, spec.back ? -1 : 1);
    this.floor.visible = spec.floor !== null;
    this.open(this.opened);
    this.library.sweep(new Set(this.nodes.map((n) => n.mesh.material)));
    return model;
  }
  /** Настоящие границы модели: смеситель поднимается над мойкой, а верхние шкафы — над столешницей. */
  #measure() {
    const box = new Box3();
    this.nodes.forEach(({ mesh, part }) => {
      mesh.geometry.computeBoundingBox();
      if (!part || shownAt(part, 0)) box.union(part ? mesh.geometry.boundingBox.clone().applyMatrix4(poseMatrix(part, 0)) : mesh.geometry.boundingBox);
    });
    const [size, at] = [box.getSize(new Vector3()), box.getCenter(new Vector3())];
    return { w: size.x, h: size.y, d: size.z, at, r: size.length() / 2 };
  }
  /** Образец материала: плита для рисунка и шар для гладких и блестящих поверхностей. */
  showSurface(id, options = {}, side = 0) {
    this.#clear();
    const base = SURFACE_MAP.get(id);
    const smooth = !base.recipe || base.recipe === "flat" || base.metal || ["glass", "mirror"].includes(base.recipe);
    const tile = options.tile ?? base.tile;
    const length = side || clamp(tile ? Math.max(tile[0], tile[1]) * (tile[0] > 0.9 ? 1.25 : 2.1) : (base.size?.[0] ?? 0.8) * 0.5, 0.16, 1.7);
    if (smooth) this.#mesh(sphere(0.5, 0.5, 0.5, { sides: 96, rows: 64 }), this.library.part(this.room, "main", { id, color: options.color }), {});
    // В окне выбора образец закрывает всё поле, в карточке каталога виден целиком вместе с кромкой.
    const width = length * (this.canvas.clientWidth > this.canvas.clientHeight * 1.1 ? 4 : 1);
    if (!smooth) this.#mesh(slab(roundedRect(width, width === length ? length : length * 2.5, length * 0.01, 4), length * 0.02, { r: length * 0.004, steps: 3 }), this.library.surface(this.room, id, { ...options,
      body: true }), {});
    this.bounds = smooth ? { w: 1, h: 1, d: 1, at: new Vector3(), r: 0.5 } : { w: length, h: 0.02, d: length, at: new Vector3(), r: length * 0.5 };
    this.surface = smooth ? "ball" : "plate";
    this.#light(this.bounds, 0);
    this.floor.visible = false;
    this.library.sweep(new Set(this.nodes.map((n) => n.mesh.material)));
  }
  #mesh(geometry, material, data) {
    // Плоское стекло отразило бы студийный светильник целиком и стало белым листом.
    if (material.userData.clear) material.envMapIntensity = GLASS_SHINE;
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = !material.transparent;
    mesh.renderOrder = material.transparent ? 2 : 0;
    this.scene.add(mesh);
    this.nodes.push({ mesh, ...data });
  }
  #clear() {
    for (const { mesh } of this.nodes) {
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    this.nodes = [];
    this.surface = null;
  }
  #light({ r, at }, floor, front = 1) {
    const { sun } = this;
    const reach = Math.max(0.4, r * 1.7);
    sun.position.set(-1.5 * front, 4.4, 2.4 * front).normalize().multiplyScalar(reach * 3).add(at);
    sun.target.position.copy(at);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.05, far: reach * 6 });
    sun.shadow.camera.updateProjectionMatrix();
    this.floor.scale.setScalar(r * 12);
    this.floor.position.y = (floor ?? 0) - 0.0005;
    this.renderer.shadowMap.needsUpdate = true;
  }
  /** Открывает дверцы и ящики: 0 — закрыто, 1 — открыто. */
  open(share) {
    this.opened = share;
    for (const { mesh, part } of this.nodes) {
      if (!part) continue;
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(poseMatrix(part, share));
      mesh.visible = shownAt(part, share);
    }
    this.renderer.shadowMap.needsUpdate = true;
  }
  resize(width, height) {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
  }
  draw() {
    const { camera, bounds, view } = this;
    if (!bounds) return;
    if (this.surface === "plate") {
      // Плита видна сверху и чуть наискось, чтобы свет показал рельеф и блеск, и заполняет весь кадр.
      const far = (bounds.r * 0.9) / Math.tan((FOV / 2) * RAD);
      camera.position.set(0, far, far * 0.12);
    } else {
      const yaw = view.yaw * RAD;
      const pitch = view.pitch * RAD;
      const half = Math.min(FOV / 2, Math.atan(Math.tan((FOV / 2) * RAD) * camera.aspect) / RAD);
      const far = (bounds.r * 1.02) / Math.sin(half * RAD) / view.zoom;
      camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(this.#distance(far)).add(bounds.at);
    }
    camera.lookAt(bounds.at);
    camera.updateProjectionMatrix();
    this.renderer.render(this.scene, camera);
  }
  /** Подходит к предмету так, чтобы он заполнил кадр: проверяет углы его коробки, а не описанный шар. */
  #distance(far) {
    const { camera, bounds, view } = this;
    if (this.surface === "ball" || view.steady) return far;
    const back = camera.position.clone();
    const right = new Vector3(0, 1, 0).cross(back).normalize();
    const up = back.clone().cross(right);
    const tall = Math.tan((FOV / 2) * RAD) * 0.9;
    const wide = tall * camera.aspect;
    let need = 0;
    for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) {
      const p = new Vector3(x * bounds.w, y * bounds.h, z * bounds.d);
      need = Math.max(need, p.dot(back) + Math.max(Math.abs(p.dot(right)) / wide, Math.abs(p.dot(up)) / tall));
    }
    return need / view.zoom;
  }
  dispose() {
    this.#clear();
    this.library.dispose();
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
