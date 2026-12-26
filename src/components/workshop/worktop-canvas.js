/** Чертёж столешницы в мастерской: контур с ручками, вырезы, размеры и привязка при перетаскивании. */
import { html, render } from "../../core/html.js";
import { millimetres, round } from "../../core/utils.js";
import { contour, cutRing, worktopBox } from "../../services/worktop.js";

const PAD = 58;
const GRID = 0.1;
const STEP = 0.01;
const SNAP_PX = 7;
const MIN_LABEL_PX = 46;
const DOUBLE_MS = 450;

/** Где контур пересекает горизонталь (axis 0) или вертикаль (axis 1) с координатой at. */
function crossings(ring, at, axis) {
  return ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const [a, b] = [p[1 - axis], q[1 - axis]];
    return a > at === b > at ? [] : [p[axis] + ((at - a) / (b - a)) * (q[axis] - p[axis])];
  });
}

export class WorktopCanvas {
  /**
   * @param svg элемент рисунка
   * @param handlers {{spec(), selected(), select(target), change(spec, final), split(side), body()}} body — контур предмета под столешницей
   */
  constructor(svg, handlers) {
    Object.assign(this, { svg, handlers, guides: [], drag: null });
    svg.addEventListener("pointerdown", (event) => this.#down(event));
    svg.addEventListener("pointermove", (event) => this.#move(event));
    for (const name of ["pointerup", "pointercancel"]) svg.addEventListener(name, () => this.#up());
    this.observer = new ResizeObserver(() => this.fit());
    this.observer.observe(svg);
  }
  close() {
    this.observer.disconnect();
  }
  /** Подбирает масштаб так, чтобы столешница и подписи поместились. */
  fit() {
    const { clientWidth: width, clientHeight: height } = this.svg;
    if (!width || !height) return;
    const box = worktopBox(this.handlers.spec());
    const body = this.handlers.body();
    const [x0, y0] = [Math.min(box.x, body ? -body.w / 2 : box.x), Math.min(box.y, body ? -body.d / 2 : box.y)];
    const [x1, y1] = [Math.max(box.x + box.w, body ? body.w / 2 : -9), Math.max(box.y + box.d, body ? body.d / 2 : -9)];
    const k = Math.min((width - 2 * PAD) / (x1 - x0), (height - 2 * PAD) / (y1 - y0), 900);
    this.view = { width, height, k, ox: width / 2 - ((x0 + x1) / 2) * k, oy: height / 2 - ((y0 + y1) / 2) * k };
    this.draw();
  }
  #at([x, y]) {
    const { k, ox, oy } = this.view;
    return [round(ox + x * k, 1), round(oy + y * k, 1)];
  }
  #point(event) {
    const box = this.svg.getBoundingClientRect();
    const { k, ox, oy } = this.view;
    return [(event.clientX - box.left - ox) / k, (event.clientY - box.top - oy) / k];
  }

  // --- рисунок ----------------------------------------------------------------

  draw() {
    if (!this.view) return;
    const { width, height, k } = this.view;
    const spec = this.handlers.spec();
    const selected = this.handlers.selected();
    const on = (kind, index) => selected?.kind === kind && selected.index === index;
    const { ring, sides } = contour(spec.points);
    const path = (list) => `${list.map((p, i) => `${i ? "L" : "M"}${this.#at(p).join(" ")}`).join("")}Z`;
    const sidePath = (index) => ring.map((p, i) => (sides[i] === index ? `M${this.#at(p).join(" ")}L${this.#at(ring[(i + 1) % ring.length]).join(" ")}` : "")).join("");
    const body = this.handlers.body();
    const grid = [];
    const [gx, gy] = this.#at([0, 0]);
    const step = GRID * k;
    for (let x = gx % step; x < width; x += step) grid.push(`M${round(x, 1)} 0V${height}`);
    for (let y = gy % step; y < height; y += step) grid.push(`M0 ${round(y, 1)}H${width}`);
    const cut = selected?.kind === "cut" ? spec.cuts[selected.index] : null;
    render(this.svg, html`<path class="wt-grid" d="${grid.join("")}"></path>
      ${body && html`<rect class="wt-body" x="${this.#at([-body.w / 2, 0])[0]}" y="${this.#at([0, -body.d / 2])[1]}" width="${round(body.w * k, 1)}" height="${round(body.d * k, 1)}"></rect>
        ${body.marks.map((x) => html`<path class="wt-body" d="M${this.#at([x, -body.d / 2]).join(" ")}V${this.#at([0, body.d / 2])[1]}"></path>`)}`}
      <path class="wt-top" d="${path(ring)}"></path>
      ${spec.points.map((p, i) => html`<path class="wt-side wt-side--${p.side} ${on("side", i) && "is-active"}" d="${sidePath(i)}"></path>`)}
      ${spec.cuts.map((c, i) => html`<path class="wt-cut ${on("cut", i) && "is-active"}" data-cut="${i}" d="${path(cutRing(c))}"></path>`)}
      ${this.guides.map(([axis, v]) => html`<path class="wt-guide" d="${axis === "x" ? `M${this.#at([v, 0])[0]} 0V${height}` : `M0 ${this.#at([0, v])[1]}H${width}`}"></path>`)}
      ${spec.points.map((p, i) => html`<path class="wt-hit" data-side="${i}" d="${sidePath(i)}"></path>`)}
      ${spec.points.map((p, i) => this.#label(spec, i, on("side", i)))}
      ${cut && this.#cutLabels(spec, cut)}
      ${spec.points.map((p, i) => {
        const [x, y] = this.#at([p.x, p.y]);
        return html`<circle class="wt-point ${on("point", i) && "is-active"}" cx="${x}" cy="${y}" r="${on("point", i) ? 8 : 6}"></circle><circle class="wt-touch" data-point="${i}" cx="${x}" cy="${y}" r="16"></circle>`;
      })}
      ${cut?.points && cut.points.map((q, i) => {
        const [x, y] = this.#at(turned(cut, q));
        return html`<circle class="wt-point wt-point--cut" cx="${x}" cy="${y}" r="5"></circle><circle class="wt-touch" data-cutpoint="${i}" cx="${x}" cy="${y}" r="14"></circle>`;
      })}`);
  }
  /** Длина стороны снаружи контура; у выбранной и длинных сторон — всегда. */
  #label({ points }, i, active) {
    const [a, b] = [points[i], points[(i + 1) % points.length]];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (!active && length * this.view.k < MIN_LABEL_PX) return "";
    const clockwise = points.reduce((s, p, j) => s + p.x * points[(j + 1) % points.length].y - points[(j + 1) % points.length].x * p.y, 0) >= 0 ? 1 : -1;
    const [nx, ny] = [(clockwise * (b.y - a.y)) / length, (-clockwise * (b.x - a.x)) / length];
    const [x, y] = this.#at([(a.x + b.x) / 2, (a.y + b.y) / 2]);
    const off = 20 + Math.max(0, (a.bulge ?? 0) * this.view.k);
    const steep = Math.abs(nx) > 0.7;
    return html`<text class="wt-label ${active && "is-active"}" x="${round(x + nx * (off + (steep ? 8 : 0)), 1)}" y="${round(y + ny * off + 4, 1)}">${millimetres(length)}</text>`;
  }
  /** Расстояния от выбранного выреза до краёв столешницы. */
  #cutLabels(spec, c) {
    const { ring: outline } = contour(spec.points);
    const ring = cutRing(c);
    const [xs, ys] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const before = (list, v) => Math.max(...list.filter((u) => u <= v));
    const after = (list, v) => Math.min(...list.filter((u) => u >= v));
    const [across, down] = [crossings(outline, c.y, 0), crossings(outline, c.x, 1)];
    const lines = [[[before(across, l), c.y], [l, c.y]], [[r, c.y], [after(across, r), c.y]], [[c.x, before(down, t)], [c.x, t]], [[c.x, b], [c.x, after(down, b)]]];
    return lines.map(([p, q], i) => {
      if (![...p, ...q].every(Number.isFinite)) return "";
      const [p1, p2] = [this.#at(p), this.#at(q)];
      const length = i < 2 ? q[0] - p[0] : q[1] - p[1];
      if (length < 0.001) return "";
      return html`<path class="wt-dimension" d="M${p1.join(" ")}L${p2.join(" ")}"></path><text class="wt-label is-active" x="${round((p1[0] + p2[0]) / 2 + (i < 2 ? 0 : 20),
        1)}" y="${round((p1[1] + p2[1]) / 2 + (i < 2 ? -6 : 4), 1)}">${millimetres(length)}</text>`;
    });
  }

  // --- жесты --------------------------------------------------------------------

  #down(event) {
    if (event.button || !this.view) return;
    const { point, side, cut, cutpoint } = event.target.dataset;
    const { handlers } = this;
    this.svg.setPointerCapture(event.pointerId);
    // Событие dblclick после захвата указателя приходит самому рисунку, поэтому второе нажатие узнаётся здесь.
    const { last } = this;
    this.last = { side, time: event.timeStamp, x: event.clientX, y: event.clientY };
    if (side !== undefined && last?.side === side && event.timeStamp - last.time < DOUBLE_MS && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 12) {
      this.last = null;
      handlers.split(Number(side));
      return;
    }
    const kind = cutpoint !== undefined ? "cutpoint" : point !== undefined ? "point" : cut !== undefined ? "cut" : side !== undefined ? "side" : "";
    if (kind !== "cutpoint") handlers.select(kind ? { kind, index: Number(point ?? cut ?? side) } : null);
    if (kind) this.drag = { kind, index: Number(cutpoint ?? point ?? cut ?? side), from: this.#point(event), spec: handlers.spec(), client: [event.clientX, event.clientY], active: false };
  }
  #move(event) {
    const { drag } = this;
    if (!drag) return;
    if (!drag.active && Math.hypot(event.clientX - drag.client[0], event.clientY - drag.client[1]) < 4) return;
    drag.active = true;
    const now = this.#point(event);
    const [dx, dy] = [now[0] - drag.from[0], now[1] - drag.from[1]];
    this.guides = [];
    const next = this[`_${drag.kind}`](drag, dx, dy, event.altKey);
    if (next) this.handlers.change(next, false);
  }
  #up() {
    const moved = this.drag?.active;
    this.drag = null;
    this.guides = [];
    if (moved) {
      this.handlers.change(this.handlers.spec(), true);
      this.fit();
    }
  }
  /** Координата по шагу 10 мм (с Alt — 1 мм) или по линии соседних точек. */
  #snap(value, others, axis, fine) {
    const near = others.reduce((best, v) => (Math.abs(v - value) < Math.abs(best - value) ? v : best), Infinity);
    if (Math.abs(near - value) * this.view.k < SNAP_PX) {
      this.guides.push([axis, near]);
      return near;
    }
    const step = fine ? 0.001 : STEP;
    return round(Math.round(value / step) * step, 4);
  }
  _point({ index, spec }, dx, dy, fine) {
    const p = spec.points[index];
    const rest = spec.points.filter((_, i) => i !== index);
    const moved = { ...p, x: this.#snap(p.x + dx, rest.map((q) => q.x), "x", fine), y: this.#snap(p.y + dy, rest.map((q) => q.y), "y", fine) };
    return { ...spec, points: spec.points.with(index, moved) };
  }
  /** Сторона двигается только поперёк себя: соседние стороны вытягиваются. */
  _side({ index, spec }, dx, dy, fine) {
    const n = spec.points.length;
    const [a, b] = [spec.points[index], spec.points[(index + 1) % n]];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [nx, ny] = [-(b.y - a.y) / length, (b.x - a.x) / length];
    const rest = spec.points.filter((q) => q !== a && q !== b);
    let move = dx * nx + dy * ny;
    if (Math.abs(nx) > 0.999) move = (this.#snap(a.x + move * nx, rest.map((q) => q.x), "x", fine) - a.x) * nx;
    else if (Math.abs(ny) > 0.999) move = (this.#snap(a.y + move * ny, rest.map((q) => q.y), "y", fine) - a.y) * ny;
    else move = Math.round(move / STEP) * STEP;
    const shift = (q) => ({ ...q, x: round(q.x + nx * move, 4), y: round(q.y + ny * move, 4) });
    return { ...spec, points: spec.points.map((q) => (q === a || q === b ? shift(q) : q)) };
  }
  _cut({ index, spec }, dx, dy, fine) {
    const c = spec.cuts[index];
    const box = worktopBox(spec);
    const rest = spec.cuts.filter((_, i) => i !== index);
    const x = this.#snap(c.x + dx, [box.x + box.w / 2, ...rest.map((q) => q.x)], "x", fine);
    const y = this.#snap(c.y + dy, [box.y + box.d / 2, ...rest.map((q) => q.y)], "y", fine);
    return { ...spec, cuts: spec.cuts.with(index, { ...c, x, y }) };
  }
  _cutpoint({ index, spec }, dx, dy) {
    const at = this.handlers.selected().index;
    const c = spec.cuts[at];
    const angle = ((c.angle ?? 0) * Math.PI) / 180;
    const [x, y] = [dx * Math.cos(angle) + dy * Math.sin(angle), dy * Math.cos(angle) - dx * Math.sin(angle)];
    const points = c.points.with(index, [round(Math.round((c.points[index][0] + x) / STEP) * STEP, 4), round(Math.round((c.points[index][1] + y) / STEP) * STEP, 4)]);
    return { ...spec, cuts: spec.cuts.with(at, { ...c, points, ...sizeOf(points) }) };
  }
}
export const sizeOf = (points) => {
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  return { w: round(Math.max(...xs) - Math.min(...xs)), d: round(Math.max(...ys) - Math.min(...ys)) };
};
function turned(c, [x, y]) {
  const a = ((c.angle ?? 0) * Math.PI) / 180;
  return [c.x + x * Math.cos(a) - y * Math.sin(a), c.y + x * Math.sin(a) + y * Math.cos(a)];
}
