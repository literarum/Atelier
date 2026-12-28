/** Что задерживает свет между комнатами и у окна: полотна дверей и задёрнутые шторы. Для расчёта света это плоские щиты. */
import { Box3, BoxGeometry, Vector3 } from "../../../vendor/three.js";
import { SURFACE_MAP } from "../../data/surfaces.js";
import { poseMatrix, shownAt } from "./pose.js";
import { tint } from "./room-light.js";

const CLEAR = new Set(["glass", "frosted", "tulle", "net", "clearware"]);
const [PLATE, GAP] = [0.012, 0.001];

/** Самая большая деталь части: полотно, а не ручка на нём. */
function largest(parts) {
  let best = null;
  for (const [slot, geometry] of parts) {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(new Vector3());
    const area = Math.max(size.x * size.y, size.z * size.y);
    if (!best || area > best.area) best = { slot, size, area, box: geometry.boundingBox };
  }
  return best;
}
/** Два тонких щита вплотную: каждый освещён комнатой, в которую смотрит. */
function* plates({ size, box }, matrix, color, roomAt) {
  const axis = size.x < size.z ? "x" : "z";
  const center = box.getCenter(new Vector3());
  for (const side of [-1, 1]) {
    const g = new BoxGeometry(...["x", "y", "z"].map((k) => (k === axis ? PLATE : size[k] + (k === "y" ? 0.02 : 0.01))));
    const at = center.clone();
    at[axis] += side * (PLATE / 2 + GAP);
    g.translate(at.x, at.y, at.z).applyMatrix4(matrix);
    const look = center.clone();
    look[axis] += side * 0.25;
    look.applyMatrix4(matrix);
    yield [roomAt(look.x, look.z), tint(g, color, 0.9)];
  }
}
const colorOf = (choice, usual) => choice?.color ?? SURFACE_MAP.get(choice?.id ?? choice)?.color ?? usual;

/** @param stage сцена с уже расставленными створками @returns {Iterable<[room, geometry]>} */
export function* barriers(stage) {
  const roomAt = (x, z) => stage.roomAt(x, z);
  for (const holder of stage.groups.openings.children) {
    const { motions, tag, mats } = holder.userData;
    if (!motions || stage.openings.find((o) => o.id === tag?.id)?.kind !== "door") continue;
    for (const { part, state } of motions) {
      const leaf = largest(part.parts);
      // Застеклённое полотно свет пропускает: щитом остаётся только его глухая часть, поэтому такое полотно не учитывается.
      if (!leaf || [...part.parts].some(([slot, g]) => CLEAR.has(slot) && largest([[slot, g]]).area > leaf.area * 0.3)) continue;
      yield* plates(leaf, holder.matrix.clone().multiply(poseMatrix(part, state)), colorOf(mats.main, "#e9e6df"), roomAt);
    }
  }
  for (const { o, matrix } of stage.shut) {
    const [w, h] = [o.width + 0.02, o.height + 0.02];
    const box = new Box3(new Vector3(-w / 2, o.sill ?? 0, -0.01), new Vector3(w / 2, (o.sill ?? 0) + h, 0.01));
    yield* plates({ size: box.getSize(new Vector3()), box }, matrix, colorOf(o.mats?.main, "#e9e6df"), roomAt);
  }
  for (const { holder, spec } of stage.items.values()) {
    if (spec.model[0] !== "curtain") continue;
    for (const { part, state } of holder.userData.motions ?? []) {
      if (!shownAt(part, state) || part.motion.kind === "spin") continue;
      const cloth = largest(part.parts);
      if (!cloth || CLEAR.has(cloth.slot) || cloth.area < 0.05) continue;
      yield* plates(cloth, holder.matrix.clone().multiply(poseMatrix(part, state)), colorOf(spec.mats[cloth.slot], "#cfc6b6"), roomAt);
    }
  }
}
