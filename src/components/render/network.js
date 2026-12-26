/** Кабели, трубы и точки крепления в 3D: видны сквозь стены, свет комнаты на них не влияет. */
import { Color, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from "../../../vendor/three.js";
import { CIRCUIT_COLORS, PIPE_COLORS } from "../../data/electric-options.js";
import { mountRows } from "../../services/mounting.js";
import { pipePlan, wiringPlan } from "../../services/wiring.js";

const UP = new Vector3(0, 1, 0);
const tube = new CylinderGeometry(1, 1, 1, 8);
const ball = new SphereGeometry(1, 12, 8);
const material = new MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true, opacity: 0.9 });
/** Соседние линии идут рядом, а не одна в другой. */
const STEP = 0.022;

function buildNetwork(data) {
  const group = new Group();
  const rods = [];
  const knots = [];
  const run = ([x1, y1, z1, x2, y2, z2], shift, radius, color) => {
    rods.push([new Vector3(x1 + shift, z1, y1 + shift), new Vector3(x2 + shift, z2, y2 + shift), radius, color]);
    knots.push([x2 + shift, z2, y2 + shift, radius, color]);
  };
  if (data.settings.wiring) {
    wiringPlan(data).lines.forEach((line, i) => line.segments.forEach((s) => run(s, (i % 8) * STEP, 0.006, CIRCUIT_COLORS[i % CIRCUIT_COLORS.length])));
    pipePlan(data).rows.forEach((row, i) => row.segments.forEach((s) => run(s, -(i % 6) * STEP * 1.5, row.size / 2000, PIPE_COLORS[row.kind])));
  }
  if (data.settings.mounts) for (const { mount } of mountRows(data)) for (const [x, y, z] of mount.points) knots.push([x, z, y, 0.018, "#e0442e"]);
  const put = (geometry, list, matrixOf) => {
    if (!list.length) return;
    const mesh = new InstancedMesh(geometry, material, list.length);
    list.forEach((item, i) => {
      mesh.setMatrixAt(i, matrixOf(item));
      mesh.setColorAt(i, new Color(item.at(-1)));
    });
    Object.assign(mesh, { renderOrder: 20, frustumCulled: false });
    group.add(mesh);
  };
  put(tube, rods, ([a, b, r]) => {
    const along = b.clone().sub(a);
    const length = along.length();
    return new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(UP, along.divideScalar(length || 1)), new Vector3(r, length, r));
  });
  put(ball, knots, ([x, y, z, r]) => new Matrix4().makeScale(r, r, r).setPosition(x, y, z));
  return group;
}

/** Слой строится, только когда включён, и пересобирается, только когда поменялся чертёж. */
export class NetworkLayer {
  constructor(scene) {
    Object.assign(this, { scene, group: new Group(), key: "" });
  }
  sync(data) {
    const { wiring, mounts, wallHeight } = data.settings;
    const key = wiring || mounts ? JSON.stringify([wiring, mounts, wallHeight, data.wiring, data.points, data.rooms, data.walls, data.openings, data.objects]) : "";
    if (key === this.key) return;
    this.key = key;
    this.group.removeFromParent();
    this.group = key ? buildNetwork(data) : new Group();
    this.scene.add(this.group);
  }
}
