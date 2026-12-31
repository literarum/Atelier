/** Материалы сцены. Карты общие для всех комнат, а сами материалы — свои у каждой: в них свет и отражения комнаты. */
import { Color, DoubleSide, Matrix3, MeshPhysicalMaterial, MeshStandardMaterial, Vector2 } from "../../../vendor/three.js";
import { luminance, mixColor as mix } from "../../core/utils.js";
import { FALLBACK } from "../../data/options.js";
import { SURFACE_MAP } from "../../data/surfaces.js";
import { textureSpan } from "../../services/tiles.js";
import { patchMaterial } from "./material-patch.js";
import { TextureBaker } from "./texture-baker.js";

/** Части моделей, у которых материал один на все предметы: [цвет, шероховатость, металл, дополнительно]. */
const PLAIN = {
  black: ["#101112", 0.28, 0],
  dark: ["#1f2122", 0.6, 0],
  blackglass: ["#0a0b0c", 0.05, 0],
  steel: ["#c4c7c8", 0.24, 1],
  ceramic: ["#f3f2ee", 0.12, 0],
  print: ["#8d9296", 0.5, 0],
  iron: ["#232425", 0.72, 0.3],
  seat: ["#f7f6f2", 0.18, 0],
  plate: ["#f6f5f1", 0.32, 0],
  panel: ["#f2f1ec", 0.25, 0],
  tray: ["#f1f0ec", 0.3, 0],
  rim: ["#c4c7c8", 0.26, 1],
  pipe: ["#e9e8e4", 0.4, 0],
  pipeblue: ["#2f6f9f", 0.4, 0],
  pipered: ["#b0423a", 0.4, 0],
  rubber: ["#1b1c1e", 0.92, 0],
  cardboard: ["#a98d68", 0.9, 0],
  pipegrey: ["#8b9094", 0.45, 0],
  copper: ["#b8734a", 0.28, 1],
  insulation: ["#5b5f62", 0.98, 0],
  soil: ["#33271f", 1, 0],
  bark: ["#5c4a39", 0.95, 0],
  firebrick: ["#8d6350", 0.95, 0],
  stem: ["#4f6b3a", 0.7, 0],
  cord: ["#2a2a2a", 0.8, 0],
  wax: ["#f0e6d2", 0.45, 0],
  rope: ["#b79f7b", 1, 0],
  ivory: ["#f4efe2", 0.18, 0],
  ink: ["#2c3134", 0.8, 0],
  paper: ["#f4f1ea", 0.9, 0],
  canvas: ["#ece5d8", 0.95, 0],
  chalk: ["#2c4038", 0.95, 0],
  opal: ["#f4f3ee", 0.5, 0],
  grill: ["#3a3d3f", 0.95, 0],
  inside: ["#f3ead6", 0.45, 0],
  grass: ["#c9b48c", 0.95, 0],
  fringe: ["#ddd2bf", 1, 0],
  pillow: ["#eeeae2", 0.95, 0],
  leaf: ["#3f6b3c", 0.52, 0],
  bloom: ["#e6c3bd", 0.75, 0],
  bloom2: ["#f2ead9", 0.75, 0],
  tv: ["#0b0c0e", 0.12, 0],
  lid: ["#d8c7a8", 0.6, 0],
  mesh: ["#26292b", 0.9, 0],
  skin: ["#e8c4a8", 0.6, 0],
  gilt: ["#c9a24e", 0.3, 1],
};
/** Светящиеся части: [свет, сила, цвет выключенной]. Экран тёмный сам по себе — иначе при включении картинка белёсая. */
const GLOW = {
  glow: ["#ffe3bd", 1, "#f5efe4"], screen: ["#6fbfff", 0.6, "#0a1017"], glowblue: ["#3f8dff", 0.7, "#0c1b33"], glowred: ["#ff3b26", 0.7, "#3a0f0b"], flame: ["#ff8a2b", 1.5, "#4a2008"],
  ui: ["#1d4f86", 0.6, "#0a121c"], uisky: ["#4f9fd8", 0.6, "#0f2436"], uiteal: ["#2fb09a", 0.6, "#0c2925"], uiamber: ["#ffab3d", 0.6, "#3a2609"], uitext: ["#e6eef6", 0.6, "#1a2027"],
};
/** Плёнки и абажуры, сквозь которые виден свет. */
const THIN = { tulle: ["#f7f4ec", 0.5], shade: ["#f1e6d2", 0.97], mesh: ["#26292b", 0.86], net: ["#6f7577", 0.3] };
const CLEAR = { glass: ["#dfeae8", 0.1, 0.03], shadeglass: ["#e4d5bd", 0.22, 0.06], clearware: ["#e9f1f3", 0.2, 0.05], water: ["#b8d6dc", 0.3, 0.02], crystal: ["#ffffff", 0.3, 0], smoke: ["#16191b", 0.62, 0.05] };
/** Части, которые рисуются с обеих сторон сразу: сквозь них видно собственную изнанку. */
export const SEE_THROUGH = new Set([...Object.keys(THIN), ...Object.keys(CLEAR)]);
/** Чем выше ярус, тем ближе к зрителю рисуется деталь, лежащая в одной плоскости с другой: корпус, фурнитура, стекло экрана, бумага, краска, печать. */
const LAYERS = [["blackglass", "tv", "panel", "canvas", "ivory"], ["paper", "chalk", "screen", "wax"], ["accent", "accent2", "uiamber", "uiteal", "uisky", "ui", "pipered", "pipeblue", "leaf", "bloom", "bloom2"],
  ["ink", "print", "uitext", "glowblue", "glowred"]];
