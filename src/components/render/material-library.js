/** Материалы сцены. Карты общие для всех комнат, а сами материалы — свои у каждой: в них свет и отражения комнаты. */
import { Color, DoubleSide, FrontSide, Matrix3, MeshPhysicalMaterial, MeshStandardMaterial, Vector2 } from "../../../vendor/three.js";
import { luminance, mixColor as mix } from "../../core/utils.js";
import { SURFACE_MAP } from "../../data/surfaces.js";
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
  soil: ["#33271f", 1, 0],
  bark: ["#5c4a39", 0.95, 0],
  stem: ["#4f6b3a", 0.7, 0],
  cord: ["#2a2a2a", 0.8, 0],
  wax: ["#f0e6d2", 0.45, 0],
  rope: ["#b79f7b", 1, 0],
  ivory: ["#f4efe2", 0.18, 0],
  ink: ["#2c3134", 0.8, 0],
  paper: ["#f4f1ea", 0.9, 0],
  canvas: ["#ece5d8", 0.95, 0],
  chalk: ["#2c4038", 0.95, 0],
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
};
const GLOW = { glow: ["#ffe3bd", 1], screen: ["#9fd4ff", 0.35], glowblue: ["#5aa7ff", 0.6], glowred: ["#ff4a3a", 0.5], flame: ["#ff9a3d", 1.4] };
/** Плёнки и абажуры, сквозь которые виден свет. */
const THIN = { tulle: ["#f7f4ec", 0.5], shade: ["#f1e6d2", 0.97], mesh: ["#26292b", 0.86] };
const CLEAR = { glass: ["#dfeae8", 0.1, 0.03], shadeglass: ["#e4d5bd", 0.22, 0.06], water: ["#b8d6dc", 0.3, 0.02], crystal: ["#ffffff", 0.3, 0] };
/** Запасные материалы для частей, которым каталог ничего не назначил. */
export const FALLBACK = Object.freeze({
  main: "matting.oat",
  legs: "solid.oak",
  metal: "metal.steel",
  accent: "linen.terracotta",
  accent2: "linen.sage",
  main2: "linen.oat",
  sheet: "sheet.white",
  frame: "solid.oak",
  inner: "chipplain.lightgrey",
  front: "chipplain.white",
  top: "chipplain.white",
  base: "marbleslab.carrara",
  unit: "enamelmatt.white",
  towel: "microfiber.ecru",
  cane: "rattan.natural",
  leather: "leather.cognac",
});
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

