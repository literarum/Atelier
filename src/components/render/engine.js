/** Движок 3D: собирает сцену, свет и кадр. Рисует только когда есть что показать, а в покое доводит картинку до фотографической. */
import {
  Color,
  DirectionalLight,
  Frustum,
  HalfFloatType,
  Matrix4,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PointLight,
  Raycaster,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  WebGLRenderer,
} from "../../../vendor/three.js";
import { clamp } from "../../core/utils.js";
import { sightFrom } from "../../services/sight.js";
import { sunPosition } from "../../services/sun.js";
import { refine } from "./detail.js";
import { checkCompiler, detectTier } from "./device.js";
import { FrameQueue } from "./frame-queue.js";
import { MaterialLibrary } from "./material-library.js";
import { GRAIN } from "./material-patch.js";
import { Pipeline } from "./pipeline.js";
import { Baker, aim } from "./room-light.js";
import { Sky, skyState } from "./sky.js";
import { dimLanding } from "./landing.js";
import { HIDDEN_LAYER } from "./stage-parts.js";
import { Stage } from "./stage.js";

export const TIERS = Object.freeze({
  high: { texture: 1024, large: 2048, keep: 90, memory: 5e8, shadow: 4096, lamps: 4, lampShadow: 1024, samples: 4, occlusion: true, bloom: true, still: 48, pixels: 3.2e6, ratio: 2, reflect: 256, mirror: 1, budget: 20 },
  mid: { texture: 512, large: 1024, keep: 60, memory: 1.8e8, shadow: 2048, lamps: 3, lampShadow: 512, samples: 4, occlusion: true, bloom: true, still: 20, pixels: 1.8e6, ratio: 1.75, reflect: 128, mirror: 0.6,
    budget: 12 },
  low: { texture: 256, large: 512, keep: 40, memory: 6e7, shadow: 1024, lamps: 0, lampShadow: 0, samples: 4, occlusion: false, bloom: false, still: 8, pixels: 7e5, ratio: 1.5, reflect: 64, mirror: 0.6, budget: 40 },
});
const SUN = 24;
/** Лампы в сцене ярче, чем по отношению к солнцу в жизни: глаз привыкает к полумраку, а экран — нет. */
const LAMP = 1 / (4 * Math.PI * 42);
const ADAPTED = 0.26;
/** За столько секунд тень переходит от одной лампы к другой. */
const FADE = 0.35;
/** Порция работы под экраном загрузки: отклик не нужен, важна скорость. */
const COVERED_MS = 60;
const SPIN_FRAMES = 5;
const STUDIO = [-0.55, 1, 0.42];

/** Цвет лампы по температуре: приближение Таннера Хелланда. */
export function kelvinColor(k) {
  const t = k / 100;
  const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332;
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  const c = new Color().setRGB(...[r, g, b].map((v) => clamp(v / 255, 0, 1)), "srgb");
  // Глаз привыкает к жёлтому свету ламп: каналы сближаются пропорционально, как при хроматической адаптации, а не разбавляются белым.
  const peak = Math.max(c.r, c.g, c.b);
  return c.setRGB(...[c.r, c.g, c.b].map((v) => Math.max(0.02, v / peak) ** ADAPTED));
}

