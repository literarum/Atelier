/** Фасад оконного блока в мастерской: секции выбираются нажатием, стойки и подоконник двигаются мышью. */
import { html, render } from "../../core/html.js";
import { clamp, millimetres, round } from "../../core/utils.js";
import { SECTION_LIMITS, sectionsOf } from "../../services/sections.js";

const PAD = 44;
const STEP = 0.01;
const BAR = 0.055;
const ARROWS = { ArrowLeft: -1, ArrowRight: 1 };

export class GlazingCanvas {
  /** @param handlers {{state(), selected(), mirrored(), outside(), toward(), select(index), change(sections, final)}} mirrored — показан ли вид, где начало стены справа */
  constructor(svg, handlers) {
    Object.assign(this, { svg, handlers, drag: null });
    svg.addEventListener("pointerdown", (event) => this.#down(event));
    svg.addEventListener("pointermove", (event) => this.#move(event));
    svg.addEventListener("pointerup", () => this.#up());
    svg.addEventListener("pointercancel", () => this.#up());
    svg.addEventListener("keydown", (event) => {
      if (!(event.key in ARROWS)) return;
      event.preventDefault();
      const step = ARROWS[event.key] * (handlers.mirrored() ? -1 : 1);
      handlers.select(clamp(handlers.selected() + step, 0, handlers.state().sections.length - 1));
    });
    this.observer = new ResizeObserver(() => this.draw());
    this.observer.observe(svg);
  }
  close() {
    this.observer.disconnect();
  }

  draw() {
    const { clientWidth, clientHeight } = this.svg;
    if (!clientWidth || !clientHeight) return;
    const o = this.handlers.state();
    const { width: w, height: h } = o;
    const flip = this.handlers.mirrored();
    const chosen = this.handlers.selected();
    const k = Math.min((clientWidth - 2 * PAD) / w, (clientHeight - 2 * PAD) / h);
    const X = (x) => round(clientWidth / 2 + (flip ? -x : x) * k, 1);
    const Y = (y) => round(clientHeight / 2 + (h / 2 - y) * k - 6, 1);
    this.view = { k, flip };
    const sections = sectionsOf(o);
    const active = sections[chosen];
    const box = (a, b, low, high, name) => html`<rect class="${name}" x="${Math.min(X(a), X(b))}" y="${Y(high)}" width="${round(Math.abs(b - a) * k, 1)}" height="${round(Math.max(0, high - low) * k, 1)}"></rect>`;
    const one = (s) => {
      const [a, b, low, high] = [s.from + BAR / 2, s.to - BAR / 2, s.foot + BAR, h - BAR];
      const split = s.top > 0.12 ? high - s.top : high;
      const panel = s.low > BAR + 0.06 ? s.foot + Math.max(BAR, s.low) : low;
      return html`${s.foot > 0.02 && box(s.from, s.to, 0, s.foot, "gz-wall")}${box(s.from, s.to, s.foot, h, "gz-frame")}${box(a, b, panel, split - (split < high ? BAR : 0), "gz-glass")}
        ${split < high && box(a, b, split, high, "gz-glass")}${panel > low && box(a, b, low, panel - BAR, s.fill === "glass" ? "gz-glass" : "gz-panel")}
        ${split < high && s.vent && this.#mark("tilt", X(a), X(b), Y(split), Y(high), flip)}${this.#mark(s.open, X(a), X(b), Y(low), Y(split - (split < high ? BAR : 0)), flip)}`;
    };
    render(this.svg, html`
      <path class="gz-floor" d="M0 ${Y(0)}H${clientWidth}"></path>
      ${sections.map(one)}
      ${sections.map((s) => html`<rect class="gz-hit ${s.index === chosen && "is-active"}" data-section="${s.index}" x="${Math.min(X(s.from), X(s.to))}" y="${Y(h)}" width="${round(s.w * k, 1)}" height="${round(h * k,
        1)}"></rect>`)}
      ${sections.slice(1).map((s) => html`<rect class="cab-divider cab-divider--x" data-post="${s.index}" x="${X(s.from) - 9}" y="${Y(h)}" width="18" height="${round(h * k, 1)}"></rect>`)}
      ${sections.map((s) => !s.door && html`<rect class="cab-divider cab-divider--y" data-foot="${s.index}" x="${Math.min(X(s.from), X(s.to)) + 9}" y="${Y(s.foot) - 9}" width="${Math.max(0, round(s.w * k - 18,
        1))}" height="18"></rect>`)}
      ${sections.map((s) => s.w * k > 26 && html`<text class="wt-label ${s.index === chosen && "is-active"}" x="${X((s.from + s.to) / 2)}" y="${Y(0) + 18}">${millimetres(s.w)}</text>`)}
      <text class="wt-label" x="${X(0)}" y="${Y(0) + 36}">${millimetres(w)}</text><text class="wt-label" x="${Math.min(X(-w / 2), X(w / 2)) - 24}" y="${Y(h / 2) + 4}">${millimetres(h)}</text>
      ${active?.foot * k > 24 && html`<text class="wt-label is-active" x="${X((active.from + active.to) / 2)}" y="${Y(active.foot / 2) + 4}">${millimetres(active.foot)}</text>`}`);
  }
  /** Знак открывания: линии сходятся к ручке, петли показаны короткими штрихами. Сплошная линия — створка идёт к зрителю. */
  #mark(kind, xa, xb, yb, yt, flip) {
    if (kind === "fix" || yb - yt < 14) return html`<path class="gz-cross" d="M${(xa + xb) / 2 - 5} ${(yb + yt) / 2}h10m-5 -5v10"></path>`;
    const [l, r, m] = [Math.min(xa, xb), Math.max(xa, xb), (yb + yt) / 2];
    const line = this.handlers.toward() ? "gz-open" : "gz-open gz-open--away";
    if (kind === "slide") return html`<path class="gz-open" d="M${l + (r - l) * 0.25} ${m}H${l + (r - l) * 0.75}m-7 -5l7 5l-7 5M${l + (r - l) * 0.25 + 7} ${m - 5}l-7 5l7 5"></path>`;
    const lower = html`<path class="${line}" d="M${l} ${yb}L${(l + r) / 2} ${yt}L${r} ${yb}"></path>`;
    if (kind === "tilt") return lower;
    if (kind === "top") return html`<path class="${line}" d="M${l} ${yt}L${(l + r) / 2} ${yb}L${r} ${yt}"></path>`;
    // Из комнаты петли слева; с улицы то же полотно видно зеркально.
    const left = kind.endsWith("left") !== this.handlers.outside();
    const [hinge, grip] = left ? [l, r] : [r, l];
    return html`${kind.startsWith("tilt") && lower}<path class="${line}" d="M${hinge} ${yt}L${grip} ${m}L${hinge} ${yb}"></path>
      <path class="gz-hinge" d="M${hinge} ${yt + 8}v10M${hinge} ${yb - 18}v10"></path><circle class="gz-grip" cx="${grip + (left ? -5 : 5)}" cy="${m}" r="3"></circle>`;
  }

  #down(event) {
    const { post, foot } = event.target.dataset;
    const near = event.target.closest("[data-section]")?.dataset.section;
    if (post === undefined && foot === undefined) {
      if (near !== undefined) this.handlers.select(Number(near));
      return;
    }
    const o = this.handlers.state();
    // Ширины закрепляются такими, какими их видно: дальше меняются только две соседние секции.
    const start = sectionsOf(o).map(({ w }, i) => ({ ...o.sections[i], w }));
    this.drag = { post: post === undefined ? null : Number(post), foot: Number(foot), start, x: event.clientX, y: event.clientY };
    this.svg.setPointerCapture(event.pointerId);
  }
  #move(event) {
    if (!this.drag) return;
    const { post, foot, start, x, y } = this.drag;
    const { k, flip } = this.view;
    const snap = (v) => round(Math.round(v / STEP) * STEP, 3);
    const next = structuredClone(start);
    if (post !== null) {
      const [a, b] = [start[post - 1], start[post]];
      const [least, most] = SECTION_LIMITS.w;
      const sum = a.w + b.w;
      const left = clamp(snap(a.w + ((event.clientX - x) / k) * (flip ? -1 : 1)), Math.max(least, sum - most), Math.min(most, sum - least));
      next[post - 1].w = left;
      next[post].w = round(sum - left, 4);
    } else next[foot].foot = clamp(snap((start[foot].foot ?? 0) - (event.clientY - y) / k), 0, SECTION_LIMITS.foot[1]);
    this.moved = next;
    this.handlers.change(next, false);
  }
  #up() {
    if (this.drag && this.moved) this.handlers.change(this.moved, true);
    this.drag = null;
    this.moved = null;
  }
}