export class MaterialLibrary {
  constructor(renderer, quality) {
    this.baker = new TextureBaker(renderer);
    this.textures = new Map();
    this.materials = new Map();
    this.quality = quality;
    this.glowing = 1;
    this.tick = 0;
  }
  /** Карты поверхности: одна запись на материал, цвет и раскладку. */
  textureOf(surface, side) {
    const key = [surface.id, surface.color, surface.lay, surface.tile, surface.grout, surface.joint, side].join("|");
    let entry = this.textures.get(key);
    if (!entry) this.textures.set(key, (entry = { key, users: 0, ...this.baker.bake(surface, side) }));
    entry.used = ++this.tick;
    return entry;
  }
  /**
   * @param room {{id, uniforms, env}} @param id код поверхности из базы
   * @param options {{color, lay, tile, joint, grout, angle, shift, large}} отличия от базы
   */
  surface(room, id, options = {}) {
    const key = `${room.id}|${id}|${JSON.stringify(options)}`;
    const ready = this.materials.get(key);
    if (ready) return ready;
    const base = SURFACE_MAP.get(id);
    if (!base) return this.slot(room, "paper");
    if (base.recipe === "mirror") return this.slot(room, "mirror");
    if (base.recipe === "glass") return this.#keep(key, room, this.#clear(room, [options.color ?? base.color, base.opacity ?? 0.12, base.rough ?? 0.03]));
    const { color, angle = 0, shift = [0, 0], large = false, both = false, ...rest } = options;
    const s = recolour({ ...base, ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)) }, color);
    const fancy = s.sheen || s.coat;
    const material = new (fancy ? MeshPhysicalMaterial : MeshStandardMaterial)({ side: both ? DoubleSide : FrontSide });
    const tile = new Matrix3();
    if (s.recipe === "flat") {
      material.color = new Color(s.color);
      material.roughness = s.rough ?? 0.5;
      material.metalness = s.metal ?? 0;
    } else {
      const entry = this.textureOf(s, large ? this.quality.large : this.quality.texture);
      entry.users++;
      material.userData.texture = entry;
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
      const [tint, power] = GLOW[name];
      const material = new MeshStandardMaterial({ color: "#f5efe4", roughness: 0.4, emissive: new Color(tint), emissiveIntensity: 0 });
      material.userData.glow = power;
      material.userData.lamp = name === "glow";
      return this.#keep(key, room, patchMaterial(material, room.uniforms));
    }
    if (THIN[name]) {
      const material = new MeshStandardMaterial({ color: color ?? THIN[name][0], roughness: 0.95, side: DoubleSide, transparent: THIN[name][1] < 0.95, opacity: THIN[name][1], depthWrite: THIN[name][1] > 0.8 });
      if (name === "shade") (Object.assign(material, { emissive: new Color("#ffd9a8"), emissiveIntensity: 0 }), Object.assign(material.userData, { glow: 0.1, lamp: true }));
      return this.#keep(key, room, patchMaterial(material, room.uniforms));
    }
    if (name === "mirror") {
      const mirror = { mirrorMap: { value: null }, mirrorOn: { value: 0 }, mirrorSize: { value: new Vector2(1, 1) } };
      const material = new MeshStandardMaterial({ color: "#e9eeee", roughness: 0.02, metalness: 1 });
      material.userData.mirror = mirror;
      return this.#keep(key, room, patchMaterial(material, room.uniforms, { mirror }));
    }
    const [tint, rough, metal] = PLAIN[name] ?? PLAIN.plate;
    return this.#keep(key, room, patchMaterial(new MeshStandardMaterial({ color: color ?? tint, roughness: rough, metalness: metal, side: DoubleSide }), room.uniforms));
  }
  /** Материал части предмета: выбранный пользователем, назначенный каталогом или служебный. */
  part(room, slot, choice) {
    const picked = choice?.id ?? choice;
    if (picked && SURFACE_MAP.has(picked)) return this.surface(room, picked, { both: true, ...(choice?.color && { color: choice.color }) });
    if (PLAIN[slot] || GLOW[slot] || THIN[slot] || CLEAR[slot] || slot === "mirror") return this.slot(room, slot, choice?.color ?? null);
    const id = FALLBACK[slot] ?? FALLBACK.main;
    return this.surface(room, id, { both: true, ...(choice?.color && { color: choice.color }) });
  }
  #keep(key, room, material) {
    material.envMap = room.env ?? null;
    material.userData.room = room;
    material.userData.key = key;
    this.materials.set(key, material);
    return material;
  }
  /** Комната получила новую карту отражений. */
  refreshRoom(room) {
    for (const material of this.materials.values()) if (material.userData.room === room) material.envMap = room.env;
  }
  /** Убирает материалы, которых нет в сцене, и давно не нужные карты. */
  sweep(used) {
    for (const [key, material] of this.materials) {
      if (used.has(material)) continue;
      if (material.userData.texture) material.userData.texture.users--;
      material.dispose();
      this.materials.delete(key);
    }
    const idle = [...this.textures.values()].filter((t) => !t.users).sort((a, b) => a.used - b.used);
    for (const entry of idle.slice(0, Math.max(0, this.textures.size - this.quality.keep))) {
      entry.dispose();
      this.textures.delete(entry.key);
    }
  }
  dispose() {
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.baker.dispose();
  }
}
