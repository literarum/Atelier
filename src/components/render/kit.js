/** Верстак модели: складывает детали по материалам, запоминает створки, источники света и точки обзора. */
import { Matrix4, Euler, Quaternion, Vector3 } from "../../../vendor/three.js";
import * as G from "./geometry.js";
import * as Soft from "./soft.js";
import { SEE_THROUGH } from "./material-library.js";
import { gapAlong } from "./press.js";

const DEGREE = Math.PI / 180;
/** Какие отрезки горят у цифры: верх, справа сверху и снизу, низ, слева снизу и сверху, середина. */
const SEGMENTS = { 1: [1, 2], 2: [0, 1, 6, 4, 3], 4: [5, 6, 1, 2], 5: [0, 5, 6, 2, 3] };

/** Самая низкая точка деталей вдоль оси. */
function lowest(list, axis) {
  let low = Infinity;
  for (const { geometry, matrix: { elements: m } } of list) {
    const { array } = geometry.attributes.position;
    for (let i = 0; i < array.length; i += 3) low = Math.min(low, m[axis] * array[i] + m[4 + axis] * array[i + 1] + m[8 + axis] * array[i + 2] + m[12 + axis]);
  }
  return low;
}

export class Kit {
  constructor() {
    this.stack = [new Matrix4()];
    this.root = { parts: new Map() };
    this.group = this.root;
    this.moving = [];
    this.lights = [];
    this.count = 0;
    this.flipped = false;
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
  /** Внутренности: видны, только пока у предмета что-нибудь открыто. Внутри ящика или дверцы едут вместе с ними. */
  inside(build) {
    const { motion, matrix } = this.group;
    if (!motion) return this.moves({ kind: "stay", inside: true }, [0, 0, 0], build);
    this.stack.push(matrix.clone().multiply(this.matrix));
    this.moves({ ...motion, inside: true }, [0, 0, 0], build);
    this.stack.pop();
    return this;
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
    if (slot === "screen" && !options.plain) return this.#display([x, y, z], [w, h, d], options);
    return this.add(slot, G.roundedBox(w, h, d, r, options), [x, y + h / 2, z], options.turn);
  }
  /** Дисплей прибора: тёмное стекло и светящиеся цифры из семи отрезков на самой тонкой стороне. */
  #display([x, y, z], [w, h, d], options) {
    const thin = Math.min(w, h, d);
    const flat = thin === d ? 0 : thin === h ? 1 : 2;
    const [wide, tall] = [[w, h], [w, d], [d, h]][flat];
    const text = wide / tall > 1.9 ? "12:45" : wide / tall > 0.8 ? "21" : "5";
    const digit = Math.min(tall * 0.6, (wide * 0.8) / (text.length * 0.66));
    if (digit < 0.0045) return this.add("screen", G.roundedBox(w, h, d, 0, {}), [x, y + h / 2, z], options.turn);
    this.box("tv", [x, y, z], [w, h, d], Math.min(thin * 0.4, 0.002), options);
    // Отражённый предмет строится зеркально, поэтому надпись отражается заранее и читается как обычно.
    const hand = this.flipped ? -1 : 1;
    const [t, step] = [digit * 0.13, digit * 0.66];
    const print = (side) => [...text].forEach((c, i) => {
      const own = (i - (text.length - 1) / 2) * step;
      const mark = (a, b, sw, sh) => {
        const [u, v] = [hand * (own + a), b];
        const at = [[u, v, d / 2], [u, h / 2, -v], [side * (w / 2), v, -side * u]][flat];
        const size = [[sw, sh, 0.0004], [sw, 0.0004, sh], [0.0004, sh, sw]][flat];
        this.at([x, y + h / 2, z], () => this.add("screen", G.roundedBox(...size, 0, {}), at), { rx: options.turn?.[0], ry: options.turn?.[1], rz: options.turn?.[2] });
      };
      if (c === ":") return [-1, 1].forEach((s) => mark(0, s * digit * 0.2, t, t));
      const [a, b] = [digit * 0.2, digit * 0.25];
      const segments = [[0, 2 * b, 1], [a, b, 0], [a, -b, 0], [0, -2 * b, 1], [-a, -b, 0], [-a, b, 0], [0, 0, 1]];
      return segments.forEach(([p, q, lying], k) => SEGMENTS[c].includes(k) && mark(p, q, lying ? digit * 0.36 : t, lying ? t : digit * 0.42));
    });
    print(1);
    if (flat === 2) print(-1);
    return this;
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
    if (slot === "screen" && r > 0.014) {
      // Круглый дисплей: стекло и цифры посередине.
      const lying = options.turn?.[0] === 90;
      this.cyl("tv", [x, y, z], r, h, options);
      return lying ? this.box("screen", [x, y - r * 0.4, z + h + 0.0002], [r * 1.3, r * 0.8, 0.0006]) : this.box("screen", [x, y + h, z], [r * 1.3, 0.0006, r * 0.8]);
    }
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
  /** Стоячая пластина: контур задан в осях x и y, толщина уходит вперёд по z. */
  plate(slot, at, outline, t, options = {}) {
    return this.slab(slot, at, outline.map(([x, y]) => [x, -y]), t, { ...options, turn: [90, 0, 0] });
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

  /** Все уже построенные детали: геометрия и её место в закрытом предмете. */
  #built() {
    const placed = (parts, outer) => [...parts.values()].flat().map(({ geometry, matrix }) => ({ geometry, matrix: outer ? outer.clone().multiply(matrix) : matrix }));
    return [...placed(this.root.parts), ...this.moving.filter(({ motion }) => !motion.inside).flatMap((g) => placed(g.parts, g.matrix))];
  }
  /** Сдвигает всё построенное вдоль оси: 1 — вверх, 2 — от стены. */
  #shift(axis, by) {
    for (const { matrix } of [...this.root.parts.values()].flat().concat(this.moving)) matrix.elements[12 + axis] += by;
    for (const light of this.lights) light.position[axis] += by;
    return this;
  }
  /** Ставит построенное на опору: нижняя точка оказывается на нуле. Провал глубже limit — это уже намеренный спуск, как провод до пола; зазор больше hover — предмет висит нарочно. */
  settle(limit, hover = 0) {
    const sunk = lowest([...this.root.parts.values()].flat(), 1);
    if (sunk <= -0.003 && sunk >= -limit) return this.#shift(1, -sunk);
    const gap = hover ? lowest(this.#built(), 1) : 0;
    return gap > 0.002 && gap <= hover ? this.#shift(1, -gap) : this;
  }
  /** Прижимает построенное спинкой к стене в плоскости z. */
  lean(z) {
    const gap = lowest(this.#built(), 2) - z;
    return gap > 0.002 ? this.#shift(2, -gap) : this;
  }
  /**
   * Прижимает дополнение к предмету: детали из build едут вдоль dir, пока не коснутся уже построенного. Пол — тоже опора.
   * @param dir одна из осей, например [0, 0, -1]
   * @param reach насколько далеко до касания с обеих сторон, м
   * @returns {boolean} нашлось ли, к чему прижать
   */
  press(dir, build, reach = 0.2) {
    const body = this.#built();
    const counts = new Map([...this.root.parts].map(([slot, list]) => [slot, list.length]));
    build();
    const fresh = [...this.root.parts].flatMap(([slot, list]) => list.slice(counts.get(slot) ?? 0));
    const axis = dir.findIndex(Boolean);
    const way = gapAlong(fresh, body, axis, dir[axis], reach);
    if (way === null) return false;
    for (const { matrix } of fresh) matrix.elements[12 + axis] += way * dir[axis];
    return true;
  }

  finish() {
    const pack = ({ parts }) => new Map([...parts].map(([slot, list]) => [slot, G.merge(list, !SEE_THROUGH.has(slot))]));
    return { still: pack(this.root), moving: this.moving.map((g) => ({ motion: g.motion, matrix: g.matrix, parts: pack(g) })), lights: this.lights };
  }
}
