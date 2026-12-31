/** Части сцены: настройки покрытий, точки сетей, мягкая тень под квартирой. */
import { poseMatrix } from "./pose.js";
import { Mesh, PlaneGeometry, ShaderMaterial } from "../../../vendor/three.js";
import { COLORS } from "../../core/constants.js";
import { finishOf } from "../../services/finish.js";
import { frame, middleOf, pointAt } from "../../services/lines.js";
import { wallThickness } from "../../services/walls.js";
import { pointModel } from "../../services/furnish.js";
import { hasGenerator } from "./models/index.js";

const DEGREE = Math.PI / 180;

const veils = new WeakMap();
/** Та же комната для полупрозрачного слоя: свет общий, материалы свои. */
export function faded(room, share) {
  if (share >= 1) return room;
  if (!veils.has(room)) veils.set(room, new Map());
  const own = veils.get(room);
  if (!own.has(share)) own.set(share, Object.assign(Object.create(room), { id: `${room.id}~${share}`, fade: share, main: room.main ?? room }));
  return own.get(share);
}

/** Откосы отделаны так же, как стена, в которую смотрит проём. */
export function plasterOf(o, { a, b }) {
  const { type, color } = ((o.flip ? a : b) ?? a ?? b)?.finish ?? { type: "paint", color: COLORS.wall };
  const [id, look] = finishOf(type, color);
  return { id, color: look.color };
}

export function pointSpec(p, wallHeight) {
  const found = pointModel(p.kind);
  if (!found || !hasGenerator(found[0])) return null;
  const [name, params, w, d, h] = found;
  const a = p.rotation * DEGREE;
  return {
    model: [name, params],
    size: { w, d, h },
    mats: { main: "plastic.white", plate: "plastic.white", ...p.mats },
    y: Math.max(0, Math.min(p.height, wallHeight) - h / 2),
    lean: [-Math.sin(a) * 0.08, Math.cos(a) * 0.08],
  };
}

/** Слой предметов, закрытых стенами: камера кадра его не рисует. */
const HIDDEN_LAYER = 1;
/** То же для дверей и окон: сами не видны, но тень отбрасывают, иначе лампа светила бы сквозь закрытую дверь. */
export const SHADE_LAYER = 2;
export const seeAll = (camera) => [HIDDEN_LAYER, SHADE_LAYER].forEach((layer) => camera.layers.enable(layer));
/** Прячет предметы и погонаж, закрытые стенами. @returns изменилось ли что-нибудь */
export function applySight(stage, sees) {
  let changed = false;
  for (const entry of stage.items.values()) {
    const layer = !sees || sees({ ...entry.item, w: entry.item.w ?? 0.1, d: entry.item.d ?? 0.1 }) ? 0 : HIDDEN_LAYER;
    if ((entry.layer ?? 0) === layer) continue;
    entry.layer = layer;
    entry.holder.traverse((node) => node.layers.set(layer));
    changed = true;
  }
  // Проёмы за двумя стенами тоже лишние: их тонкие кромки издали пробивались сквозь стену редкими точками.
  const { shell, openings } = stage.groups;
  for (const node of [...(shell?.children ?? []), ...(openings?.children ?? [])]) {
    const { sight } = node.userData;
    const layer = !sight || !sees || sees(sight) ? 0 : node.parent === openings ? SHADE_LAYER : HIDDEN_LAYER;
    if (node.layers.isEnabled(layer)) continue;
    node.traverse((part) => part.layers.set(layer));
    changed = true;
  }
  return changed;
}

/** Полоса у грани стены на плане: по ней решается, видны ли с места зрителя плинтус и карниз этой стороны. */
export function faceStrip(wall, side, settings) {
  const [x, y] = pointAt(wall, middleOf(wall), side * (wallThickness(wall, settings) / 2 + 0.16));
  return { x, y, w: Math.max(0.1, wall.end - wall.start - 0.4), d: 0.05, rotation: frame(wall).radians / DEGREE };
}

/** Мягкая тень под квартирой в студийном виде. */
export function groundShadow() {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { side: { value: [1, 1] }, strength: { value: 0.32 } },
    vertexShader: "varying vec2 at; void main() { at = (modelMatrix * vec4(position, 1.)).xz - modelMatrix[3].xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 at; uniform vec2 side; uniform float strength;
      void main() { vec2 q = abs(at) - side; float d = length(max(q, 0.)); gl_FragColor = vec4(0., 0., 0., strength * exp(-d * 1.5) * smoothstep(3.4, 0., d)); }`,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -5;
  return mesh;
}
export function placeGround(mesh, box) {
  mesh.scale.set(box.w + 8, box.d + 8, 1);
  mesh.position.set(box.x + box.w / 2, -0.13, box.y + box.d / 2);
  mesh.material.uniforms.side.value = [box.w / 2, box.d / 2];
}

/** Убирает группу со сцены вместе с её собственными сетками. */
export function release(group) {
  group.traverse((node) => node.userData.own && node.geometry?.dispose());
  group.removeFromParent();
}
/** Ставит створку в её нынешнее положение. */
export function pose({ node, part, state }) {
  node.matrix.copy(poseMatrix(part, state));
  node.matrixWorldNeedsUpdate = true;
}
/** Сетки выбранного элемента для контура. */
export function meshesOf(scene, selection) {
  if (!selection) return [];
  const ids = new Set(selection.ids ?? [selection.id]);
  const kind = selection.kind === "group" ? "object" : selection.kind;
  const found = [];
  scene.traverse((node) => {
    const { tag } = node.userData;
    if (node.isMesh && tag && tag.kind === kind && (tag.ids ? tag.ids.some((id) => ids.has(id)) : ids.has(tag.id))) found.push(node);
  });
  return found;
}
/** Материалы и геометрии, которые сейчас есть в сцене. */
export function inUse(scene) {
  const materials = new Set();
  const geometries = new Set();
  scene.traverse((node) => {
    if (!node.isMesh) return;
    materials.add(node.material);
    geometries.add(node.geometry);
  });
  return { materials, geometries };
}