export class Engine {
  constructor(canvas, { tier = "auto" } = {}) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false });
    this.tierName = TIERS[tier] ? tier : detectTier(this.renderer.getContext());
    this.tier = TIERS[this.tierName];
    checkCompiler(this.renderer.getContext());
    const { renderer } = this;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = NoToneMapping;
    renderer.autoClear = false;
    // От ближнего к дальнему: закрытое не раскрашивается зря, а это дороже смены материала.
    renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
    renderer.debug.checkShaderErrors = false;
    this.library = new MaterialLibrary(renderer, this.tier);
    this.sky = new Sky(renderer);
    this.sky.set(skyState(90, { studio: true }), null);
    this.stage = new Stage(this.library, this.sky);
    this.baker = new Baker(renderer, this.sky, { budget: this.tier.budget, reflect: this.tier.reflect });
    this.pipeline = new Pipeline(renderer, this.tier);
    this.queue = new FrameQueue(renderer.getContext());
    this.camera = new PerspectiveCamera(50, 1, 0.03, 400);
    this.ray = new Raycaster();
    this.sun = new DirectionalLight(0xffffff, 0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.tier.shadow, this.tier.shadow);
    Object.assign(this.sun.shadow, { normalBias: 0.012, bias: -0.0002, radius: 2.2 });
    this.stage.scene.add(this.sun, this.sun.target);
    this.points = Array.from({ length: this.tier.lamps }, () => {
      const light = new PointLight(0xffffff, 0, 0, 2);
      light.castShadow = true;
      light.shadow.mapSize.set(this.tier.lampShadow, this.tier.lampShadow);
      Object.assign(light.shadow, { normalBias: 0.014, bias: -0.0016, radius: this.tier.lampShadow / 90 });
      light.shadow.camera.near = 0.04;
      light.shadow.camera.far = 14;
      light.visible = false;
      this.stage.scene.add(light);
      return light;
    });
    Object.assign(this, { exposure: 1, goal: 1, mode: "", captures: [], lampKey: "", frames: 0, slots: this.points.map(() => ({ id: null, part: 0 })) });
  }

  /** @param view {{cutSides, hidden, ceiling, walking}} */
  sync(data, view) {
    const { settings } = data;
    const real = settings.sun || settings.lamps || view.walking;
    const look = { ...view, closed: real, sky: view.walking };
    const { light } = this.stage.sync(data, look);
    this.cullKey = null;
    this.data = data;
    this.view = look;
    this.#sky(settings, real);
    if (light || this.lightKey !== this.currentLight) {
      // Комнаты изменились: начатый расчёт относится к прежним сеткам света и больше не нужен.
      this.baker.clear();
      this.captures = [];
      this.needsLight = true;
    }
    this.shadowDirty = true;
    this.pipeline.restart();
  }
  #sky(settings, real) {
    const position = sunPosition(settings);
    // На прогулке без солнца и ламп за окном спокойный день, а в комнатах включён общий свет.
    const calm = real && !settings.sun && !settings.lamps;
    const altitude = settings.sun ? position.altitude : calm ? 34 : settings.lamps ? -12 : 90;
    const state = skyState(altitude, { studio: !real });
    const shines = settings.sun && position.altitude > -1;
    const strength = shines ? clamp((position.altitude + 1) / 14, 0, 1) : 0;
    const low = 1 - clamp((position.altitude - 3) / 32, 0, 1);
    this.sky.set(state, settings.sun ? position.direction : [0.3, 0.6, 0.7]);
    this.stage.scene.environment = this.sky.env;
    this.stage.scene.environmentIntensity = 1;
    const direction = real ? position.direction : STUDIO;
    this.sunState = { direction, color: real ? new Color(1, 0.96 - 0.3 * low, 0.88 - 0.55 * low) : new Color(1, 0.985, 0.96), intensity: real ? SUN * strength ** 1.2 : 1.5 };
    this.calm = calm;
    this.dayLight = state.day;
    this.currentLight = JSON.stringify([real, Math.round(altitude * 4), direction.map((v) => Math.round(v * 200)), settings.lamps, calm]);
  }

  /** Расставляет лампы: ближайшие к камере — с тенями, остальные светят только в своей комнате. */
  #lamps(seconds) {
    const { settings } = this.data;
    const list = settings.lamps ? this.stage.lamps().map((l) => ({ ...l, color: kelvinColor(l.kelvin).multiplyScalar(l.power * LAMP) })) : [];
    if (this.calm) {
      for (const room of this.stage.rooms.values()) {
        const [min, max] = [room.uniforms.boxMin.value, room.uniforms.boxMax.value];
        const area = (max.x - min.x) * (max.z - min.z);
        const at = room.uniforms.boxPos.value;
        list.push({ id: `fill-${room.id}`, fill: true, room, position: [at.x, room.height * 0.7, at.z], soft: true, color: new Color(1, 0.985, 0.955).multiplyScalar(1.1 + area * 0.16) });
      }
    }
    this.lampList = list;
    const eye = this.camera.position;
    const byId = new Map(list.map((l) => [l.id, l]));
    const held = new Set(this.slots.map((s) => s.id));
    // Лампа, у которой тень уже есть, уступает место, только если другая заметно ближе: иначе на ходу тени мигали бы.
    const near = list
      .filter((l) => !l.fill && !l.soft)
      .map((l) => ({ l, far: eye.distanceTo(new Vector3(...l.position)) * (held.has(l.id) ? 0.75 : 1) }))
      .sort((a, b) => a.far - b.far)
      .slice(0, this.points.length)
      .map(({ l }) => l.id);
    this.#share(new Set(near), byId, seconds);
    const key = this.slots.map((s) => s.id).join();
    this.points.forEach((light, i) => {
      const { id, part } = this.slots[i];
      const lamp = byId.get(id);
      light.visible = settings.lamps && list.length > 0;
      light.intensity = lamp ? part : 0;
      if (!lamp) return;
      light.position.set(...lamp.position);
      light.color.copy(lamp.color);
      light.decay = lamp.down ? 2.001 : 2;
    });
    const parts = new Map(this.slots.map((s) => [s.id, s.part]));
    const rest = (l) => ({ ...l, color: l.color.clone().multiplyScalar(1 - (parts.get(l.id) ?? 0)) });
    for (const room of [...this.stage.rooms.values(), this.stage.outside]) {
      room.lamps = list.filter((l) => l.room === room).sort((a, b) => b.power - a.power);
      room.setLamps(room.uniforms, room.lamps.filter((l) => (parts.get(l.id) ?? 0) < 1).map(rest));
    }
    if (key !== this.lampKey) this.shadowDirty = true;
    this.lampKey = key;
    this.stage.setGlow(settings.lamps ? 7 : 0, this.view.closed ? 0.9 : 0.5);
  }

  /** Передаёт карты теней нужным лампам: прежняя плавно отдаёт свет общему расчёту, новая так же плавно его забирает. */
  #share(wanted, byId, seconds) {
    const { slots } = this;
    const first = !slots.some((s) => s.id);
    const step = first || seconds > 1 ? 1 : seconds / FADE;
    for (const slot of slots) {
      const keep = wanted.has(slot.id);
      if (slot.id && !byId.has(slot.id)) Object.assign(slot, { id: null, part: 0 });
      else if (slot.id && !keep) {
        slot.part = Math.max(0, slot.part - step);
        if (!slot.part) slot.id = null;
      }
    }
    const waiting = [...wanted].filter((id) => !slots.some((s) => s.id === id));
    for (const slot of slots) {
      if (!slot.id && waiting.length) Object.assign(slot, { id: waiting.shift(), part: 0 });
      if (slot.id && wanted.has(slot.id)) slot.part = Math.min(1, slot.part + step);
    }
    const parts = slots.map((s) => s.part).join();
    if (parts !== this.shares) this.pipeline.restart();
    this.shares = parts;
    this.sharing = slots.some((s) => s.part > 0 && s.part < 1);
  }

  /** @param pixels предел площади кадра; для снимка он больше обычного */
  resize(width, height, pixelRatio, pixels = this.tier.pixels) {
    const limit = pixels > this.tier.pixels ? 4 : this.tier.ratio;
    const ratio = Math.min(pixelRatio, limit, Math.sqrt(pixels / Math.max(1, width * height)));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    this.pipeline.resize(size.x, size.y);
    this.camera.aspect = width / Math.max(1, height);
  }
  /** @param pose {{eye, target, fov}} */
  look({ eye, target, fov, near = 0.05 }) {
    const { camera } = this;
    camera.fov = (fov * 180) / Math.PI;
    camera.near = near;
    camera.position.set(...eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(...target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.pipeline.restart();
  }

  /** Что ещё не готово, доля 0…1 для индикатора загрузки. */
  get progress() {
    const { pending, items } = this.stage;
    const models = items.size + pending.length ? items.size / (items.size + pending.length) : 1;
    return models * 0.6 + (this.baker.busy || this.needsLight ? this.baker.progress * 0.35 : 0.35) + (this.captures.length ? 0 : 0.05);
  }
  get ready() {
    return !this.stage.pending.length && !this.needsLight && !this.baker.busy && !this.captures.length;
  }
  /** Одна порция работы и один кадр. @param covered вид закрыт экраном загрузки: рисовать ещё незачем. @returns {boolean} нужен ли следующий кадр */
  frame({ seconds = 0.016, moving = false, selection = [], accent = [0, 0.4, 1], back = [0.9, 0.92, 0.92], exposure = 0, covered = false } = {}) {
    const { stage, pipeline, tier } = this;
    const waiting = stage.pending.length;
    if (waiting) {
      stage.work(covered ? COVERED_MS : moving ? 6 : 24);
      this.shadowDirty = true;
      pipeline.restart();
      if (!stage.pending.length) this.needsLight = true;
    }
    if (this.library.repainted) {
      this.library.repainted = false;
      pipeline.restart();
    }
    this.#lamps(seconds);
    // Шейдеры отдаются драйверу разом: пока считается свет, он собирает их параллельно.
    if (waiting && !stage.pending.length) pipeline.warm(stage.scene, this.camera);
    this.#light(moving, covered ? COVERED_MS : moving ? 5 : 16);
    // Уровни подбираются до первого показа и дальше при каждой смене точки зрения.
    const rough = !waiting && (pipeline.count === 0 || this.rough) && refine(stage.items, this.camera, pipeline.size.y, covered ? COVERED_MS : 6);
    this.rough = rough;
    if (covered && !this.ready) return true;
    const motion = stage.animate(seconds);
    const swinging = motion > 1;
    const spinning = motion === 1;
    if (swinging || this.wasSwinging) {
      this.shadowDirty = true;
      pipeline.restart();
    }
    this.wasSwinging = swinging;
    this.#cull();
    stage.scene.updateMatrixWorld();
    // Вентилятор или барабан крутятся без конца: картинка усредняется по нескольким последним кадрам, а тени не пересчитываются.
    if (spinning) pipeline.hold(SPIN_FRAMES);
    const n = pipeline.count;
    const still = tier.still && !moving && this.ready && !swinging;
    const sample = spinning ? (this.frames % 32) + 1 : n;
    if (n === 0 || (still && n < tier.still)) {
      this.#aimSun(spinning ? 0 : n);
      this.#jitter(n && sample);
      GRAIN.value = sample % 64;
      if (n === 0 || (still && n % 4 === 0)) this.#mirrors();
      pipeline.add(stage.scene, this.camera, (sample * 0.618034) % 97);
      this.camera.clearViewOffset();
      this.camera.updateProjectionMatrix();
    }
    if (n === 0) {
      const meshes = stage.meshesOf(selection);
      this.outlined = meshes.length > 0;
      if (this.outlined || this.hadMask) pipeline.mark(meshes, this.camera);
      this.hadMask = this.outlined;
    }
    const adapting = this.#adapt(seconds, n, exposure);
    dimLanding(this.exposure);
    pipeline.show({
      exposure: this.exposure,
      moving,
      back,
      accent,
      outline: this.outlined ? 2 * Math.max(1, this.renderer.getPixelRatio()) : 0,
      bloom: this.view.closed,
      balance: this.view.closed && this.dayLight > 0.3 ? (this.calm ? [1, 1, 1.01] : [1.07, 1, 0.9]) : this.view.closed ? [0.97, 1.01, 1.07] : [1.01, 1, 0.985],
    });
    this.frames++;
    this.queue.push();
    return !this.ready || rough || this.library.checks > 0 || motion > 0 || adapting || this.sharing || (Boolean(tier.still) && pipeline.count < tier.still);
  }
  /** Видеокарта ещё занята прежними кадрами. */
  get busy() {
    return this.queue.full;
  }
  /** В прогулке не рисуется мебель, закрытая стенами. Пока считается свет, нужны все. */
  #cull() {
    const { stage, camera, view } = this;
    const { x, z } = camera.position;
    const key = view.walking && this.ready ? `${x.toFixed(2)},${z.toFixed(2)}` : "";
    if (key === this.cullKey && stage.items.size === this.cullSize) return;
    Object.assign(this, { cullKey: key, cullSize: stage.items.size });
    if (!stage.show(key ? sightFrom(stage, x, z) : null)) return;
    this.shadowDirty = true;
    this.pipeline.restart();
  }
  #light(moving, budget) {
    const { baker, stage } = this;
    if (this.needsLight && !stage.pending.length && !moving) {
      this.needsLight = false;
      this.lightKey = this.currentLight;
      this.metered = false;
      const shells = stage.proxies(this.view.closed);
      baker.start(shells, { sun: this.sunState.intensity ? this.sunState : null, passes: this.tierName === "low" ? 2 : 3, area: stage.area });
      this.captures = [];
      this.pipeline.restart();
    }
    if (baker.busy) {
      const end = performance.now() + budget;
      let state;
      do state = baker.step();
      while (baker.busy && performance.now() < end);
      if (state === "ready") {
        this.captures = [...stage.rooms.values()];
        this.shadowDirty = true;
        this.pipeline.restart();
      }
      return;
    }
    if (this.captures.length && !moving) {
      const room = this.captures.shift();
      this.#aimSun(0);
      baker.capture(room, stage.scene, stage.data.objects);
      this.library.refreshRoom(room);
      this.pipeline.restart();
      if (!this.captures.length) stage.sweep();
    }
  }
  /** Солнце — не точка: между кадрами оно чуть смещается, и тени получают мягкий край. */
  #aimSun(n) {
    const { sun, sunState: s, stage } = this;
    sun.intensity = s.intensity;
    sun.color.copy(s.color);
    const spread = this.view.closed ? 0.011 : 0.075;
    const a = n * 2.399963;
    const r = n ? Math.sqrt((n * 0.7548777) % 1) * spread : 0;
    const d = new Vector3(...s.direction).normalize();
    const side = new Vector3(0, 1, 0).cross(d).normalize();
    d.addScaledVector(side, Math.cos(a) * r).addScaledVector(new Vector3().crossVectors(d, side), Math.sin(a) * r);
    aim(sun, d.toArray(), stage.area);
    this.points.forEach((light, i) => {
      const lamp = this.lampList?.filter((l) => !l.fill && !l.soft).find((l) => l.id === this.lampKey.split(",")[i]);
      if (lamp) light.position.set(...lamp.position).add(new Vector3(Math.cos(a), Math.sin(a * 1.7), Math.sin(a)).multiplyScalar(n ? 0.035 * Math.sqrt((n * 0.5698403) % 1) : 0));
    });
    if (n || this.shadowDirty) this.renderer.shadowMap.needsUpdate = true;
    this.shadowDirty = false;
  }
  #jitter(n) {
    if (!n) return;
    const { x, y } = this.pipeline.size;
    this.camera.setViewOffset(x, y, ((n * 0.7548777) % 1) - 0.5, ((n * 0.5698403) % 1) - 0.5, x, y);
  }
  #adapt(seconds, n, bias) {
    const base = this.view.closed ? 0 : 1.24;
    if (base) this.goal = base;
    else if (this.frames % 3 === 0 || !this.metered || n === this.tier.still - 1) {
      // Вечером глаз привыкает не до конца: углы остаются тёмными, а свет ламп — светом.
      const evening = this.data.settings.lamps && this.dayLight < 0.3;
      this.goal = clamp((evening ? 0.4 : 0.54) / this.pipeline.luminance(!this.metered || n === this.tier.still - 1) ** (evening ? 0.8 : 0.86), 0.12, 6);
      // Сразу после включения и смены освещения глаз не привыкает: кадр показывается уже с нужной яркостью.
      if (!this.metered) this.snap = true;
      this.metered = this.ready;
    }
    this.goalNow = this.goal * 2 ** bias;
    const gap = Math.log(this.goalNow / this.exposure);
    if (this.snap || Math.abs(gap) < 0.01) {
      this.exposure = this.goalNow;
      this.snap = false;
      return false;
    }
    this.exposure *= Math.exp(gap * (1 - Math.exp(-seconds * 5)));
    return true;
  }

  /** Настоящее отражение в ближайшем зеркале из тех, что попали в кадр. */
  #mirrors() {
    const { tier, stage, camera, renderer } = this;
    camera.updateMatrixWorld();
    const sight = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const list = [];
    stage.groups.items.traverse((node) => node.isMesh && node.material.userData.mirror && list.push(node));
    const seen = list
      .map((mesh) => {
        mesh.geometry.computeBoundingSphere();
        const at = mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld);
        const normal = new Vector3(0, 0, 1).transformDirection(mesh.matrixWorld);
        return { mesh, at, normal, front: normal.dot(camera.position.clone().sub(at)), far: camera.position.distanceTo(at), shown: mesh.layers.test(camera.layers) && sight.intersectsObject(mesh) };
      })
      .sort((a, b) => a.far - b.far);
    const nearest = seen.find((m) => m.shown && m.front > 0.02 && m.far < 9);
    for (const { mesh } of seen) mesh.material.userData.mirror.mirrorOn.value = mesh === nearest?.mesh ? 1 : 0;
    if (!nearest) return;
    const { x, y } = this.pipeline.size;
    const [w, h] = [Math.round(x * tier.mirror), Math.round(y * tier.mirror)];
    if (this.mirrorTarget?.width !== w || this.mirrorTarget.height !== h) {
      this.mirrorTarget?.dispose();
      this.mirrorTarget = new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: tier.samples });
    }
    const view = new PerspectiveCamera();
    const { at, normal, mesh } = nearest;
    const flip = (p) => p.clone().addScaledVector(normal, -2 * normal.dot(p.clone().sub(at)));
    const eye = flip(camera.position);
    const ahead = flip(camera.position.clone().add(camera.getWorldDirection(new Vector3())));
    view.position.copy(eye);
    view.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(normal);
    view.lookAt(ahead);
    // В отражении видно и то, что из самой точки закрыто стеной.
    view.layers.enable(HIDDEN_LAYER);
    view.updateMatrixWorld();
    view.projectionMatrix.copy(camera.projectionMatrix);
    // Ближняя плоскость совпадает с зеркалом: то, что за ним, в отражение не попадает.
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, at.clone().addScaledVector(normal, 0.004)).applyMatrix4(view.matrixWorldInverse);
    const clip = new Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = view.projectionMatrix.elements;
    const q = new Vector4((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    [e[2], e[6], e[10], e[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    mesh.visible = false;
    renderer.setRenderTarget(this.mirrorTarget);
    renderer.setClearColor(0x9aa0a0, 1);
    renderer.clear();
    renderer.render(stage.scene, view);
    mesh.visible = true;
    const own = mesh.material.userData.mirror;
    own.mirrorMap.value = this.mirrorTarget.texture;
    own.mirrorSize.value.set(x, y);
  }

  /** Проверка после первого готового кадра: до неё ожидание сборки шейдеров задержало бы показ. */
  verify() {
    const gl = this.renderer.getContext();
    const failed = this.renderer.info.programs.find((p) => !gl.getProgramParameter(p.program, gl.LINK_STATUS));
    if (failed && !gl.isContextLost()) throw new Error("видеодрайвер не собрал материалы");
  }

  /** Часть предмета под точкой экрана: какой предмет и какая створка. */
  pickPart(x, y, reach = 3) {
    this.ray.setFromCamera(new Vector2(x, y), this.camera);
    this.ray.far = reach;
    const [hit] = this.ray.intersectObjects([this.stage.groups.items, this.stage.groups.openings, this.stage.groups.shell], true);
    if (!hit) return null;
    let part = null;
    for (let node = hit.object; node; node = node.parent) if (node.userData.part !== undefined) part = node.userData.part;
    return { tag: hit.object.userData.tag, part, slot: hit.object.userData.slot, distance: hit.distance, point: hit.point.toArray() };
  }

  dispose() {
    this.mirrorTarget?.dispose();
    this.baker.dispose();
    this.stage.dispose();
    this.library.dispose();
    this.sky.dispose();
    this.pipeline.dispose();
    this.renderer.dispose();
  }
}