const layerOf = (slot) => { const i = LAYERS.findIndex((row) => row.includes(slot)); return i < 0 ? 0 : 6 + i * 3; };
const RAD = Math.PI / 180;

/** Второй и третий цвета рисунка сдвигаются вслед за основным, который выбрал пользователь. */
export function recolour(surface, color) {
  if (!color || color === surface.color) return surface;
  const move = (value) => {
    if (!value) return value;
    const delta = luminance(value) - luminance(surface.color);
    return delta >= 0 ? mix(color, "#ffffff", Math.min(0.85, delta * 1.3)) : mix(color, "#17130f", Math.min(0.85, -delta * 1.6));
  };
  return { ...surface, color, second: move(surface.second), third: move(surface.third) };
}

/** Мелкому рисунку на коротком участке хватает карты поменьше: 1400 точек на метр — это 0,7 мм. */
const DENSITY = 1400;
const sideFor = (surface, side) => {
  const enough = 2 ** Math.round(Math.log2(Math.max(...textureSpan(surface)) * DENSITY));
  return Math.min(side, surface.recipe === "paint" ? 1024 : side, Math.max(256, enough));
};
/** Свойства материала, в которых лежат карты поверхности. */
const MAPS = ["map", "normalMap", "roughnessMap"];
/** Память карт: три слоя по четыре байта и уменьшенные копии. */
const weigh = (side) => side * side * 16;
/** Сколько неиспользуемых карт держать про запас. */
const IDLE = 12;

