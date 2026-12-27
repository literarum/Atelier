/** Верстак модели: складывает детали по материалам, запоминает створки, источники света и точки обзора. */
import { Matrix4, Euler, Quaternion, Vector3 } from "../../../vendor/three.js";
import * as G from "./geometry.js";
import * as Soft from "./soft.js";
import { SEE_THROUGH } from "./material-library.js";

const DEGREE = Math.PI / 180;

export class Kit {
  constructor() {
    this.stack = [new Matrix4()];
    this.root = { parts: new Map() };
    this.group = this.root;
    this.moving = [];
    this.lights = [];
    this.count = 0;
  }
  get matrix() {
    return this.stack.at(-1);
  }
  /** Выполняет build в сдвинутой и повёрнутой системе координат. Углы в градусах. */
  at([x = 0, y = 0, z = 0], build, { rx = 0, ry = 0, rz = 0, s = 1, order = "XYZ" } = {}) {
    const scale = Array.isArray(s) ? s : [s, s, s];
    const local = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx * DEGREE, ry * DEGREE, rz * DEGREE, order)), new Vector3(...scale));
    this.stack.push(this.matrix.clone().multiply(local));
    build();
    this.stack.pop();
    return this;
  }
  /** Повторяет build для каждой точки. */
  each(points, build) {
    points.forEach((p, i) => this.at(p, () => build(i, p)));
    return this;
  }
  mirrored(build) {
    build(1);
    this.at([0, 0, 0], () => build(-1), { s: [-1, 1, 1] });
    return this;
  }
  /** Створка, ящик или крышка, которые можно открыть. kind: "turn" вокруг axis на angle градусов либо "slide" на shift. */
  moves(motion, [x, y, z], build) {
    const outer = this.group;
    const parent = this.stack;
    const group = { parts: new Map(), motion, matrix: this.matrix.clone().multiply(new Matrix4().makeTranslation(x, y, z)) };
    this.moving.push(group);
    this.group = group;
    this.stack = [new Matrix4()];
    build();
    this.group = outer;
    this.stack = parent;
    return this;
  }
  /** Внутренности: видны, только пока у предмета что-нибудь открыто. */
  inside(build) {
    return this.moves({ kind: "stay", inside: true }, [0, 0, 0], build);
  }
  /** Внутри build части получают другие материалы: у мойки в столешнице корпус стальной, а не цвета шкафов. */
  as(names, build) {
    const outer = this.names;
    this.names = { ...outer, ...names };
    build();
    this.names = outer;
    return this;
  }
  add(name, geometry, position = [0, 0, 0], turn = null) {
    const slot = this.names?.[name] ?? name;
    const local = new Matrix4();
    if (turn) local.makeRotationFromEuler(new Euler(...turn.map((v) => v * DEGREE)));
    local.setPosition(...position);
    const list = this.group.parts.get(slot) ?? [];
    this.group.parts.set(slot, list);
    // Каждая деталь берёт свой кусок рисунка: две соседние двери не выглядят копиями.
    const k = ++this.count;
    list.push({ geometry, matrix: this.matrix.clone().multiply(local), shift: [(k * 0.6180339) % 1, (k * 0.3819661 * 1.7) % 1] });
    return this;
  }
  /** Брусок: x, z — середина, y — низ. */
  box(slot, [x, y, z], [w, h, d], r = 0.003, options = {}) {
    if (w <= 0 || h <= 0 || d <= 0) return this;
    return this.add(slot, G.roundedBox(w, h, d, r, options), [x, y + h / 2, z], options.turn);
  }
  cushion(slot, [x, y, z], [w, h, d], options = {}) {
    if (options.piping) {
      for (const side of [-1, 1]) this.add(slot, G.tube(Soft.cushionEdge(w, h, d, side, options), 0.0028, { closed: true, sides: 8 }), [x, y + h / 2, z], options.turn);
    }
    return this.add(slot, Soft.cushion(w, h, d, options), [x, y + h / 2, z], options.turn);
  }
  /** Перьевая подушка: стоит на нижнем шве, y — её низ, z — середина толщины. */
  pillow(slot, [x, y, z], [w, h, t], options = {}) {
    return this.add(slot, Soft.pillow(w, h, t, options), [x, y + h / 2, z]);
  }
  cyl(slot, [x, y, z], r, h, options = {}) {
    return this.add(slot, G.cylinder(r, h, options), [x, y, z], options.turn);
  }
  lathe(slot, at, profile, options = {}) {
    return this.add(slot, G.lathe(profile, options), at, options.turn);
  }
  ball(slot, at, r, options = {}) {
    const [x, y = x, z = x] = Array.isArray(r) ? r : [r];
    return this.add(slot, G.sphere(x, y, z, options), at, options.turn);
  }
  tube(slot, points, r, options = {}) {
    return this.add(slot, G.tube(points, r, options));
  }
  pipe(slot, points, r, bend = 0.04, options = {}) {
    return this.add(slot, G.tube(G.bentPath(points, bend), r, options));
  }
  curve(slot, points, r, { steps = 10, ...options } = {}) {
    return this.add(slot, G.tube(G.curve(points, steps, options.closed), r, options));
  }
  slab(slot, at, outline, h, options = {}) {
    return this.add(slot, G.slab(outline, h, options), at, options.turn);
  }
  /** Одна грань w × d, обращённая вниз. */
  panel(slot, at, w, d) {
    return this.add(slot, G.panel(w, d), at);
  }
  sheet(slot, at, f, rows, cols, scale) {
    return this.add(slot, G.sheet(f, rows, cols, scale), at);
  }
  /** Четыре опоры по углам прямоугольника w × d. */
  legs(w, d, build, inset = 0.05) {
    const [x, z] = [w / 2 - inset, d / 2 - inset];
    return this.each([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], (i, p) => build(Math.sign(p[0]), Math.sign(p[2]), i));
  }
  /** Источник света модели. power — световой поток, лм; kelvin — цветовая температура. */
  light(position, { power = 800, kelvin = 2700, down = false, spread = 60 } = {}) {
    this.lights.push({ position: new Vector3(...position).applyMatrix4(this.matrix).toArray(), power, kelvin, down, spread });
    return this;
  }

  finish() {
    const pack = ({ parts }) => new Map([...parts].map(([slot, list]) => [slot, G.merge(list, !SEE_THROUGH.has(slot))]));
    return { still: pack(this.root), moving: this.moving.map((g) => ({ motion: g.motion, matrix: g.matrix, parts: pack(g) })), lights: this.lights };
  }
}
