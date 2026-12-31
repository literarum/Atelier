/** Лестничная площадка за входной дверью: в прогулке за порогом виден подъезд, а не ночной город. */
import { Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "../../../vendor/three.js";
import { contains } from "../../services/geometry.js";
import { frame, pointAt } from "../../services/lines.js";
import { placeOn } from "../../services/walls.js";
import { roomUniforms } from "./material-patch.js";
import { Quads } from "./quads.js";

const DEPTH = 1.7;
const SIDE = 1.15;
const STEP = 0.25;
const COLORS = { wall: "#e9e4d8", panel: "#7f9488", floor: "#8d8a84", ceiling: "#f1efe9", door: "#6d5341", frame: "#2b2623", metal: "#b9b6ae" };
/** Лампа площадки: где висит относительно двери. */
const LAMP = [0, 2.32, DEPTH * 0.55];

const material = new MeshBasicMaterial({ vertexColors: true });
/** Дежурный свет на площадке слабее комнатного. На экране он не ярче полутона: глаз, привыкший к темноте, не должен слепнуть от приоткрытой двери. */
const [DIM, MOST] = [0.16, 0.42];
const lampLight = new Color();
export function dimLanding(exposure) {
  const level = Math.min(DIM, MOST / exposure);
  material.color.setScalar(level);
  lampLight.setRGB(1, 0.94, 0.82).multiplyScalar(level * Math.PI);
}
/** Свет наружной стороны двери, коробки и порога: их освещает лампа площадки, а не уличное небо. */
function landingRoom(x, z) {
  const uniforms = roomUniforms();
  uniforms.skyGain.value = 0;
  uniforms.lampAt.value[0].set(x, LAMP[1], z, 1);
  uniforms.lampColor.value[0] = lampLight;
  return { id: `landing:${x.toFixed(2)},${z.toFixed(2)}`, uniforms };
}

/** @param out куда смотрит наружная сторона стены: 1 или −1 @returns {Mesh | null} null, если снаружи тесно: там другое помещение */
export function buildLanding(wall, door, thickness, out, rooms) {
  const middle = placeOn(wall, door);
  const taken = (side) => [-1, 0, 1].some((i) => [0.3, 1, DEPTH].some((z) => rooms.some((r) => contains(r, ...pointAt(wall, middle + (i * (door.width / 2 + side)), out * (thickness / 2 + z))))));
  const side = [SIDE, 0.5, 0.12].find((v) => !taken(v));
  return side ? landing(wall, pointAt(wall, middle), door.width / 2 + side, thickness, out) : null;
}
function landing(wall, at, half, thickness, out) {
  const q = new Quads();
  const tones = [];
  const back = DEPTH;
  const top = 2.5;
  /** Плоскость делится на клетки, чтобы свет лампы плавно спадал к краям. */
  const plane = (from, u, v, normal, color, glow = 0) => {
    const [nu, nv] = [u, v].map((side) => Math.max(1, Math.ceil(Math.hypot(...side) / STEP)));
    const point = (i, j) => from.map((c, k) => c + (u[k] * i) / nu + (v[k] * j) / nv);
    const base = new Color(color);
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const corners = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
        q.add(corners, normal, corners.map(() => [0, 0]));
        for (const p of corners) {
          const to = LAMP.map((c, k) => c - p[k]);
          const far = Math.hypot(...to);
          const facing = Math.max(0, to.reduce((sum, c, k) => sum + c * normal[k], 0) / far);
          // В углах темнее: туда приходит меньше отражённого света.
          const corner = Math.min(1, 0.55 + 0.9 * Math.min(half - Math.abs(p[0]), Math.max(0.02, back - p[2]), p[1] + 0.12, top - p[1] + 0.12));
          const light = glow || (0.34 + (2.1 * facing) / Math.max(far * far, 0.35)) * corner;
          tones.push(base.r * light, base.g * light * 0.94, base.b * light * 0.82);
        }
      }
  };
  const box = (x, y, z, w, h, d, color) => {
    plane([x, y, z], [w, 0, 0], [0, h, 0], [0, 0, -1], color);
    plane([x, y, z], [0, 0, d], [0, h, 0], [-1, 0, 0], color);
    plane([x + w, y, z], [0, 0, d], [0, h, 0], [1, 0, 0], color);
    plane([x, y + h, z], [w, 0, 0], [0, 0, d], [0, 1, 0], color);
  };
  const skirt = 1.5;
  plane([-half, -0.006, -0.12], [2 * half, 0, 0], [0, 0, back + 0.12], [0, 1, 0], COLORS.floor);
  plane([-half, top, 0], [2 * half, 0, 0], [0, 0, back], [0, -1, 0], COLORS.ceiling);
  for (const [low, high, color] of [[-0.02, skirt, COLORS.panel], [skirt, top, COLORS.wall]]) {
    plane([-half, low, back], [2 * half, 0, 0], [0, high - low, 0], [0, 0, -1], color);
    plane([-half, low, 0], [0, 0, back], [0, high - low, 0], [1, 0, 0], color);
    plane([half, low, 0], [0, 0, back], [0, high - low, 0], [-1, 0, 0], color);
  }
  // Дверь соседей напротив, звонок и светильник.
  box(-0.52, 0, back - 0.05, 1.04, 2.12, 0.05, COLORS.frame);
  box(-0.45, 0.02, back - 0.075, 0.9, 2.03, 0.03, COLORS.door);
  box(0.3, 0.98, back - 0.12, 0.1, 0.025, 0.045, COLORS.metal);
  if (half > 0.8) box(0.66, 1.42, back - 0.03, 0.07, 0.12, 0.03, COLORS.ceiling);
  plane([-0.16, top - 0.05, LAMP[2] - 0.16], [0.32, 0, 0], [0, 0, 0.32], [0, -1, 0], "#fff4dc", 5);

  const geometry = q.geometry();
  geometry.setAttribute("color", new Float32BufferAttribute(tones, 3));
  const mesh = new Mesh(geometry, material);
  const { across, radians } = frame(wall);
  const [x, z] = at;
  const lampAt = [x, z].map((v, i) => v + across[i] * out * (thickness / 2 + LAMP[2]));
  mesh.position.set(x + across[0] * out * (thickness / 2), 0, z + across[1] * out * (thickness / 2));
  mesh.rotation.y = -radians + (out > 0 ? 0 : Math.PI);
  mesh.castShadow = true;
  mesh.updateMatrix();
  // При расчёте света площадка закрывает вход: иначе в прихожую светило бы небо.
  Object.assign(mesh.userData, { own: true, room: landingRoom(...lampAt), plug: () => geometry.clone().applyMatrix4(mesh.matrix) });
  return mesh;
}
