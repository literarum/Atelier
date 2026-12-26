/** План потолка в мастерской: стены, ниша, ярус, световые линии с ручками и споты. */
import { html, render } from "../../core/html.js";
import { fmt, round } from "../../core/utils.js";
import { overOf } from "../../services/ceiling.js";

const PAD = 34;
const SNAP_PX = 8;
const DOUBLE_MS = 420;

export class CeilingCanvas {
  /** @param handlers {{over(), box: {w, d}, outline: number[][][], selected(), drawing(), select(target), change(over, final), point(p), finish()}} */
  constructor(svg, handlers) {
    Object.assign(this, { svg, handlers, drag: null });
    svg.addEventListener("pointerdown", (event) => this.#down(event));
    svg.addEventListener("pointermove", (event) => this.#move(event));
    for (const name of ["pointerup", "pointercancel"]) svg.addEventListener(name, () => this.#up());
    this.observer = new ResizeObserver(() => this.fit());
    this.observer.observe(svg);
  }
  close() {
    this.observer.disconnect();
  }
  fit() {
    const { clientWidth: width, clientHeight: height } = this.svg;
    if (!width || !height) return;
    const { w, d } = this.handlers.box;
    const k = Math.min((width - 2 * PAD) / w, (height - 2 * PAD) / d);
    this.view = { width, height, k, ox: (width - w * k) / 2, oy: (height - d * k) / 2 };
    this.draw();
  }
  #at = ([x, y]) => [round(this.view.ox + x * this.view.k, 1), round(this.view.oy + y * this.view.k, 1)];
  #point(event) {
    const box = this.svg.getBoundingClientRect();
    return [(event.clientX - box.left - this.view.ox) / this.view.k, (event.clientY - box.top - this.view.oy) / this.view.k];
  }
  draw() {
    if (!this.view) return;
    const over = overOf({ over: this.handlers.over() });
    const { w, d } = this.handlers.box;
    const { k } = this.view;
    const selected = this.handlers.selected();
    const drawing = this.handlers.drawing();
    const on = (kind, index) => selected?.kind === kind && selected.index === index && "is-active";
    const path = (points, closed) => `${points.map((p, i) => `${i ? "L" : "M"}${this.#at(p).join(" ")}`).join("")}${closed ? "Z" : ""}`;
    const box = (x, y, a, b, name) => html`<rect class="${name}" x="${this.#at([x, y])[0]}" y="${this.#at([x, y])[1]}" width="${round(a * k, 1)}" height="${round(b * k, 1)}"></rect>`;
    const niche = { top: [0, 0, w, over.niche?.w], bottom: [0, d - over.niche?.w, w, over.niche?.w], left: [0, 0, over.niche?.w, d], right: [w - over.niche?.w, 0, over.niche?.w, d] };
    const f = over.frame?.w;
    const [ex, ey] = this.#at([w, d]);
    const [sx, sy] = this.#at([0, 0]);
    render(this.svg, html`${this.handlers.outline.map((ring) => html`<path class="cl-room" d="${path(ring, true)}"></path>`)}
      ${f && html`<path class="cl-frame" fill-rule="evenodd" d="${path([[0, 0], [w, 0], [w, d], [0, d]], true)}${path([[f, f], [w - f, f], [w - f, d - f], [f, d - f]], true)}"></path>`}
      ${(over.niche?.sides ?? []).map((side) => box(...niche[side], "cl-niche"))}
      ${over.edge === "float" && over.base !== "slab" && html`<path class="cl-float" d="${path([[0, 0], [w, 0], [w, d], [0, d]], true)}"></path>`}
      ${over.lines.map((l, i) => html`<path class="cl-glow ${l.off && "is-off"}" stroke-width="${round(Math.max(12, l.w * k * 5), 1)}" d="${path(l.points, l.closed)}"></path>
        <path class="cl-line cl-line--${l.kind} ${on("line", i)}" stroke-width="${round(Math.max(2.5, l.w * k), 1)}" d="${path(l.points, l.closed)}"></path>
        <path class="wt-hit" data-line="${i}" d="${path(l.points, l.closed)}"></path>`)}
      ${over.spots.map((s, i) => {
        const [x, y] = this.#at([s.x, s.y]);
        return html`<circle class="cl-spot ${on("spot", i)}" cx="${x}" cy="${y}" r="${round(Math.max(4, s.r * k), 1)}"></circle><circle class="wt-touch" data-spot="${i}" cx="${x}" cy="${y}" r="14"></circle>`;
      })}
      ${selected?.kind === "line" && over.lines[selected.index]?.points.map((p, i) => {
        const [x, y] = this.#at(p);
        return html`<circle class="wt-point ${selected.point === i && "is-active"}" cx="${x}" cy="${y}" r="6"></circle><circle class="wt-touch" data-point="${i}" cx="${x}" cy="${y}" r="16"></circle>`;
      })}
      ${drawing && html`<path class="cl-draft" d="${path(drawing)}"></path>${drawing.map((p) => html`<circle class="wt-point is-active" cx="${this.#at(p)[0]}" cy="${this.#at(p)[1]}" r="6"></circle>`)}`}
      <text class="wt-label" x="${(sx + ex) / 2}" y="${sy - 12}">${fmt(w)} м</text><text class="wt-label" x="${(sx + ex) / 2}" y="${ey + 22}">${fmt(d)} м по другой стороне</text>`);
  }
  /** Привязка к осям комнаты, соседним точкам и шагу 1 см. */
  #snap([x, y], others) {
    const { w, d } = this.handlers.box;
    const pull = (v, list) => {
      const best = list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a), Infinity);
      return Math.abs(best - v) * this.view.k < SNAP_PX ? best : Math.round(v * 100) / 100;
    };
    return [round(pull(x, [0, w / 2, w, ...others.map((p) => p[0])]), 3), round(pull(y, [0, d / 2, d, ...others.map((p) => p[1])]), 3)];
  }
  #down(event) {
    if (event.button || !this.view) return;
    const { handlers } = this;
    const at = this.#point(event);
    const drawing = handlers.drawing();
    if (drawing) {
      const double = this.last && event.timeStamp - this.last < DOUBLE_MS;
      this.last = event.timeStamp;
      if (double) handlers.finish();
      else handlers.point(this.#snap(at, drawing));
      return;
    }
    const { point, line, spot } = event.target.dataset;
    this.svg.setPointerCapture(event.pointerId);
    const over = overOf({ over: handlers.over() });
    if (point !== undefined) handlers.select({ ...handlers.selected(), point: Number(point) });
    else handlers.select(line !== undefined ? { kind: "line", index: Number(line) } : spot !== undefined ? { kind: "spot", index: Number(spot) } : null);
    const target = handlers.selected();
    if (target) this.drag = { target, from: at, over, client: [event.clientX, event.clientY] };
  }
  #move(event) {
    const { drag } = this;
    if (!drag) return;
    if (!drag.active && Math.hypot(event.clientX - drag.client[0], event.clientY - drag.client[1]) < 4) return;
    drag.active = true;
    const now = this.#point(event);
    const [dx, dy] = [now[0] - drag.from[0], now[1] - drag.from[1]];
    const { over, target } = drag;
    if (target.kind === "spot") {
      const s = over.spots[target.index];
      const [x, y] = this.#snap([s.x + dx, s.y + dy], over.spots.filter((q) => q !== s).map((q) => [q.x, q.y]));
      this.handlers.change({ ...over, spots: over.spots.with(target.index, { ...s, x, y }) }, false);
      return;
    }
    const l = over.lines[target.index];
    let points;
    if (target.point !== undefined) points = l.points.with(target.point, this.#snap([l.points[target.point][0] + dx, l.points[target.point][1] + dy], l.points.filter((_, i) => i !== target.point)));
    else {
      const [x, y] = this.#snap([l.points[0][0] + dx, l.points[0][1] + dy], []);
      points = l.points.map((p) => [round(p[0] + x - l.points[0][0], 3), round(p[1] + y - l.points[0][1], 3)]);
    }
    this.handlers.change({ ...over, lines: over.lines.with(target.index, { ...l, points }) }, false);
  }
  #up() {
    const moved = this.drag?.active;
    this.drag = null;
    if (moved) this.handlers.change(this.handlers.over(), true);
  }
}