export class MaterialLibrary {
  constructor(renderer, quality) {
    this.baker = new TextureBaker(renderer);
    this.textures = new Map();
    this.materials = new Map();
    this.quality = quality;
    this.glowing = 1;
    this.bytes = 0;
    this.budget = quality.memory;
    this.tick = 0;
    this.checks = 0;
  }
  /** Карты поверхности: одна запись на материал, цвет и раскладку. */
  textureOf(surface, side) {
    const key = [surface.id, surface.color, surface.lay, surface.tile, surface.grout, surface.joint, side].join("|");
    let entry = this.textures.get(key);
    if (!entry) {
      this.textures.set(key, (entry = { key, users: 0, ...this.#paint(surface, sideFor(surface, side)) }));
      this.#verify(entry, surface);
    }
    entry.used = ++this.tick;
    return entry;
  }
  /**
   * Рисует карты в пределах отведённой памяти. Когда видеокарте её не хватает, она молча отдаёт пустые карты —
   * стены и диваны стали бы чёрными. Поэтому каждая карта потом проверяется в #verify.
   */
  #paint(surface, side) {
    // Полы и столешницы занимают не больше половины памяти: остальное нужно стенам и мебели.
    const over = () => this.bytes + weigh(side) - this.budget * (side > this.quality.texture ? 0.5 : 1);
    while (side > 256 && over() > 0) {
      this.#drop(over());
      if (over() > 0) side /= 2;
    }
    this.bytes += weigh(side);
    return this.baker.bake(surface, side);
  }
  /** Пустая карта заменяется вдвое меньшей прямо в материалах, которые её уже показывают. */
  async #verify(entry, surface) {
    this.checks++;
    while ((await entry.empty) && entry.side > 64 && this.textures.get(entry.key) === entry && !this.closed) {
      const old = [entry.map, entry.normalMap, entry.armMap];
      entry.dispose();
      this.bytes -= weigh(entry.side);
      this.budget = Math.max(16e6, this.bytes * 0.8);
      this.#drop(Infinity);
      Object.assign(entry, this.#paint(surface, Math.min(this.quality.large, entry.side / 2)));
      const fresh = [entry.map, entry.normalMap, entry.armMap];
      for (const material of this.materials.values())
        for (const name of MAPS) if (old.includes(material[name])) material[name] = fresh[old.indexOf(material[name])];
      this.repainted = true;
    }
    this.checks--;
  }
  /** Освобождает память от карт, которыми никто не пользуется: сначала самые давние. */
  #drop(bytes, keep = 0) {
    const idle = [...this.textures.values()].filter((t) => !t.users).sort((a, b) => a.used - b.used);
    for (const entry of idle.slice(0, Math.max(0, idle.length - keep))) {
      if (bytes <= 0) return;
      entry.dispose();
      this.textures.delete(entry.key);
      const size = weigh(entry.side);
      this.bytes -= size;
      bytes -= size;
    }
  }
  /**
   * @param room {{id, uniforms, env}} @param id код поверхности из базы
   * @param options {{color, lay, tile, joint, grout, angle, shift, large}} отличия от базы; body — деталь предмета: тень отбрасывают обе стороны граней
   */
  surface(room, id, options = {}) {
    const key = `${room.id}|${id}|${JSON.stringify(options)}`;
    const ready = this.materials.get(key);
    if (ready) return ready;
    const base = SURFACE_MAP.get(id);
    if (!base) return this.slot(room, "paper");
    if (base.recipe === "mirror") return this.slot(room, "mirror");
    if (base.recipe === "glass") return this.#keep(key, room, this.#clear(room, [options.color ?? base.color, base.opacity ?? 0.12, base.rough ?? 0.03]));
    const { color, angle = 0, shift = [0, 0], large = false, body = false, layer: _layer, ...rest } = options;
    const s = recolour({ ...base, ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)) }, color);
    const fancy = s.sheen || s.coat;
    const material = new (fancy ? MeshPhysicalMaterial : MeshStandardMaterial)({ shadowSide: body ? DoubleSide : null });
    const tile = new Matrix3();
    if (s.recipe === "flat") {
      material.color = new Color(s.color);
      material.roughness = s.rough ?? 0.5;
      material.metalness = s.metal ?? 0;
    } else {
      const entry = this.textureOf(s, large ? this.quality.large : this.quality.texture);
      entry.users++;
      Object.assign(material.userData, { texture: entry, tile });
      Object.assign(material, { map: entry.map, normalMap: entry.normalMap, roughnessMap: entry.armMap, roughness: 1, metalness: 1 });
      const a = ((s.turn ?? 0) + angle) * RAD;
      const [c, n] = [Math.cos(a), Math.sin(a)];
      const [w, d] = entry.span;
      tile.set(c / w, n / w, shift[0] / w, -n / d, c / d, shift[1] / d, 0, 0, 1);
    }
    if (s.sheen) Object.assign(material, { sheen: s.sheen, sheenRoughness: 0.55, sheenColor: new Color(mix(s.color, "#ffffff", 0.45)) });
    if (s.coat) Object.assign(material, { clearcoat: s.coat, clearcoatRoughness: 0.08 });
    material.userData.average = s.color;
    return this.#keep(key, room, patchMaterial(material, room.uniforms, { tile }));
  }
  #clear(room, [color, opacity, rough]) {
    const material = new MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, transparent: true, opacity, premultipliedAlpha: true, depthWrite: false, side: DoubleSide, ior: 1.52 });
    material.userData.clear = true;
    return patchMaterial(material, room.uniforms, { glass: true });
  }
  /** Служебная часть модели: чёрный пластик, хром, лампа, стекло. */
  slot(room, name, color = null) {
    const key = `${room.id}|#${name}|${color}`;
    const ready = this.materials.get(key);
    if (ready) return ready;
    if (CLEAR[name]) return this.#keep(key, room, this.#clear(room, [color ?? CLEAR[name][0], ...CLEAR[name].slice(1)]));
    if (GLOW[name]) {
      const [tint, power, off] = GLOW[name];
      const material = new MeshStandardMaterial({ color: off, roughness: 0.4, emissive: new Color(tint), emissiveIntensity: 0 });
      material.userData.glow = power;
      material.userData.lamp = name === "glow";
      return this.#keep(key, room, patchMaterial(material, room.uniforms));
    }
    if (THIN[name]) {
      const material = new MeshStandardMaterial({ color: color ?? THIN[name][0], roughness: 0.95, side: DoubleSide, transparent: THIN[name][1] < 0.95, opacity: THIN[name][1], depthWrite: THIN[name][1] > 0.8 });
      if (name === "shade") (Object.assign(material, { emissive: new Color("#ffd9a8"), emissiveIntensity: 0 }), Object.assign(material.userData, { glow: 0.1, lamp: true }));
      return this.#keep(key, room, patchMaterial(material, room.uniforms));
    }
    if (name === "mirror") return this.mirror(room, key);
    const [tint, rough, metal] = PLAIN[name] ?? PLAIN.plate;
    return this.#keep(key, room, patchMaterial(new MeshStandardMaterial({ color: color ?? tint, roughness: rough, metalness: metal, shadowSide: DoubleSide }), room.uniforms));
  }
  /** Каждому зеркалу — свой материал: отражение у каждого своё. */
  mirror(room, key = `${room.id}|#mirror|${++this.tick}`) {
    const mirror = { mirrorMap: { value: null }, mirrorOn: { value: 0 }, mirrorSize: { value: new Vector2(1, 1) } };
    const material = new MeshStandardMaterial({ color: "#e9eeee", roughness: 0.02, metalness: 1 });
    material.userData.mirror = mirror;
    return this.#keep(key, room, patchMaterial(material, room.uniforms, { mirror }));
  }
  /** Материал части предмета: выбранный пользователем, назначенный каталогом или служебный. */
  part(room, slot, choice) {
    const picked = choice?.id ?? choice;
    const own = { body: true, ...(layerOf(slot) && { layer: layerOf(slot) }), ...(choice?.color && { color: choice.color }) };
    if (picked && SURFACE_MAP.has(picked)) {
      const base = SURFACE_MAP.get(picked);
      // Тюль, сетка и вода остаются прозрачными: выбранный материал даёт им только цвет.
      if (slot !== "shade" && THIN[slot]) return this.slot(room, slot, choice?.color || base.color);
      return this.surface(room, picked, own);
    }
    if (PLAIN[slot] || GLOW[slot] || THIN[slot] || CLEAR[slot] || slot === "mirror") return this.slot(room, slot, choice?.color ?? null);
    const id = FALLBACK[slot] ?? FALLBACK.main;
    return this.surface(room, id, own);
  }
  #keep(key, room, material) {
    material.envMap = room.env ?? null;
    material.userData.room = room;
    material.userData.key = key;
    // Две детали в одной плоскости иначе мерцали бы: мелкие служебные части всегда на волос ближе к зрителю, чем корпус, а корпус — чем стена.
    const service = /\|#(\w+)/.exec(key)?.[1];
    const rank = service ? layerOf(service) || 4 : Number(/"layer":(\d+)/.exec(key)?.[1] ?? (key.includes('"body":true') ? 1 : 0));
    if (rank) Object.assign(material, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -rank - (this.materials.size % 3) });
    if (room.fade) Object.assign(material, { transparent: true, opacity: material.opacity * room.fade, depthWrite: material.depthWrite && room.fade > 0.5 });
    this.materials.set(key, material);
    return material;
  }
  /** Зеркала показывают снимок комнаты, а не картинку прошлого кадра. */
  blind() {
    for (const { userData } of this.materials.values()) if (userData.mirror) userData.mirror.mirrorOn.value = 0;
  }
  /** Комната получила новую карту отражений. */
  refreshRoom(room) {
    for (const material of this.materials.values()) if ([material.userData.room, material.userData.room.main].includes(room)) material.envMap = room.env;
  }
  /** Подменяет карты отражений всех материалов сразу. @param pick (room) => карта */
  reflect(pick) {
    for (const material of this.materials.values()) {
      const { room } = material.userData;
      if (!(room.main ?? room).outside) material.envMap = pick(room.main ?? room) ?? null;
    }
  }
  /** Убирает материалы, которых нет в сцене, и давно не нужные карты. */
  sweep(used) {
    for (const [key, material] of this.materials) {
      if (used.has(material)) continue;
      if (material.userData.texture) material.userData.texture.users--;
      material.dispose();
      this.materials.delete(key);
    }
    // Недавние карты остаются: человек часто возвращается к прежнему материалу.
    if (this.textures.size > this.quality.keep) this.#drop(Infinity, IDLE);
  }
  dispose() {
    this.closed = true;
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.baker.dispose();
  }
}
