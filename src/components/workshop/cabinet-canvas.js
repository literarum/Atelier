/** Вид шкафа спереди в мастерской: секции выбираются нажатием, перегородки и полки двигаются мышью. */
import { html, render } from "../../core/html.js";
import { millimetres, round } from "../../core/utils.js";
import { CABINET_LIMITS } from "../../data/cabinet-options.js";
import { cabinetParts } from "../../services/cabinet.js";

const PAD = 46;
const STEP = 0.01;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export class CabinetCanvas {
  /** @param handlers {{state(), selected(), select(column, cell), resize(kind, column, index, sizes, final)}} */
  constructor(svg, handlers) {
    Object.assign(this, { svg, handlers, drag: null });
    svg.addEventListener("pointerdown", (event) => this.#down(event));
    svg.addEventListener("pointermove", (event) => this.#move(event));
    for (const name of ["pointerup", "pointercancel"]) svg.addEventListener(name, () => this.#up());
    svg.addEventListener("keydown", (event) => this.#key(event));
    this.observer = new ResizeObserver(() => this.draw());
    this.observer.observe(svg);
  }
  close() {
    this.observer.disconnect();
  }

  draw() {
    const { clientWidth: width, clientHeight: height } = this.svg;
    if (!width || !height) return;
    const { build, w, d, h } = this.handlers.state();
    const { cells } = cabinetParts(build, { w, d, h });
    const k = Math.min((width - 2 * PAD) / w, (height - 2 * PAD) / h);
    const X = (x) => round(width / 2 + x * k, 1);
    const Y = (y) => round(height / 2 + (h / 2 - y) * k, 1);
    this.view = { k, cells };
    const [sc, sq] = this.handlers.selected();
    const over = build.top ? build.over : 0;
    const low = build.base === "none" ? 0 : build.baseH;
    const box = (x, y, bw, bh, name, data = "") => html`<rect class="${name}" x="${X(x)}" y="${Y(y)}" width="${round(bw * k, 1)}" height="${round(bh * k, 1)}" ${data}></rect>`;
    const columns = build.columns.map((_, i) => cells.find((c) => c.column === i));
    render(this.svg, html`
      ${build.base === "plinth" ? box(-w / 2 + over, low, w - 2 * over, low, "cab-base") : low > 0 && [-1, 1].map((s) => html`<path class="cab-leg" d="M${X(s * (w / 2 - over - 0.05))} ${Y(low)}V${Y(0)}"></path>`)}
      ${box(-w / 2 + over, h - build.top, w - 2 * over, h - build.top - low, "cab-body")}
      ${build.top > 0 && box(-w / 2, h, w, build.top, "cab-top")}
      ${cells.map((c) => box(c.x - c.w / 2, c.y + c.h / 2, c.w, c.h, "cab-cell"))}
      ${cells.map((c) => this.#content(c, build, X, Y, k))}
      ${build.sliding > 1 && Array.from({ length: build.sliding }, (_, i) => {
        const door = (w - 2 * over) / build.sliding;
        return box(-w / 2 + over + door * i, h - build.top, door, h - build.top - low, "cab-front");
      })}
      ${cells.map((c) => html`<rect class="cab-hit ${c.column === sc && c.index === sq && "is-active"}" data-cell="${c.column}-${c.index}" x="${X(c.x - c.w / 2)}" y="${Y(c.y + c.h / 2)}" width="${round(c.w * k,
        1)}" height="${round(c.h * k, 1)}"></rect>`)}
      ${columns.map((c, i) => i > 0 && html`<rect class="cab-divider cab-divider--x" data-divider="x-${i}" x="${round(X(c.x - c.w / 2 - build.t / 2) - 7,
        1)}" y="${Y(h - build.top)}" width="14" height="${round((h - build.top - low) * k, 1)}"></rect>`)}
      ${cells.map((c) => c.index > 0 && html`<rect class="cab-divider cab-divider--y" data-divider="y-${c.index}-${c.column}" x="${X(c.x - c.w / 2)}" y="${round(Y(c.y + c.h / 2 + build.t / 2) - 7,
        1)}" width="${round(c.w * k, 1)}" height="14"></rect>`)}
      ${columns.map((c) => c.w * k > 26 && html`<text class="wt-label ${c.column === sc && "is-active"}" x="${X(c.x)}" y="${round(Y(0) + 18, 1)}">${millimetres(c.w)}</text>`)}
      ${cells.filter((c) => c.column === sc).map((c) => c.h * k > 14 &&
        html`<text class="wt-label ${c.index === sq && "is-active"}" x="${round(X(w / 2) + 24, 1)}" y="${round(Y(c.y) + 4, 1)}">${millimetres(c.h)}</text>`)}
      <text class="wt-label" x="${X(0)}" y="${round(Y(0) + 36, 1)}">${millimetres(w)}</text>
      <text class="wt-label" x="${round(X(-w / 2) - 24, 1)}" y="${round(Y(h / 2) + 4, 1)}">${millimetres(h)}</text>`);
  }
  /** Наполнение секции и условный знак фасада: вершина пунктирного угла смотрит на петли. */
  #content(c, build, X, Y, k) {
    const q = build.columns[c.column].cells[c.index];
    const [l, r, t, b] = [X(c.x - c.w / 2), X(c.x + c.w / 2), Y(c.y + c.h / 2), Y(c.y - c.h / 2)];
    const [cx, cy] = [(l + r) / 2, (t + b) / 2];
    const n = Math.max(1, q.n);
    const rows = (count) => Array.from({ length: count }, (_, i) => round(t + ((b - t) * (i + 1)) / (count + 1), 1));
    const inner = {
      shelves: () => (q.n ? html`<path class="cab-line" d="${rows(q.n).map((y) => `M${l} ${y}H${r}`).join("")}"></path>` : ""),
      drawers: () => Array.from({ length: n }, (_, i) => {
        const y = t + ((b - t) * i) / n;
        const mid = round(y + (b - t) / n / 2, 1);
        return html`<rect class="cab-front" x="${l + 1}" y="${round(y + 1, 1)}" width="${round(Math.max(0, r - l - 2), 1)}" height="${round(Math.max(0, (b - t) / n - 2), 1)}"></rect>
          <path class="cab-line" d="M${round(cx - (r - l) * 0.12, 1)} ${mid}H${round(cx + (r - l) * 0.12, 1)}"></path>`;
      }),
      rod: () => html`<path class="cab-line" d="M${l} ${round(t + 0.06 * k, 1)}H${r}M${round(cx - 0.12 * k, 1)} ${round(t + 0.2 * k, 1)}L${cx} ${round(t + 0.1 * k, 1)}L${round(cx + 0.12 * k, 1)} ${round(t + 0.2 * k,
        1)}Z"></path>`,
      basket: () => html`<path class="cab-line cab-line--dash" d="${rows(n).map((y) => `M${l} ${y}H${r}`).join("")}"></path>`,
      shoes: () => html`<path class="cab-line" d="${rows(n).map((y) => `M${l} ${y}L${r} ${y}M${l} ${round(y + 4, 1)}L${r} ${round(y + 4, 1)}`).join("")}"></path>`,
      wine: () => html`<path class="cab-line" d="M${l} ${t}L${r} ${b}M${r} ${t}L${l} ${b}"></path>`,
      oven: () => html`<rect class="cab-device" x="${l + 4}" y="${round(t + (b - t) * 0.28, 1)}" width="${round(Math.max(0, r - l - 8), 1)}" height="${round(Math.max(0, (b - t) * 0.64), 1)}" rx="3"></rect>`,
      microwave: () => html`<rect class="cab-device" x="${l + 4}" y="${t + 4}" width="${round(Math.max(0, (r - l) * 0.7 - 4), 1)}" height="${round(Math.max(0, b - t - 8), 1)}" rx="3"></rect>`,
      empty: () => "",
    }[q.fill]();
    const swing = {
      left: `M${r} ${t}L${l} ${cy}L${r} ${b}`, right: `M${l} ${t}L${r} ${cy}L${l} ${b}`, pair: `M${cx} ${t}L${l} ${cy}L${cx} ${b}M${cx} ${t}L${r} ${cy}L${cx} ${b}M${cx} ${t}V${b}`,
      up: `M${l} ${b}L${cx} ${t}L${r} ${b}`, down: `M${l} ${t}L${cx} ${b}L${r} ${t}`,
    }[q.front];
    const door = swing && build.sliding < 2 && q.fill !== "drawers";
    return html`${inner}${door && html`<rect class="${q.glass ? "cab-glass" : "cab-front"}" x="${l + 1}" y="${t + 1}" width="${round(Math.max(0, r - l - 2), 1)}" height="${round(Math.max(0, b - t - 2), 1)}"></rect>
      <path class="cab-line cab-line--dash" d="${swing}"></path>`}`;
  }

  #down(event) {
    if (event.button) return;
    const { cell, divider } = event.target.dataset;
    if (cell) this.handlers.select(...cell.split("-").map(Number));
    if (!divider) return;
    this.svg.setPointerCapture(event.pointerId);
    const [axis, index, column] = divider.split("-");
    const { cells } = this.view;
    const sizes = axis === "x" ? this.handlers.state().build.columns.map((_, i) => cells.find((c) => c.column === i).w) : cells.filter((c) => c.column === Number(column)).map((c) => c.h);
    this.drag = { axis, index: Number(index), column: Number(column), sizes, from: axis === "x" ? event.clientX : event.clientY };
  }
  #move(event) {
    if (!this.drag) return;
    const { axis, index, column, sizes, from } = this.drag;
    const { minCell } = CABINET_LIMITS;
    const move = Math.round(((axis === "x" ? event.clientX : event.clientY) - from) / this.view.k / STEP) * STEP;
    const [a, b] = [sizes[index - 1], sizes[index]];
    const first = round(Math.min(a + b - minCell, Math.max(minCell, a + move)), 4);
    this.drag.moved = true;
    this.handlers.resize(axis, column, sizes.with(index - 1, first).with(index, round(a + b - first, 4)), index, false);
  }
  #up() {
    const { drag } = this;
    this.drag = null;
    if (drag?.moved) this.handlers.resize(drag.axis, drag.column, null, drag.index, true);
  }
  #key(event) {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const { build } = this.handlers.state();
    const [c, q] = this.handlers.selected();
    const column = Math.max(0, Math.min(build.columns.length - 1, c + step[0]));
    this.handlers.select(column, Math.max(0, Math.min(build.columns[column].cells.length - 1, q + step[1])));
  }
}
