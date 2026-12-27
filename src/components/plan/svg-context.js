/**
 * Холст, который вместо точек записывает SVG: тот же рисунок плана получается векторным.
 * Поддерживает ровно те вызовы Canvas 2D, которыми рисуется план. Преобразования применяются к точкам сразу,
 * поэтому в файле остаются обычные координаты в миллиметрах листа.
 */
import { round } from "../../core/utils.js";

const n = (v) => String(round(v, 3));
const escapeXml = (value) => String(value).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, "");
/** Атрибуты разметки; пустые пропускаются. */
const attrs = (list) => Object.entries(list).filter(([, value]) => value).map(([key, value]) => ` ${key}="${escapeXml(value)}"`).join("");
const TURN = Math.PI * 2;
/** Умножение матриц [a b c d e f] в записи Canvas. */
const multiply = (m, [a, b, c, d, e, f]) => [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
const sizeOf = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));

/** Контур: команды с точками; at(matrix) переводит их в координаты листа. */
class Track {
  constructor() {
    this.parts = [];
    this.ready = [];
  }
  /** Дописывает контур, переведённый матрицей в координаты листа. joined — продолжать линию, а не начинать новую. */
  placed(local, matrix, joined) {
    const text = local.at(matrix);
    this.ready.push(joined && this.ready.length ? text.replace(/^M/, "L") : text);
  }
  moveTo(x, y) {
    this.parts.push(["M", [x, y]]);
  }
  lineTo(x, y) {
    this.parts.push([this.parts.length ? "L" : "M", [x, y]]);
  }
  quadraticCurveTo(...p) {
    this.parts.push(["Q", p]);
  }
  closePath() {
    if (this.ready.length) this.ready.push("Z");
    else if (this.parts.length) this.parts.push(["Z", []]);
  }
  rect(x, y, w, h) {
    this.moveTo(x, y);
    this.lineTo(x + w, y);
    this.lineTo(x + w, y + h);
    this.lineTo(x, y + h);
    this.closePath();
  }
  roundRect(x, y, w, h, r) {
    if (!r) return this.rect(x, y, w, h);
    this.moveTo(x + r, y);
    for (const [cx, cy, from] of [[x + w - r, y + r, -0.25], [x + w - r, y + h - r, 0], [x + r, y + h - r, 0.25], [x + r, y + r, 0.5]]) this.arc(cx, cy, r, from * TURN, (from + 0.25) * TURN);
    return this.closePath();
  }
  arc(x, y, r, from, to, back = false) {
    this.ellipse(x, y, r, r, 0, from, to, back);
  }
  ellipse(x, y, rx, ry, rotation, from, to, back = false) {
    let sweep = to - from;
    if (Math.abs(sweep) >= TURN - 1e-9) sweep = Math.sign(sweep) * TURN;
    else if (back && sweep > 0) sweep -= TURN;
    else if (!back && sweep < 0) sweep += TURN;
    const at = (t) => [x + rx * Math.cos(t) * Math.cos(rotation) - ry * Math.sin(t) * Math.sin(rotation), y + rx * Math.cos(t) * Math.sin(rotation) + ry * Math.sin(t) * Math.cos(rotation)];
    this.lineTo(...at(from));
    // Полный круг SVG одной дугой не рисует.
    const pieces = Math.abs(sweep) > Math.PI ? 2 : 1;
    for (let i = 1; i <= pieces; i++) this.parts.push(["A", at(from + (sweep * i) / pieces), { rx, ry, rotation, positive: sweep > 0 }]);
  }
  at(m) {
    if (this.ready.length) return this.ready.join("");
    const place = (x, y) => `${n(m[0] * x + m[2] * y + m[4])} ${n(m[1] * x + m[3] * y + m[5])}`;
    const [scale, mirrored] = [sizeOf(m), m[0] * m[3] - m[1] * m[2] < 0];
    const turn = (Math.atan2(m[1], m[0]) * 180) / Math.PI;
    return this.parts.map(([type, p, arc]) => {
      if (arc) return `A${n(arc.rx * scale)} ${n(arc.ry * scale)} ${n(turn + ((mirrored ? -1 : 1) * arc.rotation * 180) / Math.PI)} 0 ${arc.positive === mirrored ? 0 : 1} ${place(...p)}`;
      const points = [];
      for (let i = 0; i < p.length; i += 2) points.push(place(p[i], p[i + 1]));
      return type + points.join(" ");
    }).join("");
  }
}

const START = { fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, globalAlpha: 1, lineJoin: "miter", lineCap: "butt", font: "", textAlign: "start", textBaseline: "alphabetic" };
const ANCHOR = { center: "middle", right: "end", end: "end" };
/** Сдвиг базовой линии в долях кегля: dominant-baseline понимают не все программы. */
const BASELINE = { middle: 0.35, top: 0.8, bottom: -0.2 };
const IDENTITY = [1, 0, 0, 1, 0, 0];

