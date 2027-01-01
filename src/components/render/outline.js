/** Контур выбранного. У помещения это рамка по чистому полу: высота у неё одна, поэтому потолок и мебель её не удваивают и не искажают. */
import { DoubleSide, GLSL3, Mesh, RawShaderMaterial, Scene } from "../../../vendor/three.js";
import { corners } from "../../services/geometry.js";
import { wallJunctions } from "../../services/junctions.js";
import { wallBox, wallThickness } from "../../services/walls.js";
import { floorLevel, zoneParts } from "../../services/zones.js";
import { Quads } from "./quads.js";
import { flat } from "./shell.js";

/** В красный канал пишется «внутри», в зелёный — расстояние до камеры: по нему видно, что рамку закрыла стена. */
const material = (inside) => new RawShaderMaterial({
  glslVersion: GLSL3, depthTest: false, depthWrite: false, side: DoubleSide,
  vertexShader: `precision highp float; in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; out float away;
void main() { vec4 p = modelViewMatrix * vec4(position, 1.); away = -p.z; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `precision highp float; in float away; out vec4 color; void main() { color = ${inside ? "vec4(1., away, 0., 1.)" : "vec4(0., 0., 0., 1.)"}; }`,
});

/** Следы стен на уровне пола: они вырезаются из пола комнаты. */
function footprints({ walls, data }, level) {
  const q = new Quads();
  const add = (points) => q.add(points.map(([x, z]) => [x, level, z]), [0, 1, 0], points);
  for (const wall of walls) add(corners(wallBox(wall, wall.start, wall.end, wallThickness(wall, data.settings))));
  for (const { points } of wallJunctions(walls, data.settings).flatMap((j) => j.fills)) add(points);
  return q.geometry();
}

export class Outline {
  constructor() {
    Object.assign(this, { scene: new Scene(), inside: material(true), wall: material(false), key: null, level: 0, shown: null });
  }
  /** Рисует маску выбранного: дальше контур по ней проводит pipeline. */
  mark({ stage, pipeline, camera }, selection) {
    const before = this.shown;
    if (selection?.kind === "room") {
      this.shown = this.#room(stage, selection.id) ? "room" : null;
      pipeline.markScene(this.scene, camera);
      return;
    }
    const meshes = stage.meshesOf(selection);
    this.shown = meshes.length ? "item" : null;
    if (this.shown || before) pipeline.mark(meshes, camera);
  }
  /** Чем рисовать контур: толщина в пикселях и высота камеры над рамкой пола. */
  look(camera, ratio) {
    return { outline: this.shown ? 2 * Math.max(1, ratio) : 0, rise: this.shown === "room" ? Math.max(0.01, camera.position.y - this.level) : 0, planes: [camera.near, camera.far] };
  }
  /** @returns {boolean} есть ли что обводить */
  #room(stage, id) {
    const { data } = stage;
    const key = [data, stage.walls, id];
    if (this.key?.every((v, i) => v === key[i])) return this.scene.children.length > 0;
    this.#clear();
    this.key = key;
    const room = data.rooms.find((r) => r.id === id);
    if (!room) return false;
    this.level = floorLevel(room);
    this.scene.add(new Mesh(flat(zoneParts(data.rooms, room), this.level, true, [0, 0]), this.inside));
    if (data.settings.walls && stage.walls.length) {
      const cut = new Mesh(footprints(stage, this.level), this.wall);
      cut.renderOrder = 1;
      this.scene.add(cut);
    }
    for (const mesh of this.scene.children) mesh.frustumCulled = false;
    return true;
  }
  #clear() {
    for (const mesh of this.scene.children) mesh.geometry.dispose();
    this.scene.clear();
  }
  dispose() {
    this.#clear();
    this.inside.dispose();
    this.wall.dispose();
  }
}
