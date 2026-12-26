/** Положение створки, ящика или крышки: 0 — закрыто, 1 — открыто. */
import { Matrix4 } from "../../../vendor/three.js";

const TURN = { x: "makeRotationX", y: "makeRotationY", z: "makeRotationZ" };

export function poseMatrix({ motion, matrix }, share) {
  const local = new Matrix4();
  if (motion.kind === "slide") local.makeTranslation(...motion.shift.map((v) => v * share));
  else local[TURN[motion.axis]]((motion.angle * Math.PI * share) / 180);
  return matrix.clone().multiply(local);
}