export class SvgContext {
  /** @param size [ширина, высота] листа в миллиметрах @param measure (текст, шрифт) => ширина */
  constructor(size, measure) {
    Object.assign(this, { size, measure, out: [], defs: [], stack: [], matrix: IDENTITY, dash: [], clipId: "", groupOpen: false, ...START });
    this.track = new Track();
  }
  createPath() {
    return new Track();
  }
  save() {
    this.stack.push({ ...Object.fromEntries(Object.keys(START).map((k) => [k, this[k]])), matrix: this.matrix, dash: this.dash, clipId: this.clipId });
  }
  restore() {
    Object.assign(this, this.stack.pop());
  }
  setTransform(...m) {
    this.matrix = m;
  }
  translate(x, y) {
    this.matrix = multiply(this.matrix, [1, 0, 0, 1, x, y]);
  }
  scale(x, y) {
    this.matrix = multiply(this.matrix, [x, 0, 0, y, 0, 0]);
  }
  rotate(t) {
    this.matrix = multiply(this.matrix, [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]);
  }
  setLineDash(list) {
    this.dash = list;
  }

  // Точки пути запоминаются уже на листе: преобразование между ними может смениться.
  #add(name, args) {
    const local = new Track();
    local[name](...args);
    this.track.placed(local, this.matrix, name === "lineTo" || name === "arc" || name === "ellipse");
  }
  moveTo(...args) {
    this.#add("moveTo", args);
  }
  lineTo(...args) {
    this.#add("lineTo", args);
  }
  quadraticCurveTo(...args) {
    this.#add("quadraticCurveTo", args);
  }
  rect(...args) {
    this.#add("rect", args);
  }
  roundRect(...args) {
    this.#add("roundRect", args);
  }
  arc(...args) {
    this.#add("arc", args);
  }
  ellipse(...args) {
    this.#add("ellipse", args);
  }
  closePath() {
    this.track.closePath();
  }
  beginPath() {
    this.track = new Track();
  }
  clip() {
    const id = `c${this.defs.length + 1}`;
    this.defs.push(`<clipPath id="${id}"${this.clipId && ` clip-path="url(#${this.clipId})"`}><path d="${this.track.at(this.matrix)}"/></clipPath>`);
    this.clipId = id;
  }
  #shape(track, paint) {
    const d = track.at(this.matrix);
    if (!d) return;
    this.out.push(`<path d="${d}"${paint}${this.#common()}/>`);
  }
  #common() {
    return `${this.globalAlpha < 1 ? ` opacity="${n(this.globalAlpha)}"` : ""}${this.clipId && ` clip-path="url(#${this.clipId})"`}`;
  }
  #pen() {
    const scale = sizeOf(this.matrix);
    return attrs({
      stroke: this.strokeStyle, "stroke-width": n(this.lineWidth * scale), "stroke-linejoin": this.lineJoin !== "miter" && this.lineJoin, "stroke-linecap": this.lineCap !== "butt" && this.lineCap,
      "stroke-dasharray": this.dash.length > 0 && this.dash.map((v) => n(v * scale)).join(" "),
    });
  }
  fill(path) {
    this.#shape(path instanceof Track ? path : this.track, ` fill="${this.fillStyle}"`);
  }
  stroke(path) {
    this.#shape(path instanceof Track ? path : this.track, ` fill="none"${this.#pen()}`);
  }
  #box(...box) {
    const track = new Track();
    track.rect(...box);
    return track;
  }
  fillRect(...box) {
    this.fill(this.#box(...box));
  }
  strokeRect(...box) {
    this.stroke(this.#box(...box));
  }

  measureText(text) {
    return { width: this.measure(text, this.font) };
  }
  strokeText(text, x, y) {
    this.halo = { text, x, y, pen: this.#pen() };
  }
  /** Обводка и буквы — один текст: его можно править в редакторе. */
  fillText(text, x, y) {
    const { halo, matrix: m } = this;
    this.halo = null;
    const [, weight, size, family] = /^(\d+) ([\d.]+)px (.+)$/.exec(this.font);
    const em = Number(size) * sizeOf(m);
    const angle = (Math.atan2(m[1], m[0]) * 180) / Math.PI;
    const [px, py] = [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    const anchor = ANCHOR[this.textAlign];
    const own = halo?.text === text && halo.x === x && halo.y === y ? `${halo.pen} paint-order="stroke"` : "";
    const place = attrs({
      x: n(px), y: n(py), dy: n((BASELINE[this.textBaseline] ?? 0) * em), transform: Math.abs(angle) > 0.01 && `rotate(${n(angle)} ${n(px)} ${n(py)})`, "text-anchor": anchor,
      "font-size": n(em), "font-weight": weight, "font-family": family.replaceAll('"', "'"), textLength: n(this.measure(text, this.font) * sizeOf(m)), lengthAdjust: "spacingAndGlyphs", fill: this.fillStyle,
    });
    this.out.push(`<text${place}${own}${this.#common()}>${escapeXml(text)}</text>`);
  }

  /** Начинает именованный слой файла. */
  group(name) {
    if (this.groupOpen) this.out.push("</g>");
    this.out.push(`<g inkscape:groupmode="layer" inkscape:label="${escapeXml(name)}"><title>${escapeXml(name)}</title>`);
    this.groupOpen = true;
  }
  /** @returns {string} готовый файл */
  file(title) {
    const [w, h] = this.size;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><title>${
      escapeXml(title)}</title>\n<defs>${this.defs.join("")}</defs>\n${this.out.join("\n")}${this.groupOpen ? "\n</g>" : ""}\n</svg>\n`;
  }
}
