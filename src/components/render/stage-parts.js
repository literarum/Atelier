/** Части сцены: настройки покрытий, точки сетей, мягкая тень под квартирой. */
import { Mesh, PlaneGeometry, ShaderMaterial } from "../../../vendor/three.js";
import { pointModel } from "../../services/furnish.js";
import { hasGenerator } from "./models/index.js";

const DEGREE = Math.PI / 180;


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
